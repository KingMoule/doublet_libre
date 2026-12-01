// Checks, on tablet and short screens and in each mode, that every tool's option window and every top-bar menu
// stays inside the screen without hiding its button, that every tool and the zoom buttons stay reachable,
// that every help text fits in the one line of the status bar, that no selection's panel squashes a field,
// that the nomenclature exercise keeps room to draw, its answer field room for a name, its buttons and its
// catalogue's cards in reach (and Revenir, after a series started from it), that the Exercice menu opens the
// catalogue of mechanisms and of nomenclature, its go button in reach,
// that a mechanism exercise has its curved arrow, its Recommencer button and its catalogue in the screen (its chips,
// its last style and its go button in reach), and that a route of synthesis has room for its steps.
// Usage: node scripts/edges.mjs   (needs Edge or Chrome, see browser.mjs; exits 1 on a problem)
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserPath } from './browser.mjs';

const SIZES = [[1280, 800], [1100, 500], [1024, 768], [768, 1024], [812, 375], [375, 812]];
const APP_PORT = 8766;
const DEBUG_PORT = 9333;

/** Runs in the page: returns the problems found at the current size. */
const CHECK = `(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // One pixel of slack: a button scrolled into view sits right on the edge, give or take a fraction of a pixel.
  const inScreen = (r) => r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
  const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  // A point is reached when what is drawn at its middle is the element itself or inside it.
  const reached = (el) => { const r = el.getBoundingClientRect(); return inScreen(r) && el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); };
  const problems = [];
  // Each mode: drawing a mechanism, a lab set-up, then the three exercises of the Exercice menu, each with its own tools.
  for (const mode of ['mécanisme', 'montage', 'mécanismes', 'synthèses', 'nomenclature']) {
    if (mode === 'montage') document.querySelector('[data-mode="setup"]').click();
    if (mode === 'mécanismes') document.querySelector('[data-exercise="mechanism"]').click();
    if (mode === 'synthèses') document.querySelector('[data-exercise="synthesis"]').click();
    if (mode === 'nomenclature') document.querySelector('[data-exercise="naming"]').click();
    // Mechanisms and nomenclature open on their catalogue (SPEC, Le menu Exercice ouvre le catalogue), its go button in
    // reach; Fermer keeps the menu's first series. The catalogue itself is checked below, from Changer.
    if (mode === 'mécanismes' || mode === 'nomenclature') {
      await wait(80);
      const first = document.querySelector('dialog.sheet[open]'), go = first?.querySelector('[data-go]');
      go?.scrollIntoView({ block: 'nearest' });
      if (!first || !go || !reached(go)) problems.push('catalogue pas ouvert par le menu Exercice, ou Commencer inaccessible (' + mode + ')');
      first?.querySelector('[data-close]')?.click();
      await wait(50);
    }
    // A route of four arrows: its last arrow, touched, gives its menu, in view with room for the conditions; the two
    // step buttons side by side, and Vérifier within reach.
    if (mode === 'synthèses') {
      for (let k = 0; k < 2; k++) { document.querySelector('[data-ex="add-step"]').click(); await wait(20); }
      const arrows = [...document.querySelectorAll('#canvas [data-kind="rxn"]')];
      if (arrows.length !== 4) problems.push('flèches d’une voie absentes après « + Étape »');
      const last = arrows.at(-1)?.getBoundingClientRect();
      if (last) {
        const x = last.left + last.width / 2, y = last.top + last.height / 2;
        document.elementFromPoint(x, y)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, button: 0, buttons: 1 }));
        await wait(20);
      }
      const menu = document.querySelector('.panel #ex-arrow');
      menu?.scrollIntoView({ block: 'nearest' });
      if (!menu || !inScreen(menu.getBoundingClientRect()) || menu.getBoundingClientRect().width < 140) problems.push('menu d’une flèche de voie absent, hors écran ou trop étroit');
      // A step whose partner is drawn over the arrow (the Grignard's): the line that says so, in view.
      if (menu) {
        menu.value = [...menu.options].find((o) => o.textContent.startsWith('Grignard'))?.value ?? '';
        menu.dispatchEvent(new Event('change', { bubbles: true }));
        await wait(30);
      }
      const partner = [...document.querySelectorAll('.panel p')].find((p) => p.textContent.includes('partenaire au-dessus'));
      partner?.scrollIntoView({ block: 'nearest' });
      if (!partner || !inScreen(partner.getBoundingClientRect())) problems.push('aide du partenaire dessiné absente ou hors écran');
      const [add, drop, check] = ['add-step', 'drop-step', 'check'].map((act) => document.querySelector('[data-ex="' + act + '"]'));
      check.scrollIntoView({ block: 'nearest' });
      if (!inScreen(check.getBoundingClientRect())) problems.push('bouton Vérifier d’une voie inaccessible');
      if (Math.abs(add.getBoundingClientRect().top - drop.getBoundingClientRect().top) > 1) problems.push('boutons des étapes sur deux lignes');
      // Then a map (a casse-tête), by its Type menu in view: its letters drawn (the view fits the whole map), and the
      // tool for the − of an ion. The tools checked below are the map's.
      const type = document.querySelector('#ex-type');
      type.scrollIntoView({ block: 'nearest' });
      if (!inScreen(type.getBoundingClientRect())) problems.push('menu Type des synthèses inaccessible');
      type.value = 'puzzle';
      type.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(50);
      // A text per letter, or per pair (« G + H »).
      if (!document.querySelector('#canvas text.txt')) problems.push('lettres de la carte absentes');
      if (!document.querySelector('.tool[data-tool="charge"]:not([hidden])')) problems.push('outil Charge absent du casse-tête');
      // An arrow to find, « ? », touched: the menu of its conditions, in view and wide enough. The touch goes to the
      // arrow itself: on a phone, the map's middle may lie under the panel, and what is checked here is the menu.
      const askArrow = [...document.querySelectorAll('#canvas [data-kind="rxn"]')].find((g) => g.textContent.trim() === '?');
      const ask = askArrow?.querySelector('line')?.getBoundingClientRect();
      if (askArrow && ask) {
        const x = ask.left + ask.width / 2, y = ask.top + ask.height / 2;
        askArrow.querySelector('line')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, button: 0, buttons: 1 }));
        await wait(20);
      }
      const asked = document.querySelector('.panel #ex-arrow');
      asked?.scrollIntoView({ block: 'nearest' });
      if (!ask || !asked || !inScreen(asked.getBoundingClientRect()) || asked.getBoundingClientRect().width < 140) problems.push('menu d’une flèche « ? » du casse-tête absent, hors écran ou trop étroit');
      // The menu of the letter Vérifier and Solution are for, in view and wide enough for « G + H ».
      const letter = document.querySelector('.panel #ex-letter');
      letter?.scrollIntoView({ block: 'nearest' });
      if (!letter || !inScreen(letter.getBoundingClientRect()) || letter.getBoundingClientRect().width < 80) problems.push('menu Lettre du casse-tête absent, hors écran ou trop étroit');
    }
    // A mechanism to complete needs the curved arrow, and a way back to what was given.
    if (mode === 'mécanismes') {
      if (!document.querySelector('.tool[data-tool="curved"]:not([hidden])')) problems.push('flèche courbe absente des exercices de mécanisme');
      const again = document.querySelector('[data-ex="clear"]');
      again?.scrollIntoView({ block: 'nearest' });
      if (!again || !inScreen(again.getBoundingClientRect())) problems.push('bouton Recommencer inaccessible');
      // The catalogue (SPEC, Choisir la série), from Changer: the sheet inside the screen and no wider; each family's
      // chip inside it; a five-style reaction chosen, its last style and its go button in view, nothing on them; then
      // Fermer.
      document.querySelector('[data-ex="choose"]')?.click();
      await wait(80);
      const sheet = document.querySelector('dialog.sheet[open]');
      if (!sheet) problems.push('catalogue absent');
      else {
        const box = sheet.getBoundingClientRect();
        if (!inScreen(box) || sheet.scrollWidth > sheet.clientWidth + 1) problems.push('catalogue hors écran ou plus large que lui');
        // Room in the search field for a name (« Lindlar », « Grignard »), and its font big enough not to zoom iOS.
        const field = sheet.querySelector('#chooser-search');
        if (!field || field.getBoundingClientRect().width < 140 || parseFloat(getComputedStyle(field).fontSize) < 16) problems.push('champ de recherche du catalogue écrasé ou trop petit');
        for (const chip of sheet.querySelectorAll('.fchip')) {
          const r = chip.getBoundingClientRect();
          if (r.left < box.left || r.right > box.right) problems.push('puce ' + chip.textContent.trim() + ' hors du catalogue');
        }
        sheet.querySelector('input[name="rx"][value="hx"]')?.click();
        await wait(50);
        const last = [...sheet.querySelectorAll('.detail .style')].at(-1), go = sheet.querySelector('[data-go]');
        last?.scrollIntoView({ block: 'nearest' });
        if (!last || !reached(last)) problems.push('dernier style du catalogue caché');
        // How many questions: 25, the last pill (SPEC, Dix ou vingt-cinq questions).
        const lastCount = [...sheet.querySelectorAll('input[name="count"]')].at(-1)?.closest('.style');
        lastCount?.scrollIntoView({ block: 'nearest' });
        if (!lastCount || !reached(lastCount)) problems.push('pastille « 25 questions » du catalogue des mécanismes cachée');
        go?.scrollIntoView({ block: 'nearest' });
        if (!go || !reached(go)) problems.push('bouton Commencer du catalogue inaccessible');
        sheet.querySelector('[data-close]')?.click();
        await wait(50);
        if (document.querySelector('dialog.sheet')) problems.push('catalogue pas refermé par Fermer');
      }
      // Each reaction in each of its styles that leaves something to do on the canvas or in the panel, by its link:
      // room after the reaction arrow for the product (Produit), before it for the alkene (Substrat), and the
      // conditions to choose, each in view and whole (Réactifs).
      const { LEVELS } = await import('/src/mechanism/generate.js');
      for (const level of LEVELS.filter((l) => /-(product|substrate|reagents)$/.test(l))) {
        const [reaction, style] = level.split('-');
        location.hash = '#mecanisme-' + level + '-1';
        await wait(50);
        const canvas = document.querySelector('#canvas').getBoundingClientRect();
        const arrows = [...document.querySelectorAll('#canvas [data-kind="rxn"]')].map((a) => a.getBoundingClientRect());
        if (style === 'product' && canvas.right - arrows.at(-1).right < 80) problems.push('pas de place pour dessiner le produit (' + reaction + ')');
        if (style === 'substrate' && arrows[0].left - canvas.left < 80) problems.push('pas de place pour dessiner le substrat (' + reaction + ')');
        if (style === 'reagents') {
          const picks = [...document.querySelectorAll('.panel .picks button')];
          // Three conditions at least: an alkyne has fewer reactions to choose among.
          if (picks.length < 3) problems.push('choix des réactifs absents (' + reaction + ')');
          for (const b of picks) {
            b.scrollIntoView({ block: 'nearest' });
            if (!inScreen(b.getBoundingClientRect()) || b.scrollWidth > b.clientWidth + 1) problems.push('choix ' + b.textContent + ' inaccessible ou coupé (' + reaction + ')');
          }
        }
      }
    }
    for (const b of document.querySelectorAll('.tool:not([hidden])')) {
      b.scrollIntoView({ block: 'nearest' });
      const r = b.getBoundingClientRect(), rail = document.querySelector('.tools').getBoundingClientRect();
      if (!inScreen(r) || r.top < rail.top - 1 || r.bottom > rail.bottom + 1) problems.push('outil ' + b.dataset.tool + ' inaccessible');
      b.click();
      await wait(20);
      const f = document.querySelector('#flyout');
      if (f.hidden) continue;
      const fr = f.getBoundingClientRect();
      if (!inScreen(fr)) problems.push('fenêtre de ' + b.dataset.tool + ' hors écran');
      if (overlaps(fr, b.getBoundingClientRect())) problems.push('fenêtre de ' + b.dataset.tool + ' sur son bouton');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    }
  }
  // The exercise opens on a molecule to name, its panel under the drawing (SPEC, Disposition): the drawing keeps room
  // to show the molecule, the answer field has room for a whole name, and each button is in reach, scrolled to.
  const answer = document.querySelector('#ex-answer');
  answer?.scrollIntoView({ block: 'nearest' });
  if (!answer || answer.getBoundingClientRect().width < 140) problems.push('champ de réponse trop étroit (' + Math.round(answer?.getBoundingClientRect().width ?? 0) + ' px)');
  if (answer && !inScreen(answer.getBoundingClientRect())) problems.push('champ de réponse hors écran');
  if (document.querySelector('.stage').getBoundingClientRect().height < 150) problems.push('zone de dessin de la nomenclature trop basse');
  // On a screen wide and tall enough, the panel floats in the drawing, just under the molecule: no block of its own.
  if (innerWidth > 760 && innerHeight >= 600) {
    const stage = document.querySelector('.stage').getBoundingClientRect(), box = document.querySelector('.panel').getBoundingClientRect();
    // What is drawn, not the invisible circles a touch finds the atoms by: bonds, symbols, texts.
    const drawn = Math.max(...[...document.querySelectorAll('#content .bd, #content .lbl, #content .txt')].map((e) => e.getBoundingClientRect().bottom));
    if (box.top < stage.top - 1 || box.bottom > stage.bottom + 1) problems.push('panneau de la nomenclature hors de la zone de dessin');
    if (box.top < drawn || box.top > drawn + 60) problems.push('panneau de la nomenclature pas juste sous la molécule (' + Math.round(box.top) + ' contre ' + Math.round(drawn) + ')');
  }
  // In reach: what a finger at its middle touches is it, not the status bar over it. Only the panel scrolls: the app's
  // frame (overflow hidden) that had to scroll to show it means no student could reach it.
  const frame = document.querySelector('.app');
  for (const s of ['[data-ex="check"]', '[data-ex="solution"]', '[data-ex="next"]', '[data-ex="styles"]', '[data-ex="choose"]']) {
    const e = document.querySelector('.panel ' + s);
    e?.scrollIntoView({ block: 'nearest' });
    if (!e || !reached(e) || frame.scrollTop > 0) problems.push(s + ' de la nomenclature inaccessible');
    frame.scrollTop = 0;
  }
  // Its catalogue (SPEC, Exercices de nomenclature, Choisir la série): the sheet inside the screen and no wider, each
  // card in reach, scrolled to; the Mélange, the last, started; then the Revenir line in reach, beside the zoom bar.
  document.querySelector('.panel [data-ex="choose"]')?.click();
  await wait(80);
  const levels = document.querySelector('dialog.sheet[open]');
  if (!levels) problems.push('catalogue de la nomenclature absent');
  else {
    if (!inScreen(levels.getBoundingClientRect()) || levels.scrollWidth > levels.clientWidth + 1) problems.push('catalogue de la nomenclature hors écran ou plus large que lui');
    for (const tile of levels.querySelectorAll('.tile')) {
      tile.scrollIntoView({ block: 'nearest' });
      if (!reached(tile)) problems.push('carte ' + tile.querySelector('input').value + ' du catalogue de la nomenclature cachée');
    }
    levels.querySelector('input[value="mix"]').click();
    await wait(30);
    // Its last direction (Dessiner seulement) in reach, then the go button.
    const lastDir = [...levels.querySelectorAll('.detail .style')].at(-1);
    lastDir?.scrollIntoView({ block: 'nearest' });
    if (!lastDir || !reached(lastDir)) problems.push('dernier sens du catalogue de la nomenclature caché');
    // And how many questions: 25, the last pill (SPEC, Dix ou vingt-cinq questions).
    const lastCount = [...levels.querySelectorAll('input[name="count"]')].at(-1)?.closest('.style');
    lastCount?.scrollIntoView({ block: 'nearest' });
    if (!lastCount || !reached(lastCount)) problems.push('pastille « 25 questions » du catalogue de la nomenclature cachée');
    const go = levels.querySelector('[data-go]');
    go?.scrollIntoView({ block: 'nearest' });
    if (!go || !reached(go)) problems.push('bouton Commencer de la nomenclature inaccessible');
    go?.click();
    await wait(80);
    const back = document.querySelector('.panel [data-ex="back"]');
    back?.scrollIntoView({ block: 'nearest' });
    if (!back || !reached(back) || frame.scrollTop > 0) problems.push('ligne Revenir de la nomenclature inaccessible');
    frame.scrollTop = 0;
    back?.click();
    await wait(50);
  }
  // A series of 25, by its link: a point of progress per question, all inside the panel.
  location.hash = '#exercice-alkanes-25-1';
  await wait(80);
  const dots = document.querySelector('.panel .dots');
  dots?.scrollIntoView({ block: 'nearest' });
  if (!dots || dots.children.length !== 25 || dots.scrollWidth > dots.clientWidth + 1 || dots.getBoundingClientRect().right > document.querySelector('.panel').getBoundingClientRect().right + 1) problems.push('points de progression d’une série de 25 absents ou hors du panneau');
  const zoom = document.querySelector('.zoom-bar');
  zoom.scrollIntoView({ block: 'nearest' });
  if (!inScreen(zoom.getBoundingClientRect())) problems.push('boutons de zoom hors écran');
  for (const d of document.querySelectorAll('.top details')) {
    // As a student would: its button in view first (on a phone the page scrolls), then open.
    d.querySelector('summary').scrollIntoView({ block: 'nearest' });
    d.open = true;
    await wait(20);
    const m = d.querySelector(':scope > div').getBoundingClientRect();
    if (!inScreen(m)) problems.push('menu ' + d.id + ' hors écran');
    if (overlaps(m, d.querySelector('summary').getBoundingClientRect())) problems.push('menu ' + d.id + ' sur son bouton');
    d.open = false;
  }
  // On a wide screen the help line is a single line: every help text must fit in it, the green dot included.
  if (innerWidth > 760) {
    const { fr } = await import('/src/i18n/fr.js');
    const el = document.querySelector('#status');
    // The help of the tools that mark a name and their messages, by their own keys: marks.bond is not hover.bond.
    const texts = { ...fr.status.hover, ...fr.files, opened: fr.files.opened('mecanisme.doublet.json'),
      ...Object.fromEntries(['tools', 'marks'].flatMap((g) => Object.entries(fr.status[g]).map(([k, v]) => [g + '.' + k, v]))) };
    el.classList.add('kept');
    for (const [key, text] of Object.entries(texts)) {
      if (typeof text !== 'string') continue;
      el.textContent = text;
      if (el.scrollWidth > el.clientWidth + 1) problems.push('aide ' + key + ' plus longue que sa ligne');
    }
  }
  // Select one object of each kind, in a mechanism and in a set-up: a long panel scrolls, it never squashes a field.
  for (const template of ['[data-template]', '[data-setup]']) {
    document.querySelector(template).click();
    document.querySelector('.tool[data-tool="select"]').click();
    await wait(20);
    // Every click redraws the canvas: find the object again each time.
    for (const kind of new Set([...document.querySelectorAll('#canvas .obj')].map((o) => o.dataset.kind))) {
      const o = document.querySelector('#canvas .obj[data-kind="' + kind + '"]');
      const r = o.getBoundingClientRect();
      const at = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1, isPrimary: true };
      o.dispatchEvent(new PointerEvent('pointerdown', at));
      o.dispatchEvent(new PointerEvent('pointerup', at));
      await wait(20);
      for (const f of document.querySelectorAll('.panel :is(input, textarea)')) {
        if (f.clientHeight < f.scrollHeight - 1) problems.push('champ ' + f.id + ' écrasé (' + kind + ')');
      }
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    }
  }
  return problems;
})()`;

