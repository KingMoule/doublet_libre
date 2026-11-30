import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { fromSmiles } from '../src/naming/graph.js';
import { fr } from '../src/i18n/fr.js';
import { kindOf, route } from '../src/synthesis/steps.js';
import { routeOf, series } from '../src/synthesis/generate.js';
import { answerRoute, solution } from '../src/synthesis/exercise.js';

// Phase 31: routes of synthesis (SPEC, Voies de synthèse et casse-têtes): a start, a target, the steps to find.

/** A molecule written in SMILES as a drawing, its atoms one bond apart. @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 40 * i, y: 40 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** An item from two molecules, as the generator makes it. @param {string} from @param {string} to */
const item = (from, to) => /** @type {NonNullable<ReturnType<typeof routeOf>>} */ (routeOf(drawn(from), drawn(to)));
const S = fr.synthesis;

test('a series of routes: four in two steps, four in three, two in four; none that one step solves (the choice of this style)', () => {
  for (const seed of [1, 2, 3]) {
    const { items } = series('route', seed);
    assert.deepEqual(items.map((i) => i.route.length), [2, 2, 2, 2, 3, 3, 3, 3, 4, 4], `seed ${seed}`);
    assert.equal(new Set(items.map((i) => i.to)).size, items.length, 'no target twice');
    for (const i of items) {
      assert.equal(route(i.start, i.target, 1), null, `${i.from} → ${i.to} in one step`);
      assert.equal(route(i.start, i.target)?.length, i.route.length, `${i.from} → ${i.to}`);
      assert.ok(i.from && i.to && i.from !== i.to && !i.to.startsWith('l’ion'), `${i.from} → ${i.to}`);
      // Its own solution is right, without a remark.
      const own = answerRoute(i, i.route.map((s) => s.step.text));
      assert.deepEqual([own.verdict, own.title], ['right', fr.exercise.right], `${i.from} → ${i.to}`);
      assert.equal(solution(i).steps.length, i.route.length);
    }
  }
});

test('the series vary: every family to start from, and many reactions', () => {
  const items = [1, 2, 3, 4, 5].flatMap((seed) => series('route', seed).items);
  assert.deepEqual([...new Set(items.map((i) => kindOf(i.start)))].sort(), ['alcohol', 'alkane', 'alkene', 'alkyne', 'halide']);
  const reactions = new Set(items.flatMap((i) => i.route.map((s) => s.way.reaction)));
  assert.ok(reactions.size >= 15, [...reactions].join(' '));
  // No series runs on one reaction: the same one opens three routes at most.
  for (const seed of [1, 2, 3]) {
    const first = series('route', seed).items.map((i) => i.route[0].way.reaction);
    for (const r of new Set(first)) assert.ok(first.filter((f) => f === r).length <= 3, `seed ${seed}: ${first}`);
  }
});

test('a route replayed: each step says what it gives; any route that gets there is right (p. 352)', () => {
  const it = item('CCCO', 'CC(O)C');
  assert.deepEqual([it.from, it.to, it.route.length], ['propan-1-ol', 'propan-2-ol', 2]);
  const right = answerRoute(it, ['H₂SO₄ conc., Δ', 'H₂O, H₂SO₄']);
  assert.deepEqual([right.verdict, right.lines], ['right', [S.gives(1, 'propène'), S.gives(2, 'propan-2-ol')]]);
  // A longer one: right, with a remark that names the shortest.
  const longer = answerRoute(it, ['H₂SO₄ conc., Δ', 'HBr', 'H₂O']);
  assert.deepEqual([longer.verdict, longer.title, longer.lines.at(-1)], ['right', fr.exercise.remark, S.shorter(2)]);
  assert.equal(longer.lines[1], S.gives(2, '2-bromopropane'));
  // What the replay drew: the start, then what each step gave.
  assert.equal(longer.replay.length, 3);
});

test('a route that fails: a step that does not act, a route that ends elsewhere, steps past the target, nothing chosen', () => {
  const it = item('CCCO', 'CC(O)C');
  const stuck = answerRoute(it, ['PCC, CH₂Cl₂', 'H₂O, H₂SO₄']);
  assert.deepEqual([stuck.verdict, stuck.lines], ['wrong', [S.gives(1, 'propanal'), S.nothing(2, 'propanal')]]);
  assert.equal(stuck.replay.length, 1);
  const elsewhere = answerRoute(it, ['H₂SO₄ conc., Δ', 'HBr']);
  assert.deepEqual([elsewhere.verdict, elsewhere.lines.at(-1)], ['wrong', S.elsewhere('2-bromopropane', 'propan-2-ol')]);
  const past = answerRoute(it, ['H₂SO₄ conc., Δ', 'H₂O, H₂SO₄', 'PCC, CH₂Cl₂']);
  assert.deepEqual([past.verdict, past.lines.at(-1)], ['wrong', S.past(2)]);
  assert.deepEqual([answerRoute(it, []).verdict, answerRoute(it, []).title], ['empty', S.pick]);
  // A step left without conditions counts as nothing chosen.
  assert.equal(answerRoute(it, ['H₂SO₄ conc., Δ', '']).verdict, 'empty');
});

test('a step that gives two molecules ends a route: right when one is the target, wrong when the route goes on', () => {
  // Two éthanal are one molecule: the route goes on from it.
  const twice = item('CC#CC', 'CC=O');
  assert.equal(answerRoute(twice, ['H₂, catalyseur de Lindlar', '1) O₃ 2) Zn, H₃O⁺']).verdict, 'right');
  // Pent-2-ène cut: éthanal and propanal, either one a target.
  const cut = item('CCC#CC', 'CCC=O');
  const right = answerRoute(cut, ['Na(s), NH₃(l)', '1) O₃ 2) Zn, H₃O⁺']);
  assert.deepEqual([right.verdict, right.lines.at(-1)], ['right', S.gives(2, 'propanal + éthanal')]);
  const on = answerRoute(item('CCC=CC', 'CCCCC'), ['1) O₃ 2) Zn, H₃O⁺', 'H₂, Pt']);
  assert.deepEqual([on.verdict, on.lines.at(-1)], ['wrong', S.split(1)]);
});

test('the solution: the shortest route, one line per step with its conditions, its reaction and what it gives', () => {
  const steps = solution(item('C#C', 'CCCC')).steps;
  assert.deepEqual(steps, [
    S.step(1, 'NaNH₂, NH₃(l)', fr.mechanism.reactions.acetylide, 'l’ion acétylure'),
    S.step(2, 'bromoéthane', fr.mechanism.reactions.alkynealkylation, 'but-1-yne'),
    S.step(3, 'H₂ (excès), Pt', fr.mechanism.reactions.alkynehydrogenation, 'butane'),
  ]);
  // No item without a route, nor for a molecule to itself.
  assert.equal(routeOf(drawn('CCCO'), drawn('CC(C)(C)C')), null);
});

test('seeds 1 to 40: no series crashes, and a series comes fast', () => {
  const t0 = Date.now();
  for (let seed = 1; seed <= 40; seed++) assert.equal(series('route', seed).items.length, 10, `seed ${seed}`);
  const each = (Date.now() - t0) / 40;
  assert.ok(each < 1500, `${Math.round(each)} ms a series`);
});
