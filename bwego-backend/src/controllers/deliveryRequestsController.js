const db = require('../config/db');
const { gerarReferenciaPedido } = require('../utils/gerarReferencia');
const {
    criarNotificacao,
    emitirNotificacao
} = require('../services/notificacoesService');

exports.criarSolicitacao = async (req, res) => {
    const nomeProduto = String(req.body?.nome_produto || '').trim();
    const descricao = String(req.body?.descricao || '').trim();
    const fotoUrl = req.file?.path;

    if (!nomeProduto || nomeProduto.length > 200) {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'Indica o nome do produto (até 200 caracteres).'
        });
    }
    if (!descricao || descricao.length > 3000) {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'Indica uma descrição com até 3000 caracteres.'
        });
    }
    if (!fotoUrl) {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'Envia uma fotografia do produto.'
        });
    }

    try {
        const codigoPedido = gerarReferenciaPedido();
        const [resultado] = await db.execute(
            `INSERT INTO delivery_solicitacoes (
                codigo_pedido, usuario_id, nome_produto, descricao, foto_url
             ) VALUES (?, ?, ?, ?, ?)`,
            [codigoPedido, req.user.id, nomeProduto, descricao, fotoUrl]
        );

        return res.status(201).json({
            sucesso: true,
            mensagem: 'Solicitação enviada para aprovação.',
            pedido: {
                id: resultado.insertId,
                codigo_pedido: codigoPedido,
                nome_produto: nomeProduto,
                descricao,
                foto_url: fotoUrl,
                estado: 'aguardando_aprovacao'
            }
        });
    } catch (error) {
        console.error('Erro ao criar solicitação Bwé Delivery:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível enviar a solicitação.'
        });
    }
};

exports.listarSolicitacoesCliente = async (req, res) => {
    try {
        const [pedidos] = await db.execute(
            `SELECT id, codigo_pedido, nome_produto, descricao, foto_url,
                    estado, preco, resposta_admin, created_at
             FROM delivery_solicitacoes
             WHERE usuario_id = ?
             ORDER BY created_at DESC
             LIMIT 100`,
            [req.user.id]
        );
        return res.status(200).json({ sucesso: true, pedidos });
    } catch (error) {
        console.error('Erro ao listar solicitações Bwé Delivery:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível carregar as solicitações Delivery.'
        });
    }
};

exports.responderSolicitacao = async (req, res) => {
    const pedidoId = Number(req.params.id);
    const aceitar = req.body?.aceitar;

    if (!Number.isSafeInteger(pedidoId) || pedidoId < 1 ||
        typeof aceitar !== 'boolean') {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'A resposta à proposta é inválida.'
        });
    }

    try {
        const [resultado] = await db.execute(
            `UPDATE delivery_solicitacoes
             SET estado = ?
             WHERE id = ? AND usuario_id = ?
               AND estado = 'aguardando_confirmacao'`,
            [aceitar ? 'em_preparacao' : 'cancelado', pedidoId, req.user.id]
        );
        if (resultado.affectedRows !== 1) {
            return res.status(409).json({
                sucesso: false,
                mensagem: 'A proposta já foi respondida ou não está disponível.'
            });
        }

        await notificarEstadoPedido(
            req,
            pedidoId,
            aceitar ? 'em_preparacao' : 'cancelado',
            req.user.id
        );
        return res.status(200).json({
            sucesso: true,
            mensagem: aceitar
                ? 'Pedido confirmado e enviado para preparação.'
                : 'Proposta recusada.'
        });
    } catch (error) {
        console.error('Erro ao responder à proposta Bwé Delivery:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível atualizar o pedido.'
        });
    }
};

exports.listarSolicitacoesAdmin = async (req, res) => {
    try {
        const [pedidos] = await db.execute(
            `SELECT d.id, d.codigo_pedido, d.nome_produto, d.descricao,
                    d.foto_url, d.estado, d.preco, d.resposta_admin,
                    d.created_at, u.nome AS cliente_nome,
                    u.telefone AS cliente_telefone
             FROM delivery_solicitacoes d
             INNER JOIN usuarios u ON u.id = d.usuario_id
             ORDER BY d.created_at DESC
             LIMIT 200`
        );
        return res.status(200).json({ sucesso: true, pedidos });
    } catch (error) {
        console.error('Erro ao listar solicitações Delivery para administração:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível carregar as solicitações Delivery.'
        });
    }
};

