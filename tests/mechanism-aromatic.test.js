import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkDoc } from '../src/checks.js';
import { targetValence } from '../src/chem.js';
import { checkMechanism, label, parts } from '../src/mechanism/check.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';
import { LEVELS, series } from '../src/mechanism/generate.js';
import { arene, outcome } from '../src/mechanism/reactions.js';
import { fr } from '../src/i18n/fr.js';

// Phases 39 and 40: benzene's substitutions as the course draws them (SPEC, Composés aromatiques): figures 8.11 to
// 8.15, step 2 only, on two lines, the teacher's choices and table « Types de SE+ » (2026-11-30).

/** @typedef {ReturnType<typeof builder>} B @typedef {{id: string, lp: string[]}} Atom @typedef {import('../src/model.js').Anchor} Anchor */

/**
 * The groups C0 carries, drawn from their first atom at (x, y), the rest roughly right of it: only the bonds count to
 * the correction, not where the atoms stand. @type {Record<string, (b: B, x: number, y: number) => Atom>}
 */
const GROUP = {
  Br: (b, x, y) => b.atom('Br', x, y, 0, 3),
  Cl: (b, x, y) => b.atom('Cl', x, y, 0, 3),
  NO2: (b, x, y) => { const n = b.atom('N', x, y, 1); b.bond(n, b.atom('O', x + 40, y - 30, 0, 2), 2); b.bond(n, b.atom('O', x + 40, y + 30, -1, 3)); return n; },
  SO3H: (b, x, y) => {
    const s = b.atom('S', x, y);
    b.bond(s, b.atom('O', x + 30, y - 40, 0, 2), 2); b.bond(s, b.atom('O', x + 30, y + 40, 0, 2), 2); b.bond(s, b.atom('O', x + 40, y, 0, 2));
    return s;
  },
  Et: (b, x, y) => { const c = b.atom('C', x, y); b.bond(c, b.atom('C', x + 40, y)); return c; },
  tBu: (b, x, y) => { const c = b.atom('C', x, y); for (const [dx, dy] of [[40, 0], [0, -40], [20, 35]]) b.bond(c, b.atom('C', x + dx, y + dy)); return c; },
  COMe: (b, x, y) => { const c = b.atom('C', x, y); b.bond(c, b.atom('O', x, y - 40, 0, 2), 2); b.bond(c, b.atom('C', x + 40, y)); return c; },
};

/**
 * A benzene ring in Kekulé, centred on (cx, cy), C0 on the right: its double bonds (pairs of ring indices), the
 * carbon that carries the + (−1: none), and on C0 the group (none on benzene): up right with an H down right on a
 * resonance form (sp3), straight right on the product.
 * @param {B} b @param {number} cx @param {number} cy @param {[number, number][]} doubles @param {number} plus
 * @param {string} group @param {boolean} [sp3]
 */
function ring(b, cx, cy, doubles, plus, group, sp3 = false) {
  // Vertex k at 60k degrees on a circle of one bond length (GR-3.2.1): C0 right, C1 down right, then clockwise.
  const c = [0, 1, 2, 3, 4, 5].map((k) => b.atom('C', M.r2(cx + 40 * Math.cos((k * Math.PI) / 3)), M.r2(cy + 40 * Math.sin((k * Math.PI) / 3)), k === plus ? 1 : 0));
  const bonds = [0, 1, 2, 3, 4, 5].map((k) => b.bond(c[k], c[(k + 1) % 6], doubles.some(([p, q]) => (p === k && q === (k + 1) % 6) || (q === k && p === (k + 1) % 6)) ? 2 : 1));
  /** @type {Atom | null} */ let h = null;
  let ch = '';
  if (group) {
    // Two bonds 30° each side of the ring's radius, or one along it.
    b.bond(c[0], GROUP[group](b, M.r2(cx + (sp3 ? 74.64 : 80)), cy - (sp3 ? 20 : 0)));
    if (sp3) { h = b.atom('H', M.r2(cx + 74.64), cy + 20); ch = b.bond(c[0], h); }
  }
  /** The bond between ring carbons k and k + 1. @param {number} k */
  const bond = (k) => bonds[k % 6];
  return { c, bond, h, ch };
}

