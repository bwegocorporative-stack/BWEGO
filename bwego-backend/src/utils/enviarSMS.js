
const { enviarSms } = require('../services/kambaSmsService');

async function enviarSMS({ telefone, texto, idempotencyKey }) {
  return enviarSms({ telefone, texto, idempotencyKey });
}

module.exports = { enviarSMS };
