const intro = document.querySelector('#intro');
const landing = document.querySelector('#land');
const story = document.querySelector('#story');
const viewport = intro.querySelector('.intro-viewport');
const chapters = [...intro.querySelectorAll('.intro-scene')];
const skip = intro.querySelector('#skip');
const play = intro.querySelector('#intro-play');
const announcer = intro.querySelector('.intro-announcer');
const steps = intro.querySelector('.intro-steps');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const storageKey = 'wrappedio.intro.stories.2026';
let chapter = 0;
let paused = false;
let artworkPending = true;
let progress;
let returnFocus;

const markers = chapters.map((scene, index) => {
  const marker = document.createElement('button');
  marker.type = 'button';
  marker.className = 'intro-step';
  const label = scene.querySelector('h2').textContent;
  marker.setAttribute('aria-label', label);
  marker.title = label;
  marker.append(document.createElement('span'));
  marker.addEventListener('click', () => showChapter(index));
  steps.append(marker);
  return marker;
});

Promise.race([
  Promise.allSettled([...intro.querySelectorAll('.intro-shot img')].map(img => img.decode?.())),
  new Promise(resolve => setTimeout(resolve, 1200)),
]).then(() => {
  artworkPending = false;
  updatePlayback();
});

function updatePlayback() {
  if (!progress || intro.hidden || intro.classList.contains('leaving')) return;
  const waitingForArtwork = chapter === 0 && artworkPending;
  const stopped = paused || document.hidden || waitingForArtwork;
  intro.classList.toggle('is-paused', stopped);
  play.textContent = paused ? 'Reprendre' : 'Pause';
  if (stopped) progress.pause();
  else progress.play();
}

function showChapter(index) {
  if (intro.hidden || intro.classList.contains('leaving')) return;
  progress?.cancel();
  chapter = index;
  const scene = chapters[index];
  scene.classList.toggle('intro-static', paused);
  for (const [position, element] of chapters.entries()) {
    element.hidden = position !== index;
    const marker = markers[position];
    marker.dataset.complete = String(position < index);
    if (position === index) marker.setAttribute('aria-current', 'step');
    else marker.removeAttribute('aria-current');
  }
  intro.dataset.theme = scene.dataset.theme;
  viewport.scrollTop = 0;
  announcer.textContent = scene.querySelector('h2').textContent + ' ' + scene.querySelector('.intro-copy p:last-of-type').textContent;
  const animation = markers[index].firstElementChild.animate(
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
    { duration: Number(scene.dataset.duration), fill: 'forwards' },
  );
  progress = animation;
  animation.onfinish = () => {
    if (progress !== animation || intro.hidden || intro.classList.contains('leaving')) return;
    if (index === chapters.length - 1) closeIntro();
    else showChapter(index + 1);
  };
  updatePlayback();
}

function playIntro() {
  if (!intro.hidden || !story.hidden) return;
  returnFocus = document.activeElement;
  paused = reducedMotion.matches;
  landing.inert = true;
  document.body.classList.add('intro-open');
  intro.hidden = false;
  showChapter(0);
  skip.focus({ preventScroll: true });
  try { sessionStorage.setItem(storageKey, '1'); } catch {}
}

function closeIntro(focusForm = false) {
  if (intro.hidden || intro.classList.contains('leaving')) return;
  intro.classList.add('leaving', 'is-paused');
  progress?.pause();
  const finish = () => {
    progress?.cancel();
    progress = undefined;
    intro.hidden = true;
    announcer.textContent = '';
    intro.classList.remove('leaving', 'is-paused');
    landing.inert = false;
    document.body.classList.remove('intro-open');
    if (focusForm) document.querySelector('#em').focus();
    else if (returnFocus !== document.body) returnFocus.focus({ preventScroll: true });
  };
  if (reducedMotion.matches) finish();
  else setTimeout(finish, 300);
}

function playFirstIntro() {
  if (document.hidden) return;
  document.removeEventListener('visibilitychange', playFirstIntro);
  if (location.hash || reducedMotion.matches) return;
  try {
    if (sessionStorage.getItem(storageKey) === '1') return;
  } catch {}
  playIntro();
}

skip.addEventListener('click', () => closeIntro());
intro.querySelector('#intro-start').addEventListener('click', () => closeIntro(true));
document.querySelector('#replay').addEventListener('click', playIntro);
play.addEventListener('click', () => {
  paused = !paused;
  updatePlayback();
});
intro.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeIntro();
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    const next = chapter + (event.key === 'ArrowRight' ? 1 : -1);
    if (chapters[next]) showChapter(next);
  }
  if (event.key === 'Tab') {
    const buttons = [...intro.querySelectorAll('button')].filter(button => button.getClientRects().length);
    const boundary = event.shiftKey ? buttons[0] : buttons.at(-1);
    if (document.activeElement === boundary) {
      event.preventDefault();
      (event.shiftKey ? buttons.at(-1) : buttons[0]).focus();
    }
  }
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    paused = true;
    updatePlayback();
  }
});
document.addEventListener('visibilitychange', updatePlayback);
document.addEventListener('visibilitychange', playFirstIntro);
playFirstIntro();