/**
 * MX₃ (FeBr₃, AlCl₃), its X up, right and down; MX₄⁻ with a fourth X on its left, the one given (the X⁺ of a complex)
 * or a new one. @param {B} b @param {number} x @param {number} y @param {Atom | 'new' | null} left @param {string} m @param {string} hal
 */
function metal(b, x, y, left, m, hal) {
  const at = b.atom(m, x, y, left ? -1 : 0);
  for (const [dx, dy] of [[0, -40], [40, 0], [0, 40]]) b.bond(at, b.atom(hal, x + dx, y + dy, 0, 3));
  if (!left) return { m: at, on: at, bond: '' };
  const on = left === 'new' ? b.atom(hal, x - 40, y, 0, 3) : left;
  return { m: at, on, bond: b.bond(on, at) };
}

/**
 * What each figure adds to step 2: the group on C0; what benzene attacks, drawn from x (to: its atom; breaks, gets:
 * the bond that breaks toward an atom, and its role); the base, from x (its electrons and their atom); what it gives.
 * @typedef {{group: string, e: (b: B, x: number) => {to: Atom, breaks?: string, gets?: Atom, role?: string},
 *   base: (b: B, x: number) => {from: Anchor, atom: Atom}, by: (b: B, x: number) => void}} Figure
 */
/** H₂O, the base of the nitration and the sulfonation (the teacher's table), and the H₃O⁺ it gives. */
const WATER = {
  base: (/** @type {B} */ b, /** @type {number} */ x) => { const o = b.atom('O', x, 0, 0, 2); return { from: { mark: o.lp[0] }, atom: o }; },
  by: (/** @type {B} */ b, /** @type {number} */ x) => { const o = b.atom('O', x + 40, 0, 1, 1); for (const [dx, dy] of [[0, 0], [80, 0], [40, 40]]) b.bond(o, b.atom('H', x + dx, dy)); },
};
/** AlCl₄⁻ beside what AlCl₃ made, the base of Friedel-Crafts, and the HCl + AlCl₃ it gives (figures 8.14, 8.15). */
const ALUMINIUM = {
  base: (/** @type {B} */ b, /** @type {number} */ x) => { const m = metal(b, x + 40, 0, 'new', 'Al', 'Cl'); return { from: { bond: m.bond }, atom: m.on }; },
  by: (/** @type {B} */ b, /** @type {number} */ x) => { b.bond(b.atom('H', x, 0), b.atom('Cl', x + 40, 0, 0, 3)); b.plus(x + 75); metal(b, x + 120, 0, null, 'Al', 'Cl'); },
};
/** @type {Record<string, Figure>} */
const FIGURES = {
  // Figure 8.11: Br–Br⁺–FeBr₃⁻, its Br⁺ leaving with FeBr₃ as FeBr₄⁻, the base.
  '8.11': {
    group: 'Br',
    e: (b, x) => { const to = b.atom('Br', x, 0, 0, 3), gets = b.atom('Br', x + 40, 0, 1, 2); metal(b, x + 80, 0, gets, 'Fe', 'Br'); return { to, breaks: b.bond(to, gets), gets, role: 'leaving' }; },
    base: (b, x) => { const m = metal(b, x + 40, 0, 'new', 'Fe', 'Br'); return { from: { bond: m.bond }, atom: m.on }; },
    by: (b, x) => { b.bond(b.atom('H', x, 0), b.atom('Br', x + 40, 0, 0, 3)); b.plus(x + 75); metal(b, x + 120, 0, null, 'Fe', 'Br'); },
  },
  // Figure 8.12: NO₂⁺, a π bond of N=O toward its O.
  '8.12': {
    group: 'NO2', ...WATER,
    e: (b, x) => { const o = b.atom('O', x, 0, 0, 2), to = b.atom('N', x + 40, 0, 1), gets = b.atom('O', x + 80, 0, 0, 2); b.bond(o, to, 2); return { to, breaks: b.bond(to, gets, 2), gets, role: 'nitronium' }; },
  },
  // Figure 8.13: HSO₃⁺, HO–S⁺(=O)₂.
  '8.13': {
    group: 'SO3H', ...WATER,
    e: (b, x) => { const to = b.atom('S', x, 0, 1); b.bond(to, b.atom('O', x, -40, 0, 2), 2); b.bond(to, b.atom('O', x, 40, 0, 2), 2); b.bond(to, b.atom('O', x + 40, 0, 0, 2)); return { to }; },
  },
  // Figure 8.14, a primary halide: CH₃CH₂–Cl⁺–AlCl₃⁻, its Cl⁺ leaving with AlCl₃ as AlCl₄⁻.
  '8.14 primaire': {
    group: 'Et', ...ALUMINIUM,
    e: (b, x) => { const to = b.atom('C', x, 0), gets = b.atom('Cl', x + 40, 0, 1, 2); b.bond(to, b.atom('C', x - 20, -35)); metal(b, x + 80, 0, gets, 'Al', 'Cl'); return { to, breaks: b.bond(to, gets), gets, role: 'leaving' }; },
  },
  // Figure 8.14, a tertiary halide: (CH₃)₃C⁺ and AlCl₄⁻.
  '8.14 tertiaire': {
    group: 'tBu', ...ALUMINIUM,
    e: (b, x) => { const to = b.atom('C', x, 0, 1); for (const [dx, dy] of [[40, 0], [-20, -35], [-20, 35]]) b.bond(to, b.atom('C', x + dx, dy)); b.plus(x + 70); metal(b, x + 140, 0, 'new', 'Al', 'Cl'); return { to }; },
  },
  // Figure 8.15: the acylium ion CH₃–C⁺=O, as the teacher's table writes it, and AlCl₄⁻.
  '8.15': {
    group: 'COMe', ...ALUMINIUM,
    e: (b, x) => { const to = b.atom('C', x, 0, 1); b.bond(to, b.atom('O', x + 20, -35, 0, 2), 2); b.bond(to, b.atom('C', x + 20, 35)); b.plus(x + 70); metal(b, x + 140, 0, 'new', 'Al', 'Cl'); return { to }; },
  },
};

