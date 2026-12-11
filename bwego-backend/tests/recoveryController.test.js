const test = require('node:test');
const assert = require('node:assert/strict');

const recoveryService = require('../src/services/recoveryService');
const recoveryController = require('../src/controllers/recoveryController');

const originalRequestRecovery = recoveryService.requestRecovery;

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
    recoveryService.requestRecovery = originalRequestRecovery;
});

test('recusa identificadores não registados no pedido de recuperação', async () => {
    recoveryService.requestRecovery = async () => {
        const error = new Error('Número de telefone ou email não cadastrado.');
        error.code = 'IDENTIFIER_NOT_REGISTERED';
        throw error;
    };
    const res = resposta();

    await recoveryController.request(
        { body: { channel: 'email', identifier: 'ausente@example.com' } },
        res
    );

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.sucesso, false);
    assert.match(res.body.mensagem, /não cadastrado/);
});

test('só confirma envio quando o serviço conclui o envio', async () => {
    recoveryService.requestRecovery = async () => {};
    const res = resposta();

    await recoveryController.request(
        { body: { channel: 'phone', identifier: '+244923456789' } },
        res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.sucesso, true);
});
