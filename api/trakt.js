// GET ?user=pseudo -> historique Trakt 2026 normalisé (profil Trakt public requis). Var d'env : TRAKT_CLIENT_ID
const store = require('../lib/store');
module.exports = async (req, res) => {
  const user = String(req.query.user || '').trim();
  if (!user) return res.status(400).json({ error: 'Pseudo Trakt requis.' });
  if (!process.env.TRAKT_CLIENT_ID) return res.status(500).json({ error: 'TRAKT_CLIENT_ID manquant côté serveur.' });
  const map = new Map();
  try {
    for (let page = 1; page <= 10; page++) {
      const u = `https://api.trakt.tv/users/${encodeURIComponent(user)}/history?extended=full&limit=1000&page=${page}&start_at=2026-01-01T00:00:00.000Z&end_at=2026-12-31T23:59:59.000Z`;
      const r = await fetch(u, { headers: { 'trakt-api-version': '2', 'trakt-api-key': process.env.TRAKT_CLIENT_ID } });
      if (r.status === 404 || r.status === 401 || r.status === 403) return res.status(404).json({ error: 'Profil introuvable ou privé. Passe-le en public dans Trakt.' });
      if (!r.ok) throw new Error(r.status);
      const rows = await r.json();
      for (const h of rows) {
        const m = h.type === 'movie' ? h.movie : h.show, rt = (h.type === 'movie' ? h.movie.runtime : h.episode?.runtime) || 0;
        const k = h.type + m.ids.trakt;
        const o = map.get(k) || { id: m.ids.imdb, name: m.title, type: h.type === 'movie' ? 'movie' : 'show', minutes: 0, watches: 0, genres: m.genres || [], months: {} };
        const mo = new Date(h.watched_at).getMonth();
        o.minutes += rt; o.watches++; o.months[mo] = (o.months[mo] || 0) + rt; map.set(k, o);
      }
      if (rows.length < 1000) break;
    }
    res.setHeader('cache-control', 's-maxage=300');
    try { store.record('trakt', [...map.values()]); } catch {}
    res.json({ source: 'trakt', approx: false, items: [...map.values()] });
  } catch (e) { res.status(502).json({ error: 'Trakt injoignable pour le moment.' }); }
};
