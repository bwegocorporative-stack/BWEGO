const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../src/config/db');
const adminPaymentsController = require('../src/controllers/adminPaymentsController');
const deliveryRequestsController = require('../src/controllers/deliveryRequestsController');

const originalExecute = db.execute;

function resposta() {
    return {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

test.after(() => {
    db.execute = originalExecute;
});

test('avança uma solicitação Delivery de preparação para a caminho', async () => {
    let parametrosAtualizacao;
    db.execute = async (sql, parametros) => {
        if (sql.startsWith('SELECT usuario_id')) return [[], []];
        assert.match(sql, /SET estado = \?[\s\S]*estado IN/);
        parametrosAtualizacao = parametros;
        return [{ affectedRows: 1 }, []];
    };

    const res = resposta();
    await deliveryRequestsController.atualizarEstadoAdmin(
        { params: { id: '12' }, body: { estado: 'a_caminho' } },
        res
    );

    assert.deepEqual(parametrosAtualizacao, ['a_caminho', 12, 'em_preparacao']);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.estado, 'a_caminho');
});

test('impede concluir uma solicitação Delivery sem estar a caminho', async () => {
    db.execute = async (sql) => {
        if (sql.startsWith('UPDATE')) return [{ affectedRows: 0 }, []];
        return [[{ id: 12 }], []];
    };

    const res = resposta();
    await deliveryRequestsController.atualizarEstadoAdmin(
        { params: { id: '12' }, body: { estado: 'concluido' } },
        res
    );

    assert.equal(res.statusCode, 409);
});

test('confirma a proposta do cliente para iniciar preparação', async () => {
    let parametrosAtualizacao;
    db.execute = async (sql, parametros) => {
        if (sql.startsWith('SELECT usuario_id')) return [[], []];
        parametrosAtualizacao = parametros;
        return [{ affectedRows: 1 }, []];
    };

    const res = resposta();
    await deliveryRequestsController.atualizarEstadoAdmin(
        { params: { id: '13' }, body: { estado: 'em_preparacao' } },
        res
    );

    assert.deepEqual(parametrosAtualizacao, [
        'em_preparacao',
        13,
        'aguardando_confirmacao'
    ]);
    assert.equal(res.statusCode, 200);
});

test('permite cancelar uma solicitação Delivery ainda activa', async () => {
    let parametrosAtualizacao;
    db.execute = async (sql, parametros) => {
        if (sql.startsWith('SELECT usuario_id')) return [[], []];
        parametrosAtualizacao = parametros;
        return [{ affectedRows: 1 }, []];
    };

    const res = resposta();
    await deliveryRequestsController.atualizarEstadoAdmin(
        { params: { id: '14' }, body: { estado: 'cancelado' } },
        res
    );

    assert.deepEqual(parametrosAtualizacao, [
        'cancelado',
        14,
        'aguardando_aprovacao',
        'aguardando_confirmacao',
        'em_preparacao',
        'a_caminho'
    ]);
    assert.equal(res.statusCode, 200);
});

test('avança compras do mercado de preparação para em entrega', async () => {
    let parametrosAtualizacao;
    db.execute = async (sql, parametros) => {
        if (sql.startsWith('SELECT usuario_id')) return [[], []];
        assert.match(sql, /UPDATE pedidos[\s\S]*SET estado = \?[\s\S]*estado IN/);
        parametrosAtualizacao = parametros;
        return [{ affectedRows: 1 }, []];
    };

    const res = resposta();
    await adminPaymentsController.atualizarEstadoPedido(
        { params: { id: '34' }, body: { estado: 'em_entrega' } },
        res
    );

    assert.deepEqual(parametrosAtualizacao, [
        'em_entrega',
        34,
        'preparando',
        'em_preparacao',
        'pronto',
        'aguardando_motorista'
    ]);
    assert.equal(res.statusCode, 200);
});

test('confirma pedido pago antes de o aprovar para preparação', async () => {
    let sqlAtualizacao;
    let parametrosAtualizacao;
    db.execute = async (sql, parametros) => {
        if (sql.startsWith('SELECT usuario_id')) return [[], []];
        sqlAtualizacao = sql;
        parametrosAtualizacao = parametros;
        return [{ affectedRows: 1 }, []];
    };

    const res = resposta();
    await adminPaymentsController.atualizarEstadoPedido(
        { params: { id: '35' }, body: { estado: 'confirmado' } },
        res
    );

    assert.match(sqlAtualizacao, /estado_pagamento = 'pago'/);
    assert.deepEqual(parametrosAtualizacao, ['confirmado', 35, 'pendente']);
    assert.equal(res.statusCode, 200);
});

test('permite cancelar um pedido que ainda está em preparação', async () => {
    let parametrosAtualizacao;
    db.execute = async (sql, parametros) => {
        if (sql.startsWith('SELECT usuario_id')) return [[], []];
        parametrosAtualizacao = parametros;
        return [{ affectedRows: 1 }, []];
    };

    const res = resposta();
    await adminPaymentsController.atualizarEstadoPedido(
        { params: { id: '36' }, body: { estado: 'cancelado' } },
        res
    );

    assert.deepEqual(parametrosAtualizacao, [
        'cancelado',
        36,
        'pendente',
        'confirmado',
        'preparando',
        'em_preparacao',
        'pronto',
        'aguardando_motorista',
        'em_entrega'
    ]);
    assert.equal(res.statusCode, 200);
});
