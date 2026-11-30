import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { label } from '../src/mechanism/check.js';
import { fr } from '../src/i18n/fr.js';
import { kindOf, route } from '../src/synthesis/steps.js';
import { drawRoute, routeOf, series } from '../src/synthesis/generate.js';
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
    S.step('NaNH₂, NH₃(l)', fr.mechanism.reactions.acetylide, 'l’ion acétylure'),
    S.step('bromoéthane', fr.mechanism.reactions.alkynealkylation, 'but-1-yne'),
    S.step('H₂ (excès), Pt', fr.mechanism.reactions.alkynehydrogenation, 'butane'),
  ]);
  assert.equal(steps[0], 'Formation de l’ion acétylure : NaNH₂, NH₃(l) → l’ion acétylure.');
  // No item without a route, nor for a molecule to itself.
  assert.equal(routeOf(drawn('CCCO'), drawn('CC(C)(C)C')), null);
});

test('seeds 1 to 40: no series crashes, and a series comes fast', () => {
  const t0 = Date.now();
  let unnamed = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { items } = series('route', seed);
    assert.equal(items.length, 10, `seed ${seed}`);
    // Every molecule of its solution has a name to say.
    for (const it of items) for (const move of it.route) if (!move.docs.every((d) => label(toGraph(d)))) unnamed++;
  }
  const each = (Date.now() - t0) / 40;
  assert.ok(each < 1500, `${Math.round(each)} ms a series`);
  assert.equal(unnamed, 0);
});

test('a molecule the namer leaves out is still said in a line, when a student’s step leads to one', () => {
  // Cyclopentylméthanol and HI: (iodométhyl)cyclopentane, a name in parentheses that the namer does not write.
  const on = answerRoute(item('OCC1CCCC1', 'OC(=O)C1CCCC1'), ['HI']);
  assert.deepEqual(on.lines, [S.gives(1, S.unnamed), S.elsewhere(S.unnamed, 'acide cyclopentanecarboxylique')]);
});

test('every molecule of a route is drawn as its bonds want: an sp carbon in line, any other at an angle (GR-3.2.1)', async () => {
  const { angleOf, sub } = await import('../src/geometry.js');
  const { nameOf } = await import('../src/synthesis/generate.js');
  let reduced = 0;
  for (const it of [1, 2, 3, 4, 5].flatMap((seed) => series('route', seed).items)) {
    if (kindOf(it.start) === 'alkyne' && it.route.some((m) => m.way.reaction === 'alkynehydrogenation')) reduced++;
    for (const d of [it.start, ...it.route.flatMap((m) => m.docs)]) for (const t of d.atoms) {
      const ns = M.neighbors(d, t.id).map((id) => /** @type {M.Atom} */ (M.findAtom(d, id)));
      if (ns.length !== 2) continue;
      const by = Math.abs(angleOf(sub(ns[0], t)) - angleOf(sub(ns[1], t))), straight = Math.abs(Math.min(by, 360 - by) - 180) < 1;
      const sp = d.bonds.some((b) => b.order === 3 && (b.a === t.id || b.b === t.id));
      assert.equal(straight, sp, `${it.from} → ${it.to}: ${nameOf(d)}, ${t.id}`);
    }
  }
  // Among them, alkynes drawn straight then reduced: their alkanes in zigzag.
  assert.ok(reduced > 0);
});

/**
 * What makes a molecule's drawing unreadable: two of its atoms closer than 3/4 of a bond, or two of its bonds that
 * share no atom crossing each other. The first found, or ''.
 * @param {M.Doc} d
 */
function tangle(d) {
  const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(d, id));
  const close = d.atoms.find((p, i) => d.atoms.slice(i + 1).some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 30));
  if (close) return `${close.id} sur un autre atome`;
  /** The side of the line p → q that r is on. @param {M.Atom} p @param {M.Atom} q @param {M.Atom} r */
  const side = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  for (const [i, x] of d.bonds.entries()) for (const y of d.bonds.slice(i + 1)) {
    if ([x.a, x.b].includes(y.a) || [x.a, x.b].includes(y.b)) continue;
    const [a, b, c, e] = [x.a, x.b, y.a, y.b].map(at);
    if (side(a, b, c) * side(a, b, e) < 0 && side(c, e, a) * side(c, e, b) < 0) return `${x.id} croise ${y.id}`;
  }
  return '';
}

