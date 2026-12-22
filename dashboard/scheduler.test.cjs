'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { AUDIENCIA, CUENTA, estadoDelToken } = require('./scheduler.cjs');

const google = (datos) => async ({ idToken, audience }) => {
    assert.equal(idToken, 'token');
    assert.equal(audience, AUDIENCIA);
    return { getPayload: () => datos };
};

test('deja pasar el token de la cuenta del job', async () => {
    assert.equal(await estadoDelToken('Bearer token', { verificar: google({ email: CUENTA, email_verified: true }) }), 0);
});

test('401 sin token', async () => {
    for (const header of [undefined, '', 'Basic abc', 'Bearer ']) assert.equal(await estadoDelToken(header), 401);
});

test('403 con un token de otra cuenta, sin email verificado o que Google rechaza', async () => {
    for (const datos of [{ email: 'otra@x.com', email_verified: true }, { email: CUENTA, email_verified: false }, undefined]) {
        assert.equal(await estadoDelToken('Bearer token', { verificar: google(datos) }), 403);
    }
    const rechaza = async () => { throw new Error('Wrong recipient'); };
    assert.equal(await estadoDelToken('Bearer token', { verificar: rechaza }), 403);
});
