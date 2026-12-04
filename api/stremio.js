// POST { email, password } -> bibliothèque Stremio normalisée. Identifiants jamais stockés ni loggés.
const store = require('../lib/store');
const API = 'https://api.strem.io/api/';
const call = async (m, body) => {
  const r = await fetch(API + m, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
};
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement' });
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis.' });
  try {
    const login = await call('login', { type: 'Login', email, password, facebook: false });
    const authKey = login?.result?.authKey;
    if (!authKey) return res.status(401).json({ error: 'Connexion Stremio refusée. Vérifie tes identifiants.' });
    const lib = await call('datastoreGet', { authKey, collection: 'libraryItem', ids: [], all: true });
    const year = 2026, items = [];
    for (const it of lib?.result || []) {
      const s = it.state || {}, last = s.lastWatched && new Date(s.lastWatched);
      if (!last || last.getFullYear() !== year || !s.timeWatched) continue;
      items.push({ id: it._id, name: it.name, type: it.type === 'movie' ? 'movie' : 'show', poster: it.poster,
        minutes: Math.round(s.timeWatched / 60000), watches: s.timesWatched || 1, months: { [last.getMonth()]: Math.round(s.timeWatched / 60000) } });
    }
    try { store.record('stremio', items); } catch {}
    res.json({ source: 'stremio', approx: true, items });
  } catch (e) { res.status(502).json({ error: 'Stremio injoignable pour le moment.' }); }
};
