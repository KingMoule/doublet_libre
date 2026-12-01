// Pictures of a new mark on screen, shown before it is coded (CLAUDE.md): figures drawn by the app's renderer with
// its stylesheet, two by two, each with a title and a sentence, in light and in dark (Edge or Chrome, headless).
// A mockup is a short script of its own, in the scratchpad:
//   import { figure, mockup } from 'file:///C:/dev/doublet_libre/scripts/mockup.mjs';
//   mockup('out/cible', [figure(doc, { title, text, view, opts: { preview }, extra: '<g class="is-sel"><circle class="hl" …/></g>' })]);
// gives out/cible-light.png and out/cible-dark.png. What `extra` adds goes under the drawing, and the app's classes
// (hl, ghost…) and theme variables (var(--accent)) look there as on screen; a class of the mockup's own goes in `css`.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { docBounds, renderDoc } from '../src/render.js';
import { browserPath } from './browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const n = (/** @type {number} */ v) => v.toFixed(1);

/**
 * A figure: the drawing as renderDoc gives it, what is added under it, its title and its sentence.
 * @param {import('../src/model.js').Doc} doc
 * @param {{title: string, text: string, view?: {x: number, y: number, w: number, h: number}, opts?: object, extra?: string, scale?: number}} f
 *   view: the part shown, in drawing units, all of it by default; opts: renderDoc's (preview, selection, hover…);
 *   scale: screen pixels a unit
 */
export function figure(doc, { title, text, view, opts = {}, extra = '', scale = 1.6 }) {
  const { markup, layout } = renderDoc(doc, { ...opts, plain: true });
  const b = docBounds(doc, layout) ?? { l: 0, t: 0, r: 0, b: 0 };
  const v = view ?? { x: b.l - 12, y: b.t - 12, w: b.r - b.l + 24, h: b.b - b.t + 24 };
  return `<figure><div id="canvas"><svg viewBox="${n(v.x)} ${n(v.y)} ${n(v.w)} ${n(v.h)}" width="${Math.round(v.w * scale)}" height="${Math.round(v.h * scale)}">${extra}${markup}</svg></div>
    <figcaption><strong>${title}</strong>${text}</figcaption></figure>`;
}

/**
 * The figures two by two, in light then in dark: base-light.png and base-dark.png, next to their .html.
 * @param {string} base @param {string[]} figures @param {{css?: string, width?: number, height?: number}} [o]
 * @returns {string[]} the two pictures
 */
export function mockup(base, figures, { css = '', width = 1080, height = 800 } = {}) {
  if (!browserPath) throw new Error('No Edge or Chrome found: set BROWSER to its path.');
  const app = readFileSync(path.join(root, 'index.html'), 'utf8').match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? '';
  return ['light', 'dark'].map((theme) => {
    const html = path.resolve(`${base}-${theme}.html`), png = path.resolve(`${base}-${theme}.png`);
    writeFileSync(html, `<!doctype html><html data-theme="${theme}"><meta charset="utf-8"><style>${app}
      body { margin: 0; padding: 20px; background: var(--paper); color: var(--ink); font-family: system-ui, sans-serif;
        display: grid; grid-template-columns: repeat(2, auto); gap: 18px 28px; justify-content: start; align-items: start; }
      figure { margin: 0; } figure #canvas { height: auto; }
      figure svg { display: block; background: var(--paper); border: 1px solid var(--rule); border-radius: 10px; }
      figcaption { max-width: 470px; margin-top: 6px; font-size: 14px; line-height: 1.4; color: var(--muted); }
      figcaption strong { display: block; font-size: 15px; color: var(--ink); }
      ${css}</style><body>${figures.join('')}</body></html>`);
    execFileSync(browserPath, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${width},${height}`,
      `--screenshot=${png}`, pathToFileURL(html).href], { stdio: 'ignore' });
    return png;
  });
}
