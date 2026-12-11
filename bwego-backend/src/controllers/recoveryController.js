const recoveryService = require('../services/recoveryService');

function logFailure(event, error) {
  console.error(`[recovery] ${event}`, {
    category: error?.category || error?.code || error?.name || 'UnknownError',
    statusCode: error?.statusCode || undefined,
  });
}

exports.request = async (req, res) => {
  const { channel, identifier } = req.body || {};

  try {
    await recoveryService.requestRecovery({
      channel,
      identifier,
      ip: req.ip || req.socket?.remoteAddress || 'unknown',
    });
    return res.status(200).json({
      sucesso: true,
      mensagem: 'Código de recuperação enviado.',
    });
  } catch (error) {
    logFailure('request_failed', error);
    if (
      error.code === 'INVALID_IDENTIFIER' ||
      error.code === 'IDENTIFIER_NOT_REGISTERED'
    ) {
      return res.status(400).json({
        sucesso: false,
        mensagem: error.message,
      });
    }
    if (error.code === 'RATE_LIMITED') {
      return res.status(429).json({
        sucesso: false,
        mensagem: error.message,
      });
    }
    return res.status(503).json({
      sucesso: false,
      mensagem: 'Não foi possível enviar o código. Tente novamente.',
    });
  }
};

exports.verify = async (req, res) => {
  const { channel, identifier, code } = req.body || {};

  try {
    const resetToken = await recoveryService.verifyRecovery({
      channel,
      identifier,
      code,
    });

    if (!resetToken) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'Código inválido ou expirado.',
      });
    }

    return res.status(200).json({ sucesso: true, resetToken });
  } catch (error) {
    logFailure('verify_failed', error);
    return res.status(503).json({
      sucesso: false,
      mensagem: 'Não foi possível verificar o código. Tente novamente.',
    });
  }
};

exports.reset = async (req, res) => {
  const { resetToken, newPassword } = req.body || {};

  if (
    typeof resetToken !== 'string' ||
    typeof newPassword !== 'string' ||
    newPassword.length < 8 ||
    Buffer.byteLength(newPassword, 'utf8') > 72
  ) {
    return res.status(400).json({
      sucesso: false,
      mensagem: 'A palavra-passe deve ter entre 8 e 72 bytes.',
    });
  }

  try {
    const success = await recoveryService.resetPassword({
      resetToken,
      newPassword,
    });

    if (!success) {
      return res.status(400).json({
        sucesso: false,
        mensagem: 'O pedido de recuperação expirou ou já foi utilizado.',
      });
    }

    return res.status(200).json({
      sucesso: true,
      mensagem: 'Palavra-passe actualizada com sucesso.',
    });
  } catch (error) {
    logFailure('reset_failed', error);
    return res.status(500).json({
      sucesso: false,
      mensagem: 'Não foi possível actualizar a palavra-passe.',
    });
  }
};
