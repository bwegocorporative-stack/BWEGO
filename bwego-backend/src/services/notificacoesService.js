async function criarNotificacao(executor, notificacao) {
  const [resultado] = await executor.execute(
    `INSERT INTO notificacoes
       (usuario_id, titulo, mensagem, tipo, referencia_id)
     VALUES (?, ?, ?, ?, ?)`,
    [
      notificacao.usuarioId,
      notificacao.titulo,
      notificacao.mensagem,
      notificacao.tipo,
      notificacao.referenciaId || null,
    ],
  );

  return {
    id: resultado.insertId,
    titulo: notificacao.titulo,
    mensagem: notificacao.mensagem,
    tipo: notificacao.tipo,
    referencia_id: notificacao.referenciaId || null,
    lida: 0,
    criado_em: new Date().toISOString(),
  };
}

function emitirNotificacao(io, usuarioId, notificacao) {
  if (io) {
    io.to(`usuario_${usuarioId}`).emit('usuario:notificacao', notificacao);
  }
}

module.exports = {
  criarNotificacao,
  emitirNotificacao,
};
