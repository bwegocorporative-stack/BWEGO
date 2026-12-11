const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const mysql = require('../config/db');
const { enviarEmail } = require('../utils/enviarEmail');
const kambaSmsService = require('./kambaSmsService');
const {
  CODE_TTL_MS,
  RESET_TOKEN_TTL_MS,
  MAX_VERIFICATION_ATTEMPTS,
  normalizarTelefone,
  normalizarEmail,
  isExpired,
  nextAttemptState,
  isRateLimited,
  hashValue,
  generateCode,
  codesMatch,
} = require('../utils/recovery');

function prepararIdentificador(channel, identifier) {
  if (channel === 'phone') {
    const telefone = normalizarTelefone(identifier);
    return telefone ? { channel, identifier: telefone } : null;
  }

  if (channel === 'email') {
    const email = normalizarEmail(identifier);
    return email ? { channel, identifier: email } : null;
  }

  return null;
}

function lockName(prefix, hash) {
  return `${prefix}:${hash.slice(0, 63 - prefix.length)}`;
}

async function reserveRequest({ channel, identifier, ip }) {
  const identifierHash = hashValue(`identifier:${channel}:${identifier}`);
  const ipHash = hashValue(`ip:${ip || 'unknown'}`);
  const locks = [
    lockName('recovery-id', identifierHash),
    lockName('recovery-ip', ipHash),
  ].sort();
  const connection = await mysql.getConnection();
  const acquiredLocks = [];

  try {
    for (const name of locks) {
      const [rows] = await connection.execute(
        'SELECT GET_LOCK(?, 5) AS acquired',
        [name],
      );

      if (rows[0]?.acquired !== 1) {
        throw new Error('Could not acquire recovery rate-limit lock.');
      }

      acquiredLocks.push(name);
    }

    await connection.beginTransaction();
    const [recentRequests] = await connection.execute(
      `SELECT identifier_hash, ip_hash
       FROM recuperacao_conta
       WHERE created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 HOUR)
         AND (identifier_hash = ? OR ip_hash = ?)`,
      [identifierHash, ipHash],
    );
    const identifierCount = recentRequests.filter(
      (row) => row.identifier_hash === identifierHash,
    ).length;
    const ipCount = recentRequests.filter((row) => row.ip_hash === ipHash).length;

    if (isRateLimited(identifierCount, ipCount)) {
      await connection.rollback();
      return null;
    }

    const [users] = channel === 'email'
      ? await connection.execute(
          `SELECT id
           FROM usuarios
           WHERE email = ? AND ativo = TRUE
           LIMIT 1`,
          [identifier],
        )
      : await connection.execute(
          `SELECT id
           FROM usuarios
           WHERE (telefone = ? OR telefone = ?)
             AND ativo = TRUE
           LIMIT 1`,
          [identifier, identifier.slice(4)],
        );
    const userId = users[0]?.id || null;
    const code = userId ? generateCode() : null;
    const codeHash = code ? hashValue(`code:${code}`) : null;
    const requestId = crypto.randomUUID();

    const [insert] = await connection.execute(
      `INSERT INTO recuperacao_conta
         (request_id, user_id, channel, identifier_hash, ip_hash, code_hash, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 5 MINUTE))`,
      [requestId, userId, channel, identifierHash, ipHash, codeHash],
    );

    await connection.commit();
    return {
      id: insert.insertId,
      requestId,
      userId,
      code,
      identifier,
      channel,
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // The original database error is the actionable failure.
    }
    throw error;
  } finally {
    for (const name of acquiredLocks.reverse()) {
      try {
        await connection.execute('SELECT RELEASE_LOCK(?)', [name]);
      } catch {
        // The connection is released below; do not mask the original result.
      }
    }
    connection.release();
  }
}

async function invalidateChallenge(challengeId) {
  await mysql.execute(
    `UPDATE recuperacao_conta
     SET invalidated_at = UTC_TIMESTAMP(), code_hash = NULL
     WHERE id = ? AND verified_at IS NULL`,
    [challengeId],
  );
}

async function requestRecovery({ channel, identifier, ip }) {
  const normalized = prepararIdentificador(channel, identifier);
  if (!normalized) {
    const error = new Error('Número de telefone ou email inválido.');
    error.code = 'INVALID_IDENTIFIER';
    throw error;
  }

  const reserved = await reserveRequest({
    ...normalized,
    ip,
  });
  if (!reserved) {
    const error = new Error('Demasiados pedidos. Tenta novamente mais tarde.');
    error.code = 'RATE_LIMITED';
    throw error;
  }
  if (!reserved.userId) {
    const error = new Error('Número de telefone ou email não cadastrado.');
    error.code = 'IDENTIFIER_NOT_REGISTERED';
    throw error;
  }

  try {
    if (channel === 'phone') {
      const texto =
        `O seu codigo de recuperacao e ${reserved.code}. ` +
        'Valido por 5 minutos. Nao partilhe com ninguem.';

      await kambaSmsService.enviarSms({
        telefone: normalized.identifier,
        texto,
        idempotencyKey: reserved.requestId,
      });
    } else {
      await enviarEmail({
        destinatario: normalized.identifier,
        assunto: 'Código de recuperação da conta BWÉ GO',
        mensagem:
          `O seu código de recuperação é ${reserved.code}. ` +
          'É válido por 5 minutos. Não partilhe este código com ninguém.',
      });
    }
  } catch (error) {
    await invalidateChallenge(reserved.id);
    throw error;
  }
}

