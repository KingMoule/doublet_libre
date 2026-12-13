import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { nameOf } from '../src/naming/namer.js';
import { elimination, outcome } from '../src/mechanism/reactions.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';
import { LEVELS, series, stylesOf } from '../src/mechanism/generate.js';

// Phase 28: the dehydration of an alcohol, E1 with H₂SO₄ dilute (figure 10.13), E2 with H₂SO₄ concentrated (figure 10.14).

/** A molecule written in SMILES as a drawing, its atoms one bond apart. @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** The alkenes of the dehydration, the major first, or null. @param {string} smiles @param {1 | 2} order */
const alkenes = (smiles, order) => elimination(drawn(smiles), order, true)?.map((p) => nameOf(toGraph(p.doc)).name) ?? null;

test('the dehydration: E1 on a secondary or tertiary alcohol, E2 on a primary; Zaïtsev (figures 10.13, 10.14, 10.16)', () => {
  assert.deepEqual(alkenes('CC(C)(C)O', 1), ['2-méthylpropène']); // figure 10.13
  assert.deepEqual(alkenes('CC(O)CC', 1), ['but-2-ène', 'but-1-ène']); // figure 10.16: the more substituted first
  assert.deepEqual(alkenes('CCO', 2), ['éthène']); // figure 10.14
  assert.deepEqual(alkenes('CCCO', 2), ['propène']);
  assert.equal(alkenes('CC(C)O', 2), null); // a secondary: E1 (dilute H₂SO₄)
  assert.equal(alkenes('CCO', 1), null); // a primary: no carbocation
  assert.equal(alkenes('CO', 2), null); // methanol: no β carbon
  // A halide's eliminations leave an alcohol alone.
  assert.equal(outcome(drawn('CC(C)(C)O'), 'e1'), null);
  assert.equal(outcome(drawn('CC(C)(C)O'), 'alcohole1')?.atoms.length, 4);
});

test('the E2 of an alcohol has no Produit: a primary gives one alkene, without E or Z (CLAUDE.md, a style that exercises a choice)', () => {
  assert.deepEqual(stylesOf('alcohole2'), ['progressive', 'arrows', 'structures', 'complete']);
  assert.ok(LEVELS.includes('alcohole1-product') && !LEVELS.includes('alcohole2-product'));
  assert.ok(series('alcohole2-progressive', 1).items.every((i) => i.style !== 'product'));
});

/** A tert-butyl skeleton in a builder: its central C at (x, 0), a CH₃ up, left and down. */
const tBu = (/** @type {ReturnType<typeof builder>} */ b, /** @type {number} */ x, charge = 0) => {
  const c = b.atom('C', x, 0, charge), me = [[0, -40], [-40, 0], [0, 40]].map(([dx, dy]) => b.atom('C', x + dx, dy));
  return { c, me, bonds: me.map((m) => b.bond(c, m)) };
};

/**
 * Figure 10.13, flat: 2-méthylpropan-2-ol + H₃O⁺ ⇌ (its O to an H of H₃O⁺, H–O to O⁺) the alkyloxonium ion + H₂O →
 * (Étape lente, C–O to O) the carbocation, the H of a CH₃ drawn, + H₂O ⇌ (a lone pair of H₂O to that H, C–H to C–C⁺)
 * 2-méthylpropène + H₃O⁺, the acid back.
 */
function figure1013() {
  const b = builder();
  const r = tBu(b, 40), o = b.atom('O', 80, 0, 0, 2);
  b.bond(r.c, o);
  b.plus(115);
  const h = b.atom('H', 150, 0), h3o = b.atom('O', 190, 0, 1, 1);
  const oh = b.bond(h, h3o);
  b.bond(h3o, b.atom('H', 230, 0)); b.bond(h3o, b.atom('H', 190, 40));
  b.step(260, 330, 'Étape rapide');
  const x = tBu(b, 400), ox = b.atom('O', 440, 0, 1, 1);
  const co = b.bond(x.c, ox);
  b.bond(ox, b.atom('H', 460, -34.64)); b.bond(ox, b.atom('H', 460, 34.64));
  b.plus(495); b.atom('O', 530, 0, 0, 2);
  b.step(570, 640, 'Étape lente');
  const cp = tBu(b, 710, 1), hb = b.atom('H', 710, -80);
  const ch = b.bond(cp.me[0], hb);
  b.plus(750);
  const water = b.atom('O', 790, 0, 0, 2);
  b.step(830, 900, 'Étape rapide');
  const e = [b.atom('C', 960, 0), b.atom('C', 960, -40), b.atom('C', 925.36, 20), b.atom('C', 994.64, 20)];
  b.bond(e[0], e[1], 2); b.bond(e[0], e[2]); b.bond(e[0], e[3]);
  b.plus(1035);
  const back = b.atom('O', 1070, 0, 1, 1);
  b.arrow({ mark: o.lp[0] }, { atom: h.id });
  b.arrow({ bond: oh }, { atom: h3o.id });
  b.arrow({ bond: co }, { atom: ox.id });
  b.arrow({ mark: water.lp[0] }, { atom: hb.id });
  b.arrow({ bond: ch }, { bond: cp.bonds[0] });
  const doc = b.done();
  return { doc, roles: Object.fromEntries(doc.curvedArrows.map((a, i) => [a.id, ['protonation', 'leaving', 'ionization', 'beta', 'double'][i]])), ids: { back } };
}

