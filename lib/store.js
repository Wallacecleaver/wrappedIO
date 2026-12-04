// Stockage persistant JSON (écriture atomique). Aucune donnée personnelle : seulement des compteurs anonymes.
const fs = require('fs'), path = require('path');
const DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data'), FILE = path.join(DIR, 'db.json');
let db = { settings: { christmas: false }, days: {}, recent: [] };
try { fs.mkdirSync(DIR, { recursive: true }); db = { ...db, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
const save = () => { try { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { console.error('store:', e.message); } };
exports.settings = () => db.settings;
exports.setChristmas = v => { db.settings.christmas = !!v; save(); };
function stremioDay(day) {
  const { stremio: wraps = 0, min = 0, stremioMinutes, stremioTimedWraps = 0, ...otherSources } = day;
  if (typeof stremioMinutes === 'number') {
    return { wraps, minutes: stremioMinutes, timedWraps: stremioTimedWraps };
  }
  // Les anciens totaux en minutes pouvaient inclure plusieurs sources.
  const hasOtherSource = Object.values(otherSources).some(count => count > 0);
  return { wraps, minutes: hasOtherSource ? 0 : min, timedWraps: hasOtherSource ? 0 : wraps };
}

exports.record = items => {
  const now = new Date().toISOString();
  const date = now.slice(0, 10);
  const entry = db.days[date] ??= {};
  const previous = stremioDay(entry);
  const minutes = items.reduce((total, item) => total + item.minutes, 0);
  entry.stremio = previous.wraps + 1;
  entry.stremioMinutes = previous.minutes + minutes;
  entry.stremioTimedWraps = previous.timedWraps + 1;
  db.recent.unshift({ t: now, s: 'stremio', n: items.length, h: Math.round(minutes / 60) });
  db.recent.length = Math.min(db.recent.length, 50);
  save();
};

exports.stats = () => {
  const days = Object.entries(db.days)
    .map(([date, data]) => ({ date, ...stremioDay(data) }))
    .filter(day => day.wraps > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const total = days.reduce((sum, day) => ({
    wraps: sum.wraps + day.wraps,
    minutes: sum.minutes + day.minutes,
    timedWraps: sum.timedWraps + day.timedWraps,
  }), { wraps: 0, minutes: 0, timedWraps: 0 });

  return {
    christmas: db.settings.christmas,
    total: {
      wraps: total.wraps,
      hours: Math.round(total.minutes / 60),
      averageHours: total.timedWraps ? Math.round(total.minutes / (60 * total.timedWraps)) : 0,
    },
    days: days.slice(-14).map(({ date, wraps }) => ({ date, wraps })),
    recent: db.recent.filter(entry => entry.s === 'stremio').slice(0, 20),
  };
};
