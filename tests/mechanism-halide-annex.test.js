import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { nameOf } from '../src/naming/namer.js';
import { angleOf, sub } from '../src/geometry.js';
import { outcome, pathOf } from '../src/mechanism/reactions.js';
import { answerMechanism, answerPathway, solution } from '../src/mechanism/exercise.js';
import { series } from '../src/mechanism/generate.js';

// Phase 22: the SN2 of CN⁻, HS⁻ and NH₃ (tables 9.2, 9.3 and 12.7, exemple 9.2), named by annexe C.

/** A molecule written in SMILES as a drawing, its atoms one bond apart. @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** The product's name, or null. @param {string} smiles @param {string} nu */
const made = (smiles, nu) => { const out = outcome(drawn(smiles), 'sn2', nu); return out && nameOf(toGraph(out)).name; };

test('SN2: CN⁻ makes a nitrile, HS⁻ a thiol (table 9.2); NH₃ in excess an amine, on a primary carbon (table 12.7)', () => {
  assert.equal(made('CCBr', 'CN'), 'propanenitrile');
  assert.equal(made('CC(C)Br', 'SH'), 'propane-2-thiol');
  assert.equal(made('CCCl', 'NH3'), 'éthanamine'); // exemple 9.2 a
  assert.equal(made('CBr', 'NH3'), 'méthanamine');
  assert.equal(made('CC(C)Br', 'NH3'), null); // « préférablement primaires » (table 12.7)
  assert.equal(made('CC(C)(C)Br', 'CN'), null); // tertiary: too crowded (figure 9.10)
});

test('the nitrile is drawn straight through its sp carbon (ST-2.1, linear)', () => {
  const out = /** @type {M.Doc} */ (outcome(drawn('CCCBr'), 'sn2', 'CN'));
  const n = /** @type {M.Atom} */ (out.atoms.find((t) => t.element === 'N'));
  const [cn] = M.neighbors(out, n.id), c = /** @type {M.Atom} */ (M.findAtom(out, cn));
  const r = /** @type {M.Atom} */ (M.findAtom(out, /** @type {string} */ (M.neighbors(out, cn).find((id) => id !== n.id))));
  const bend = Math.abs(((angleOf(sub(n, c)) - angleOf(sub(c, r)) + 540) % 360) - 180);
  assert.ok(bend < 0.5, `${bend}°`);
});

/**
 * Exemple 9.2 a, flat: NH₃ + chloroéthane → the ethylammonium ion, its three H drawn, + Cl⁻, and NH₃ again, the base
 * (in excess, table 12.7) → éthanamine + NH₄⁺ + Cl⁻. Cl⁻ may be left out past its own step.
 */
function example92() {
  const b = builder();
  const nu = b.atom('N', 0, 0, 0, 1);
  b.plus(40);
  const me = b.atom('C', 80, 20), ca = b.atom('C', 114.64, 0), cl = b.atom('Cl', 149.28, 20, 0, 3);
  b.bond(me, ca);
  const ccl = b.bond(ca, cl);
  b.step(200, 280, '');
  const c1 = b.atom('C', 320, 20), c2 = b.atom('C', 354.64, 0), n = b.atom('N', 389.28, 20, 1);
  b.bond(c1, c2); b.bond(c2, n);
  const h = b.atom('H', 429.28, 20);
  const nh = b.bond(n, h);
  b.bond(n, b.atom('H', 409.28, -14.64)); b.bond(n, b.atom('H', 409.28, 54.64));
  b.plus(470); b.atom('Cl', 500, 0, -1, 4); b.plus(530);
  const base = b.atom('N', 565, 0, 0, 1);
  b.step(600, 680, '');
  const a1 = b.atom('C', 720, 20), a2 = b.atom('C', 754.64, 0), a3 = b.atom('N', 789.28, 20, 0, 1);
  b.bond(a1, a2); b.bond(a2, a3);
  b.plus(830); b.atom('N', 865, 0, 1); b.plus(900);
  const last = b.atom('Cl', 930, 0, -1, 4);
  b.arrow({ mark: nu.lp[0] }, { atom: ca.id });
  b.arrow({ bond: ccl }, { atom: cl.id });
  b.arrow({ mark: base.lp[0] }, { atom: h.id });
  b.arrow({ bond: nh }, { atom: n.id });
  const doc = b.done();
  return { doc, roles: Object.fromEntries(doc.curvedArrows.map((a, i) => [a.id, ['sn2', 'leaving', 'base', 'leaving'][i]])), optional: [last.id], ids: { n } };
}

/** The item a series would make of it. @param {any} ans */
const item = (ans) => /** @type {import('../src/mechanism/generate.js').Item} */ ({
  reaction: 'sn2', style: 'complete', x: 'NH3', substrate: ans.doc, answer: ans, steps: [1, 2],
  alkene: '', reagent: '', product: '', cation: 'primary', given: ans.doc,
});
/** What the exercise says of the example changed by f. @param {any} ans @param {(d: M.Doc) => void} f */
const said = (ans, f) => { const d = structuredClone(ans.doc); f(d); return answerMechanism(item(ans), d).lines[0]; };
const without = (/** @type {number} */ k) => (/** @type {M.Doc} */ d) => { d.curvedArrows.splice(k, 1); };

