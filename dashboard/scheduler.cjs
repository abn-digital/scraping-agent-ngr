// ──────────────────────────────────────────────
// Los pedidos de Cloud Scheduler traen un token OIDC firmado por Google. El
// servicio es público (el dashboard se usa desde el navegador), así que Cloud
// Run no lo verifica: lo hace este módulo, igual que schedulerAuth.mjs en
// market-share-ngr.
// ──────────────────────────────────────────────
'use strict';

const { OAuth2Client } = require('google-auth-library');

const AUDIENCIA = process.env.SCHEDULER_AUDIENCE || 'scraping-agent-ngr-jobs';
const CUENTA = process.env.SCHEDULER_SA_EMAIL || 'ngr-ugc-sa@hike-agentic-playground.iam.gserviceaccount.com';

const cliente = new OAuth2Client();
const verificarConGoogle = (opciones) => cliente.verifyIdToken(opciones);

/** 0 si el header trae un token de Google para AUDIENCIA y de CUENTA, 401 si no trae token, 403 si es otro. */
async function estadoDelToken(header, { verificar = verificarConGoogle } = {}) {
    const token = /^Bearer (\S+)$/.exec(header || '');
    if (!token) return 401;
    try {
        const datos = (await verificar({ idToken: token[1], audience: AUDIENCIA })).getPayload();
        return datos?.email === CUENTA && datos?.email_verified === true ? 0 : 403;
    } catch {
        return 403;
    }
}

/** Middleware de las rutas que solo llama Cloud Scheduler. */
async function requiereScheduler(req, res, next) {
    const estado = await estadoDelToken(req.get('authorization'));
    if (estado) return res.status(estado).json({ error: 'unauthorized' });
    return next();
}

module.exports = { AUDIENCIA, CUENTA, estadoDelToken, requiereScheduler };
