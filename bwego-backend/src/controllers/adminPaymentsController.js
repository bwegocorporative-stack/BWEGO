const db = require('../config/db');

function valorEmCentimos(valor) {
    const partes = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(valor));
    if (!partes) {
        throw new Error('O valor do pagamento é inválido.');
    }
    return BigInt(partes[1]) * 100n + BigInt((partes[2] || '').padEnd(2, '0'));
}

function formatarCentimos(valor) {
    return `${valor / 100n}.${String(valor % 100n).padStart(2, '0')}`;
}

exports.listarPedidos = async (req, res) => {
    try {
        const [pedidos] = await db.execute(
            `SELECT
                p.id, p.codigo_pedido, p.estado, p.estado_pagamento,
                p.subtotal, p.valor_total, p.metodo_pagamento, p.created_at,
                u.nome AS cliente_nome, u.telefone AS cliente_telefone,
                pa.nome_comercial AS parceiro_nome, pa.logotipo AS parceiro_logo
             FROM pedidos p
             LEFT JOIN usuarios u ON u.id = p.usuario_id
             LEFT JOIN parceiros pa ON pa.id = p.parceiro_id
             ORDER BY p.created_at DESC
             LIMIT 200`
        );
        return res.status(200).json({ sucesso: true, pedidos });
    } catch (error) {
        console.error('Erro ao listar pedidos para administração:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível carregar os pedidos.'
        });
    }
};

exports.listarPagamentos = async (req, res) => {
    try {
        const [pagamentos] = await db.execute(
            `SELECT
                p.id, p.codigo_pagamento, p.usuario_id, p.pedido_id,
                p.tipo_servico, p.valor_total, p.moeda, p.metodo_pagamento,
                p.estado, p.referencia_transacao, p.provedor_pagamento,
                p.descricao, p.created_at, u.nome AS cliente_nome,
                u.telefone AS cliente_telefone, pa.nome_comercial AS parceiro_nome
             FROM pagamentos p
             LEFT JOIN usuarios u ON u.id = p.usuario_id
             LEFT JOIN pedidos o ON o.id = p.pedido_id
             LEFT JOIN parceiros pa ON pa.id = o.parceiro_id
             ORDER BY p.created_at DESC
             LIMIT 200`
        );
        return res.status(200).json({ sucesso: true, pagamentos });
    } catch (error) {
        console.error('Erro ao listar pagamentos para administração:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível carregar os pagamentos.'
        });
    }
};

exports.listarTransferencias = async (req, res) => {
    try {
        const [transferencias] = await db.execute(
            `SELECT
                recebido.id, recebido.valor, recebido.referencia,
                recebido.criado_em, destinatario.id AS destinatario_id,
                destinatario.nome AS destinatario_nome,
                destinatario.telefone AS destinatario_telefone,
                remetente.id AS remetente_id,
                remetente.nome AS remetente_nome,
                remetente.telefone AS remetente_telefone
             FROM transacoes_carteira recebido
             INNER JOIN carteiras carteira_destino
                ON carteira_destino.id = recebido.carteira_id
             INNER JOIN usuarios destinatario
                ON destinatario.id = carteira_destino.usuario_id
             INNER JOIN transacoes_carteira enviado
                ON enviado.referencia = recebido.referencia
               AND enviado.tipo = 'debito'
             INNER JOIN carteiras carteira_origem
                ON carteira_origem.id = enviado.carteira_id
             INNER JOIN usuarios remetente
                ON remetente.id = carteira_origem.usuario_id
             WHERE recebido.tipo = 'credito'
               AND recebido.referencia IS NOT NULL
             ORDER BY recebido.criado_em DESC
             LIMIT 200`
        );
        return res.status(200).json({ sucesso: true, transferencias });
    } catch (error) {
        console.error('Erro ao listar transferências para administração:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível carregar as transferências.'
        });
    }
};