async function localizarDesafio(connection, { channel, identifier }) {
  const identifierHash = hashValue(`identifier:${channel}:${identifier}`);
  const [rows] = await connection.execute(
    `SELECT r.id, r.user_id, r.channel, r.code_hash,
            r.attempts, r.expires_at, r.invalidated_at
     FROM recuperacao_conta r
     INNER JOIN usuarios u ON u.id = r.user_id
     WHERE r.identifier_hash = ?
       AND r.channel = ?
       AND r.verified_at IS NULL
       AND r.invalidated_at IS NULL
     ORDER BY r.id DESC
     LIMIT 1
     FOR UPDATE`,
    [identifierHash, channel],
  );

  return rows[0] || null;
}

async function verifyCode(normalized, code) {
  const connection = await mysql.getConnection();

  try {
    await connection.beginTransaction();
    const challenge = await localizarDesafio(connection, normalized);

    if (
      !challenge ||
      !challenge.user_id ||
      isExpired(challenge.expires_at) ||
      challenge.attempts >= MAX_VERIFICATION_ATTEMPTS
    ) {
      await connection.rollback();
      return null;
    }

    const attempt = nextAttemptState(challenge.attempts);
    const valid = codesMatch(challenge.code_hash, code);

    if (!valid) {
      await connection.execute(
        `UPDATE recuperacao_conta
         SET attempts = ?,
             invalidated_at = IF(? = 1, UTC_TIMESTAMP(), invalidated_at),
             code_hash = IF(? = 1, NULL, code_hash)
         WHERE id = ?`,
        [attempt.attempts, Number(attempt.invalidated), Number(attempt.invalidated), challenge.id],
      );
      await connection.commit();
      return null;
    }

    const resetToken = crypto.randomBytes(32).toString('base64url');
    await connection.execute(
      `UPDATE recuperacao_conta
       SET attempts = ?, verified_at = UTC_TIMESTAMP(), code_hash = NULL,
           reset_token_hash = ?,
           reset_expires_at = DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE)
       WHERE id = ?`,
      [attempt.attempts, hashValue(`reset:${resetToken}`), challenge.id],
    );
    await connection.commit();
    return resetToken;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Preserve the original failure.
    }
    throw error;
  } finally {
    connection.release();
  }
}

async function verifyRecovery({ channel, identifier, code }) {
  const normalized = prepararIdentificador(channel, identifier);

  if (!normalized || typeof code !== 'string' || !/^\d{6}$/.test(code)) {
    return null;
  }

  return verifyCode(normalized, code);
}

async function resetPassword({ resetToken, newPassword }) {
  if (
    typeof resetToken !== 'string' ||
    resetToken.length < 40 ||
    typeof newPassword !== 'string' ||
    newPassword.length < 8 ||
    Buffer.byteLength(newPassword, 'utf8') > 72
  ) {
    return false;
  }

  const connection = await mysql.getConnection();

  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT id, user_id
       FROM recuperacao_conta
       WHERE reset_token_hash = ?
         AND reset_expires_at > UTC_TIMESTAMP()
         AND reset_used_at IS NULL
         AND invalidated_at IS NULL
       LIMIT 1
       FOR UPDATE`,
      [hashValue(`reset:${resetToken}`)],
    );
    const recovery = rows[0];

    if (!recovery?.user_id) {
      await connection.rollback();
      return false;
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const [updateUser] = await connection.execute(
      'UPDATE usuarios SET senha_hash = ? WHERE id = ? AND ativo = TRUE',
      [passwordHash, recovery.user_id],
    );

    if (updateUser.affectedRows !== 1) {
      await connection.rollback();
      return false;
    }

    await connection.execute(
      `INSERT INTO auth_session_versions (user_id, version)
       VALUES (?, 1)
       ON DUPLICATE KEY UPDATE version = version + 1`,
      [recovery.user_id],
    );
    await connection.execute(
      `UPDATE recuperacao_conta
       SET invalidated_at = UTC_TIMESTAMP(),
           code_hash = NULL,
           reset_token_hash = NULL,
           reset_used_at = IF(id = ?, UTC_TIMESTAMP(), reset_used_at)
       WHERE user_id = ? AND invalidated_at IS NULL`,
      [recovery.id, recovery.user_id],
    );

    await connection.commit();
    return true;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Preserve the original failure.
    }
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  prepararIdentificador,
  requestRecovery,
  verifyRecovery,
  resetPassword,
  CODE_TTL_MS,
  RESET_TOKEN_TTL_MS,
};
