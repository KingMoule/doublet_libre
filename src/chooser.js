// @ts-check
import { MIXES, REACTIONS, countsOf, stylesOf } from './mechanism/generate.js';
import { familyOf } from './mechanism/reactions.js';
import { fr } from './i18n/fr.js';

/**
 * The catalogue a mechanism series is chosen in (SPEC, Choisir la série), in place of the Réaction and Style menus:
 * what it offers, drawn from the generator, and its markup as strings. editor.js opens it in a native dialog and
 * answers its events; choosing starts nothing, « Commencer » does.
 */
const MX = fr.mechanism, C = fr.mechanism.chooser;
const T = /** @type {Record<string, string>} */ (MX.families), SHORT = /** @type {Record<string, string>} */ (MX.familyShort);
const NAMES = /** @type {Record<string, string>} */ (MX.reactions), MIXNAMES = /** @type {Record<string, string>} */ (MX.mixes);
const CARDS = /** @type {Record<string, string>} */ (MX.cards), HELP = /** @type {Record<string, string>} */ (MX.styleHelp);
const STYLE = /** @type {Record<string, string>} */ (MX.levels), STYLE_SHORT = /** @type {Record<string, string>} */ (MX.levelsShort);
/** The chapter of each family in the course; the families come in the course's order, the reactions'. */
const CHAPTERS = /** @type {Record<string, number>} */ ({ alkane: 6, alkene: 7, alkyne: 7, halide: 9, alcohol: 10, aromatic: 8 });

/**
 * What the catalogue offers: the two méli-mélos, then each family with its mix (several reactions) and its reactions,
 * each with its styles and whether its mechanism is learned (it has Flèches).
 */
export function catalogue() {
  const families = [...new Set(REACTIONS.map((r) => familyOf(r)))].map((id) => ({
    id, chapter: CHAPTERS[id], mix: MIXES.includes(id) ? `mix-${id}` : null,
    reactions: REACTIONS.filter((r) => familyOf(r) === id).map((r) => ({ id: r, styles: stylesOf(r), mechanism: stylesOf(r).includes('arrows') })),
  }));
  return { mixes: ['mix-all', 'mix-mech'], families };
}
/** The level a choice starts: a reaction in a style, or a mix. @param {string} choice @param {string} style */
export const levelOf = (choice, style) => (choice.startsWith('mix-') ? choice : `${choice}-${style}`);
/** A level's choice and style: hx-arrows → hx, arrows; a mix → itself, its questions mixed. @param {string} level */
export const choiceOf = (level) => /** @type {[string, string]} */ (level.startsWith('mix-') ? [level, 'mixed'] : level.split('-'));
/** Text as the search reads it: no accents, no capitals, subscripts as digits (H₂SO₄ is h2so4). @param {string} s */
const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080)).toLowerCase();
/** What the search looks in: a card's family, name and conditions; a mix, its names. @param {string} choice */
function searchText(choice) {
  const f = familyOfChoice(choice);
  const family = f ? `${T[f]} ${SHORT[f]}` : C.allFamilies;
  return choice.startsWith('mix-') ? `${family} ${C.mixCard} ${MIXNAMES[choice.slice(4)]}` : `${family} ${NAMES[choice]} ${CARDS[choice]}`;
}
/**
 * The cards a search finds, in the catalogue's order: every word typed in the card's text, without accents, H2SO4 for
 * H₂SO₄; nothing typed, all of them.
 * @param {string} query
 */
export function found(query) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  const { families, mixes } = catalogue();
  const all = [...mixes, ...families.flatMap((f) => [...(f.mix ? [f.mix] : []), ...f.reactions.map((r) => r.id)])];
  return all.filter((choice) => words.every((w) => plain(searchText(choice)).includes(w)));
}
/** The family of a choice; none for the méli-mélos. @param {string} choice */
const familyOfChoice = (choice) => (choice === 'mix-all' || choice === 'mix-mech' ? null : choice.startsWith('mix-') ? choice.slice(4) : familyOf(choice));
/** @param {string} choice */
const nameOf = (choice) => (choice.startsWith('mix-') ? (familyOfChoice(choice) ? C.mixCard : MIXNAMES[choice.slice(4)]) : NAMES[choice]);
/** @param {string | null} f */
const familyLine = (f) => (f ? `${T[f]} · ${C.chapter(CHAPTERS[f])}` : C.allFamilies);

