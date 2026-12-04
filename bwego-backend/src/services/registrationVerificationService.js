const crypto = require('crypto');
const mysql = require('../config/db');
const { enviarEmail } = require('../utils/enviarEmail');
const kambaSmsService = require('./kambaSmsService');
const {
  MAX_VERIFICATION_ATTEMPTS,
  codesMatch,
  generateCode,
  hashValue,
  isRateLimited,
  nextAttemptState,
  normalizarEmail,
  normalizarTelefone,
} = require('../utils/recovery');

const REGISTRATION_CODE_TTL_SECONDS = 5 * 60;
const REGISTRATION_TOKEN_TTL_SECONDS = 10 * 60;

class RegistrationVerificationError extends Error {
  constructor(category, statusCode = null) {
    super('Registration verification failed.');
    this.name = 'RegistrationVerificationError';
    this.category = category;
    this.statusCode = statusCode;
  }
}

function normalizarDados({ email, telefone }) {
  const emailNormalizado = normalizarEmail(email);
  const telefoneTexto = typeof telefone === 'string'
    ? telefone.replace(/[\s().-]/g, '')
    : telefone;
  const telefoneNormalizado = normalizarTelefone(telefoneTexto);

  if (!emailNormalizado || !telefoneNormalizado) {
    return null;
  }

  return {
    email: emailNormalizado,
    telefone: telefoneNormalizado,
  };
}

function lockName(prefix, hash) {
  return `${prefix}:${hash.slice(0, 63 - prefix.length)}`;
}

async function requestRegistrationCodes({ email, telefone, ip }) {
  const dados = normalizarDados({ email, telefone });
  if (!dados) {
    throw new RegistrationVerificationError('invalid_contact', 400);
  }

  const emailHash = hashValue(`identifier:email:${dados.email}`);
  const phoneHash = hashValue(`identifier:phone:${dados.telefone}`);
  const ipHash = hashValue(`ip:${ip || 'unknown'}`);
  const locks = [
    lockName('reg-email', emailHash),
    lockName('reg-phone', phoneHash),
    lockName('reg-ip', ipHash),
  ].sort();
  const connection = await mysql.getConnection();
  const acquiredLocks = [];
  let registrationId;

  try {
    for (const name of locks) {
      const [rows] = await connection.execute(
        'SELECT GET_LOCK(?, 5) AS acquired',
        [name],
      );

      if (rows[0]?.acquired !== 1) {
        throw new RegistrationVerificationError('lock_unavailable', 503);
      }

      acquiredLocks.push(name);
    }

    await connection.beginTransaction();
    const [recent] = await connection.execute(
      `SELECT DISTINCT registration_id, email_hash, phone_hash, ip_hash
       FROM verificacao_registo
       WHERE created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 HOUR)
         AND (email_hash = ? OR phone_hash = ? OR ip_hash = ?)`,
      [emailHash, phoneHash, ipHash],
    );
    const emailCount = new Set(
      recent
        .filter((row) => row.email_hash === emailHash)
        .map((row) => row.registration_id),
    ).size;
    const phoneCount = new Set(
      recent
        .filter((row) => row.phone_hash === phoneHash)
        .map((row) => row.registration_id),
    ).size;
    const ipCount = new Set(
      recent
        .filter((row) => row.ip_hash === ipHash)
        .map((row) => row.registration_id),
    ).size;

    if (
      isRateLimited(emailCount, ipCount) ||
      isRateLimited(phoneCount, ipCount)
    ) {
      await connection.rollback();
      throw new RegistrationVerificationError('rate_limited', 429);
    }

    await connection.execute(
      `UPDATE verificacao_registo
       SET invalidated_at = UTC_TIMESTAMP(),
           phone_code_hash = NULL,
           email_code_hash = NULL,
           registration_token_hash = NULL
       WHERE invalidated_at IS NULL
         AND used_at IS NULL
         AND (email_hash = ? OR phone_hash = ?)`,
      [emailHash, phoneHash],
    );

    registrationId = crypto.randomUUID();
    const phoneCode = generateCode();
    const emailCode = generateCode();
    await connection.execute(
      `INSERT INTO verificacao_registo
         (registration_id, email_hash, phone_hash, ip_hash,
          email_code_hash, phone_code_hash, expires_at)
       VALUES (?, ?, ?, ?, ?, ?,
               DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND))`,
      [
        registrationId,
        emailHash,
        phoneHash,
        ipHash,
        hashValue(`code:${emailCode}`),
        hashValue(`code:${phoneCode}`),
        REGISTRATION_CODE_TTL_SECONDS,
      ],
    );

    await connection.commit();
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Preserve the original registration error.
    }
    throw error;
  } finally {
    for (const name of acquiredLocks.reverse()) {
      try {
        await connection.execute('SELECT RELEASE_LOCK(?)', [name]);
      } catch {
        // The connection is released below.
      }
    }
    connection.release();
  }

  try {
    const smsText =
      `O seu codigo de confirmacao da conta BWE GO e ${phoneCode}. ` +
      'Valido por 5 minutos. Nao partilhe com ninguem.';

    await Promise.all([
      kambaSmsService.enviarSms({
        telefone: dados.telefone,
        texto: smsText,
        idempotencyKey: registrationId,
      }),
      enviarEmail({
        destinatario: dados.email,
        assunto: 'Código de confirmação da conta BWÉ GO',
        mensagem:
          `O seu código de confirmação é ${emailCode}. ` +
          'É válido por 5 minutos. Não partilhe este código com ninguém.',
      }),
    ]);
  } catch (error) {
    await mysql.execute(
      `UPDATE verificacao_registo
       SET invalidated_at = UTC_TIMESTAMP(),
           phone_code_hash = NULL,
           email_code_hash = NULL
       WHERE registration_id = ? AND used_at IS NULL`,
      [registrationId],
    );
    throw error;
  }

  return { registrationId };
}