if (!browserPath) {
  console.log('No browser found: set BROWSER to the path of Edge or Chrome.');
  process.exit(1);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = spawn(process.execPath, [path.join(root, 'scripts/serve.mjs'), String(APP_PORT)]);
await new Promise((ok) => server.stdout.once('data', ok));
// One reused profile folder: Windows keeps it locked a while after the browser closes.
const profile = path.join(tmpdir(), 'doublet-edges');
// On CI's Linux machines Chrome's sandbox cannot start; it only loads our own local page there.
const sandbox = process.env.CI ? ['--no-sandbox'] : [];
const browser = spawn(browserPath, ['--headless=new', '--disable-gpu', ...sandbox, `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
let browserLog = '';
browser.stderr.on('data', (d) => { browserLog += d; });

let failed = false;
try {
  const cdp = await connect('page');
  for (const [width, height] of SIZES) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: `http://localhost:${APP_PORT}/` });
    await waitFor(cdp, `!!document.querySelector('#flyout')`);
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression: CHECK, awaitPromise: true, returnByValue: true });
    // A check that throws in the page found nothing: that is a problem too, never an « ok ».
    const problems = /** @type {string[]} */ (exceptionDetails ? [`erreur dans la page : ${exceptionDetails.exception?.description?.split('\n')[0] ?? exceptionDetails.text}`] : result.value);
    failed ||= problems.length > 0;
    console.log(`${width} × ${height} : ${problems.length ? problems.join(' ; ') : 'ok'}`);
  }
} finally {
  server.kill();
  // The launched process may already have handed over to the real browser: close that one,
  // and wait until it is gone so that the next run starts clean.
  const top = await connect('browser').catch(() => null);
  top?.('Browser.close').catch(() => {});
  for (let i = 0; i < 50 && await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`).then(() => true, () => false); i++) {
    await new Promise((r) => setTimeout(r, 100));
  }
}
process.exit(failed ? 1 : 0);

/**
 * Opens the Chrome DevTools Protocol on the browser's page or on the browser itself;
 * returns a function sending one command.
 * @param {'page' | 'browser'} level
 */
async function connect(level) {
  /** @type {string | undefined} */ let url;
  // Up to a minute: on a busy CI machine Chrome has taken more than 20 s to start.
  for (let i = 0; i < 600 && !url; i++) {
    await new Promise((r) => setTimeout(r, 100));
    url = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/${level === 'page' ? 'list' : 'version'}`).then((r) => r.json())
      .then((j) => (level === 'page' ? j.find((/** @type {any} */ t) => t.type === 'page') : j)?.webSocketDebuggerUrl).catch(() => undefined);
  }
  if (!url) throw new Error(`The browser did not start: ${browserPath}\n${browserLog}`);
  const ws = new WebSocket(url);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
  /** @type {Map<number, (msg: any) => void>} */ const pending = new Map();
  ws.onmessage = (e) => { const msg = JSON.parse(String(e.data)); pending.get(msg.id)?.(msg); pending.delete(msg.id); };
  let id = 0;
  /** @param {string} method @param {object} [params] @returns {Promise<any>} */
  return (method, params = {}) => new Promise((ok, ko) => {
    pending.set(++id, (msg) => (msg.error ? ko(new Error(msg.error.message)) : ok(msg.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
}

/** @param {(method: string, params?: object) => Promise<any>} cdp @param {string} expression */
async function waitFor(cdp, expression) {
  for (let i = 0; i < 50; i++) {
    const { result } = await cdp('Runtime.evaluate', { expression, returnByValue: true }).catch(() => ({ result: {} }));
    if (result.value) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('The app did not load.');
}
