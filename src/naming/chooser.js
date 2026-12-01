// @ts-check
import { LEVELS, series } from './generate.js';
import { docBounds, renderDoc } from '../render.js';
import { countPills, goLabel, seriesId } from '../chooser.js';
import { fr } from '../i18n/fr.js';

/**
 * The catalogue a nomenclature series is chosen in (SPEC, Exercices de nomenclature, Choisir la série): the mechanisms'
 * sheet (../chooser.js), a card per level with a molecule of its series, in place of the Niveau menu; its direction in
 * the place of a mechanism's style. The same functions as the mechanisms', so that editor.js opens either
 * (openChooser); choosing starts nothing, « Commencer » does.
 */
// The catalogue's words are the mechanisms' (Changer, Fermer, Commencer…), but for those of the sections.
const X = fr.exercise, C = fr.mechanism.chooser, N = fr.exercise.chooser;
const DIRS = /** @type {Record<string, string>} */ (N.dirs), SHORT = /** @type {Record<string, string>} */ (N.dirsShort), HELP = /** @type {Record<string, string>} */ (N.dirHelp);
export { goLabel };

/** A family's name and section: « Alcools (2.5.8) » → Alcools, 2.5.8; the Mélange's is the figure of its priorities. @param {string} family */
function parts(family) {
  const [, name, section] = /** @type {string[]} */ (/^(.*?)(?: \((.*)\))?$/.exec(/** @type {Record<string, string>} */ (X.levels)[family]));
  return { name, section: section ?? N.mixSection };
}
/** A level's family and direction: alkanes → alkanes, both ways; alkanes-name → alkanes, to name only. @param {string} level @returns {[string, string]} */
export const choiceOf = (level) => { const [family, only] = level.split('-'); return [family, only ?? 'both']; };
/** The level of a family in a direction: both ways, the link of today. @param {string} family @param {string} dir */
export const levelOf = (family, dir) => (dir === 'both' ? family : `${family}-${dir}`);
/** The sentence of a direction. @param {string} dir */
export const styleSentence = (dir) => `<strong>${DIRS[dir]}.</strong> ${HELP[dir]}`;

