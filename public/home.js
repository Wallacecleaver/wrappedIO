'use strict';

const $ = selector => document.querySelector(selector);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const intro = $('#intro');
const skip = $('#skip');
const landing = $('#land');
const story = $('#story');
const introKey = 'wrappedio.intro.2026';
let introTimer;
let introExitTimer;
let introReturnFocus;

function introSeen() {
  try { return sessionStorage.getItem(introKey) === '1'; }
  catch { return false; }
}

function playIntro() {
  if (!intro.hidden || !story.hidden) return;
  introReturnFocus = document.activeElement;
  landing.inert = true;
  document.body.classList.add('intro-open');
  intro.hidden = false;
  skip.focus({ preventScroll: true });
  try { sessionStorage.setItem(introKey, '1'); } catch {}
  introTimer = setTimeout(closeIntro, 2400);
}

function closeIntro() {
  if (intro.hidden || introExitTimer) return;
  clearTimeout(introTimer);
  const finish = () => {
    intro.hidden = true;
    intro.classList.remove('leaving');
    introExitTimer = undefined;
    landing.inert = false;
    document.body.classList.remove('intro-open');
    if (introReturnFocus !== document.body) introReturnFocus.focus({ preventScroll: true });
  };
  if (reducedMotion.matches) {
    finish();
  } else {
    intro.classList.add('leaving');
    introExitTimer = setTimeout(finish, 340);
  }
}

function playFirstIntro() {
  if (document.visibilityState === 'hidden') return;
  document.removeEventListener('visibilitychange', playFirstIntro);
  if (!location.hash && !reducedMotion.matches && !introSeen()) playIntro();
}

$('#replay').addEventListener('click', playIntro);
skip.addEventListener('click', closeIntro);
intro.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeIntro();
  if (event.key === 'Tab') {
    event.preventDefault();
    skip.focus();
  }
});
document.addEventListener('visibilitychange', playFirstIntro);
playFirstIntro();

const notes = {
  stremio: 'Tes identifiants servent à lire ta bibliothèque. Ils ne sont jamais enregistrés.',
  nuvio: 'Active la synchronisation Trakt dans Nuvio, rends ton profil Trakt public, puis entre ton pseudo.',
  trakt: 'Ton profil Trakt doit être public. Seul ton pseudo est utilisé.',
};
const form = $('#f');
const sources = [...document.querySelectorAll('.tabs button')];
const submit = $('#btn');
let source = 'stremio';

function selectSource(nextSource) {
  source = nextSource;
  const useStremio = source === 'stremio';
  for (const button of sources) {
    button.setAttribute('aria-pressed', String(button.dataset.s === source));
  }
  $('#fs').hidden = !useStremio;
  $('#ft').hidden = useStremio;
  $('#em').disabled = !useStremio;
  $('#pw').disabled = !useStremio;
  $('#tu').disabled = useStremio;
  $('#note').textContent = notes[source];
  $('#err').textContent = '';
}

for (const button of sources) {
  button.addEventListener('click', () => selectSource(button.dataset.s));
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  $('#err').textContent = '';
  submit.disabled = true;
  submit.textContent = 'Chargement…';
  form.setAttribute('aria-busy', 'true');
  for (const button of sources) button.disabled = true;

  try {
    const response = source === 'stremio'
      ? await fetch('/api/stremio', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email: $('#em').value, password: $('#pw').value }),
        })
      : await fetch('/api/trakt?user=' + encodeURIComponent($('#tu').value.trim()));
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !Array.isArray(data.items)) {
      throw new Error(data.error || 'Une erreur est survenue. Réessaie.');
    }
    if (!data.items.length) throw new Error('Aucun visionnage trouvé en 2026 sur ce compte.');
    $('#pw').value = '';
    await buildStory(data);
  } catch (error) {
    $('#err').textContent = error instanceof TypeError ? 'Impossible de charger ton récap. Réessaie.' : error.message;
  } finally {
    submit.disabled = false;
    submit.textContent = 'Voir mon récap';
    form.removeAttribute('aria-busy');
    for (const button of sources) button.disabled = false;
  }
});

