import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { builder } from '../src/templates.js';
import { checkDoc } from '../src/checks.js';
import { checkMechanism, label } from '../src/mechanism/check.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { nameOf } from '../src/naming/namer.js';
import { outcome } from '../src/mechanism/reactions.js';
import { answerMechanism, solution } from '../src/mechanism/exercise.js';
import { LEVELS, series } from '../src/mechanism/generate.js';

// Phase 27: the SN2 of a primary alcohol, by HBr or HI, or by HCl with ZnCl₂ (figure 10.9, test de Lucas).

/** A molecule written in SMILES as a drawing, its atoms one bond apart. @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** The product's name, or null. @param {string} smiles @param {string} x */
const made = (smiles, x) => { const out = outcome(drawn(smiles), 'alcoholsn2', x); return out && nameOf(toGraph(out)).name; };

test('SN2 of an alcohol: X in place of the OH, on a primary carbon or methanol (figure 10.9, exercise 10.8)', () => {
  assert.ok(LEVELS.includes('alcoholsn2-arrows'));
  assert.equal(made('CCO', 'Cl'), 'chloroéthane'); // figure 10.9
  assert.equal(made('CCCCCO', 'I'), '1-iodopentane'); // exercise 10.8
  assert.equal(made('CO', 'Br'), 'bromométhane');
  assert.equal(made('CC(C)O', 'Br'), null); // secondary: an SN1 (figure 10.8)
});

test('ZnCl₂: zinc makes two bonds, three as Zn⁻ (a Lewis acid that took a lone pair); no warning', () => {
  const b = builder();
  const zn = b.atom('Zn', 0, 0, -1);
  for (const [x, y] of [[0, -40], [40, 0]]) b.bond(zn, b.atom('Cl', x, y, 0, 3));
  const o = b.atom('O', -40, 0, 1, 1);
  b.bond(o, zn); b.bond(o, b.atom('C', -80, 0)); b.bond(o, b.atom('H', -40, 40));
  assert.deepEqual(checkDoc(b.done()), []);
  // Named in a message as the textbook writes them.
  const zncl2 = { atoms: [{ el: 'Cl', charge: 0 }, { el: 'Zn', charge: 0 }, { el: 'Cl', charge: 0 }], bonds: [{ a: 0, b: 1, order: 1 }, { a: 1, b: 2, order: 1 }] };
  assert.equal(label(zncl2), 'ZnCl₂');
  assert.equal(label({ atoms: [...zncl2.atoms, { el: 'O', charge: 0 }].map((a, i) => (i === 1 ? { ...a, charge: -1 } : a)), bonds: [...zncl2.bonds, { a: 1, b: 3, order: 1 }] }), '[Zn(OH)Cl₂]⁻');
});

/**
 * Figure 10.9, flat: éthanol + ZnCl₂ → (a lone pair of its O to Zn) the complex, O⁺ with its H, Zn⁻ with its two Cl,
 * and Cl⁻ of the HCl solution → (a lone pair of Cl⁻ to the CH₂, opposite the O; C–O to O) chloroéthane + [Zn(OH)Cl₂]⁻.
 */
function figure109() {
  const b = builder();
  /** Zn and its two Cl, Zn at (x, y). @param {number} x @param {number} [charge] */
  const zinc = (x, charge = 0) => {
    const zn = b.atom('Zn', x, 20, charge);
    b.bond(zn, b.atom('Cl', x, -20, 0, 3)); b.bond(zn, b.atom('Cl', x + 40, 20, 0, 3));
    return zn;
  };
  const c0 = [b.atom('C', 0, 20), b.atom('C', 34.64, 0)], o0 = b.atom('O', 69.28, 20, 0, 2);
  b.bond(c0[0], c0[1]); b.bond(c0[1], o0);
  b.plus(105);
  const zn0 = zinc(140);
  b.step(210, 280);
  const cl = b.atom('Cl', 320, 20, -1, 4);
  b.plus(355);
  const c1 = [b.atom('C', 390, 20), b.atom('C', 424.64, 0)], o1 = b.atom('O', 459.28, 20, 1, 1);
  b.bond(c1[0], c1[1]);
  const co = b.bond(c1[1], o1);
  b.bond(o1, b.atom('H', 459.28, 60));
  b.bond(o1, zinc(499.28, -1));
  b.step(570, 640);
  const c2 = [b.atom('C', 680, 20), b.atom('C', 714.64, 0)];
  b.bond(c2[0], c2[1]); b.bond(c2[1], b.atom('Cl', 749.28, 20, 0, 3));
  b.plus(790);
  const o2 = b.atom('O', 830, 20, 0, 2);
  b.bond(o2, zinc(870, -1));
  b.arrow({ mark: o0.lp[0] }, { atom: zn0.id });
  b.arrow({ mark: cl.lp[0] }, { atom: c1[1].id });
  b.arrow({ bond: co }, { atom: o1.id });
  const doc = b.done();
  return { doc, roles: Object.fromEntries(doc.curvedArrows.map((a, i) => [a.id, ['coordination', 'sn2', 'leaving'][i]])) };
}

