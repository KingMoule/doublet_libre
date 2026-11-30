import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkMechanism } from '../src/mechanism/check.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { nameOf } from '../src/naming/namer.js';
import { familyOf, outcome } from '../src/mechanism/reactions.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';
import { LEVELS, REACTIONS, series } from '../src/mechanism/generate.js';
import { fr } from '../src/i18n/fr.js';

// Chapter 10, the alcohols (phases 26 to 29).

/** A molecule written in SMILES as a drawing, its atoms one bond apart. @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** The product's name, or null. @param {string} smiles @param {string} reaction @param {string} [x] */
const made = (smiles, reaction, x) => { const out = outcome(drawn(smiles), reaction, x); return out && nameOf(toGraph(out)).name; };

test('the alcohols: their own reactions, under their own heading after the halides (chapter 10)', () => {
  assert.equal(familyOf('alcoholsn1'), 'alcohol');
  assert.equal(fr.mechanism.families.alcohol, 'Alcools');
  assert.ok(REACTIONS.indexOf('alcoholsn1') > REACTIONS.indexOf('grignard'));
  for (const s of ['progressive', 'arrows', 'structures', 'complete', 'product']) assert.ok(LEVELS.includes(`alcoholsn1-${s}`), s);
  // A halide's reactions leave an alcohol alone, and the other way round.
  assert.equal(outcome(drawn('CC(C)(C)O'), 'sn1', 'OH'), null);
  assert.equal(outcome(drawn('CC(C)(C)Br'), 'alcoholsn1', 'Cl'), null);
});

test('SN1 of an alcohol: X in place of the OH, on a secondary or tertiary carbon whose carbocation stays (figure 10.8)', () => {
  assert.equal(made('CC(C)(C)O', 'alcoholsn1', 'Cl'), '2-chloro-2-méthylpropane'); // figure 10.8
  assert.equal(made('CC1(O)CCCC1', 'alcoholsn1', 'Cl'), '1-chloro-1-méthylcyclopentane'); // exercise 10.7
  assert.equal(made('CC(O)CC', 'alcoholsn1', 'Br'), '2-bromobutane');
  assert.equal(made('CCO', 'alcoholsn1', 'I'), null); // primary: an SN2 (figure 10.9)
  assert.equal(made('CC(O)C(C)(C)C', 'alcoholsn1', 'Cl'), null); // its C⁺ would take a CH₃ (Complément d’info)
  assert.equal(made('COC', 'alcoholsn1', 'Cl'), null); // an ether's O is not an OH
});

/**
 * Figure 10.8, flat, from H₃O⁺ (the HCl of the solution has given it, with Cl⁻): 2-méthylpropan-2-ol + H₃O⁺ → (a lone
 * pair of its O to an H of H₃O⁺, H–O to O) the alkyloxonium ion, its two H drawn, + H₂O → (Étape lente, C–O to O) the
 * carbocation + H₂O + Cl⁻ → (a lone pair of Cl⁻ to C⁺) 2-chloro-2-méthylpropane, H₂O beside it or not.
 */
function figure108() {
  const b = builder();
  /** A tert-butyl group on (x, 0), its fourth bond to the right. @param {number} x @param {number} [charge] */
  const tBu = (x, charge = 0) => {
    const c = b.atom('C', x, 0, charge);
    for (const [dx, dy] of [[0, -40], [-40, 0], [0, 40]]) b.bond(c, b.atom('C', x + dx, dy));
    return c;
  };
  const c0 = tBu(40), o = b.atom('O', 80, 0, 0, 2);
  b.bond(c0, o);
  b.plus(115);
  const h = b.atom('H', 150, 0), h3o = b.atom('O', 190, 0, 1, 1);
  const oh = b.bond(h, h3o);
  b.bond(h3o, b.atom('H', 230, 0)); b.bond(h3o, b.atom('H', 190, 40));
  b.step(260, 330, 'Étape rapide');
  const c1 = tBu(400), ox = b.atom('O', 440, 0, 1, 1);
  const co = b.bond(c1, ox);
  b.bond(ox, b.atom('H', 460, -34.64)); b.bond(ox, b.atom('H', 460, 34.64));
  b.plus(495); b.atom('O', 530, 0, 0, 2);
  b.step(570, 640, 'Étape lente');
  const cp = tBu(710, 1);
  b.plus(750); b.atom('O', 785, 0, 0, 2); b.plus(820);
  const cl = b.atom('Cl', 855, 0, -1, 4);
  b.step(895, 965, 'Étape rapide');
  const c3 = tBu(1035);
  b.bond(c3, b.atom('Cl', 1075, 0, 0, 3));
  b.plus(1115);
  const last = b.atom('O', 1150, 0, 0, 2);
  b.arrow({ mark: o.lp[0] }, { atom: h.id });
  b.arrow({ bond: oh }, { atom: h3o.id });
  b.arrow({ bond: co }, { atom: ox.id });
  b.arrow({ mark: cl.lp[0] }, { atom: cp.id });
  const doc = b.done();
  return { doc, roles: Object.fromEntries(doc.curvedArrows.map((a, i) => [a.id, ['protonation', 'leaving', 'ionization', 'attack'][i]])), optional: [last.id], ids: { cp } };
}

