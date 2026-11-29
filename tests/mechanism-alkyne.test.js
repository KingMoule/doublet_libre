import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { alkynes } from '../src/mechanism/alkynes.js';
import { LEVELS, REACTIONS, series, stylesOf } from '../src/mechanism/generate.js';
import { familyOf } from '../src/mechanism/reactions.js';
import { answerMechanism, answerReagents, solution } from '../src/mechanism/exercise.js';

/**
 * The alkynes of chapter 7 (section 7.6): their reactions without a mechanism to learn, as the alkenes' are
 * (SPEC, Exercices de mécanisme): hydrogenation, hydroboration-oxidation, oxidation.
 * @typedef {import('../src/mechanism/generate.js').Item} Item
 */
const PLAIN = ['alkynehydrogenation', 'alkynelindlar', 'alkynesodium', 'alkynehydroboration', 'alkyneoxidation'];
const items = PLAIN.flatMap((r) => [1, 2].flatMap((s) => series(`${r}-progressive`, s).items));
const angle = (/** @type {M.Doc} */ d, /** @type {string} */ id) => {
  const a = /** @type {M.Atom} */ (M.findAtom(d, id));
  const [p, q] = M.neighbors(d, id).map((n) => /** @type {M.Atom} */ (M.findAtom(d, n)));
  return Math.abs((Math.atan2(p.y - a.y, p.x - a.x) - Math.atan2(q.y - a.y, q.x - a.x)) * 180 / Math.PI);
};

test('an alkyne is drawn straight through its triple bond, its products in zigzag, the same atoms', () => {
  const list = alkynes(7, 20);
  assert.equal(new Set(list.map((x) => x.name)).size, 20);
  for (const { doc, bent, name } of list) {
    assert.match(name, /yne$/, name);
    assert.equal(doc.bonds.filter((b) => b.order === 3).length, 1, name);
    assert.ok(!doc.bonds.some((b) => b.order === 2), name);
    assert.ok(doc.atoms.filter((a) => a.element === 'C').length <= 8, name);
    assert.deepEqual(bent.atoms.map((a) => a.id), doc.atoms.map((a) => a.id));
    // A carbon of the triple bond with two neighbours is sp: linear (180°), not in the zigzag (120°).
    const triple = /** @type {M.Bond} */ (doc.bonds.find((b) => b.order === 3));
    for (const id of [triple.a, triple.b].filter((t) => M.neighbors(doc, t).length === 2)) {
      assert.ok(Math.abs(angle(doc, id) - 180) < 1, name);
      assert.ok(Math.abs(angle(bent, id) - 180) > 30, name);
    }
  }
});

test('the alkynes have their reactions in the menu; with four to choose among, Réactifs too', () => {
  for (const r of PLAIN) {
    assert.ok(REACTIONS.includes(/** @type {any} */ (r)) && familyOf(r) === 'alkyne', r);
    assert.deepEqual(stylesOf(r), ['progressive', 'product', 'reagents', 'substrate'], r);
    assert.deepEqual(series(`${r}-progressive`, 4).items.map((i) => i.style), [...Array(4).fill('product'), ...Array(3).fill('reagents'), ...Array(3).fill('substrate')], r);
    assert.ok(LEVELS.includes(`${r}-substrate`), r);
  }
  assert.equal(familyOf('hx'), 'alkene');
});

test('each alkyne item is right drawn as expected, and drawn as the app draws', () => {
  for (const item of items) {
    assert.equal(answerMechanism(item, item.answer.doc).verdict, 'right', `${item.reaction} ${item.alkene}`);
    assert.match(item.alkene, /yne$/);
    const { doc } = item.answer;
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(doc, id));
    for (const b of doc.bonds) assert.ok(Math.abs(Math.hypot(at(b.a).x - at(b.b).x, at(b.a).y - at(b.b).y) - 40) < 0.5, item.alkene);
    for (const [i, p] of doc.atoms.entries()) for (const q of doc.atoms.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, item.alkene);
  }
});

test('the conditions are written as figures 7.36 to 7.38 write them', () => {
  const arrow = (/** @type {string} */ r, /** @type {number} */ s) => { const [a] = series(`${r}-product`, s).items[0].answer.doc.reactionArrows; return [a.above, a.below]; };
  assert.deepEqual(arrow('alkynehydrogenation', 1), ['H₂ (excès)', 'Pt']);
  assert.deepEqual(arrow('alkynelindlar', 1), ['H₂', 'catalyseur de Lindlar']); // figure 7.37 b
  assert.deepEqual(arrow('alkynesodium', 1), ['Na(s)', 'NH₃(l)']); // figure 7.37 c
  assert.deepEqual(arrow('alkynehydroboration', 1), ['1) BH₃', '2) H₂O₂, OH⁻']);
  const both = new Set([1, 2].flatMap((s) => series('alkyneoxidation-product', s).items.map((i) => i.answer.doc.reactionArrows[0].above)));
  assert.deepEqual([...both].sort(), ['1) O₃', 'KMnO₄ conc.']);
});

test('Substrat asks for an alkyne, and takes any that gives the product', () => {
  const item = /** @type {Item} */ (items.find((i) => i.style === 'substrate'));
  assert.match(answerMechanism(item, item.given).lines[0], /^Réactifs : Dessinez un alcyne/);
  assert.equal(answerMechanism(item, item.answer.doc).verdict, 'right');
  // The alkyne a Réactifs item would show: the alkyne reactions only, the right one among them.
  const it = /** @type {Item} */ (items.find((i) => i.reaction === 'alkynehydrogenation'));
  assert.equal(answerReagents(it, 'alkynehydrogenation').verdict, 'right');
  assert.match(answerReagents(it, 'hydrogenation').lines[0], /^Ces conditions ne donneraient pas ce produit/);
  // Réactifs: four alkyne reactions, the right one among them.
  for (const r of items.filter((i) => i.style === 'reagents')) {
    const ids = r.choices?.map((c) => c.reaction) ?? [];
    assert.ok(ids.length === 4 && ids.includes(r.reaction) && ids.every((x) => familyOf(x) === 'alkyne'), r.alkene);
    assert.equal(answerReagents(r, r.reaction).verdict, 'right', r.alkene);
    for (const x of ids.filter((y) => y !== r.reaction)) assert.equal(answerReagents(r, x).verdict, 'wrong', `${r.alkene} ${x}`);
  }
  // The solution of a substrate tells how to go back to the triple bond.
  const back = /** @type {Item} */ (items.find((i) => i.style === 'substrate' && i.reaction === 'alkyneoxidation'));
  if (back) assert.match(solution(back).steps[1], /triple liaison/);
});
