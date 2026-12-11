const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../src/config/db');
const viagemController = require('../src/controllers/viagemController');

const originalFetch = global.fetch;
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
    global.fetch = originalFetch;
    db.execute = originalExecute;
});

test('mapeia localidade e município a partir do endereço do geocodificador', async () => {
    global.fetch = async () => ({
        ok: true,
        json: async () => ({
            name: 'Luanda',
            address: {
                suburb: 'Maianga',
                city: 'Luanda',
                state: 'Luanda',
                country: 'Angola'
            }
        })
    });

    const res = resposta();
    await viagemController.geocodificarLocalizacao(
        {
            query: {
                latitude: '-8.8383',
                longitude: '13.2344'
            }
        },
        res
    );

    assert.equal(res.statusCode, 200);
    assert.deepEqual(
        {
            localidade: res.body.localizacao.localidade,
            municipio: res.body.localizacao.municipio,
            provincia: res.body.localizacao.provincia,
            pais: res.body.localizacao.pais
        },
        {
            localidade: 'Maianga',
            municipio: 'Luanda',
            provincia: 'Luanda',
            pais: 'Angola'
        }
    );
});

test('inclui a localização atual do motorista na resposta das viagens', async () => {
    let consulta;
    db.execute = async (sql) => {
        consulta = sql;
        return [[{
            id: 32,
            motorista_latitude: '-8.8386',
            motorista_longitude: '13.2325'
        }], []];
    };

    const res = resposta();
    await viagemController.listar(
        {
            user: { id: 7 },
            query: { limite: '50' }
        },
        res
    );

    assert.match(consulta, /v\.estado = 'em_andamento'[\s\S]*m\.latitude[\s\S]*AS motorista_latitude/);
    assert.match(consulta, /v\.estado = 'em_andamento'[\s\S]*m\.longitude[\s\S]*AS motorista_longitude/);
    assert.equal(res.body.viagens[0].motorista_latitude, '-8.8386');
    assert.equal(res.body.viagens[0].motorista_longitude, '13.2325');
});