/** The item a series would make of it. @param {any} ans @param {string} reaction */
const item = (ans, reaction) => /** @type {import('../src/mechanism/generate.js').Item} */ ({
  reaction, style: 'complete', x: '', substrate: ans.doc, answer: ans, steps: ans.doc.reactionArrows.map((/** @type {unknown} */ _, /** @type {number} */ k) => k + 1),
  alkene: '', reagent: '', product: '', cation: reaction === 'alcohole1' ? 'tertiary' : 'primary', given: ans.doc,
});
/** What the exercise says of the figure changed by f. @param {any} ans @param {string} reaction @param {(d: M.Doc) => void} f */
const said = (ans, reaction, f) => { const d = structuredClone(ans.doc); f(d); return answerMechanism(item(ans, reaction), d).lines[0]; };
const without = (/** @type {number} */ k) => (/** @type {M.Doc} */ d) => { d.curvedArrows.splice(k, 1); };

test('figure 10.13: the E1 of an alcohol checks as drawn; the base’s arrow said for a carbocation', () => {
  const e1 = figure1013();
  assert.deepEqual(checkMechanism(e1.doc, e1), []);
  assert.equal(said(e1, 'alcohole1', without(3)), 'Étape 3 : Il manque la flèche d’un doublet de H₂O (la base) vers un H d’un carbone β, voisin du carbocation.');
  assert.equal(said(e1, 'alcohole1', without(4)), 'Étape 3 : Il manque la flèche de la liaison C–H vers la liaison C–C : ses électrons forment la double liaison.');
});

/**
 * Figure 10.14, flat: éthanol, the H of its CH₃ drawn, + H₂SO₄, drawn in full → (its O to the H of H₂SO₄, H–O to O)
 * the alkyloxonium ion + HSO₄⁻ + H₂O, the base ⇌ (in one step: a lone pair of H₂O to the β H, C–H to C–C, C–O to O)
 * éthène + H₃O⁺ + H₂O + HSO₄⁻, which may be left out.
 */
function figure1014() {
  const b = builder();
  /** Éthanol's skeleton at x, its β H drawn below its CH₃. */
  const ethyl = (/** @type {number} */ x) => { const c1 = b.atom('C', x, 20), c2 = b.atom('C', x + 34.64, 0), h1 = b.atom('H', x, 60); return { c1, c2, h1, cc: b.bond(c1, c2), ch: b.bond(c1, h1) }; };
  const e0 = ethyl(0), o0 = b.atom('O', 69.28, 20, 0, 2);
  b.bond(e0.c2, o0);
  b.plus(105);
  // H₂SO₄: H–O–S(=O)₂–O–H, its acidic H facing the alcohol.
  const h = b.atom('H', 140, 20), o1 = b.atom('O', 180, 20, 0, 2), s = b.atom('S', 220, 20);
  const ho = b.bond(h, o1);
  b.bond(o1, s); b.bond(s, b.atom('O', 220, -20, 0, 2), 2); b.bond(s, b.atom('O', 220, 60, 0, 2), 2);
  const o4 = b.atom('O', 260, 20, 0, 2);
  b.bond(s, o4); b.bond(o4, b.atom('H', 300, 20));
  b.step(330, 400);
  const e1 = ethyl(440), ox = b.atom('O', 509.28, 20, 1, 1);
  const co = b.bond(e1.c2, ox);
  b.bond(ox, b.atom('H', 529.28, -14.64)); b.bond(ox, b.atom('H', 549.28, 20));
  b.plus(580);
  const sm = b.atom('S', 640, 20), om = b.atom('O', 610, 20, -1, 3);
  b.bond(om, sm); b.bond(sm, b.atom('O', 640, -20, 0, 2), 2); b.bond(sm, b.atom('O', 640, 60, 0, 2), 2);
  const oo = b.atom('O', 680, 20, 0, 2);
  b.bond(sm, oo); b.bond(oo, b.atom('H', 720, 20));
  b.plus(750);
  const base = b.atom('O', 785, 20, 0, 2);
  b.step(820, 890, '', '', 0);
  const c3 = b.atom('C', 930, 20), c4 = b.atom('C', 964.64, 0);
  b.bond(c3, c4, 2);
  b.plus(1000); b.atom('O', 1035, 20, 1, 1); b.plus(1070); b.atom('O', 1105, 20, 0, 2);
  b.arrow({ mark: o0.lp[0] }, { atom: h.id });
  b.arrow({ bond: ho }, { atom: o1.id });
  b.arrow({ mark: base.lp[0] }, { atom: e1.h1.id });
  b.arrow({ bond: e1.ch }, { bond: e1.cc });
  b.arrow({ bond: co }, { atom: ox.id });
  const doc = b.done();
  return { doc, roles: Object.fromEntries(doc.curvedArrows.map((a, i) => [a.id, ['protonation', 'leaving', 'beta', 'double', 'leaving'][i]])) };
}