async function verifyRegistrationCodes({
  registrationId,
  email,
  telefone,
  emailCode,
  phoneCode,
}) {
  const dados = normalizarDados({ email, telefone });
  if (
    !dados ||
    typeof registrationId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      registrationId,
    ) ||
    typeof emailCode !== 'string' ||
    typeof phoneCode !== 'string' ||
    !/^\d{6}$/.test(emailCode) ||
    !/^\d{6}$/.test(phoneCode)
  ) {
    return null;
  }

  const connection = await mysql.getConnection();

  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT registration_id, email_hash, phone_hash,
              email_code_hash, phone_code_hash,
              email_attempts, phone_attempts, expires_at,
              verified_at, used_at, invalidated_at
       FROM verificacao_registo
       WHERE registration_id = ?
       LIMIT 1
       FOR UPDATE`,
      [registrationId],
    );
    const challenge = rows[0];

    if (
      !challenge ||
      challenge.email_hash !== hashValue(`identifier:email:${dados.email}`) ||
      challenge.phone_hash !== hashValue(`identifier:phone:${dados.telefone}`) ||
      challenge.verified_at ||
      challenge.used_at ||
      challenge.invalidated_at ||
      new Date(challenge.expires_at).getTime() <= Date.now() ||
      challenge.email_attempts >= MAX_VERIFICATION_ATTEMPTS ||
      challenge.phone_attempts >= MAX_VERIFICATION_ATTEMPTS
    ) {
      await connection.rollback();
      return null;
    }

    const emailValid = codesMatch(challenge.email_code_hash, emailCode);
    const phoneValid = codesMatch(challenge.phone_code_hash, phoneCode);

    if (!emailValid || !phoneValid) {
      const emailAttempt = emailValid
        ? { attempts: challenge.email_attempts, invalidated: false }
        : nextAttemptState(challenge.email_attempts);
      const phoneAttempt = phoneValid
        ? { attempts: challenge.phone_attempts, invalidated: false }
        : nextAttemptState(challenge.phone_attempts);
      const invalidate = emailAttempt.invalidated || phoneAttempt.invalidated;

      await connection.execute(
        `UPDATE verificacao_registo
         SET email_attempts = ?,
             phone_attempts = ?,
             email_code_hash = IF(? = 1, NULL, email_code_hash),
             phone_code_hash = IF(? = 1, NULL, phone_code_hash),
             invalidated_at = IF(? = 1, UTC_TIMESTAMP(), invalidated_at)
         WHERE registration_id = ?`,
        [
          emailAttempt.attempts,
          phoneAttempt.attempts,
          Number(emailAttempt.invalidated),
          Number(phoneAttempt.invalidated),
          Number(invalidate),
          registrationId,
        ],
      );
      await connection.commit();
      return null;
    }

    const registrationToken = crypto.randomBytes(32).toString('base64url');
    await connection.execute(
      `UPDATE verificacao_registo
       SET verified_at = UTC_TIMESTAMP(),
           email_code_hash = NULL,
           phone_code_hash = NULL,
           registration_token_hash = ?,
           registration_token_expires_at =
             DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? SECOND)
       WHERE registration_id = ?`,
      [
        hashValue(`registration:${registrationToken}`),
        REGISTRATION_TOKEN_TTL_SECONDS,
        registrationId,
      ],
    );
    await connection.commit();
    return registrationToken;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Preserve the original verification error.
    }
    throw error;
  } finally {
    connection.release();
  }
}

async function hasValidRegistrationToken(registrationToken) {
  if (typeof registrationToken !== 'string' || registrationToken.length < 40) {
    return false;
  }

  const [rows] = await mysql.execute(
    `SELECT registration_id
     FROM verificacao_registo
     WHERE registration_token_hash = ?
       AND registration_token_expires_at > UTC_TIMESTAMP()
       AND verified_at IS NOT NULL
       AND used_at IS NULL
       AND invalidated_at IS NULL
     LIMIT 1`,
    [hashValue(`registration:${registrationToken}`)],
  );

  return rows.length === 1;
}

async function consumeRegistrationToken(
  connection,
  { registrationToken, email, telefone },
) {
  const dados = normalizarDados({ email, telefone });
  if (
    !dados ||
    typeof registrationToken !== 'string' ||
    registrationToken.length < 40
  ) {
    return false;
  }

  const [rows] = await connection.execute(
    `SELECT id, email_hash, phone_hash
     FROM verificacao_registo
     WHERE registration_token_hash = ?
       AND registration_token_expires_at > UTC_TIMESTAMP()
       AND verified_at IS NOT NULL
       AND used_at IS NULL
       AND invalidated_at IS NULL
     LIMIT 1
     FOR UPDATE`,
    [hashValue(`registration:${registrationToken}`)],
  );
  const challenge = rows[0];

  if (
    !challenge ||
    challenge.email_hash !== hashValue(`identifier:email:${dados.email}`) ||
    challenge.phone_hash !== hashValue(`identifier:phone:${dados.telefone}`)
  ) {
    return false;
  }

  const [updated] = await connection.execute(
    `UPDATE verificacao_registo
     SET used_at = UTC_TIMESTAMP(),
         registration_token_hash = NULL
     WHERE id = ? AND used_at IS NULL`,
    [challenge.id],
  );

  return updated.affectedRows === 1;
}

module.exports = {
  RegistrationVerificationError,
  requestRegistrationCodes,
  verifyRegistrationCodes,
  hasValidRegistrationToken,
  consumeRegistrationToken,
};