const Y2 = 220; // the second line, far enough below the first for model.js regions

/**
 * Step 2 of a substitution by hand, as the teacher wants it (SPEC):
 * - line 1: benzene + E → (a π bond to E's atom; the bond that breaks, if any) form 1 + the base → (the base to the H;
 *   C–H to C–C⁺) the product + what the base gives;
 * - line 2: form 1 ↔ form 2 ↔ form 3, the double bond next to C⁺ toward the bond it makes with it.
 * @param {Figure} fig
 */
function byHand(fig) {
  const b = builder();
  const A = fr.mechanism.aromatic, g = fig.group;
  b.text(60, -70, A.lines[0], 14);
  // Line 1: each state in its own room, 380 wide.
  const benzene = ring(b, 40, 0, [[0, 1], [2, 3], [4, 5]], -1, '');
  b.plus(115);
  const e = fig.e(b, 150);
  b.step(400, 480, fr.mechanism.slow);
  const form = ring(b, 540, 0, [[2, 3], [4, 5]], 1, g, true);
  b.plus(660);
  const base = fig.base(b, 700);
  b.step(880, 960, fr.mechanism.fast);
  ring(b, 1020, 0, [[0, 1], [2, 3], [4, 5]], -1, g);
  b.plus(1150);
  fig.by(b, 1190);
  // Line 2.
  b.text(115, Y2 - 70, A.lines[1], 14);
  const f1 = ring(b, 40, Y2, [[2, 3], [4, 5]], 1, g, true);
  b.step(170, 250, '', '', Y2);
  const f2 = ring(b, 320, Y2, [[1, 2], [4, 5]], 3, g, true);
  b.step(450, 530, '', '', Y2);
  const f3 = ring(b, 600, Y2, [[1, 2], [3, 4]], 5, g, true);
  const h = /** @type {Atom} */ (form.h);
  /** @type {[string, Anchor, Anchor, [string, string] | null][]} */
  const moves = [
    ['ring', { bond: benzene.bond(0) }, { atom: e.to.id }, [benzene.c[0].id, e.to.id]],
    ...(e.breaks && e.gets ? [/** @type {typeof moves[number]} */ ([e.role ?? '', { bond: e.breaks }, { atom: e.gets.id }, null])] : []),
    ['proton', base.from, { atom: h.id }, [base.atom.id, h.id]],
    ['aromatic', { bond: form.ch }, { bond: form.bond(0) }, [form.c[0].id, form.c[1].id]],
    ['shift', { bond: f1.bond(2) }, { bond: f1.bond(1) }, [f1.c[1].id, f1.c[2].id]],
    ['shift', { bond: f2.bond(4) }, { bond: f2.bond(3) }, [f2.c[3].id, f2.c[4].id]],
  ];
  for (const [, from, to] of moves) b.arrow(from, to);
  const doc = b.done();
  doc.reactionArrows[2].kind = 'resonance';
  doc.reactionArrows[3].kind = 'resonance';
  /** @type {import('../src/mechanism/check.js').Mechanism} */
  const answer = {
    doc,
    roles: Object.fromEntries(doc.curvedArrows.map((c, i) => [c.id, moves[i][0]])),
    forms: Object.fromEntries(doc.curvedArrows.flatMap((c, i) => { const p = moves[i][3]; return p ? [[c.id, p]] : []; })),
    titles: A.steps, names: A.states, product: 2,
  };
  return { answer, form, f1, f2, f3 };
}

