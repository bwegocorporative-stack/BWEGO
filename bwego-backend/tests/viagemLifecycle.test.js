const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../src/config/db');
const viagemController = require('../src/controllers/viagemController');

const originalGetConnection = db.getConnection;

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

function ligarViagem(viagem) {
    const atualizacoes = [];
    let revertida = false;
    db.getConnection = async () => ({
        beginTransaction: async () => {},
        execute: async (sql, parametros) => {
            if (sql.includes('FOR UPDATE')) return [[viagem], []];
            atualizacoes.push({ sql, parametros });
            return [{ affectedRows: 1 }, []];
        },
        commit: async () => {},
        rollback: async () => {
            revertida = true;
        },
        release: () => {}
    });

    return {
        atualizacoes,
        foiRevertida: () => revertida
    };
}

test.after(() => {
    db.getConnection = originalGetConnection;
});

test('permite ao passageiro concluir uma viagem em andamento', async () => {
    const estado = ligarViagem({
        id: 21,
        usuario_id: 7,
        motorista_usuario_id: 9,
        motorista_id: 4,
        estado: 'em_andamento',
        preco_estimado: 2500
    });
    const res = resposta();

    await viagemController.atualizarEstado(
        {
            params: { id: '21' },
            body: { estado: 'concluida' },
            user: { id: 7, tipo: 'cliente' }
        },
        res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.estado, 'concluida');
    assert.match(estado.atualizacoes[0].sql, /data_conclusao = NOW\(\)/);
    assert.equal(estado.atualizacoes.length, 2);
});

test('não permite ao passageiro alterar outros estados da viagem', async () => {
    const estado = ligarViagem({
        id: 22,
        usuario_id: 7,
        motorista_usuario_id: 9,
        motorista_id: 4,
        estado: 'em_andamento'
    });
    const res = resposta();

    await viagemController.atualizarEstado(
        {
            params: { id: '22' },
            body: { estado: 'motorista_chegou' },
            user: { id: 7, tipo: 'cliente' }
        },
        res
    );

    assert.equal(res.statusCode, 403);
    assert.equal(estado.atualizacoes.length, 0);
    assert.equal(estado.foiRevertida(), true);
});

for (const participante of [
    { nome: 'passageiro', usuarioId: 7, canceladoPor: 'passageiro' },
    { nome: 'motorista', usuarioId: 9, canceladoPor: 'motorista' }
]) {
    test(`permite ao ${participante.nome} cancelar uma viagem em andamento`, async () => {
        const estado = ligarViagem({
            id: 23,
            usuario_id: 7,
            motorista_usuario_id: 9,
            motorista_id: 4,
            estado: 'em_andamento'
        });
        const res = resposta();

        await viagemController.cancelar(
            {
                params: { id: '23' },
                body: { motivo_cancelamento: 'Interrupção da corrida.' },
                user: { id: participante.usuarioId, tipo: 'cliente' }
            },
            res
        );

        assert.equal(res.statusCode, 200);
        assert.equal(res.body.cancelado_por, participante.canceladoPor);
        assert.equal(estado.atualizacoes[0].parametros[1], participante.canceladoPor);
    });
}