test('figure 10.14: the E2 of an alcohol checks as drawn; H₂SO₄ protonates, then one step; each arrow said', () => {
  const e2 = figure1014();
  assert.deepEqual(checkMechanism(e2.doc, e2), []);
  assert.equal(said(e2, 'alcohole2', without(0)), 'Étape 1 : Il manque la flèche d’un doublet de l’oxygène de l’alcool vers un H de H₂SO₄ : l’OH se protone, et l’eau sera un bon groupe partant.');
  assert.equal(said(e2, 'alcohole2', without(2)), 'Étape 2 : Il manque la flèche d’un doublet de H₂O (la base) vers un H d’un carbone β, voisin du carbone lié à l’oxygène.');
  assert.equal(said(e2, 'alcohole2', without(4)), 'Étape 2 : Il manque la flèche de la liaison C–O vers l’oxygène : sans elle, le C aurait cinq liaisons.');
});

test('a series: E1 on secondary and tertiary alcohols, its Progressif 2/2/2/4; E2 on primary ones, in two steps', () => {
  const e1 = [1, 2, 3].flatMap((s) => series('alcohole1-arrows', s).items), e2 = [1, 2, 3].flatMap((s) => series('alcohole2-arrows', s).items);
  for (const i of e1) {
    assert.ok(['secondary', 'tertiary'].includes(i.cation), i.alkene);
    // The teacher's table (Compétition SN/E des Alcools): dilute H₂SO₄ on a 2° is an SN1, concentrated an E1.
    assert.equal(i.reagent, 'H₂SO₄ conc. (Δ)');
    assert.deepEqual(Object.values(i.answer.roles), ['protonation', 'leaving', 'ionization', 'beta', 'double'], i.alkene);
    assert.deepEqual(checkMechanism(i.answer.doc, i.answer), [], i.alkene);
  }
  for (const i of e2) {
    assert.equal(i.cation, 'primary', i.alkene);
    assert.equal(i.reagent, 'H₂SO₄ conc. (Δ)');
    assert.deepEqual(Object.values(i.answer.roles), ['protonation', 'leaving', 'beta', 'double', 'leaving'], i.alkene);
    assert.deepEqual(checkMechanism(i.answer.doc, i.answer), [], i.alkene);
  }
  assert.deepEqual(series('alcohole1-progressive', 1).items.map((i) => i.style), ['arrows', 'arrows', 'structures', 'structures', 'complete', 'complete', 'product', 'product', 'product', 'product']);
  // Every Produit item offers a choice: two alkenes, or E and Z.
  for (const i of [1, 2, 3].flatMap((s) => series('alcohole1-product', s).items)) assert.ok((elimination(i.substrate, 1, true)?.length ?? 0) > 1 || i.product.startsWith('(E)-'), i.alkene);
});

test('the solution: the steps, Zaïtsev for E1, the symmetric ether formed beside the alkene for E2 (figure 10.15)', () => {
  // An item with minor alkenes: a cyclohexanol has none, and its solution says so.
  const minor = series('alcohole1-complete', 1).items.find((i) => (elimination(i.substrate, 1, true)?.length ?? 0) > 1);
  const e1 = solution(/** @type {any} */ (minor)).steps;
  assert.ok(e1[0].includes('H₃O⁺') && e1.some((s) => s.includes('Zaïtsev')), e1.join('\n'));
  const e2 = solution(series('alcohole2-complete', 1).items[0]).steps;
  assert.ok(e2[0].includes('H₂SO₄') && e2.some((s) => s.includes('éther')), e2.join('\n'));
});