/** Figure 8.11, the bromation. */
const figure811 = () => byHand(FIGURES['8.11']);

/** An item of the bromation, its arrows asked (Flèches). @param {import('../src/mechanism/check.js').Mechanism} answer */
const itemOf = (answer) => /** @type {import('../src/mechanism/generate.js').Item} */ (/** @type {unknown} */ ({ reaction: 'aromatichalogenation', style: 'arrows', x: 'Br', answer, steps: [1, 2, 3, 4] }));

/** What the student is told of a drawing: its one line, or right. @param {M.Doc} doc */
function told(doc) {
  const { answer } = figure811();
  const a = answerMechanism(itemOf(answer), doc);
  return a.verdict === 'right' ? 'right' : a.lines[0];
}

test('Fe and Al: three bonds, four as Fe⁻ or Al⁻ (FeBr₄⁻, AlCl₄⁻), as Zn and B', () => {
  for (const el of ['Fe', 'Al']) {
    assert.equal(targetValence(el), 3);
    assert.equal(targetValence(el, -1), 4);
  }
});

test('Figure 8.11 by hand: right by its own correction, and no warning (octets, charges, resonance)', () => {
  const { answer } = figure811();
  assert.deepEqual(checkMechanism(answer.doc, answer), []);
  assert.deepEqual(checkDoc(answer.doc), []);
  const { states, ys } = M.regions(answer.doc);
  assert.equal(ys.length, 2);
  assert.equal(states.length, 6);
  // Each species by its name, as the messages say them: the catalyst given back is FeBr₃.
  const names = (/** @type {number} */ k) => parts(answer.doc, states[k]).map((p) => label(p.g));
  assert.deepEqual(names(0), ['benzène', 'Br–Br–FeBr₃']);
  assert.deepEqual(names(1).slice(1), ['FeBr₄⁻']);
  assert.deepEqual(names(2), ['bromobenzène', 'HBr', 'FeBr₃']);
});

test('An arrow drawn to C⁺ stands for the C–C⁺ bond it makes, and the other way round', () => {
  const { answer, form, f1 } = figure811();
  const doc = structuredClone(answer.doc);
  const [, , , aromatic, shift1] = doc.curvedArrows;
  aromatic.to = { atom: form.c[1].id };
  shift1.to = { atom: f1.c[1].id };
  assert.equal(told(doc), 'right');
});