// What each direction makes the student do (16 × 16): both ways, a name (lines of text), a drawing (the pencil of
// a mechanism's Complet).
const ICONS = /** @type {Record<string, string>} */ ({
  both: '<path d="M2 5 H13 M10.5 2.5 L13 5 L10.5 7.5 M14 11 H3 M5.5 8.5 L3 11 L5.5 13.5"/>',
  name: '<path d="M2 4 H14 M2 8 H11 M2 12 H8"/>',
  draw: '<path d="M3 13 L4 10 L11 3 L13 5 L6 12 Z M9.5 4.5 L11.5 6.5"/>',
});
/** @param {string} dir */
const icon = (dir) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[dir]}</svg>`;

// 0.6 px a unit, one scale for every card's molecule: a chain of 8 is about 120 px wide (index.html, .tile .mol).
const SCALE = 0.6;
/** @param {import('../model.js').Doc} doc */
function drawing(doc) {
  const { markup, layout } = renderDoc(doc, { plain: true });
  const b = docBounds(doc, layout) ?? { l: 0, t: 0, r: 0, b: 0 }, pad = 4;
  const [w, h] = [b.r - b.l + 2 * pad, b.b - b.t + 2 * pad];
  return `<svg viewBox="${(b.l - pad).toFixed(2)} ${(b.t - pad).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" width="${(w * SCALE).toFixed(1)}" height="${(h * SCALE).toFixed(1)}" aria-hidden="true">${markup}</svg>`;
}
/** @type {Map<string, any>} */
const EXAMPLES = new Map();
/**
 * A level's example, from its first series: a simple one, 5 to 8 carbons and a locant in its name, the shortest name;
 * the Mélange's carries two families, an unsaturation and a suffix. Drawn once: 11 series take a fifth of a second.
 * @param {string} level
 * @returns {{name: string, doc: import('../model.js').Doc, naming: any, svg: string}}
 */
export function example(level) {
  if (!EXAMPLES.has(level)) {
    const items = series(level, 1).items;
    const carbons = (/** @type {any} */ it) => it.doc.atoms.filter((/** @type {any} */ a) => a.element === 'C').length;
    const pool = level === 'mix' ? items.filter((it) => it.naming.suffix.end && it.naming.doubles.length + it.naming.triples.length) : items;
    const simple = pool.filter((it) => carbons(it) >= 5 && carbons(it) <= 8 && /\d/.test(it.name));
    const it = (simple.length ? simple : pool.length ? pool : items).reduce((a, b) => (b.name.length < a.name.length ? b : a));
    EXAMPLES.set(level, { name: it.name, doc: it.doc, naming: it.naming, svg: drawing(it.doc) });
  }
  return EXAMPLES.get(level);
}

/**
 * The choice card under the progress: the section, the family; the direction's chip, which opens the catalogue on
 * the directions, and Changer; Revenir to the series left.
 * @param {string} level @param {string} [back]
 */
export function choiceCard(level, back) {
  const [family, dir] = choiceOf(level);
  const { name, section } = parts(family);
  return `<div class="choice naming" data-family="all"><div><div class="fam">${N.line(section)}</div><div class="name">${name}</div></div>
    <div class="row"><button type="button" class="chip" data-ex="styles" aria-label="${N.dirOf(DIRS[dir])}">${icon(dir)}${DIRS[dir]}</button><button type="button" data-ex="choose">${C.change}</button></div>
    ${back ? `<button type="button" class="undo" data-ex="back"><span aria-hidden="true">‹ </span>${C.back(back)}</button>` : ''}
  </div>`;
}

/**
 * The details of the card chosen: its section and family, its directions as radios (pills with their short names on
 * a standing tablet), the chosen one's sentence shown, both ways recommended; how many questions; then the go button.
 * @param {string} family @param {string} dir @param {string} level the series under way, as its link names it
 * (seriesId) @param {boolean} narrow @param {number} [count] the length chosen
 */
export function detail(family, dir, level, narrow, count = 10) {
  const { name, section } = parts(family);
  const next = levelOf(family, dir);
  const dirs = Object.keys(DIRS).map((d) => `<label class="style"><input type="radio" name="style" value="${d}"${d === dir ? ' checked' : ''} aria-describedby="sd-${d}">${icon(d)}<span class="t">${narrow ? SHORT[d] : DIRS[d]}${d === 'both' ? `<span class="badge recommended">${C.recommended}</span>` : ''}</span><span class="m" id="sd-${d}">${HELP[d]}</span></label>`).join('');
  return `<div class="fam" data-family="all">${N.line(section)}</div><h3>${name}</h3>
    <fieldset class="styles${narrow ? ' pills' : ''}"><legend class="label">${C.practise}</legend>${dirs}</fieldset>${narrow ? `<p class="desc" id="style-desc">${styleSentence(dir)}</p>` : ''}
    ${countPills(count)}
    <div class="go"><button type="button" class="primary" data-go="${next}" data-count="${count}">${goLabel(seriesId(next, count), level)}</button></div>`;
}

/**
 * The sheet: its title and Fermer; a card per level in the order of the course, the Mélange last; the details of the
 * series chosen.
 * @param {string} level the series chosen @param {boolean} narrow a standing tablet or a phone
 * @param {string} [under] the series under way, as its link names it: none when the Exercice menu opens the catalogue
 * (SPEC) @param {number} [count] its length
 */
export function sheet(level, narrow, under = level, count = 10) {
  const [family, dir] = choiceOf(level);
  const tiles = LEVELS.map((l) => {
    const { name, section } = parts(l), ex = example(l), busy = !!under && l === family;
    return `<label class="tile nm${l === 'mix' ? ' mix' : ''}"><input type="radio" name="rx" value="${l}"${l === family ? ' checked' : ''}${busy ? ' aria-current="true"' : ''}><span class="mol">${ex.svg}</span><span class="sec">${l === 'mix' ? N.mixLine : section}</span><span class="t">${name}${busy ? `<span class="badge current">${C.current}</span>` : ''}</span><span class="c">${ex.name}</span></label>`;
  }).join('');
  return `<div class="sheet-in"><div class="sheet-head"><h2 id="sheet-title">${C.title}</h2><button type="button" class="close" data-close>${C.close}</button></div>
    <div class="sheet-body"><div class="cat"><fieldset><legend class="sr-only">${C.title}</legend><p class="intro">${N.intro}</p><div class="tiles naming">${tiles}</div></fieldset></div>
    <div class="detail" id="chooser-detail">${detail(family, dir, under, narrow, count)}</div></div></div>`;
}