exports.atualizarEstadoAdmin = async (req, res) => {
    const pedidoId = Number(req.params.id);
    const estado = req.body?.estado;
    const estadosAnteriores = {
        em_preparacao: ['aguardando_confirmacao'],
        a_caminho: ['em_preparacao'],
        concluido: ['a_caminho'],
        cancelado: [
            'aguardando_aprovacao',
            'aguardando_confirmacao',
            'em_preparacao',
            'a_caminho'
        ]
    };
    const estadosPermitidos = estadosAnteriores[estado];

    if (!Number.isSafeInteger(pedidoId) || pedidoId < 1 || !estadosPermitidos) {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'Identificador ou estado do pedido inválido.'
        });
    }

    try {
        const marcadores = estadosPermitidos.map(() => '?').join(', ');
        const [resultado] = await db.execute(
            `UPDATE delivery_solicitacoes
             SET estado = ?
             WHERE id = ? AND estado IN (${marcadores})`,
            [estado, pedidoId, ...estadosPermitidos]
        );
        if (resultado.affectedRows !== 1) {
            const [pedidos] = await db.execute(
                'SELECT id FROM delivery_solicitacoes WHERE id = ? LIMIT 1',
                [pedidoId]
            );
            return res.status(pedidos.length ? 409 : 404).json({
                sucesso: false,
                mensagem: pedidos.length
                    ? 'O pedido já não está no estado esperado para esta atualização.'
                    : 'Pedido não encontrado.'
            });
        }

        await notificarEstadoPedido(req, pedidoId, estado);
        return res.status(200).json({
            sucesso: true,
            mensagem: 'Estado do pedido atualizado.',
            estado
        });
    } catch (error) {
        console.error('Erro ao atualizar estado da solicitação Delivery:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível atualizar o estado do pedido.'
        });
    }
};

async function notificarEstadoPedido(req, pedidoId, estado, usuarioId) {
    try {
        const [pedidos] = await db.execute(
            'SELECT usuario_id, codigo_pedido FROM delivery_solicitacoes WHERE id = ? LIMIT 1',
            [pedidoId]
        );
        const destinatarioId = usuarioId || pedidos[0]?.usuario_id;
        if (!destinatarioId) return;

        const notificacao = await criarNotificacao(db, {
            usuarioId: destinatarioId,
            titulo: estado === 'cancelado' ? 'Pedido cancelado' : 'Actualização do pedido',
            mensagem: `O pedido ${pedidos[0]?.codigo_pedido || `#${pedidoId}`} foi actualizado para ${estado.replace(/_/g, ' ')}.`,
            tipo: 'pedido',
            referenciaId: pedidoId
        });
        emitirNotificacao(req.app.get('io'), destinatarioId, notificacao);
    } catch (error) {
        console.error('Erro ao criar notificação de estado do pedido Delivery:', error);
    }
}

exports.enviarProposta = async (req, res) => {
    const pedidoId = Number(req.params.id);
    const precoTexto = String(req.body?.preco || '').trim();
    const resposta = String(req.body?.resposta || '').trim();
    const precoValido = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,2})?$/.test(precoTexto) &&
        Number(precoTexto) > 0;

    if (!Number.isSafeInteger(pedidoId) || pedidoId < 1 ||
        !precoValido || precoTexto.length > 13) {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'Indica um preço válido, superior a zero, com até duas casas decimais.'
        });
    }
    if (resposta.length > 1000) {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'A resposta deve ter até 1000 caracteres.'
        });
    }

    try {
        const [resultado] = await db.execute(
            `UPDATE delivery_solicitacoes
             SET estado = 'aguardando_confirmacao', preco = ?, resposta_admin = ?
             WHERE id = ? AND estado = 'aguardando_aprovacao'`,
            [precoTexto, resposta || null, pedidoId]
        );
        if (resultado.affectedRows !== 1) {
            return res.status(409).json({
                sucesso: false,
                mensagem: 'A solicitação já foi respondida ou não está disponível.'
            });
        }
        await notificarEstadoPedido(req, pedidoId, 'aguardando_confirmacao');
        return res.status(200).json({
            sucesso: true,
            mensagem: 'Proposta enviada ao cliente.'
        });
    } catch (error) {
        console.error('Erro ao enviar proposta Bwé Delivery:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível enviar a proposta.'
        });
    }
};
