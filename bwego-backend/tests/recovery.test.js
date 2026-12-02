const test = require('node:test');
const assert = require('node:assert/strict');

const {
  MAX_VERIFICATION_ATTEMPTS,
  isExpired,
  isRateLimited,
  nextAttemptState,
  normalizarTelefone,
} = require('../src/utils/recovery');

test('normaliza telefone angolano com e sem prefixo', () => {
  assert.equal(normalizarTelefone('923456789'), '+244923456789');
  assert.equal(normalizarTelefone('+244923456789'), '+244923456789');
  assert.equal(normalizarTelefone('92345678'), null);
  assert.equal(normalizarTelefone('+244823456789'), null);
});

test('considera expirado no limite exacto do TTL', () => {
  const now = Date.UTC(2026, 0, 1);
  assert.equal(isExpired(new Date(now + 1), now), false);
  assert.equal(isExpired(new Date(now), now), true);
  assert.equal(isExpired('data inválida', now), true);
});

test('invalida o código após a quinta tentativa e limita pedidos por chave', () => {
  const fourthAttempt = nextAttemptState(MAX_VERIFICATION_ATTEMPTS - 2);
  const fifthAttempt = nextAttemptState(fourthAttempt.attempts);

  assert.equal(fourthAttempt.invalidated, false);
  assert.equal(fifthAttempt.attempts, MAX_VERIFICATION_ATTEMPTS);
  assert.equal(fifthAttempt.invalidated, true);
  assert.equal(isRateLimited(2, 2), false);
  assert.equal(isRateLimited(3, 0), true);
  assert.equal(isRateLimited(0, 3), true);
});
