import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { fromSmiles } from '../src/naming/graph.js';
import { nameDrawn } from '../src/naming/exercise.js';

/** A molecule drawn from a SMILES (no aromatic c), its atoms in a row; its atoms' ids. @param {M.Doc} d @param {string} smiles */
function draw(d, smiles, y = 0) {
  const g = fromSmiles(smiles);
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return ids;
}
/** The answer for a molecule alone on the page. @param {string} smiles */
const alone = (smiles) => { const d = M.emptyDoc(); const ids = draw(d, smiles); return nameDrawn(d, M.component(d, ids[0])); };

test('a molecule framed is named, the others on the page left out', () => {
  const d = M.emptyDoc();
  const ids = draw(d, 'CCC(C)CC');
  draw(d, 'CCO', 200);
  assert.deepEqual(nameDrawn(d, M.component(d, ids[0])), { name: '3-méthylpentane' });
});

test('a nitro group drawn with its charges is no ion: nitrobenzène', () => {
  const d = M.emptyDoc();
  const ids = draw(d, 'C1=CC=CC=C1N(=O)=O');
  /** @type {M.Atom} */ (M.findAtom(d, ids[6])).charge = 1;
  /** @type {M.Atom} */ (M.findAtom(d, ids[8])).charge = -1;
  /** @type {M.Bond} */ (M.bondBetween(d, ids[6], ids[8])).order = 1;
  assert.deepEqual(nameDrawn(d, M.component(d, ids[0])), { name: 'nitrobenzène' });
});

test('why a molecule has no name: an atom past its octet, an ion, a radical, outside the course, undecided', () => {
  assert.deepEqual(alone('C(C)(C)(C)(C)C'), { why: 'octet' });
  const d = M.emptyDoc();
  const ids = draw(d, 'CCC');
  /** @type {M.Atom} */ (M.findAtom(d, ids[1])).charge = -1;
  assert.deepEqual(nameDrawn(d, M.component(d, ids[0])), { why: 'ion' });
  const r = M.emptyDoc();
  const rs = draw(r, 'CCC');
  M.addMark(r, rs[1], 'radical');
  assert.deepEqual(nameDrawn(r, M.component(r, rs[0])), { why: 'ion' });
  assert.deepEqual(alone('CC(=O)O'), { why: 'scope' });
  assert.deepEqual(alone('C1CCC2CCCCC2C1'), { why: 'scope' });
  // A chain and a ring of six: the textbook does not say which is the parent (2.5.2).
  assert.deepEqual(alone('CCCCCCC1CCCCC1'), { why: 'undecided' });
});