test('no molecule of a route or a map has an atom on another, or a bond across another (the reported 4-méthylhex-1-yne)', async () => {
  const { alkynes } = await import('../src/mechanism/alkynes.js');
  const { STEPS, apply } = await import('../src/synthesis/steps.js');
  const { nameOf } = await import('../src/synthesis/generate.js');
  // The molecule of the report: 4-méthylhex-1-yne drawn straight, then Br₂ in excess.
  const start = alkynes(1, 10)[0];
  assert.equal(start.name, '4-méthylhex-1-yne');
  const [bromide] = /** @type {M.Doc[]} */ (apply(start.doc, /** @type {any} */ (STEPS.find((s) => s.text === 'Br₂ (2 éq.), CH₂Cl₂'))));
  assert.deepEqual([nameOf(bromide), tangle(bromide)], ['1,1,2,2-tétrabromo-4-méthylhexane', '']);
  // Every molecule of the routes and the maps of seeds 1 to 8.
  const bad = [];
  for (let seed = 1; seed <= 8; seed++) {
    for (const it of series('route', seed).items) for (const d of [it.start, it.target, ...it.route.flatMap((m) => m.docs)]) if (tangle(d)) bad.push(`route ${seed}, ${it.from} → ${it.to} : ${nameOf(d)}, ${tangle(d)}`);
    for (const it of series('puzzle', seed).items) for (const d of [it.start, ...it.spots.flatMap((s) => s.move.docs)]) if (tangle(d)) bad.push(`carte ${seed}, ${it.from} : ${nameOf(d)}, ${tangle(d)}`);
  }
  assert.deepEqual(bad, []);
});

test('a route drawn: what is given, the replay with what is left to find, the solution; a valid drawing each time', () => {
  const it = item('C#C', 'CCCC');
  /** The conditions over each arrow, and the molecules. @param {M.Doc} d */
  const read = (d) => ({ arrows: d.reactionArrows.map((r) => [r.above, r.below].filter(Boolean).join(' / ')), molecules: new Set(d.atoms.map((t) => [...M.component(d, t.id)].sort()[0])).size });
  // Given: the start, a « ? », the target.
  assert.deepEqual(read(drawRoute(it.start, [], it.target)), { arrows: ['?'], molecules: 2 });
  // Wrong: as far as it went, then the « ? » and the target.
  const wrong = answerRoute(it, ['NaNH₂, NH₃(l)', 'bromométhane']);
  assert.deepEqual(read(/** @type {M.Doc} */ (wrong.doc)), { arrows: ['NaNH₂ / NH₃(l)', 'bromométhane', '?'], molecules: 4 });
  // The ion with the lone pair of its C⁻, as a mechanism draws it.
  assert.equal(/** @type {M.Doc} */ (wrong.doc).marks.filter((m) => m.kind === 'lonePair').length, 1);
  // Right, and the solution: the whole route, three arrows on two lines.
  const right = /** @type {M.Doc} */ (answerRoute(it, it.route.map((m) => m.step.text)).doc);
  assert.deepEqual(read(right).arrows, ['NaNH₂ / NH₃(l)', 'bromoéthane', 'H₂ (excès) / Pt']);
  assert.deepEqual(solution(it).doc, right);
  assert.equal(new Set(right.reactionArrows.map((r) => r.y1)).size, 2);
  assert.equal(answerRoute(it, []).doc, undefined);
  // Two molecules after a cut: a + between them.
  const cut = /** @type {M.Doc} */ (answerRoute(item('CCC#CC', 'CCC=O'), ['Na(s), NH₃(l)', '1) O₃ 2) Zn, H₃O⁺']).doc);
  assert.deepEqual(cut.texts.map((t) => t.text), ['+']);
  for (const d of [wrong.doc, right, cut]) assert.deepEqual(M.validateDoc(/** @type {M.Doc} */ (d)), []);
});
