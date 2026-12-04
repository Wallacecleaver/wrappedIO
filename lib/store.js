// Stockage persistant JSON (écriture atomique). Aucune donnée personnelle : seulement des compteurs anonymes.
const fs = require('fs'), path = require('path');
const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data'), FILE = path.join(DIR, 'db.json');
let db = { settings: { christmas: false }, days: {}, recent: [] };
try { fs.mkdirSync(DIR, { recursive: true }); db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
const save = () => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { console.error('store:', e.message); } };
exports.settings = () => db.settings;
exports.setChristmas = v => { db.settings.christmas = !!v; save(); };
exports.record = (source, items) => {
  const day = new Date().toISOString().slice(0, 10), min = items.reduce((s, i) => s + i.minutes, 0);
  const d = db.days[day] = db.days[day] || { stremio: 0, trakt: 0, min: 0 };
  d[source] = (d[source] || 0) + 1; d.min += min;
  db.recent.unshift({ t: new Date().toISOString(), s: source, n: items.length, h: Math.round(min / 60) });
  db.recent.length = Math.min(db.recent.length, 50); save();
};
exports.stats = () => {
  const days = Object.entries(db.days).sort(), tot = days.reduce((a, [, d]) => ({ w: a.w + d.stremio + d.trakt, s: a.s + d.stremio, t: a.t + d.trakt, h: a.h + d.min / 60 }), { w: 0, s: 0, t: 0, h: 0 });
  return { christmas: db.settings.christmas, total: { wraps: tot.w, stremio: tot.s, trakt: tot.t, hours: Math.round(tot.h) }, days: days.slice(-14).map(([date, d]) => ({ date, wraps: d.stremio + d.trakt })), recent: db.recent.slice(0, 20) };
};
