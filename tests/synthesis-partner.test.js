import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { fromSmiles, sameMolecule, toGraph } from '../src/naming/graph.js';
import { label } from '../src/mechanism/check.js';
import { couple, eliminates } from '../src/mechanism/reactions.js';
import { fr } from '../src/i18n/fr.js';
import { STEPS, act } from '../src/synthesis/steps.js';

// Phase 37: the partner drawn on the arrow (SPEC, Le partenaire dessiné sur la flèche): the acetylide ion and the
// Grignard reagent on any partner the course allows, each built by hand from its figure first.

/** A molecule written in SMILES as a drawing, its atoms one bond apart. @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** The acetylide ion of a terminal alkyne, as the step « NaNH₂, NH₃(l) » makes it. @param {string} smiles */
const ion = (smiles) => /** @type {M.Doc} */ (act(drawn(smiles), /** @type {import('../src/synthesis/steps.js').Step} */ (STEPS.find((s) => s.ways.some((w) => w.reaction === 'acetylide'))))?.docs[0]);
/** Whether a drawing is the molecule a SMILES writes. @param {M.Doc | null} d @param {string} smiles */
const is = (d, smiles) => !!d && sameMolecule(toGraph(d), fromSmiles(smiles));
const P = fr.synthesis.partners;
/** A step drawn on the arrow, by its menu entry. @param {string} text */
const drawnStep = (text) => /** @type {import('../src/synthesis/steps.js').Step} */ (STEPS.find((s) => s.text === text && s.drawn));

test('the acetylide ion on a drawn halide: a methyl or primary one lengthens the chain (SN2, figure 7.39); a secondary or tertiary one eliminates (E2)', () => {
  // The ion of propyne and 1-bromobutane: hept-2-yne. Bromomethane: but-2-yne (the teacher's map, B).
  assert.ok(is(couple(ion('CC#C'), drawn('CCCCBr')), 'CC#CCCCC'));
  assert.ok(is(couple(ion('CC#C'), drawn('CBr')), 'CC#CC'));
  // A chloride or an iodide as well: 1-iodopropane on the ion of ethyne, pent-1-yne.
  assert.ok(is(couple(ion('C#C'), drawn('CCCI')), 'C#CCCC'));
  // The ion is a strong base: on a secondary or tertiary halide, E2 (the course's table, Compétition SN/E).
  for (const rx of ['CC(Br)C', 'CC(C)(C)Br', 'BrC1CCCCC1']) {
    assert.equal(couple(ion('CC#C'), drawn(rx)), null, rx);
    assert.ok(eliminates(ion('CC#C'), drawn(rx)), rx);
  }
  assert.ok(!eliminates(ion('CC#C'), drawn('CCBr')));
});

test('the acetylide ion on a drawn aldehyde or ketone: the alcohol once H₃O⁺ is added (p. 351)', () => {
  assert.ok(is(couple(ion('CC#C'), drawn('CC(C)=O')), 'CC#CC(C)(C)O'));
  assert.ok(is(couple(ion('C#C'), drawn('CCCC=O')), 'C#CC(O)CCC'));
  assert.ok(is(couple(ion('CC#C'), drawn('C=O')), 'CC#CCO'));
  // Not a partner of the ion in the course: oxirane, CO₂, an ester, an alkene.
  for (const p of ['C1CO1', 'O=C=O', 'CC(=O)OC', 'C=CC']) assert.equal(couple(ion('CC#C'), drawn(p)), null, p);
});

test('a Grignard reagent on a drawn partner (table 9.12): an aldehyde or a ketone, oxirane, CO₂, an ester', () => {
  // Bromoethane, R = ethyl: on butanal, hexan-3-ol; on propanone, 2-methylbutan-2-ol; on oxirane, butan-1-ol;
  // on CO₂, propanoic acid; on methyl ethanoate, R twice: 3-methylpentan-3-ol.
  assert.ok(is(couple(drawn('CCBr'), drawn('CCCC=O')), 'CCCC(O)CC'));
  assert.ok(is(couple(drawn('CCBr'), drawn('CC(C)=O')), 'CCC(C)(C)O'));
  assert.ok(is(couple(drawn('CCBr'), drawn('C1CO1')), 'CCCCO'));
  assert.ok(is(couple(drawn('CCBr'), drawn('O=C=O')), 'CCC(=O)O'));
  assert.ok(is(couple(drawn('CCBr'), drawn('CC(=O)OC')), 'CCC(C)(O)CC'));
  // A ketone in a ring: cyclohexanone and the methyl of iodomethane, 1-methylcyclohexan-1-ol.
  assert.ok(is(couple(drawn('CI'), drawn('O=C1CCCCC1')), 'CC1(O)CCCCC1'));
  // Not a partner of a Grignard in the course: a halide, an alkene, an alcohol.
  for (const p of ['CCBr', 'C=CC', 'CCO']) assert.equal(couple(drawn('CCBr'), drawn(p)), null, p);
  // Not a Grignard reagent: an alcohol, a dihalide.
  assert.equal(couple(drawn('CCO'), drawn('CC=O')), null);
  assert.equal(couple(drawn('BrCCBr'), drawn('CC=O')), null);
});

test('three steps take a partner drawn over the arrow, the rest of their conditions under it; each takes its own partners', () => {
  const rx = drawnStep(P.halide.text), co = drawnStep(P.carbonyl.text), mg = drawnStep(P.grignard.text);
  assert.deepEqual([rx.over, co.over, mg.over], [['', 'NH₃(l)'], ['', 'H₃O⁺'], ['', '1) Mg, Et₂O anhydre\n3) H₂O, H₃O⁺']]);
  // Without a partner, nothing.
  assert.equal(act(ion('CC#C'), rx), null);
  const names = (/** @type {M.Doc} */ d, /** @type {typeof rx} */ s, /** @type {string} */ p) => act(d, s, drawn(p))?.docs.map((m) => label(toGraph(m))) ?? null;
  assert.deepEqual(names(ion('CC#C'), rx, 'CCBr'), ['pent-2-yne']);
  assert.deepEqual(names(drawn('CCBr'), mg, 'CCCC=O'), ['hexan-3-ol']);
  // The halide step takes no carbonyl, nor the carbonyl step a halide; a Grignard step wants a halide, not an ion.
  assert.equal(names(ion('CC#C'), rx, 'CC=O'), null);
  assert.equal(names(ion('CC#C'), co, 'CCBr'), null);
  assert.equal(names(ion('CC#C'), mg, 'CC=O'), null);
});

test('each partner a step names gives, drawn, the same molecule as that step: the two never part', () => {
  const named = STEPS.flatMap((s) => s.ways.filter((w) => w.partner).map((w) => ({ s, w })));
  // Four halides (the 1-bromo-2-méthylpropane of exemple 7.4 among them) and three carbonyls for the ion; seven
  // electrophiles for the Grignard (water is not a partner).
  assert.equal(named.length, 14);
  for (const { s, w } of named) {
    const from = w.family === 'ion' ? [ion('CC#C'), ion('CCC#C'), ion('C#C')] : [drawn('CCBr'), drawn('CC(Br)C'), drawn('CCCCCl')];
    for (const d of from) {
      const made = act(d, s)?.docs, mine = couple(d, /** @type {M.Doc} */ (w.partner));
      assert.ok(made?.length === 1 && mine && sameMolecule(toGraph(made[0]), toGraph(mine)), `${s.text} on ${label(toGraph(d))}`);
    }
  }
});