const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const palette = [
  ['#ffb28d', '#22231d'], ['#284840', '#f9f0e5'], ['#c6dfbd', '#22231d'],
  ['#8c4c47', '#fff4e8'], ['#eee1ce', '#22231d'], ['#111717', '#ffb28d'],
];
const christmasPalette = [
  ['#773a38', '#fff4e8'], ['#24483a', '#f1f8e9'], ['#152c22', '#ffcf91'],
  ['#fff0d9', '#743b39'], ['#ffcf91', '#211e16'], ['#213c2e', '#e3ead3'],
];
const escapeHtml = value => String(value).replace(/[&<>"]/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
})[char]);
const hours = minutes => Math.round(minutes / 60);
let christmas = false;
let slides = [];
let currentSlide = 0;
let storyTimer;

async function loadGenres(items) {
  await Promise.all(items.filter(item => !item.genres && /^tt\d+$/.test(item.id || '')).slice(0, 15).map(async item => {
    try {
      const type = item.type === 'movie' ? 'movie' : 'series';
      const response = await fetch(`https://v3-cinemeta.strem.io/meta/${type}/${item.id}.json`);
      const { meta } = await response.json();
      item.genres = meta?.genres || [];
      item.poster ||= meta?.poster;
    } catch {}
  }));
}

function rank(rows) {
  return `<ol class="rank">${rows.map(([name, minutes]) => `<li>${escapeHtml(name)}<span>${hours(minutes)} h</span></li>`).join('')}</ol>`;
}

async function buildStory({ items, approx }) {
  items.sort((a, b) => b.minutes - a.minutes);
  const total = items.reduce((sum, item) => sum + item.minutes, 0);
  await loadGenres(items.slice(0, 15));

  const genreTimes = new Map();
  const monthTimes = Array(12).fill(0);
  for (const item of items) {
    for (const genre of item.genres || []) {
      genreTimes.set(genre, (genreTimes.get(genre) || 0) + item.minutes);
    }
    for (const [month, minutes] of Object.entries(item.months)) monthTimes[month] += minutes;
  }
  const topGenres = [...genreTimes].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const bestMonth = monthTimes.indexOf(Math.max(...monthTimes));
  const movies = items.filter(item => item.type === 'movie');
  const movieMinutes = movies.reduce((sum, item) => sum + item.minutes, 0);
  const moviePercent = Math.round(movieMinutes / total * 100) || 0;
  const seriesCount = items.length - movies.length;
  const top = items[0];
  const poster = /^https?:\/\//i.test(top.poster || '') ? `<img class="poster" src="${escapeHtml(top.poster)}" alt="">` : '';
  const count = (value, label) => `${value} ${label}${value > 1 ? 's' : ''}`;
  const totalHours = hours(total);

  slides = [
    christmas ? '<h1>2026, sous le sapin.</h1><h2>On déballe ?</h2>' : '<h1>Ton récap 2026.</h1><h2>On lance la séance ?</h2>',
    `<h2>Tu as passé</h2><div class="big" data-count="${totalHours}">${totalHours}</div><h2>heures devant l’écran.</h2><p class="sub">Soit ${(total / 1440).toFixed(1).replace('.', ',')} jours complets.</p>`,
    `<h2>Ton titre de l’année</h2>${poster}<h1 style="font-size:clamp(2.4rem,10vw,4.5rem);margin-top:.65rem">${escapeHtml(top.name)}</h1><h2>${hours(top.minutes)} h${top.watches > 1 ? ` · vu ${top.watches} fois` : ''}</h2>`,
    `<h2>Ton top 5</h2>${rank(items.slice(0, 5).map(item => [item.name, item.minutes]))}`,
    topGenres.length ? `<h2>Tes genres du moment</h2>${rank(topGenres)}` : null,
    `<h2>Films ou séries ?</h2><div class="split"><div style="flex:${movieMinutes || 1};background:var(--sfg);color:var(--sbg)">${moviePercent} %</div><div style="flex:${total - movieMinutes || 1};background:#0004">${100 - moviePercent} %</div></div><h2>${count(movies.length, 'film')}, ${count(seriesCount, 'série')}.</h2>`,
    monthTimes[bestMonth] ? `<h2>Ton mois le plus actif</h2><div class="big" style="font-size:clamp(3.2rem,14vw,7.5rem)">${months[bestMonth]}</div><h2>${hours(monthTimes[bestMonth])} h rien que là.</h2>` : null,
    `<h1>${christmas ? 'Joyeuses fêtes.' : 'À l’année prochaine.'}</h1><p class="sub">${totalHours} h, ${count(items.length, 'titre')}.${approx ? ' Les chiffres Stremio sont approximatifs car le service ne conserve que le cumul par titre.' : ''}</p><div class="end"><button type="button" id="share" data-hours="${totalHours}">Partager</button><button type="button" id="story-end">Fermer</button></div>`,
  ].filter(Boolean);

  document.body.classList.add('inStory');
  landing.hidden = true;
  story.hidden = false;
  $('#bars').innerHTML = slides.map(() => '<i><b></b></i>').join('');
  currentSlide = 0;
  showSlide();
  $('#close').focus({ preventScroll: true });
}

