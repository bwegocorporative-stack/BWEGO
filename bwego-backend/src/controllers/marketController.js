const db = require('../config/db');
const {
    criarNotificacao,
    emitirNotificacao
} = require('../services/notificacoesService');
const {
    gerarReferenciaPagamento,
    gerarReferenciaPedido
} = require('../utils/gerarReferencia');

const METODOS_PAGAMENTO = new Set(['carteira', 'multicaixa_express']);

function valorEmCentimos(valor) {
    const partes = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(valor));
    if (!partes) {
        throw new Error('O preço de um produto é inválido.');
    }
    return BigInt(partes[1]) * 100n + BigInt((partes[2] || '').padEnd(2, '0'));
}

function formatarCentimos(valor) {
    return `${valor / 100n}.${String(valor % 100n).padStart(2, '0')}`;
}

exports.criarPedido = async (req, res) => {
    const usuarioId = Number(req.user?.id);
    const parceiroId = Number(req.body?.parceiro_id);
    const enderecoEntrega = String(req.body?.endereco_entrega || '').trim();
    const metodo = req.body?.metodo_pagamento;
    const itens = req.body?.itens;

    if (!Number.isSafeInteger(usuarioId) || usuarioId < 1) {
        return res.status(401).json({
            sucesso: false,
            mensagem: 'Utilizador não autenticado.'
        });
    }
    if (!Number.isSafeInteger(parceiroId) || parceiroId < 1) {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'Seleciona uma empresa válida.'
        });
    }
    if (!enderecoEntrega || enderecoEntrega.length > 500) {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'Indica um endereço de entrega válido.'
        });
    }
    if (!METODOS_PAGAMENTO.has(metodo)) {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'Seleciona Bwé Wallet ou Multicaixa Express.'
        });
    }
    if (!Array.isArray(itens) || itens.length === 0 || itens.length > 100) {
        return res.status(400).json({
            sucesso: false,
            mensagem: 'Adiciona pelo menos um produto ao carrinho.'
        });
    }

    let conexao;
    try {
        conexao = await db.getConnection();
        await conexao.beginTransaction();

        const [parceiros] = await conexao.execute(
            `SELECT id, tipo_empresa
             FROM parceiros
             WHERE id = ? AND estado_aprovacao = 'aprovado'
             FOR UPDATE`,
            [parceiroId]
        );
        if (!parceiros.length) {
            await conexao.rollback();
            return res.status(404).json({
                sucesso: false,
                mensagem: 'A empresa não está disponível.'
            });
        }

        const itensPedido = [];
        let subtotalCentimos = 0n;
        for (const item of itens) {
            const produtoId = Number(item?.produto_id);
            const quantidade = Number(item?.quantidade);
            if (
                !Number.isSafeInteger(produtoId) ||
                produtoId < 1 ||
                !Number.isSafeInteger(quantidade) ||
                quantidade < 1 ||
                quantidade > 999
            ) {
                await conexao.rollback();
                return res.status(400).json({
                    sucesso: false,
                    mensagem: 'Um dos produtos ou quantidades do carrinho é inválido.'
                });
            }

            const [produtos] = await conexao.execute(
                `SELECT id, parceiro_id, nome, descricao, preco,
                        preco_promocional, estado, imagem_principal
                 FROM produtos
                 WHERE id = ? AND parceiro_id = ? AND estado = 'ativo'
                 FOR UPDATE`,
                [produtoId, parceiroId]
            );
            if (!produtos.length) {
                await conexao.rollback();
                return res.status(400).json({
                    sucesso: false,
                    mensagem: 'Um produto do carrinho deixou de estar disponível.'
                });
            }

            const produto = produtos[0];
            const precoCentimos = valorEmCentimos(
                produto.preco_promocional || produto.preco
            );
            const totalItemCentimos = precoCentimos * BigInt(quantidade);
            subtotalCentimos += totalItemCentimos;
            itensPedido.push({
                produto_id: produto.id,
                nome: produto.nome,
                descricao: produto.descricao,
                imagem_url: produto.imagem_principal,
                quantidade,
                preco_unitario: formatarCentimos(precoCentimos),
                subtotal: formatarCentimos(totalItemCentimos)
            });
        }

        const subtotal = formatarCentimos(subtotalCentimos);
        const codigoPedido = gerarReferenciaPedido();
        const codigoPagamento = gerarReferenciaPagamento();
        const estadoPagamento = metodo === 'carteira' ? 'pago' : 'pendente';
        const estadoPedido = metodo === 'carteira' ? 'confirmado' : 'pendente';
        const tipoEmpresa = [
            'supermercado',
            'farmacia',
            'restaurante',
            'loja'
        ].includes(parceiros[0].tipo_empresa)
            ? parceiros[0].tipo_empresa
            : 'outro';
        const tipoServico = ['supermercado', 'farmacia'].includes(tipoEmpresa)
            ? tipoEmpresa
            : 'loja';

        const [pedido] = await conexao.execute(
            `INSERT INTO pedidos (
                codigo_pedido, usuario_id, parceiro_id, tipo, estado,
                endereco_entrega, subtotal, valor_total, metodo_pagamento,
                estado_pagamento
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                codigoPedido,
                usuarioId,
                parceiroId,
                tipoEmpresa,
                estadoPedido,
                enderecoEntrega,
                subtotal,
                subtotal,
                metodo,
                estadoPagamento
            ]
        );

        for (const item of itensPedido) {
            await conexao.execute(
                `INSERT INTO itens_pedidos (
                    pedido_id, produto_id, nome_produto, descricao_produto,
                    quantidade, preco_unitario, subtotal
                 ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    pedido.insertId,
                    item.produto_id,
                    item.nome,
                    item.descricao,
                    item.quantidade,
                    item.preco_unitario,
                    item.subtotal
                ]
            );
        }

        let referencia = codigoPagamento;
        let pagamentoId;
        let notificacaoCarteira;
        if (metodo === 'carteira') {
            await conexao.execute(
                `INSERT INTO carteiras (usuario_id)
                 VALUES (?)
                 ON DUPLICATE KEY UPDATE usuario_id = VALUES(usuario_id)`,
                [usuarioId]
            );
            const [carteiras] = await conexao.execute(
                `SELECT id, saldo, moeda, estado
                 FROM carteiras
                 WHERE usuario_id = ?
                 FOR UPDATE`,
                [usuarioId]
            );
            const carteira = carteiras[0];
            const saldoAnteriorCentimos = valorEmCentimos(carteira.saldo);
            if (carteira.estado !== 'ativa' || saldoAnteriorCentimos < subtotalCentimos) {
                await conexao.rollback();
                return res.status(400).json({
                    sucesso: false,
                    mensagem: carteira.estado !== 'ativa'
                        ? 'A Bwé Go Wallet não está disponível.'
                        : 'O saldo da Bwé Go Wallet é insuficiente.'
                });
            }

            const [pagamento] = await conexao.execute(
                `INSERT INTO pagamentos (
                    codigo_pagamento, usuario_id, pedido_id, tipo_servico,
                    valor, valor_total, moeda, metodo_pagamento, estado,
                    referencia_transacao, provedor_pagamento, descricao,
                    data_pagamento
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, 'carteira', 'pago', ?, 'bwego_wallet', ?, NOW())`,
                [
                    codigoPagamento,
                    usuarioId,
                    pedido.insertId,
                    tipoServico,
                    subtotal,
                    subtotal,
                    carteira.moeda,
                    codigoPagamento,
                    `Compra ${codigoPedido}`
                ]
            );
            pagamentoId = pagamento.insertId;
            const saldoPosteriorCentimos = saldoAnteriorCentimos - subtotalCentimos;
            await conexao.execute(
                `UPDATE carteiras SET saldo = ? WHERE id = ?`,
                [formatarCentimos(saldoPosteriorCentimos), carteira.id]
            );
            await conexao.execute(
                `INSERT INTO transacoes_carteira (
                    carteira_id, pagamento_id, tipo, valor,
                    saldo_anterior, saldo_posterior, descricao, referencia
                 ) VALUES (?, ?, 'debito', ?, ?, ?, ?, ?)`,
                [
                    carteira.id,
                    pagamentoId,
                    subtotal,
                    formatarCentimos(saldoAnteriorCentimos),
                    formatarCentimos(saldoPosteriorCentimos),
                    `Compra Bwé Market ${codigoPedido}`,
                    codigoPagamento
                ]
            );
            notificacaoCarteira = await criarNotificacao(conexao, {
                usuarioId,
                titulo: 'Carteira actualizada',
                mensagem: `Foi debitado ${subtotal} ${carteira.moeda} da tua carteira pela compra ${codigoPedido}.`,
                tipo: 'pagamento',
                referenciaId: pedido.insertId
            });
        } else {
            referencia = null;
            const [pagamento] = await conexao.execute(
                `INSERT INTO pagamentos (
                    codigo_pagamento, usuario_id, pedido_id, tipo_servico,
                    valor, valor_total, moeda, metodo_pagamento, estado,
                    referencia_transacao, descricao
                 ) VALUES (?, ?, ?, ?, ?, ?, 'AOA', 'multicaixa_express', 'pendente', NULL, ?)`,
                [
                    codigoPagamento,
                    usuarioId,
                    pedido.insertId,
                    tipoServico,
                    subtotal,
                    subtotal,
                    `Compra ${codigoPedido}`
                ]
            );
            pagamentoId = pagamento.insertId;
        }

        await conexao.commit();
        if (notificacaoCarteira) {
            emitirNotificacao(req.app.get('io'), usuarioId, notificacaoCarteira);
        }
        return res.status(201).json({
            sucesso: true,
            mensagem: metodo === 'carteira'
                ? 'Compra paga com Bwé Go Wallet.'
                : 'Pedido criado. O pagamento Multicaixa Express aguarda confirmação.',
            pedido: {
                id: pedido.insertId,
                codigo_pedido: codigoPedido,
                parceiro_id: parceiroId,
                subtotal,
                valor_total: subtotal,
                metodo_pagamento: metodo,
                estado_pagamento: estadoPagamento,
                pagamento_id: pagamentoId,
                referencia,
                itens: itensPedido
            }
        });
    } catch (error) {
        if (conexao) await conexao.rollback();
        console.error('Erro ao criar pedido do Bwé Market:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível finalizar a compra.'
        });
    } finally {
        if (conexao) conexao.release();
    }
};