test('Each arrow forgotten has its message, said where it is (Étape 2a, 2b, Forme limite 1)', () => {
  const { answer } = figure811();
  const without = (/** @type {number} */ k) => { const d = structuredClone(answer.doc); d.curvedArrows.splice(k, 1); return d; };
  assert.equal(told(without(0)), 'Étape 2a : Il manque la flèche d’une double liaison du cycle vers le Br de Br–Br–FeBr₃ : le benzène, nucléophile, attaque l’électrophile.');
  // The rule of the halogens' X–X (figure 7.23), read again with Br–Br⁺ of the complex (CLAUDE.md).
  assert.equal(told(without(1)), 'Étape 2a : Il manque la flèche de la liaison Br–Br vers le brome : sans elle, le Br aurait deux liaisons.');
  assert.equal(told(without(2)), 'Étape 2b : Il manque la flèche de la base, FeBr₄⁻, vers le H du carbone sp³ du cycle : en partant, ce H rend au cycle son aromaticité.');
  assert.equal(told(without(3)), 'Étape 2b : Il manque la flèche de la liaison C–H vers la liaison C–C⁺ : ses électrons reforment la double liaison, et le cycle redevient aromatique.');
  assert.equal(told(without(4)), 'Forme limite 1 : Il manque la flèche de la double liaison voisine du carbocation vers la liaison C–C⁺ : la charge + passe deux carbones plus loin, ce qui donne la forme limite suivante.');
});

test('Two forms joined by →, or a step by ↔, is said; ⇌ and → stay free', () => {
  const { answer } = figure811();
  const arrow = structuredClone(answer.doc);
  arrow.reactionArrows[2].kind = 'forward';
  assert.equal(told(arrow), 'Forme limite 1 : Deux formes limites se relient par une flèche de résonance ↔ : seuls les électrons se déplacent, aucun atome.');
  const resonance = structuredClone(answer.doc);
  resonance.reactionArrows[0].kind = 'resonance';
  assert.equal(told(resonance), 'Étape 2a : Une flèche de résonance ↔ relie deux formes limites ; une étape de réaction se note →.');
  // A hydration's ⇌ drawn as →, still right.
  const [it] = series('hydration-complete', 1, 1).items;
  const doc = structuredClone(it.answer.doc);
  for (const r of doc.reactionArrows) r.kind = 'forward';
  assert.deepEqual(checkMechanism(doc, it.answer), []);
});

test('A form with its + on the wrong carbon, or a double bond missing, is said, as a state', () => {
  const { answer, f2, f3 } = figure811();
  const meta = structuredClone(answer.doc);
  // From C5, ortho to the sp³ carbon, to C2, meta.
  /** @type {M.Atom} */ (M.findAtom(meta, f3.c[5].id)).charge = 0;
  /** @type {M.Atom} */ (M.findAtom(meta, f3.c[2].id)).charge = 1;
  assert.equal(told(meta), 'Forme limite 3 : La charge + d’un ion benzénium est en ortho ou en para du carbone sp³ : sur son voisin dans la forme 1, puis deux carbones plus loin à chaque forme limite.');
  const single = structuredClone(answer.doc);
  /** @type {M.Bond} */ (M.findBond(single, f2.bond(4))).order = 1;
  assert.equal(told(single), 'Forme limite 2 : Vérifiez les doubles liaisons du cycle : le carbone sp³ et le C⁺ n’en ont aucune, les quatre autres carbones en forment deux.');
});

// ---------- Phase 40: the generator ----------

const AROMATIC = ['aromatichalogenation', 'nitration', 'sulfonation', 'alkylation', 'acylation'];
/** @typedef {import('../src/mechanism/generate.js').Item} Item */
/** The first item of a level whose variant is x. @param {string} level @param {string} x */
const itemWith = (level, x) => /** @type {Item} */ (series(level, 1).items.find((i) => i.x === x));

