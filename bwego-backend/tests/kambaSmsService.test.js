const test = require('node:test');
const assert = require('node:assert/strict');

const { enviarSms } = require('../src/services/kambaSmsService');

test('envia SMS pelo endpoint oficial com sender e chave de idempotência', async () => {
  const previousFetch = globalThis.fetch;
  const previousApiKey = process.env.KAMBA_API_KEY;
  const previousSenderId = process.env.KAMBA_SENDER_ID;
  let request;

  process.env.KAMBA_API_KEY = 'test-api-key';
  process.env.KAMBA_SENDER_ID = 'BWEGO';
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, status: 202 };
  };

  try {
    await enviarSms({
      telefone: '+244923456789',
      texto: 'O seu codigo de recuperacao e 123456.',
      idempotencyKey: 'de305d54-75b4-431b-adb2-eb6b9e546014',
    });

    assert.equal(request.url, 'https://api.kambasms.ao/messages/send');
    assert.equal(request.options.headers['X-API-Key'], 'test-api-key');
    assert.equal(
      request.options.headers['Idempotency-Key'],
      'de305d54-75b4-431b-adb2-eb6b9e546014',
    );
    assert.deepEqual(JSON.parse(request.options.body), {
      to: '+244923456789',
      text: 'O seu codigo de recuperacao e 123456.',
      sender_id: 'BWEGO',
    });
  } finally {
    globalThis.fetch = previousFetch;
    if (previousApiKey === undefined) {
      delete process.env.KAMBA_API_KEY;
    } else {
      process.env.KAMBA_API_KEY = previousApiKey;
    }
    if (previousSenderId === undefined) {
      delete process.env.KAMBA_SENDER_ID;
    } else {
      process.env.KAMBA_SENDER_ID = previousSenderId;
    }
  }
});