// A family's group, drawn as a chemist draws it (30 × 22): a zigzag, C=C, a linear C–C≡C–C then a bend, C–X, C–OH,
// benzene in Kekulé (hexagon of radius 9 at (15, 11), its double bonds moved 27 % toward the centre, trimmed 15 %).
const GROUPS = /** @type {Record<string, string>} */ ({
  alkane: '<path d="M2 15 L9 7 L16 15 L23 7 L28 13"/>',
  alkene: '<path d="M3 15 L11 7 L19 15 L27 7"/><path d="M10.3 10.5 L15.5 15.7"/>',
  alkyne: '<path d="M2 14 H21 L28 7"/><path d="M7 10 H17 M7 18 H17"/>',
  halide: '<path d="M2 16 L9 8 L16 16 L19.5 12"/><text x="24.5" y="15.5">X</text>',
  alcohol: '<path d="M1 16 L7 8 L13 16 L16.5 12"/><text x="23.5" y="15" font-size="9.5">OH</text>',
  aromatic: '<path d="M15 2 L22.8 6.5 V15.5 L15 20 L7.2 15.5 V6.5 Z M15.85 4.92 L19.84 7.23 M19.84 14.77 L15.85 17.08 M9.31 13.3 V8.7"/>',
});
/** @param {string} f */
const glyph = (f) => `<svg viewBox="0 0 30 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" font-family="Arial, sans-serif" font-weight="700" font-size="11" aria-hidden="true">${GROUPS[f].replace(/<text /g, '<text fill="currentColor" stroke="none" text-anchor="middle" ')}</svg>`;
// What each style makes the student do (16 × 16); a mix, its questions shuffled.
const ICONS = /** @type {Record<string, string>} */ ({
  progressive: '<path d="M2 14 H6 V10 H10 V6 H14 V2"/>',
  arrows: '<path d="M3 12 C3 5 11 3.5 13 9"/><path d="M10.4 7.6 L13.1 9.5 L14.2 6.4"/>',
  structures: '<path d="M8 2 L13 5 V11 L8 14 L3 11 V5 Z"/><path d="M6.6 6.6 C6.6 5 9.4 5 9.4 6.7 C9.4 7.9 8 7.9 8 9.2"/><circle cx="8" cy="11" r=".5" fill="currentColor"/>',
  complete: '<path d="M3 13 L4 10 L11 3 L13 5 L6 12 Z M9.5 4.5 L11.5 6.5"/>',
  product: '<path d="M2 8 H9.5 M7.5 5.5 L10 8 L7.5 10.5"/><circle cx="13" cy="8" r="2.2" fill="currentColor"/>',
  reagents: '<path d="M2 12 H12 M10 9.5 L12.5 12 L10 14.5"/><path d="M5.4 4.2 C5.4 2.4 8.6 2.4 8.6 4.3 C8.6 5.6 7 5.6 7 7"/><circle cx="7" cy="8.7" r=".5" fill="currentColor"/>',
  substrate: '<path d="M1.6 5.5 C1.6 3.4 5 3.4 5 5.6 C5 7 3.3 7 3.3 8.6"/><circle cx="3.3" cy="10.8" r=".5" fill="currentColor"/><path d="M7 8 H14 M12 5.5 L14.5 8 L12 10.5"/>',
  pathway: '<path d="M2 8 H6.5 L12.5 3 M6.5 8 L12.5 13"/><path d="M10 2.4 L12.8 2.8 L12.2 5.4 M10 13.6 L12.8 13.2 L12.2 10.6"/>',
  mixed: '<path d="M2 4.5 H4.5 C8 4.5 8 11.5 11.5 11.5 H14 M2 11.5 H4.5 C8 11.5 8 4.5 11.5 4.5 H14"/><path d="M12 2.5 L14 4.5 L12 6.5 M12 9.5 L14 11.5 L12 13.5"/>',
});
/** @param {string} s */
const icon = (s) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[s]}</svg>`;
/** The mark of a reaction whose mechanism is learned: the curved arrow, in the colour the app draws them. */
const mark = () => `<span class="mk" title="${C.mark}">${icon('arrows')}<span class="sr-only">${C.mark}</span></span>`;

/**
 * The choice card of the panel: the family and its chapter, the whole name, the style (a button), Changer; and, after
 * Commencer until the first check, the series left, to go back to.
 * @param {string} level @param {string} [back] the name of the series left
 */
export function choiceCard(level, back) {
  const [choice, style] = choiceOf(level);
  const f = familyOfChoice(choice);
  const styleName = style === 'mixed' ? C.mixed : STYLE[style];
  return `<div class="choice" data-family="${f ?? 'all'}"${choice === 'mix-mech' ? ' data-mech' : ''}>
    <span class="glyph">${f ? glyph(f) : icon(choice === 'mix-mech' ? 'arrows' : 'mixed')}</span>
    <div><div class="fam">${familyLine(f)}</div><div class="name">${nameOf(choice)}</div></div>
    <div class="row"><button type="button" class="chip" data-ex="styles" aria-label="${C.styleOf(style === 'mixed' ? STYLE.mixed : STYLE[style])}">${icon(style)}${styleName}</button><button type="button" data-ex="choose">${C.change}</button></div>
    ${back ? `<button type="button" class="undo" data-ex="back"><span aria-hidden="true">‹ </span>${C.back(back)}</button>` : ''}
  </div>`;
}

/** What « Commencer » says: Continuer on the series under way, which it only closes. @param {string} next @param {string} level */
export const goLabel = (next, level) => (next === level ? C.keep : C.start);
/** How many questions a series may have, 10 by default (SPEC, Dix ou vingt-cinq questions). */
export const COUNTS = [10, 25];
/** A series as its link names it: its level, then its length when not 10 (alcohols-25). @param {string} level @param {number} [count] */
export const seriesId = (level, count = 10) => (count === 10 ? level : `${level}-${count}`);
/** The length of a series, in pills under what is practised. @param {number} count */
export const countPills = (count) => `<fieldset class="styles pills"><legend class="label">${C.length}</legend>${COUNTS.map((n) => `<label class="style"><input type="radio" name="count" value="${n}"${n === count ? ' checked' : ''}><span class="t">${C.questions(n)}</span></label>`).join('')}</fieldset>`;
/** The sentence of a style. @param {string} s */
export const styleSentence = (s) => `<strong>${STYLE[s]}.</strong> ${HELP[s]}`;

/**
 * The details of the card chosen: its family, name and conditions, then its styles as radios (pills on a standing
 * tablet), the chosen one's sentence shown; or, for a mix, what its questions ask. How many questions, then the go
 * button last.
 * @param {string} choice @param {string} style @param {string} level the series under way, as its link names it
 * (seriesId) @param {boolean} narrow @param {number} [count] the length chosen
 */
export function detail(choice, style, level, narrow, count = 10) {
  const f = familyOfChoice(choice);
  const head = `<div class="fam" data-family="${f ?? 'all'}">${familyLine(f)}</div><h3>${choice.startsWith('mix-') ? MIXNAMES[choice.slice(4)] : NAMES[choice]}</h3>`;
  // A level that holds 10 only (the aromatics' mix, the alcohols' E1 in Produit) says why, and starts 10 whatever was
  // chosen.
  const go = (/** @type {string} */ next) => {
    const n = countsOf(next).includes(count) ? count : 10;
    return `${countsOf(next).length > 1 ? countPills(n) : `<p class="desc">${C.onlyTen[next]}</p>`}
      <div class="go"><button type="button" class="primary" data-go="${next}" data-count="${n}">${goLabel(seriesId(next, n), level)}</button></div>`;
  };
  if (choice.startsWith('mix-')) {
    const scope = choice.slice(4);
    const pool = scope === 'all' ? REACTIONS : scope === 'mech' ? REACTIONS.filter((r) => stylesOf(r).includes('arrows')) : REACTIONS.filter((r) => familyOf(r) === scope);
    const mech = pool.filter((r) => stylesOf(r).includes('arrows')).length, way = pool.filter((r) => stylesOf(r).includes('pathway')).length, plain = pool.length - mech - way;
    // What the global reactions ask, those styles they have (the halides': Produit or Réactifs).
    const kinds = ['product', 'reagents', 'substrate'].filter((s) => pool.some((r) => !stylesOf(r).includes('arrows') && stylesOf(r).includes(s)));
    const asks = /** @type {Record<string, string>} */ (C.asksOf);
    return `${head}<p class="cond">${f ? C.drawnFamily(pool.length) : C.drawnOnce(pool.length)}</p>
      <p class="label">${C.asks}</p><ul class="asks">${mech ? `<li><span class="mk">${icon('arrows')}</span><span>${C.askMech(mech)}</span></li>` : ''}${plain ? `<li><span class="mk plain">${icon('product')}</span><span>${C.askPlain(plain, kinds.map((k) => asks[k]))}</span></li>` : ''}${way ? `<li><span class="mk plain">${icon('pathway')}</span><span>${C.askWay}</span></li>` : ''}</ul>${go(choice)}`;
  }
  const styles = stylesOf(choice);
  const picked = styles.includes(style) ? style : styles[0];
  // One style alone: its sentence, no radio.
  const group = styles.length === 1 ? `<p class="label">${C.practise}</p><p class="desc">${styleSentence(picked)}</p>`
    : `<fieldset class="styles${narrow ? ' pills' : ''}"><legend class="label">${C.practise}</legend>${styles.map((s) => `<label class="style"><input type="radio" name="style" value="${s}"${s === picked ? ' checked' : ''} aria-describedby="sd-${s}">${icon(s)}<span class="t">${narrow ? STYLE_SHORT[s] : STYLE[s]}${s === 'progressive' ? `<span class="badge recommended">${C.recommended}</span>` : ''}</span><span class="m" id="sd-${s}">${HELP[s]}</span></label>`).join('')}</fieldset>${narrow ? `<p class="desc" id="style-desc">${styleSentence(picked)}</p>` : ''}`;
  return `${head}<p class="cond">${CARDS[choice]}</p>${group}${go(levelOf(choice, picked))}`;
}

/**
 * The sheet: its head (title, Fermer, a chip per family, the legend of the mark), the catalogue (the two méli-mélos,
 * then each family under its heading, its mix first), and the details of the series chosen.
 * @param {string} level the series chosen @param {boolean} narrow a standing tablet or a phone
 * @param {string} [under] the series under way, as its link names it: none when the Exercice menu opens the catalogue
 * (SPEC) @param {number} [count] its length
 */
export function sheet(level, narrow, under = level, count = 10) {
  const [choice, style] = choiceOf(level);
  const { families, mixes } = catalogue();
  const busy = (/** @type {string} */ id) => !!under && id === choice;
  const radio = (/** @type {string} */ id) => `<input type="radio" name="rx" value="${id}"${id === choice ? ' checked' : ''}${busy(id) ? ' aria-current="true"' : ''}>`;
  const now = (/** @type {string} */ id) => (busy(id) ? `<span class="badge current">${C.current}</span>` : '');
  const all = families.flatMap((f) => f.reactions);
  const top = `<section class="fam-sec" data-family="all"><div class="tiles mixes">${mixes.map((m) => `<label class="tile mixall">${radio(m)}${m === 'mix-mech'
    ? `<span class="mixicon mech">${icon('arrows')}</span>` : `<span class="mixicons" aria-hidden="true">${families.map((f) => `<span class="glyph" data-family="${f.id}">${glyph(f.id)}</span>`).join('')}</span>`}
    <span><span class="t">${MIXNAMES[m.slice(4)]}${now(m)}</span><span class="c">${m === 'mix-mech' ? C.mechLine(all.filter((r) => r.mechanism).length) : C.allLine(all.length)}</span></span></label>`).join('')}</div></section>`;
  const sections = families.map((f) => `<section class="fam-sec" id="sec-${f.id}" data-family="${f.id}"><h3 class="fam-head" tabindex="-1"><span class="glyph">${glyph(f.id)}</span>${T[f.id]} <small>${C.chapterLong(f.chapter)} · ${C.count(f.reactions.length)}</small></h3>
    <div class="tiles">${f.mix ? `<label class="tile mixfam">${radio(f.mix)}<span class="mixicon">${icon('mixed')}</span><span><span class="t">${C.mixCard}${now(f.mix)}</span><span class="c">${C.mixLine(f.reactions.length)}</span></span></label>` : ''}${
    f.reactions.map((r) => `<label class="tile">${radio(r.id)}<span class="t">${NAMES[r.id]}${now(r.id)}</span><span class="c">${CARDS[r.id]}</span>${r.mechanism ? mark() : ''}</label>`).join('')}</div></section>`).join('');
  return `<div class="sheet-in"><div class="sheet-head"><h2 id="sheet-title">${C.title}</h2>
      <label class="sr-only" for="chooser-search">${C.search}</label><input type="search" id="chooser-search" class="search" placeholder="${C.searchHint}" autocomplete="off" autocapitalize="off" spellcheck="false">
      <button type="button" class="close" data-close>${C.close}</button>
      <p class="sr-only" role="status" id="chooser-found"></p>
      <div class="fchips" role="group" aria-label="${C.jump}">${families.map((f) => `<button type="button" class="fchip" data-family="${f.id}" data-jump="${f.id}"><span class="glyph">${glyph(f.id)}</span>${SHORT[f.id]} <small>· ${f.chapter}</small></button>`).join('')}</div>
      <p class="legend"><span class="mk">${icon('arrows')}</span>${C.legend}</p></div>
    <div class="sheet-body"><div class="cat"><fieldset><legend class="sr-only">${C.title}</legend>${top}${sections}</fieldset></div><div class="detail" id="chooser-detail">${detail(choice, style, under, narrow, count)}</div></div></div>`;
}
