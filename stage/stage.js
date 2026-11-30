import { SCREENS } from '../screens/index.js';
import { stateAt, totalDuration } from '../src/timeline.js';
import { deviceOf, urlFor, chromeOf, titleFor } from '../src/device.js';
import { innerTransform, windowTransform } from '../src/camera.js';
import { aspectOf, cssVarsFor } from '../src/aspect.js';

const viewport = document.getElementById('viewport');
const phoneFrame = document.getElementById('phone');
const desktopFrame = document.getElementById('desktop');
const desktopViewport = document.getElementById('desktop-viewport');
const desktopUrl = document.getElementById('desktop-url');
const endcardRoot = document.getElementById('endcard-root');
let recipe = null;

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

window.mount = function mount(r) {
  recipe = r;
  window.videoDuration = totalDuration(r);

  /* The shape the video is in: the frame size, how big a phone and a
     laptop window are drawn in it, and the brand strip above them. Set
     once, here, because every frame of a clip is the same shape - and set
     from the same function the browser renderer uses, so the two cannot
     drift apart. */
  const aspect = aspectOf(r);
  window.videoSize = { width: aspect.width, height: aspect.height };
  for (const [name, value] of Object.entries(cssVarsFor(aspect))) {
    document.documentElement.style.setProperty(name, value);
  }
};

window.setTime = function setTime(t) {
  if (!recipe) throw new Error('setTime called before mount');

  const frame = stateAt(recipe, t);
  const data = {
    business: recipe.business,
    party: recipe.party,
    items: recipe.items,
    invoice: recipe.invoice,
    /* The collections book, for the myCashFlo screens. Both renderers pick
       the keys they hand over by hand, so a key added to a recipe reaches a
       screen only once it is listed HERE TOO - in both files, which must stay
       in step or the browser and CLI renders stop matching. */
    cashflo: recipe.cashflo,
    /* The dashboard tiles a recipe states outright. */
    dashboard: recipe.dashboard,
    /* Where the stock is kept, for the Godown (Warehouse) screens. Listed
       here as well as in the recipe: a key that is not in BOTH of these two
       files reaches the screen in one renderer and not the other, and the
       godown list quietly falls back to its defaults in the video while
       looking right everywhere else. */
    godowns: recipe.godowns,
    /* And the day's takings and what was left of them, for the same reason. */
    sales: recipe.sales
  };

  const layers = [];

  /* The outgoing screen slides a short way left and sits underneath, the way
   * Android moves a screen you are navigating away from. */
  if (frame.outgoing) {
    const x = (-28 * frame.outgoing.progress).toFixed(2);
    layers.push(
      `<div class="layer" style="transform: translateX(${x}%); z-index: 10">` +
      SCREENS[frame.outgoing.screen].render(data, frame.screenState) +
      `</div>`
    );
  }

  const inX = frame.outgoing ? ((1 - frame.outgoing.progress) * 100).toFixed(2) : '0';
  const shadow = frame.outgoing ? '-14px 0 28px var(--mbb-transition-shadow)' : 'none';
  layers.push(
    `<div class="layer" style="transform: translateX(${inX}%); z-index: 20; box-shadow: ${shadow}">` +
    SCREENS[frame.screen].render(data, frame.screenState) +
    `</div>`
  );

  if (frame.ripple) {
    /* The ring's radius comes with the frame - it is the screen's device that
       decides it, and src/timeline.js is where the screen is known. */
    const { x, y, progress, r } = frame.ripple;
    const scale = (0.45 + 0.85 * (1 - Math.pow(1 - progress, 3))).toFixed(3);
    layers.push(
      `<div class="ripple" style="left: ${x - r}px; top: ${y - r}px; ` +
      `width: ${r * 2}px; height: ${r * 2}px; ` +
      `opacity: ${(1 - progress).toFixed(3)}; transform: scale(${scale})"></div>`
    );
  }

  /* Which frame the clip is in follows the screen, not the recipe: a desktop
     screen is a desktop screen, and a shot that cut from one to the other
     would otherwise draw a laptop inside a phone. */
  const screen = SCREENS[frame.screen];
  const onDesktop = deviceOf(screen) === 'desktop';
  phoneFrame.classList.toggle('hidden', onDesktop);
  desktopFrame.classList.toggle('hidden', !onDesktop);
  /* A browser shows an address; a program shows its name. Both renderers do
     this the same way or one of them draws Tally inside a browser. */
  if (onDesktop) {
    const app = chromeOf(screen) === 'app';
    desktopUrl.textContent = app ? titleFor(screen) : urlFor(screen);
    desktopUrl.classList.toggle('app', app);
    desktopUrl.parentElement?.classList.toggle('app', app);
  }

  const stack = onDesktop ? desktopViewport : viewport;
  /* Where the camera is. On a phone it moves the layers inside the viewport;
     on a laptop it moves the window itself. Both are worked out in
     src/camera.js, which the browser renderer calls too. */
  const inner = innerTransform(screen, frame.zoom);
  const outer = windowTransform(screen, frame.zoom, frame.taps, aspectOf(recipe));
  const camera = inner
    ? '<div class="camera" style="transform-origin: 0 0; transform: ' + inner + '">'
    : '<div class="camera">';
  desktopFrame.style.transform = outer || '';
  stack.innerHTML = camera + layers.join('') + '</div>';


  /* Full-bleed: a child of #frame, not of the phone, above the logo band. */
  endcardRoot.innerHTML = frame.endCard
    ? frame.endCard.kind === 'cta'
      ? `<div class="endcard endcard-cta" style="opacity: ${frame.endCard.progress.toFixed(3)}">` +
        `<img src="../kit/cta/download-now.png" alt="Download myBillBook"></div>`
      : `<div class="endcard" style="opacity: ${frame.endCard.progress.toFixed(3)}">` +
        `<img src="../kit/brand/mybillbook-logo-reverse.png" alt="myBillBook">` +
        `<p class="endcard-tagline">${escapeHtml(frame.endCard.tagline)}</p></div>`
    : '';
};

/* The renderer waits on this before the first screenshot. Without it the first
 * frames render in a fallback font and the video visibly shifts.
 *
 * document.fonts.ready alone is NOT enough: at module load the viewport is
 * still empty, nothing on the page asks for DM Sans, so there is no pending
 * font load and it resolves immediately - reintroducing the exact bug it is
 * here to prevent. Ask for each weight explicitly first. */
const FONT_WEIGHTS = ['400', '500', '700'];

/* Fonts are self-hosted (kit/fonts), so a failure here is a real defect - a
 * missing file or a broken @font-face - and must not pass silently into a video
 * rendered in a fallback face. Record it for the renderer and warn. */
window.fontErrors = [];

window.stageReady = Promise
  .all(FONT_WEIGHTS.map(w =>
    Promise.all([
      document.fonts.load(`${w} 16px "DM Sans"`, 'A'),
      document.fonts.load(`${w} 16px "DM Sans"`, '₹')   // latin-ext subset, loaded lazily otherwise
    ]).then(([latin, ext]) => {
      const faces = [...latin, ...ext];
      if (faces.length === 0) throw new Error(`no DM Sans face loaded for weight ${w}`);
    })
  ))
  .catch(e => {
    window.fontErrors.push(e.message);
    console.warn('Font load failed: ' + e.message);
  })
  .then(() => document.fonts.ready)
  .then(() => true);
