const crypto = require('crypto');

const CODE_TTL_MS = 5 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 10 * 60 * 1000;
const MAX_VERIFICATION_ATTEMPTS = 5;
const MAX_REQUESTS_PER_HOUR = 3;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

function normalizarTelefone(telefone) {
  if (typeof telefone !== 'string') {
    return null;
  }

  const valor = telefone.trim();
  const numero = valor.startsWith('+244') ? valor.slice(4) : valor;

  if (!/^9\d{8}$/.test(numero)) {
    return null;
  }

  return `+244${numero}`;
}

function normalizarEmail(email) {
  if (typeof email !== 'string') {
    return null;
  }

  const valor = email.trim().toLowerCase();
  return valor.length <= 190 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)
    ? valor
    : null;
}

function isExpired(expiresAt, now = Date.now()) {
  const expiry = expiresAt instanceof Date
    ? expiresAt.getTime()
    : new Date(expiresAt).getTime();

  return !Number.isFinite(expiry) || expiry <= now;
}

function nextAttemptState(currentAttempts) {
  const attempts = currentAttempts + 1;
  return {
    attempts,
    invalidated: attempts >= MAX_VERIFICATION_ATTEMPTS,
  };
}

function isRateLimited(identifierCount, ipCount) {
  return (
    identifierCount >= MAX_REQUESTS_PER_HOUR ||
    ipCount >= MAX_REQUESTS_PER_HOUR
  );
}

function getRecoverySecret() {
  const secret = process.env.RECOVERY_HASH_SECRET;

  if (typeof secret !== 'string' || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('RECOVERY_HASH_SECRET must contain at least 32 bytes.');
  }

  return secret;
}

function hashValue(value) {
  return crypto
    .createHmac('sha256', getRecoverySecret())
    .update(String(value))
    .digest('hex');
}

function generateCode() {
  return crypto.randomInt(0, 1000000).toString().padStart(6, '0');
}

function codesMatch(expectedHash, candidateCode) {
  if (
    typeof expectedHash !== 'string' ||
    typeof candidateCode !== 'string' ||
    !/^\d{6}$/.test(candidateCode)
  ) {
    return false;
  }

  const candidateHash = Buffer.from(hashValue(`code:${candidateCode}`), 'hex');
  const storedHash = Buffer.from(expectedHash, 'hex');

  return (
    candidateHash.length === storedHash.length &&
    crypto.timingSafeEqual(candidateHash, storedHash)
  );
}

module.exports = {
  CODE_TTL_MS,
  RESET_TOKEN_TTL_MS,
  MAX_VERIFICATION_ATTEMPTS,
  RATE_LIMIT_WINDOW_MS,
  normalizarTelefone,
  normalizarEmail,
  isExpired,
  nextAttemptState,
  isRateLimited,
  hashValue,
  generateCode,
  codesMatch,
};