exports.autorizarPagamento = async (req, res) => {
    const pagamentoId = Number(req.params.id);
    if (!Number.isSafeInteger(pagamentoId) || pagamentoId < 1) {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'Identificador de pagamento inválido.'
        });
    }

    let conexao;
    try {
        conexao = await db.getConnection();
        await conexao.beginTransaction();
        const [pagamentos] = await conexao.execute(
            `SELECT id, codigo_pagamento, usuario_id, pedido_id, tipo_servico, valor_total,
                    moeda, estado, provedor_pagamento
             FROM pagamentos
             WHERE id = ?
             FOR UPDATE`,
            [pagamentoId]
        );
        const pagamento = pagamentos[0];
        if (!pagamento || pagamento.estado !== 'pendente') {
            await conexao.rollback();
            return res.status(409).json({
                sucesso: false,
                mensagem: 'Pagamento não encontrado ou já processado.'
            });
        }

        if (pagamento.provedor_pagamento === 'bwego_wallet' && !pagamento.pedido_id) {
            await conexao.execute(
                `INSERT INTO carteiras (usuario_id)
                 VALUES (?)
                 ON DUPLICATE KEY UPDATE usuario_id = VALUES(usuario_id)`,
                [pagamento.usuario_id]
            );
            const [carteiras] = await conexao.execute(
                `SELECT id, saldo, moeda, estado
                 FROM carteiras
                 WHERE usuario_id = ?
                 FOR UPDATE`,
                [pagamento.usuario_id]
            );
            const carteira = carteiras[0];
            if (carteira.estado !== 'ativa' || carteira.moeda !== pagamento.moeda) {
                await conexao.rollback();
                return res.status(409).json({
                    sucesso: false,
                    mensagem: 'A carteira não está disponível para receber esta recarga.'
                });
            }
            const saldoAnterior = valorEmCentimos(carteira.saldo);
            const valor = valorEmCentimos(pagamento.valor_total);
            const saldoPosterior = saldoAnterior + valor;
            await conexao.execute(
                `UPDATE carteiras SET saldo = ? WHERE id = ?`,
                [formatarCentimos(saldoPosterior), carteira.id]
            );
            await conexao.execute(
                `INSERT INTO transacoes_carteira (
                    carteira_id, pagamento_id, tipo, valor,
                    saldo_anterior, saldo_posterior, descricao, referencia
                 ) VALUES (?, ?, 'credito', ?, ?, ?, ?, ?)`,
                [
                    carteira.id,
                    pagamento.id,
                    formatarCentimos(valor),
                    formatarCentimos(saldoAnterior),
                    formatarCentimos(saldoPosterior),
                    'Recarga Bwé Go Wallet autorizada',
                    pagamento.codigo_pagamento
                ]
            );
        } else if (
            pagamento.pedido_id &&
            ['loja', 'farmacia', 'supermercado'].includes(pagamento.tipo_servico)
        ) {
            const [pedidoAtualizado] = await conexao.execute(
                `UPDATE pedidos
                 SET estado = 'confirmado', estado_pagamento = 'pago'
                 WHERE id = ? AND usuario_id = ? AND estado_pagamento = 'pendente'`,
                [pagamento.pedido_id, pagamento.usuario_id]
            );
            if (pedidoAtualizado.affectedRows !== 1) {
                await conexao.rollback();
                return res.status(409).json({
                    sucesso: false,
                    mensagem: 'O pedido já foi processado ou não está disponível.'
                });
            }
        } else {
            await conexao.rollback();
            return res.status(400).json({
                sucesso: false,
                mensagem: 'Este tipo de pagamento não pode ser autorizado nesta sessão.'
            });
        }

        const [pagamentoAtualizado] = await conexao.execute(
            `UPDATE pagamentos
             SET estado = 'pago', data_pagamento = NOW()
             WHERE id = ? AND estado = 'pendente'`,
            [pagamento.id]
        );
        if (pagamentoAtualizado.affectedRows !== 1) {
            throw new Error('O pagamento foi alterado durante a autorização.');
        }
        await conexao.commit();
        return res.status(200).json({
            sucesso: true,
            mensagem: 'Pagamento autorizado com sucesso.'
        });
    } catch (error) {
        if (conexao) await conexao.rollback();
        console.error('Erro ao autorizar pagamento:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível autorizar o pagamento.'
        });
    } finally {
        if (conexao) conexao.release();
    }
};
