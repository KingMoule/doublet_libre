import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { fr } from '../src/i18n/fr.js';
import { fromSmiles } from '../src/naming/graph.js';
import { nameAlong } from '../src/naming/namer.js';
import { series } from '../src/naming/generate.js';
import { answerDrawing, answerName, startDoc } from '../src/naming/exercise.js';

// Phase 44: Vérifier judges the student's marks in a remark (SPEC, Exercices de nomenclature, Correction): the
// highlighted chain first, then its numbering, each by the name it leads to and the rule it breaks.

const X = fr.exercise;
const R = fr.naming.rules;
const item = (/** @type {string} */ level, /** @type {number} */ seed, /** @type {number} */ k) => series(level, seed).items[k];

/**
 * A molecule as a student marks it: the bonds between its atoms one after another highlighted (round to the first on
 * a ring), the first two numbered 1 and 2 unless `numbered` is false.
 * @param {M.Doc} doc @param {string[]} order @param {boolean} [ring] @param {boolean} [numbered]
 */
function marked(doc, order, ring = false, numbered = true) {
  const d = structuredClone(doc);
  const pairs = order.slice(1).map((id, k) => [order[k], id]);
  if (ring) pairs.push([order[order.length - 1], order[0]]);
  for (const [a, b] of pairs) M.toggleHighlight(d, /** @type {M.Bond} */ (M.bondBetween(d, a, b)).id);
  if (numbered) { /** @type {M.Atom} */ (M.findAtom(d, order[0])).number = 1; /** @type {M.Atom} */ (M.findAtom(d, order[1])).number = 2; }
  return d;
}

test('the trial, 3-éthyl-4-méthyloctane: the right name numbered from the wrong end counts, with the remark', () => {
  const trial = item('alkanes', 15, 0);
  assert.equal(trial.name, '3-éthyl-4-méthyloctane');
  const ids = trial.parentIds;
  assert.deepEqual(answerName(trial, trial.name, marked(trial.doc, ids)), { verdict: 'right', title: X.right, lines: [] });
  const wrongEnd = marked(trial.doc, [...ids].reverse());
  assert.deepEqual(answerName(trial, trial.name, wrongEnd), { verdict: 'right', title: X.remark, lines: [X.markNumbering('6-éthyl-5-méthyloctane', R.numbering)] });
  // Highlighted, not numbered: the chain is judged alone, and it is the right one.
  assert.deepEqual(answerName(trial, trial.name, marked(trial.doc, ids, false, false)).lines, []);
  // Nothing marked: as before.
  assert.deepEqual(answerName(trial, trial.name, startDoc(trial)), { verdict: 'right', title: X.right, lines: [] });
  // A wrong name keeps its rule; the remark on the marks comes after it.
  const wrong = answerName(trial, '6-éthyl-5-méthyloctane', wrongEnd);
  assert.equal(wrong.verdict, 'wrong');
  assert.deepEqual(wrong.lines, [R.numbering, X.markNumbering('6-éthyl-5-méthyloctane', R.numbering)]);
});

test('the trial: the other chain of eight, through the ethyl, gives the same name; a chain of seven, a remark', () => {
  const trial = item('alkanes', 15, 0);
  const ids = trial.parentIds;
  const [e1] = M.neighbors(trial.doc, ids[2]).filter((n) => !ids.includes(n));
  const [e2] = M.neighbors(trial.doc, e1).filter((n) => n !== ids[2]);
  assert.deepEqual(answerName(trial, trial.name, marked(trial.doc, [e2, e1, ...ids.slice(2)])).lines, []);
  const seven = answerName(trial, trial.name, marked(trial.doc, ids.slice(0, 7)));
  assert.equal(seven.title, X.remark);
  assert.match(seven.lines[0], /^Avec la chaîne surlignée, le nom serait /);
  assert.ok(seven.lines[0].endsWith(R.chain), seven.lines[0]);
});

