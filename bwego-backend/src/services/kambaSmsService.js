const KAMBA_API_URL = 'https://api.kambasms.ao/messages/send';
const REQUEST_TIMEOUT_MS = 15 * 1000;

class KambaSmsError extends Error {
  constructor(category, statusCode = null) {
    super('KambaSMS request failed.');
    this.name = 'KambaSmsError';
    this.category = category;
    this.statusCode = statusCode;
  }
}

function categoryFromStatus(statusCode) {
  if (statusCode === 402) {
    return 'insufficient_balance';
  }

  if (statusCode === 429) {
    return 'rate_limited';
  }

  if (statusCode === 400 || statusCode === 422) {
    return 'sender_or_payload_rejected';
  }

  return 'provider_error';
}

async function enviarSms({ telefone, texto, idempotencyKey }) {
  const apiKey = process.env.KAMBA_API_KEY;
  const senderId = process.env.KAMBA_SENDER_ID;

  if (!apiKey) {
    throw new KambaSmsError('configuration_error');
  }

  if (!senderId) {
    throw new KambaSmsError('configuration_error');
  }

  if (
    typeof texto !== 'string' ||
    texto.length > 160 ||
    /https?:\/\/|www\./i.test(texto) ||
    /\p{Extended_Pictographic}/u.test(texto)
  ) {
    throw new KambaSmsError('invalid_message');
  }

  if (!/^\+2449\d{8}$/.test(telefone)) {
    throw new KambaSmsError('invalid_recipient');
  }

  if (
    typeof idempotencyKey !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      idempotencyKey,
    )
  ) {
    throw new KambaSmsError('invalid_idempotency_key');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(KAMBA_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        to: telefone,
        text: texto,
        sender_id: senderId,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new KambaSmsError(
        categoryFromStatus(response.status),
        response.status,
      );
    }
  } catch (error) {
    if (error instanceof KambaSmsError) {
      throw error;
    }

    throw new KambaSmsError(
      error.name === 'AbortError' ? 'timeout' : 'network_error',
    );
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  enviarSms,
  KambaSmsError,
};
