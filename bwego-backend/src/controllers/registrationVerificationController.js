const registrationVerificationService = require('../services/registrationVerificationService');

function logFailure(event, error) {
  console.error(`[registration-verification] ${event}`, {
    category: error?.category || error?.code || error?.name || 'UnknownError',
    statusCode: error?.statusCode || undefined,
  });
}

exports.requestCodes = async (req, res) => {
  const { email, telefone } = req.body || {};

  try {
    const result =
      await registrationVerificationService.requestRegistrationCodes({
        email,
        telefone,
        ip: req.ip || req.socket?.remoteAddress || 'unknown',
      });

    return res.status(200).json({
      sucesso: true,
      mensagem: 'Enviámos os códigos para confirmar o telefone e o email.',
      registrationId: result.registrationId,
    });
  } catch (error) {
    logFailure('request_codes_failed', error);

    const statusCode = error.statusCode || 503;
    return res.status(statusCode).json({
      sucesso: false,
      mensagem:
        statusCode === 400
          ? 'Introduza um telefone angolano e um email válidos.'
          : statusCode === 429
            ? 'Aguarde antes de pedir novos códigos.'
            : 'Não foi possível enviar os códigos. Tente novamente.',
    });
  }
};

exports.verifyCodes = async (req, res) => {
  const {
    registrationId,
    email,
    telefone,
    emailCode,
    phoneCode,
  } = req.body || {};

  try {
    const registrationToken =
      await registrationVerificationService.verifyRegistrationCodes({
        registrationId,
        email,
        telefone,
        emailCode,
        phoneCode,
      });

    if (!registrationToken) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'Um ou ambos os códigos são inválidos ou expiraram.',
      });
    }

    return res.status(200).json({ sucesso: true, registrationToken });
  } catch (error) {
    logFailure('verify_codes_failed', error);
    return res.status(503).json({
      sucesso: false,
      mensagem: 'Não foi possível verificar os códigos. Tente novamente.',
    });
  }
};

exports.requireRegistrationToken = async (req, res, next) => {
  const registrationToken = req.get('X-Registration-Token');

  try {
    const valid =
      await registrationVerificationService.hasValidRegistrationToken(
        registrationToken,
      );

    if (!valid) {
      return res.status(401).json({
        sucesso: false,
        mensagem: 'Confirme o telefone e o email antes de criar a conta.',
      });
    }

    return next();
  } catch (error) {
    logFailure('registration_token_check_failed', error);
    return res.status(503).json({
      sucesso: false,
      mensagem: 'Não foi possível validar a confirmação. Tente novamente.',
    });
  }
};
