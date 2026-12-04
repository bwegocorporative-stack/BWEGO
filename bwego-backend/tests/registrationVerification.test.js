const test = require('node:test');
const assert = require('node:assert/strict');

process.env.RECOVERY_HASH_SECRET =
  'registration-test-secret-with-at-least-32-bytes';

const mysql = require('../src/config/db');
const { hashValue } = require('../src/utils/recovery');
const {
  verifyRegistrationCodes,
} = require('../src/services/registrationVerificationService');

const originalGetConnection = mysql.getConnection;
const registrationId = '11111111-1111-4111-8111-111111111111';
const email = 'person@example.com';
const telefone = '+244923456789';

function challenge(overrides = {}) {
  return {
    registration_id: registrationId,
    email_hash: hashValue(`identifier:email:${email}`),
    phone_hash: hashValue(`identifier:phone:${telefone}`),
    email_code_hash: hashValue('code:123456'),
    phone_code_hash: hashValue('code:654321'),
    email_attempts: 0,
    phone_attempts: 0,
    expires_at: new Date(Date.now() + 60_000),
    verified_at: null,
    used_at: null,
    invalidated_at: null,
    ...overrides,
  };
}

function useChallenge(record) {
  const writes = [];
  const connection = {
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
    execute: async (query, params) => {
      if (query.trimStart().startsWith('SELECT registration_id')) {
        return [[record], []];
      }

      writes.push({ query, params });
      return [{ affectedRows: 1 }, []];
    },
  };

  mysql.getConnection = async () => connection;
  return writes;
}

test.after(() => {
  mysql.getConnection = originalGetConnection;
});

test('emite token só depois de validar os códigos de email e telefone', async () => {
  const writes = useChallenge(challenge());
  const token = await verifyRegistrationCodes({
    registrationId,
    email,
    telefone,
    emailCode: '123456',
    phoneCode: '654321',
  });

  assert.equal(typeof token, 'string');
  assert.equal(token.length, 43);
  assert.equal(writes.length, 1);
  assert.equal(
    writes[0].params[0],
    hashValue(`registration:${token}`),
  );
});

test('regista tentativas incorretas e invalida ao atingir cinco', async () => {
  const writes = useChallenge(
    challenge({ phone_attempts: 4 }),
  );
  const token = await verifyRegistrationCodes({
    registrationId,
    email,
    telefone,
    emailCode: '123456',
    phoneCode: '000000',
  });

  assert.equal(token, null);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].params[0], 0);
  assert.equal(writes[0].params[1], 5);
  assert.equal(writes[0].params[4], 1);
});
