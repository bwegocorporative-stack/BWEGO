const test = require('node:test');
const assert = require('node:assert/strict');

const viagemController = require('../src/controllers/viagemController');

const originalFetch = global.fetch;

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