/** The item a series would make of it. @param {any} ans */
const item = (ans) => /** @type {import('../src/mechanism/generate.js').Item} */ ({
  reaction: 'alcoholsn2', style: 'complete', x: 'Cl', substrate: ans.doc, answer: ans, steps: [1, 2],
  alkene: '', reagent: '', product: '', cation: 'primary', given: ans.doc,
});
/** What the exercise says of the figure changed by f. @param {any} ans @param {(d: M.Doc) => void} f */
const said = (ans, f) => { const d = structuredClone(ans.doc); f(d); return answerMechanism(item(ans), d).lines[0]; };
const without = (/** @type {number} */ k) => (/** @type {M.Doc} */ d) => { d.curvedArrows.splice(k, 1); };

test('figure 10.9: ZnCl₂ takes a lone pair of the O, then Cl⁻ attacks; each arrow said by what it does', () => {
  const sn2 = figure109();
  assert.deepEqual(checkMechanism(sn2.doc, sn2), []);
  assert.equal(said(sn2, without(0)), 'Étape 1 : Il manque la flèche d’un doublet de l’oxygène de l’alcool vers Zn : ZnCl₂, un acide de Lewis, se lie à l’oxygène et rend le carbone plus pauvre en électrons (δ+).');
  // The rules of a halide's SN2, read again for an alcohol: the carbon bonded to the O.
  assert.equal(said(sn2, without(1)), 'Étape 2 : Il manque la flèche d’un doublet de Cl⁻ vers le carbone lié à l’oxygène, du côté opposé à l’oxygène (SN2).');
  assert.equal(said(sn2, without(2)), 'Étape 2 : Il manque la flèche de la liaison C–O vers l’oxygène : sans elle, le C aurait cinq liaisons.');
});

const items = [1, 2, 3, 4, 5, 6].flatMap((s) => series('alcoholsn2-arrows', s).items);

test('a series: HBr and HI in two steps, the OH protonated by H₃O⁺; HCl with ZnCl₂ as figure 10.9', () => {
  // Heated, as the teacher's table writes it (Compétition SN/E des Alcools).
  assert.deepEqual(new Set(items.map((i) => i.reagent)), new Set(['HBr', 'HI', 'HCl, ZnCl₂ (Δ)']));
  for (const i of items) {
    assert.ok(['methyl', 'primary'].includes(i.cation), i.alkene);
    assert.deepEqual(Object.values(i.answer.roles), i.x === 'Cl' ? ['coordination', 'sn2', 'leaving'] : ['protonation', 'leaving', 'sn2', 'leaving'], `${i.alkene} ${i.reagent}`);
    assert.deepEqual(checkMechanism(i.answer.doc, i.answer), [], i.alkene);
  }
});

test('the solution: the steps, then Walden inversion; for HCl, the test de Lucas', () => {
  const zn = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.x === 'Cl'));
  const steps = solution({ ...zn, style: 'complete' }).steps;
  assert.ok(steps[0].includes('ZnCl₂') && steps.some((s) => s.includes('inversion')) && steps.some((s) => s.includes('Lucas')), steps.join('\n'));
  const br = /** @type {import('../src/mechanism/generate.js').Item} */ (items.find((i) => i.x === 'Br'));
  assert.ok(solution({ ...br, style: 'complete' }).steps[0].includes('H₃O⁺'));
});