/** The item a series would make of it. @param {any} ans */
const item = (ans) => /** @type {import('../src/mechanism/generate.js').Item} */ ({
  reaction: 'alcoholsn1', style: 'complete', x: 'Cl', substrate: ans.doc, answer: ans, steps: [1, 2, 3],
  alkene: '', reagent: '', product: '', cation: 'tertiary', given: ans.doc,
});
/** What the exercise says of the figure changed by f. @param {any} ans @param {(d: M.Doc) => void} f */
const said = (ans, f) => { const d = structuredClone(ans.doc); f(d); return answerMechanism(item(ans), d).lines[0]; };
const without = (/** @type {number} */ k) => (/** @type {M.Doc} */ d) => { d.curvedArrows.splice(k, 1); };

test('figure 10.8: the SN1 of an alcohol checks as drawn, H₂O kept or not at the end; each arrow said by what it does', () => {
  const sn1 = figure108();
  assert.deepEqual(checkMechanism(sn1.doc, sn1), []);
  const bare = structuredClone(sn1.doc);
  for (const id of sn1.optional) M.removeAtom(bare, id);
  assert.deepEqual(checkMechanism(bare, sn1), []);
  assert.equal(said(sn1, without(0)), 'Étape 1 : Il manque la flèche d’un doublet de l’oxygène de l’alcool vers un H de H₃O⁺ : l’OH se protone, et l’eau sera un bon groupe partant.');
  assert.equal(said(sn1, without(1)), 'Étape 1 : Il manque la flèche de la liaison H–O vers l’oxygène : sans elle, le H aurait deux liaisons.');
  // The rules of a halide's SN1, read again for an alcohol: the water leaves, from a C–O bond.
  assert.equal(said(sn1, without(2)), 'Étape 2 : Il manque la flèche de la liaison C–O vers l’oxygène : la liaison se rompt seule, et l’eau part avec le doublet (rupture hétérolytique), ce qui laisse un carbocation.');
  assert.equal(said(sn1, without(3)), 'Étape 3 : Il manque la flèche d’un doublet de Cl⁻ vers le carbocation.');
  assert.equal(said(sn1, (d) => { /** @type {M.Atom} */ (M.findAtom(d, sn1.ids.cp.id)).charge = 0; }), 'Après l’étape 2 : Vérifiez les charges : le carbone qui a perdu la liaison C–O porte une charge +.');
  assert.equal(said(sn1, (d) => {
    /** @type {M.Atom} */ (M.findAtom(d, sn1.ids.cp.id)).charge = 0;
    /** @type {M.Atom} */ (M.findAtom(d, M.neighbors(d, sn1.ids.cp.id)[0])).charge = 1;
  }), 'Après l’étape 2 : La charge + est sur le carbone qui portait l’OH : la liaison C–O est partie avec son doublet.');
});

const SEEDS = [1, 2, 3, 4, 5];

test('a series: HCl, HBr and HI take turns on secondary and tertiary alcohols, in three steps (figure 10.8)', () => {
  const items = SEEDS.flatMap((s) => series('alcoholsn1-arrows', s).items);
  assert.deepEqual(new Set(items.map((i) => i.reagent)), new Set(['HCl', 'HBr', 'HI']));
  for (const i of items) {
    assert.ok(['secondary', 'tertiary'].includes(i.cation), i.alkene);
    assert.match(i.alkene, /ol$/, i.alkene);
    assert.match(i.product, { HCl: /chloro/, HBr: /bromo/, HI: /iodo/ }[i.reagent] ?? /^$/, i.product);
    assert.deepEqual(Object.values(i.answer.roles), ['protonation', 'leaving', 'ionization', 'attack'], i.alkene);
    assert.deepEqual(i.answer.doc.reactionArrows.map((r) => r.above), ['Étape rapide', 'Étape lente', 'Étape rapide'], i.alkene);
    assert.deepEqual(checkMechanism(i.answer.doc, i.answer), [], i.alkene);
  }
});

test('Produit: the alcohol + HX → the halide, H₂O beside it or not', () => {
  const it = series('alcoholsn1-product', 2).items[0];
  assert.equal(it.given.reactionArrows.length, 1);
  const bare = structuredClone(it.answer.doc);
  for (const id of it.answer.optional ?? []) M.removeAtom(bare, id);
  assert.ok((it.answer.optional ?? []).length > 0);
  assert.deepEqual(checkMechanism(bare, it.answer), []);
});

test('the solution says each step, and the racemic mixture a stereocentre would give (figure 9.12)', () => {
  const steps = solution(series('alcoholsn1-complete', 1).items[0]).steps;
  assert.equal(steps.length, 4);
  assert.ok(steps[0].includes('H₃O⁺') && steps[1].includes('carbocation') && steps[2].includes('attaque') && steps[3].includes('racémique'), steps.join('\n'));
});