function closeStory() {
  clearTimeout(storyTimer);
  story.hidden = true;
  landing.hidden = false;
  document.body.classList.remove('inStory');
  submit.focus({ preventScroll: true });
}

function showSlide() {
  clearTimeout(storyTimer);
  const colors = christmas ? christmasPalette : palette;
  const [background, foreground] = colors[currentSlide % colors.length];
  story.style.background = background;
  story.style.color = foreground;
  story.style.setProperty('--sbg', background);
  story.style.setProperty('--sfg', foreground);
  $('#slide').innerHTML = slides[currentSlide];
  [...$('#bars').children].forEach((bar, index) => {
    bar.className = index < currentSlide ? 'done' : index === currentSlide ? 'cur' : '';
  });
  if (!reducedMotion.matches) {
    const number = $('[data-count]');
    if (number) {
      const target = Number(number.dataset.count);
      const start = performance.now();
      const animate = now => {
        if (!number.isConnected || story.hidden) return;
        const progress = Math.min((now - start) / 1400, 1);
        number.textContent = String(Math.round(target * (1 - (1 - progress) ** 3)));
        if (progress < 1) requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
    }
    if (currentSlide < slides.length - 1) storyTimer = setTimeout(() => go(1), 6000);
  }
  const share = $('#share');
  if (share) {
    share.addEventListener('click', async () => {
      const text = `Mon récap 2026 : ${share.dataset.hours} h de streaming !`;
      try {
        if (navigator.share) await navigator.share({ text, url: location.origin });
        else {
          await navigator.clipboard.writeText(text + ' ' + location.origin);
          share.textContent = 'Lien copié';
        }
      } catch (error) {
        if (error.name !== 'AbortError') share.textContent = 'Partage indisponible';
      }
    });
    $('#story-end').addEventListener('click', closeStory);
  }
}

function go(offset) {
  const next = currentSlide + offset;
  if (next < 0 || next >= slides.length) return;
  currentSlide = next;
  showSlide();
}

$('#next').addEventListener('click', () => go(1));
$('#prev').addEventListener('click', () => go(-1));
$('#close').addEventListener('click', closeStory);
document.addEventListener('keydown', event => {
  if (story.hidden) return;
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    go(event.key === 'ArrowRight' ? 1 : -1);
  }
  if (event.key === 'Escape') closeStory();
});

function enableChristmas() {
  christmas = true;
  document.body.classList.add('xmas');
  $('#edition-label').textContent = 'Récap 2026 · Édition Noël';
  $('meta[name="theme-color"]').content = '#101b17';

  const snow = document.createElement('div');
  snow.className = 'snowfall';
  snow.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 38; index += 1) {
    const flake = document.createElement('span');
    flake.className = 'flake';
    flake.style.setProperty('--left', `${Math.random() * 100}%`);
    flake.style.setProperty('--size', `${1 + Math.random() * 3}px`);
    flake.style.setProperty('--opacity', String(.22 + Math.random() * .42));
    flake.style.setProperty('--delay', `-${Math.random() * 14}s`);
    flake.style.setProperty('--duration', `${9 + Math.random() * 5}s`);
    snow.append(flake);
  }
  landing.before(snow);
}

fetch('/api/config')
  .then(response => response.ok ? response.json() : null)
  .then(config => { if (config?.christmas === true) enableChristmas(); })
  .catch(() => {});