test('exemple 9.2 a: NH₃ attacks, then NH₃ takes an H of the ammonium ion; each arrow said by what it does', () => {
  const ex = example92();
  assert.deepEqual(checkMechanism(ex.doc, ex), []);
  assert.equal(said(ex, without(0)), 'Étape 1 : Il manque la flèche d’un doublet de NH₃ vers le carbone lié à l’halogène, du côté opposé à l’halogène (SN2).');
  assert.equal(said(ex, without(1)), 'Étape 1 : Il manque la flèche de la liaison C–Cl vers le chlore : sans elle, le C aurait cinq liaisons.');
  // The rules of the SN1's oxonium, read again for the ammonium ion.
  assert.equal(said(ex, without(2)), 'Étape 2 : Il manque la flèche d’un doublet de NH₃ (la base) vers un H de l’ion alkylammonium.');
  assert.equal(said(ex, without(3)), 'Étape 2 : Il manque la flèche de la liaison H–N vers l’azote : sans elle, le H aurait deux liaisons.');
  assert.equal(said(ex, (d) => { d.curvedArrows[2].to = { atom: ex.ids.n.id }; }), 'Étape 2 : NH₃, la base, arrache un H de l’ion alkylammonium : sa flèche pointe vers ce H.');
});

const SEEDS = [1, 2, 3, 4, 5, 6, 7];
const sn2 = SEEDS.flatMap((s) => series('sn2-arrows', s).items);

test('a series: CN⁻, HS⁻ and NH₃ take their turns; NH₃ in two steps, the ammonium ion between them', () => {
  for (const [x, reagent] of [['CN', 'NaCN (DMSO)'], ['SH', 'NaSH (DMF)'], ['NH3', 'NH₃ (excès)']]) {
    const it = /** @type {import('../src/mechanism/generate.js').Item} */ (sn2.find((i) => i.x === x));
    assert.ok(it, x);
    assert.equal(it.reagent, reagent);
    assert.match(it.product, { CN: /nitrile$/, SH: /thiol$/, NH3: /amine$/ }[x], it.product);
    assert.deepEqual(checkMechanism(it.answer.doc, it.answer), [], it.alkene);
  }
  // A valid drawing: every arrow starts on a lone pair or a bond that is there (HS⁻ with its three pairs).
  for (const it of sn2) assert.deepEqual(M.validateDoc(it.answer.doc), [], `${it.x} ${it.alkene}`);
  for (const it of sn2.filter((i) => i.x === 'NH3')) {
    assert.ok(['methyl', 'primary'].includes(it.cation), it.alkene);
    assert.equal(it.answer.doc.reactionArrows.length, 2, it.alkene);
    assert.deepEqual(Object.values(it.answer.roles), ['sn2', 'leaving', 'base', 'leaving'], it.alkene);
  }
});

test('the Produit of NH₃: the amine to draw, NH₄⁺ and X⁻ beside it or not', () => {
  const it = /** @type {import('../src/mechanism/generate.js').Item} */ (SEEDS.flatMap((s) => series('sn2-product', s).items).find((i) => i.x === 'NH3'));
  const bare = structuredClone(it.answer.doc);
  for (const id of it.answer.optional ?? []) M.removeAtom(bare, id);
  assert.equal((it.answer.optional ?? []).length, 2);
  assert.deepEqual(checkMechanism(bare, it.answer), []);
});

test('the solution of NH₃: the SN2, then the deprotonation by NH₃ in excess', () => {
  const it = /** @type {import('../src/mechanism/generate.js').Item} */ (SEEDS.flatMap((s) => series('sn2-complete', s).items).find((i) => i.x === 'NH3'));
  const steps = solution(it).steps;
  assert.equal(steps.length, 3);
  assert.ok(steps[0].includes('ammonium') && steps[1].includes('excès') && steps[1].includes(it.product) && steps[2].includes('inversion'), steps.join('\n'));
});

test('the Voie: HS⁻ and CN⁻, strong nucleophiles and weak bases, make an SN2 on a secondary halide (table 9.11)', () => {
  for (const x of ['I', 'SH', 'CN']) assert.equal(pathOf('secondary', x, false, false), 'sn2', x);
  assert.equal(pathOf('primary', 'NH3', false, false), null); // NH₃ is not in table 9.11
  const items = [1, 2, 3, 4, 5, 6].flatMap((s) => series('competition-pathway', s).items);
  const it = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.reaction === 'sn2' && i.cation === 'secondary' && i.x !== 'I'));
  assert.ok(it, 'a secondary SN2 by HS⁻ or CN⁻');
  assert.match(answerPathway(it, it.given, 'e2').lines[0], new RegExp(`peu basique \\(${{ SH: 'HS⁻', CN: 'CN⁻' }[/** @type {'SH' | 'CN'} */ (it.x)]}\\)`));
  assert.ok(!items.some((i) => i.x === 'NH3'));
});
