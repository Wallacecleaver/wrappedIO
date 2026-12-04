const intro = document.querySelector('#intro');
const video = intro.querySelector('#intro-video');
const skip = intro.querySelector('#skip');
const play = intro.querySelector('#intro-play');
const landing = document.querySelector('#land');
const story = document.querySelector('#story');
const portrait = matchMedia('(max-aspect-ratio: 1/1)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const storageKey = 'wrappedio.intro.video.2026';
let returnFocus;
let playbackAttempt = 0;
let startTimer;

function playVideo() {
  const attempt = ++playbackAttempt;
  if (document.activeElement === play) skip.focus({ preventScroll: true });
  play.hidden = true;
  clearTimeout(startTimer);
  const offerManualPlayback = () => {
    if (attempt !== playbackAttempt || intro.hidden || !play.hidden) return;
    clearTimeout(startTimer);
    video.pause();
    play.hidden = false;
  };
  startTimer = setTimeout(offerManualPlayback, 3200);
  video.play().then(() => {
    if (attempt === playbackAttempt) clearTimeout(startTimer);
  }, offerManualPlayback);
}

function openIntro() {
  if (!intro.hidden || !story.hidden) return;
  returnFocus = document.activeElement;
  const source = portrait.matches ? '/wrappedio-intro-mobile.mp4' : '/wrappedio-intro.mp4';
  if (video.getAttribute('src') !== source) video.src = source;
  else if (video.readyState) video.currentTime = 0;
  video.muted = true;
  landing.inert = true;
  document.body.classList.add('intro-open');
  intro.hidden = false;
  skip.focus({ preventScroll: true });
  try { sessionStorage.setItem(storageKey, '1'); } catch {}
  playVideo();
}

function closeIntro() {
  if (intro.hidden) return;
  playbackAttempt += 1;
  clearTimeout(startTimer);
  video.pause();
  intro.hidden = true;
  landing.inert = false;
  document.body.classList.remove('intro-open');
  if (returnFocus !== document.body) returnFocus.focus({ preventScroll: true });
}

function playFirstIntro() {
  if (document.hidden) return;
  document.removeEventListener('visibilitychange', playFirstIntro);
  if (location.hash || reducedMotion.matches) return;
  try {
    if (sessionStorage.getItem(storageKey) === '1') return;
  } catch {}
  openIntro();
}

video.addEventListener('ended', closeIntro);
video.addEventListener('error', closeIntro);
skip.addEventListener('click', closeIntro);
play.addEventListener('click', playVideo);
document.querySelector('#replay').addEventListener('click', openIntro);
intro.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeIntro();
  if (event.key !== 'Tab') return;
  const first = play.hidden ? skip : play;
  const boundary = event.shiftKey ? first : skip;
  if (document.activeElement !== boundary) return;
  event.preventDefault();
  (event.shiftKey ? skip : first).focus();
});
document.addEventListener('visibilitychange', playFirstIntro);
playFirstIntro();
