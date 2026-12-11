const db = require('../config/db');

exports.listarNotificacoes = async (req, res) => {
  try {
    const usuarioId = req.user.id;
    const [notificacoes] = await db.execute(
      `SELECT id, titulo, mensagem, tipo, referencia_id, lida, criado_em
       FROM notificacoes
       WHERE usuario_id = ?
       ORDER BY criado_em DESC, id DESC`,
      [usuarioId],
    );
    const [contagem] = await db.execute(
      `SELECT COUNT(*) AS nao_lidas
       FROM notificacoes
       WHERE usuario_id = ? AND lida = 0`,
      [usuarioId],
    );

    return res.status(200).json({
      sucesso: true,
      notificacoes,
      nao_lidas: Number(contagem[0]?.nao_lidas || 0),
    });
  } catch (error) {
    console.error('Erro ao listar notificações:', error);
    return res.status(500).json({
      sucesso: false,
      mensagem: 'Não foi possível carregar as notificações.',
    });
  }
};

exports.obterContagem = async (req, res) => {
  try {
    const [resultado] = await db.execute(
      `SELECT COUNT(*) AS nao_lidas
       FROM notificacoes
       WHERE usuario_id = ? AND lida = 0`,
      [req.user.id],
    );

    return res.status(200).json({
      sucesso: true,
      nao_lidas: Number(resultado[0]?.nao_lidas || 0),
    });
  } catch (error) {
    console.error('Erro ao consultar notificações não lidas:', error);
    return res.status(500).json({
      sucesso: false,
      mensagem: 'Não foi possível consultar as notificações.',
    });
  }
};

exports.marcarTodasComoLidas = async (req, res) => {
  try {
    await db.execute(
      `UPDATE notificacoes
       SET lida = 1
       WHERE usuario_id = ? AND lida = 0`,
      [req.user.id],
    );

    return res.status(200).json({
      sucesso: true,
      mensagem: 'Notificações marcadas como lidas.',
    });
  } catch (error) {
    console.error('Erro ao actualizar notificações:', error);
    return res.status(500).json({
      sucesso: false,
      mensagem: 'Não foi possível actualizar as notificações.',
    });
  }
};
