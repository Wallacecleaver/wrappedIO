// GET -> stats ; POST { christmas: bool } -> bascule le mode Noël. Header x-admin-token = ADMIN_PASSWORD.
const crypto = require('crypto'), store = require('../lib/store');
let fails = 0, resetAt = 0;
module.exports = (req, res) => {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return res.status(503).json({ error: 'ADMIN_PASSWORD non défini sur le serveur.' });
  if (Date.now() > resetAt) { fails = 0; resetAt = Date.now() + 15 * 60e3; }
  if (fails >= 10) return res.status(429).json({ error: 'Trop d’essais. Réessaie dans quelques minutes.' });
  const a = Buffer.from(String(req.headers['x-admin-token'] || '')), b = Buffer.from(pw);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) { fails++; return res.status(401).json({ error: 'Mot de passe incorrect.' }); }
  if (req.method === 'POST') store.setChristmas(req.body && req.body.christmas);
  res.setHeader('cache-control', 'no-store'); res.json(store.stats());
};
