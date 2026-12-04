// Serveur autonome pour VPS/Docker : sert public/ et monte les routes api/ (compatibles Vercel).
const express = require('express'), path = require('path');
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', Number(process.env.TRUST_PROXY || 1)); // nb de proxys devant l'app (WDook/Caddy, +1 si Cloudflare)
// Anti-abus : évite d'utiliser le serveur pour tester des mots de passe Stremio en boucle
const hits = new Map();
setInterval(() => { const n = Date.now(); for (const [k, h] of hits) if (n > h.r) hits.delete(k); }, 60e3).unref();
const limit = (name, max, win) => (req, res, next) => {
  const k = name + req.ip, n = Date.now(); let h = hits.get(k);
  if (!h || n > h.r) { h = { n: 0, r: n + win }; hits.set(k, h); }
  if (++h.n > max) return res.status(429).json({ error: 'Trop de demandes. Réessaie dans quelques minutes.' });
  next();
};
app.use(express.json({ limit: '10kb' }));
app.use('/api/stremio', limit('s', 8, 15 * 60e3),  require('./api/stremio.js'));
app.use('/api/trakt', limit('t', 30, 15 * 60e3),  require('./api/trakt.js'));
app.use('/api/config', require('./api/config.js'));
app.use('/api/admin', require('./api/admin.js'));
app.get('/admin', (q, r) => r.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.use(express.static(path.join(__dirname, 'public')));
app.listen(process.env.PORT || 3000, () => console.log('wrappedIO prêt sur :' + (process.env.PORT || 3000)));