test('Five reactions under « Composés aromatiques », each in the five styles of a mechanism', () => {
  for (const r of AROMATIC) {
    assert.deepEqual(LEVELS.filter((l) => l.startsWith(`${r}-`)).map((l) => l.split('-')[1]), ['progressive', 'arrows', 'structures', 'complete', 'product']);
    assert.ok(fr.mechanism.reactions[/** @type {'nitration'} */ (r)]);
  }
  assert.equal(fr.mechanism.families.aromatic, 'Composés aromatiques');
});

test('The generator draws figures 8.11 to 8.15 as they are built by hand, each right against the other', () => {
  for (const [level, x, figure] of [['aromatichalogenation', 'BrFe', '8.11'], ['nitration', '', '8.12'], ['sulfonation', '', '8.13'],
    ['alkylation', 'Et', '8.14 primaire'], ['alkylation', 'tBu', '8.14 tertiaire'], ['acylation', 'Me', '8.15']]) {
    const { answer } = byHand(FIGURES[figure]);
    const it = itemWith(`${level}-arrows`, x);
    assert.deepEqual(checkMechanism(it.answer.doc, answer), [], figure);
    assert.deepEqual(checkMechanism(answer.doc, it.answer), [], figure);
    assert.deepEqual(checkDoc(it.answer.doc), [], figure);
  }
});

test('Each variant names its product; the series take turns among the variants', () => {
  const products = (/** @type {string} */ r) => [...new Set(series(`${r}-product`, 1).items.map((i) => i.product))].sort();
  assert.deepEqual(products('aromatichalogenation'), ['bromobenzène', 'chlorobenzène']);
  assert.deepEqual(products('nitration'), ['nitrobenzène']);
  assert.deepEqual(products('sulfonation'), ['acide benzènesulfonique']);
  assert.deepEqual(products('alkylation'), ['isopropylbenzène', 'tert-butylbenzène', 'toluène', 'éthylbenzène'].sort());
  assert.deepEqual(products('acylation'), ['1-phénylpropan-1-one', 'acétophénone']);
  assert.deepEqual([...new Set(series('aromatichalogenation-arrows', 1).items.map((i) => i.reagent))].sort(), ['Br₂ + FeBr₃', 'Cl₂ + AlCl₃', 'Cl₂ + FeCl₃']);
});

test('Seeds 1 to 40 of each Progressif, which goes through the five styles: drawn, each item right by its own correction', () => {
  // The seed turns the variants only: each style's own levels draw the same items (a script ran them all for the PR).
  for (const r of AROMATIC) for (let s = 1; s <= 40; s++) {
    const { items } = series(`${r}-progressive`, s);
    assert.deepEqual(items.map((i) => i.style), ['arrows', 'arrows', 'arrows', 'structures', 'structures', 'structures', 'complete', 'complete', 'product', 'product'], `${r} ${s}`);
    for (const it of items) assert.equal(answerMechanism(it, it.answer.doc).verdict, 'right', `${r} ${s}`);
  }
});

test('Each style takes away what it asks for; Structures and Complet, form 1 of the second line too', () => {
  const kept = (/** @type {M.Doc} */ d) => M.regions(d).states.map((s) => s.length > 0);
  const bromation = (/** @type {string} */ style) => series(`aromatichalogenation-${style}`, 1).items[0];
  const arrows = bromation('arrows');
  assert.deepEqual(kept(arrows.given), [true, true, true, true, true, true]);
  assert.equal(arrows.given.curvedArrows.length, 0);
  assert.deepEqual(arrows.steps, [1, 2, 3, 4]);
  const structures = bromation('structures');
  assert.deepEqual(kept(structures.given), [true, false, false, false, false, false]);
  assert.equal(structures.given.curvedArrows.length, 2); // step 2a's: the π bond, and Cl–Cl⁺ or Br–Br⁺
  const complete = bromation('complete');
  assert.deepEqual(kept(complete.given), [true, false, false, false, false, false]);
  assert.equal(complete.given.curvedArrows.length, 0);
  // The titles of both lines stay.
  for (const it of [structures, complete]) assert.deepEqual(it.given.texts.filter((t) => t.size).map((t) => t.text), fr.mechanism.aromatic.lines);
});

