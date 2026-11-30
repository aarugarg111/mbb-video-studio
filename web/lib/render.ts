import { SCREENS as UNTYPED_SCREENS } from '../../screens/index.js';
import { stateAt, totalDuration } from '../../src/timeline.js';
import { loadAssets, themeArtCss } from './assets';
import { asset } from './base-path';
import { rasterise } from './rasterise';
import { createEncoder } from './encode';
/* Shared with the command-line renderer, so the two cannot disagree about
   which shape a screen is. */
import { deviceOf, urlFor, chromeOf, titleFor } from '../../src/device.js';
import { themesUsedBy } from '../../src/themes.js';
import { innerTransform, windowTransform } from '../../src/camera.js';
/* The shape of the finished video, shared with the command-line renderer so
   the two cannot disagree about how big a frame is or how big a phone is
   drawn in it. */
import { aspectOf, cssVarsFor, cssTextFor } from '../../src/aspect.js';
const SCREENS = UNTYPED_SCREENS as Record<string, { render(data: unknown, state: unknown): string }>;

type Options = { fps?: number; onProgress?: (done: number, total: number) => void };

function escapeHtml(text: string) {
  return String(text).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>
  )[c]);
}

/* Draws one instant into the offscreen stage. The same shape as
 * stage/stage.js, deliberately - two implementations of the layering would
 * drift and the browser and CLI renders would stop matching. */
function paint(frame: any, recipe: any, viewport: HTMLElement, endcardRoot: HTMLElement) {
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

  const layers: string[] = [];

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

  /* Which frame the clip is in follows the screen, the same way stage.js
     decides it. If these two ever disagree the browser and the command line
     stop producing the same video. */
  const screen = SCREENS[frame.screen];
  const onDesktop = deviceOf(screen) === 'desktop';
  const phoneFrame = viewport.parentElement as HTMLElement;
  const desktopFrame = document.getElementById('stage-desktop');
  const desktopViewport = document.getElementById('stage-desktop-viewport');
  const desktopUrl = document.getElementById('stage-desktop-url');

  phoneFrame?.classList.toggle('hidden', onDesktop);
  desktopFrame?.classList.toggle('hidden', !onDesktop);
  /* A browser shows an address; a program shows its name. Kept identical to
     stage/stage.js - the two renderers must agree on every frame. */
  if (onDesktop && desktopUrl) {
    const app = chromeOf(screen) === 'app';
    desktopUrl.textContent = app ? titleFor(screen) : urlFor(screen);
    desktopUrl.classList.toggle('app', app);
    desktopUrl.parentElement?.classList.toggle('app', app);
  }

  const target = onDesktop && desktopViewport ? desktopViewport : viewport;
  /* On a phone the camera moves the layers inside the viewport; on a laptop it
     moves the window itself - worked out in src/camera.js, which stage.js
     calls too, so the two renderers cannot disagree about a frame. */
  const inner = innerTransform(screen, frame.zoom);
  const outer = windowTransform(screen, frame.zoom, frame.taps, aspectOf(recipe));
  const camera = inner
    ? '<div class="camera" style="transform-origin: 0 0; transform: ' + inner + '">'
    : '<div class="camera">';
  if (desktopFrame) (desktopFrame as HTMLElement).style.transform = outer || '';
  target.innerHTML = camera + layers.join('') + '</div>';


  endcardRoot.innerHTML = frame.endCard
    ? frame.endCard.kind === 'cta'
      ? `<div class="endcard endcard-cta" style="opacity: ${frame.endCard.progress.toFixed(3)}">` +
        `<img src="${asset("/kit/cta/download-now.png")}" alt="Download myBillBook"></div>`
      : `<div class="endcard" style="opacity: ${frame.endCard.progress.toFixed(3)}">` +
        `<img src="${asset("/kit/brand/mybillbook-logo-reverse.png")}" alt="myBillBook">` +
        `<p class="endcard-tagline">${escapeHtml(frame.endCard.tagline)}</p></div>`
    : '';
}

export async function renderVideo(recipe: any, opts: Options = {}): Promise<Blob> {
  const fps = opts.fps ?? 30;
  const frames = Math.round(totalDuration(recipe) * fps);

  const stage = document.getElementById('stage-frame') as HTMLElement | null;
  const viewport = document.getElementById('stage-viewport') as HTMLElement | null;
  const endcardRoot = document.getElementById('stage-endcard-root') as HTMLElement | null;
  if (!stage || !viewport || !endcardRoot) throw new Error('The stage is not mounted.');

  /* The shape this clip is in: a Reel, a square feed post or a widescreen
   * one. The stage is built once for the page and this recipe may be a
   * different shape from the last, so it is resized here rather than when it
   * was mounted. The LAYOUT happens in this page, so these must be set
   * before the first frame is painted. */
  const aspect = aspectOf(recipe);
  stage.style.width = `${aspect.width}px`;
  stage.style.height = `${aspect.height}px`;
  for (const [name, value] of Object.entries(cssVarsFor(aspect))) {
    stage.style.setProperty(name, value);
  }

  /* The shared assets are memoised and reused by every render, so the theme
   * art - which is the one thing that differs per recipe - is added to a copy
   * rather than to the cached object. Without it the art loads on the page and
   * is simply missing from the video, because what gets rasterised is a
   * separate document with no network of its own.
   *
   * The shape's own properties go the same way: the rasterised SVG is a
   * separate document that never sees the style attribute set above, so
   * without this the video comes out at the right size with everything in it
   * drawn for the wrong one. */
  const shared = await loadAssets();
  const artCss = await themeArtCss(themesUsedBy(recipe));
  const perClip = cssTextFor(aspect) + artCss;
  const assets = { ...shared, css: shared.css + perClip };

  /* The SVG embeds the font, but the LAYOUT happens here in the page - so if
   * the page is still on a fallback face, every position is measured wrong
   * and the embedded font then paints into the wrong boxes.
   *
   * document.fonts.ready alone is not enough: it resolves immediately when
   * nothing has requested the font yet, which is the state the stage is in
   * before the first frame is painted. Ask for each weight explicitly, and
   * for the rupee sign, which lives in the latin-ext subset and is otherwise
   * fetched lazily on first use - mid-render. */
  await Promise.all(
    ['400', '500', '700'].flatMap(w => [
      document.fonts.load(`${w} 16px "DM Sans"`, 'A'),
      document.fonts.load(`${w} 16px "DM Sans"`, '₹')
    ])
  ).catch(() => { /* offline: fall back rather than hang the render */ });
  await document.fonts.ready;

  const canvas = document.createElement('canvas');
  canvas.width = aspect.width;
  canvas.height = aspect.height;
  const ctx = canvas.getContext('2d', { alpha: false })!;

  const encoder = await createEncoder({ width: aspect.width, height: aspect.height, fps });

  for (let i = 0; i < frames; i++) {
    paint(stateAt(recipe, i / fps), recipe, viewport, endcardRoot);

    const img = await rasterise(stage, assets, aspect.width, aspect.height);
    ctx.drawImage(img, 0, 0);
    await encoder.addFrame(canvas, i);

    opts.onProgress?.(i + 1, frames);

    /* Yield every so often so the progress bar actually paints. */
    if (i % 10 === 0) await new Promise(r => setTimeout(r, 0));
  }

  return encoder.finish();
}