test('a ring numbered the other way, a toluène not from its CH₃', () => {
  const ring = item('cycloalkanes', 10, 0);
  assert.equal(ring.name, '1,6-diméthyl-3-propylcyclooctane');
  const ids = ring.parentIds;
  assert.deepEqual(answerName(ring, ring.name, marked(ring.doc, ids, true)).lines, []);
  const back = answerName(ring, ring.name, marked(ring.doc, [ids[0], ...ids.slice(1).reverse()], true));
  assert.equal(back.title, X.remark);
  assert.match(back.lines[0], /^Numérotée depuis votre 1, la chaîne donnerait \d/);
  const toluene = item('aromatics', 1, 2);
  assert.equal(toluene.name, '4-isopropyltoluène');
  const t = toluene.parentIds;
  assert.deepEqual(answerName(toluene, toluene.name, marked(toluene.doc, t, true)).lines, []);
  assert.deepEqual(answerName(toluene, toluene.name, marked(toluene.doc, [...t.slice(1), t[0]], true)).lines, [X.markNumbering('', R.retainedFirst)]);
});

test('an alkene and an alcohol: the rules of their families, read again (CLAUDE.md)', () => {
  const alcohol = item('alcohols', 4, 6);
  assert.equal(alcohol.name, '9-méthyldécan-3-ol');
  assert.deepEqual(answerName(alcohol, alcohol.name, marked(alcohol.doc, [...alcohol.parentIds].reverse())).lines, [X.markNumbering('2-méthyldécan-8-ol', R.principalFirst)]);
  const alkene = item('alkenes', 2, 6);
  assert.equal(alkene.name, '4-éthyl-8,8-diméthylnona-1,5-diène');
  assert.deepEqual(answerName(alkene, alkene.name, marked(alkene.doc, [...alkene.parentIds].reverse())).lines, [X.markNumbering('6-éthyl-2,2-diméthylnona-4,8-diène', R.unsaturationFirst)]);
  // 3-propylhept-1-ène (atoms 0=1 2 (3 4 5) 6 7 8 9): the chain of eight without the double bond, the propyl then
  // the butyl. The namer leaves its name out (a vinyl branch), the rule stays.
  const g = fromSmiles('C=CC(CCC)CCCC');
  assert.deepEqual(nameAlong(g, [5, 4, 3, 2, 6, 7, 8, 9], false, false), { on: 'chain', name: '', rule: 'multiplesChain' });
  assert.equal(R.multiplesChain, 'La chaîne principale porte le plus de liaisons doubles et triples, même si elle est plus courte (2.5.4, 2.5.5).');
});

test('equivalent chains and numberings, by the namer: 3-éthylpentane from any of its arms', () => {
  const g = fromSmiles('CCC(CC)CC');
  // Atoms: 0 1 2 (3 4) 5 6; the parents 0-1-2-5-6, 3... all give 3-éthylpentane.
  assert.equal(nameAlong(g, [0, 1, 2, 5, 6], false, true), null);
  assert.equal(nameAlong(g, [6, 5, 2, 1, 0], false, true), null);
  assert.equal(nameAlong(g, [4, 3, 2, 5, 6], false, true), null);
});

test('a drawing: right and marked wrong counts, with the remark; wrong, its marks say nothing', () => {
  const draw = item('alkanes', 15, 1);
  assert.equal(draw.name, '3-méthylnonane');
  const ids = draw.parentIds;
  const back = answerDrawing(draw, marked(draw.doc, [...ids].reverse()));
  assert.deepEqual(back, { verdict: 'right', title: X.remark, lines: [X.drawnRight(draw.name), X.markNumbering('7-méthylnonane', R.numbering)] });
  const other = marked(item('alkanes', 15, 0).doc, [...item('alkanes', 15, 0).parentIds].reverse());
  assert.ok(!answerDrawing(draw, other).lines.some((l) => l.startsWith('Numérotée')));
});

test('a highlight that branches is no chain: a remark says so', () => {
  const trial = item('alkanes', 15, 0);
  const d = marked(trial.doc, trial.parentIds, false, false);
  const [branch] = M.bondsOf(d, trial.parentIds[2]).filter((b) => !b.highlight);
  M.toggleHighlight(d, branch.id);
  assert.deepEqual(answerName(trial, trial.name, d).lines, [X.markBranched]);
});