exports.listarPedidos = async (req, res) => {
    try {
        const [pedidos] = await db.execute(
            `SELECT
                p.id, p.codigo_pedido, p.tipo, p.estado, p.estado_pagamento,
                p.subtotal, p.valor_total, p.metodo_pagamento,
                p.endereco_entrega, p.created_at,
                pa.id AS parceiro_id, pa.nome_comercial AS parceiro_nome,
                pa.logotipo AS parceiro_logo,
                pg.id AS pagamento_id, pg.referencia_transacao AS referencia
             FROM pedidos p
             LEFT JOIN parceiros pa ON pa.id = p.parceiro_id
             LEFT JOIN pagamentos pg ON pg.pedido_id = p.id
             WHERE p.usuario_id = ?
               AND pg.tipo_servico IN ('loja', 'farmacia', 'supermercado')
             ORDER BY p.created_at DESC
             LIMIT 100`,
            [req.user.id]
        );

        for (const pedido of pedidos) {
            const [itens] = await db.execute(
                `SELECT
                    ip.produto_id, ip.nome_produto AS nome,
                    ip.quantidade, ip.preco_unitario, ip.subtotal,
                    pr.imagem_principal AS imagem_url
                 FROM itens_pedidos ip
                 LEFT JOIN produtos pr ON pr.id = ip.produto_id
                 WHERE ip.pedido_id = ?
                 ORDER BY ip.id`,
                [pedido.id]
            );
            pedido.itens = itens;
        }

        return res.status(200).json({ sucesso: true, pedidos });
    } catch (error) {
        console.error('Erro ao listar compras do Bwé Market:', error);
        return res.status(500).json({
            sucesso: false,
            mensagem: 'Não foi possível carregar o histórico de compras.'
        });
    }
};