test('Produit: the conditions over the arrow as the exam scheme writes them; an acyl chloride drawn there', () => {
  const alkyl = itemWith('alkylation-product', 'Et');
  assert.equal(alkyl.given.reactionArrows[0].above, 'CH₃CH₂Cl + AlCl₃');
  const acyl = itemWith('acylation-product', 'Me');
  const [arrow] = acyl.given.reactionArrows;
  assert.deepEqual([arrow.above, arrow.below], ['', '+ AlCl₃']);
  // CH₃COCl over the arrow, in no state: C, O, Cl and C.
  const over = acyl.given.atoms.filter((t) => !M.regions(acyl.given).states.some((s) => s.includes(t.id)));
  assert.deepEqual(over.map((t) => t.element).sort(), ['C', 'C', 'Cl', 'O']);
  // HCl may be drawn beside the product, or not.
  const bare = structuredClone(acyl.answer.doc);
  for (const id of acyl.answer.optional ?? []) M.removeAtom(bare, id);
  assert.equal(answerMechanism(acyl, bare).verdict, 'right');
});

test('Sulfonation: HSO₄⁻ as the base is right too (the teacher); the nitration takes H₂O alone (the table)', () => {
  const it = series('sulfonation-complete', 1).items[0];
  assert.equal(it.also?.length, 1);
  const other = /** @type {import('../src/mechanism/check.js').Mechanism} */ (it.also?.[0]);
  assert.deepEqual(parts(other.doc, M.regions(other.doc).states[1]).map((p) => label(p.g)).slice(1), ['HSO₄⁻']);
  assert.equal(answerMechanism(it, other.doc).verdict, 'right');
  assert.ok(series('nitration-complete', 1).items.every((i) => !i.also));
  assert.ok(series('sulfonation-product', 1).items.every((i) => !i.also));
});

test('A product of another substitution is named', () => {
  const it = itemWith('aromatichalogenation-product', 'BrFe');
  const doc = structuredClone(it.given);
  const nitro = /** @type {M.Doc} */ (outcome(/** @type {M.Doc} */ (arene('', 0)?.doc), 'nitration'));
  M.paste(doc, M.extract(nitro, new Set(nitro.atoms.map((t) => t.id))), 400, 0);
  assert.equal(answerMechanism(it, doc).lines[0], 'Produit : Votre produit : nitrobenzène. C’est le produit de la nitration, pas celui de l’halogénation du benzène.');
});

test('The solution says step 1, given done, then step 2, the forms and why H leaves', () => {
  const steps = (/** @type {string} */ level, /** @type {string} */ x) => solution(itemWith(level, x)).steps;
  const tert = steps('alkylation-complete', 'tBu');
  assert.match(tert[0], /^Étape 1 \(donnée\) : AlCl₃, un acide de Lewis, arrache le Cl du 2-chloro-2-méthylpropane : il se forme le carbocation tertiaire/);
  assert.match(tert[1], /^Étape 2a, lente : une double liaison du benzène \(nucléophile\) attaque l’électrophile, le carbocation\./);
  assert.match(tert[2], /AlCl₄⁻, la base, arrache le H.*Produit : tert-butylbenzène\.$/);
  assert.equal(tert[3], 'Le catalyseur AlCl₃ est régénéré.');
  assert.ok(tert[4].includes('ortho') && tert[5].includes('figure 8.10'));
  assert.match(steps('nitration-arrows', '')[2], /^Étape 2b, rapide : H₂O, la base/);
  assert.match(steps('acylation-product', 'Et')[0], /^Avec CH₃CH₂COCl \+ AlCl₃, .*Produit : 1-phénylpropan-1-one\.$/);
});
