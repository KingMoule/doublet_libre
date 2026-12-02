import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { fromSmiles, toGraph } from '../src/naming/graph.js';
import { label } from '../src/mechanism/check.js';
import { fr } from '../src/i18n/fr.js';
import { STEPS, kindOf, route } from '../src/synthesis/steps.js';
import { cellAt, drawGiven, inCells, intoNextCell, resize, routeOf, series, topAt, zonesOf } from '../src/synthesis/generate.js';
import { answerRoute, solution } from '../src/synthesis/exercise.js';

// Phases 31 and 35: routes of synthesis (SPEC, Voies de synthèse et casse-têtes): a start, a target, and the route
// the student draws: the conditions over each arrow, the molecule in each cell between two arrows.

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
/**
 * A student's route: the drawing given with an arrow for each conditions ('' for none chosen), in each cell after
 * an arrow (1 to n − 1) its molecules (a SMILES or a drawing, several, or none), a little off the cell's middle, and
 * over each arrow its partners drawn (SPEC, Le partenaire dessiné).
 * @param {NonNullable<ReturnType<typeof routeOf>>} it @param {string[]} texts @param {(string | M.Doc | (string | M.Doc)[] | null)[]} cells
 * @param {(string | string[] | null)[]} [partners]
 */
function answered(it, texts, cells, partners = []) {
  const doc = drawGiven(it, texts.length);
  texts.forEach((text, k) => {
    const step = STEPS.find((s) => s.text === text);
    if (step) Object.assign(doc.reactionArrows[k], { above: step.over[0], below: step.over[1] });
  });
  cells.forEach((m, k) => [m ?? []].flat().forEach((s, j) => { const at = cellAt(k + 1); M.paste(doc, typeof s === 'string' ? drawn(s) : s, at.x - 40, at.y - 30 + 60 * j); }));
  partners.forEach((m, k) => [m ?? []].flat().forEach((s, j) => { const at = topAt(k + 1); M.paste(doc, drawn(s), at.x - 40 + 90 * j, at.y - 20); }));
  return doc;
}
/** A terminal alkyne's acetylide ion as a student draws it: the − on atom i. @param {string} smiles @param {number} i */
function ion(smiles, i) {
  const d = drawn(smiles);
  d.atoms[i].charge = -1;
  return d;
}

test('a series of routes: four in two steps, four in three, two in four; none that one step solves (the choice of this style)', () => {
  for (const seed of [1, 2, 3]) {
    const { items } = series('route', seed);
    assert.deepEqual(items.map((i) => i.route.length), [2, 2, 2, 2, 3, 3, 3, 3, 4, 4], `seed ${seed}`);
    assert.equal(new Set(items.map((i) => i.to)).size, items.length, 'no target twice');
    for (const i of items) {
      assert.equal(route(i.start, i.target, 1), null, `${i.from} → ${i.to} in one step`);
      assert.equal(route(i.start, i.target)?.length, i.route.length, `${i.from} → ${i.to}`);
      assert.ok(i.from && i.to && i.from !== i.to && !i.to.startsWith('l’ion'), `${i.from} → ${i.to}`);
      // Its own solution, drawn on the grid of what is given, is right, without a remark.
      const own = answerRoute(i, solution(i).doc);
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

test('a route drawn and checked step by step: right when each arrow gives the molecule after it (p. 352)', () => {
  const it = item('CCCO', 'CC(O)C');
  assert.deepEqual([it.from, it.to, it.route.length], ['propan-1-ol', 'propan-2-ol', 2]);
  const right = answerRoute(it, answered(it, ['H₂SO₄ conc., Δ', 'H₂O, H₂SO₄'], ['CC=C']));
  assert.deepEqual([right.verdict, right.title, right.lines], ['right', fr.exercise.right, []]);
  // A longer one: right, with a remark that names the shortest.
  const longer = answerRoute(it, answered(it, ['H₂SO₄ conc., Δ', 'HBr', 'NaOH, DMSO, Δ', 'H₂O, H₂SO₄'], ['CC=C', 'CC(Br)C', 'CC=C']));
  assert.deepEqual([longer.verdict, longer.title, longer.lines], ['right', fr.exercise.remark, [S.shorter(2)]]);
  // Nothing chosen, nothing drawn.
  const empty = answerRoute(it, drawGiven(it, 2));
  assert.deepEqual([empty.verdict, empty.title], ['empty', S.pick]);
});

test('each mistake its line, the molecule lit; the next step judged from what the student drew (a mistake carried)', () => {
  const it = item('CCCO', 'CC(O)C');
  const lines = (/** @type {string[]} */ texts, /** @type {(string | string[] | null)[]} */ cells) => answerRoute(it, answered(it, texts, cells)).lines;
  assert.deepEqual(lines(['H₂SO₄ conc., Δ', ''], ['CC=C']), [S.noConditions(2)]);
  assert.deepEqual(lines(['H₂SO₄ conc., Δ', 'H₂O, H₂SO₄'], [null]), [S.missingCell(1)]);
  assert.deepEqual(lines(['H₂SO₄ conc., Δ', 'H₂O, H₂SO₄'], [['CC=C', 'CCO']]), [S.oneCell(1)]);
  assert.deepEqual(lines(['PCC, CH₂Cl₂', 'H₂O, H₂SO₄'], ['CCC=O']), [S.nothing(2, 'propanal')]);
  assert.deepEqual(lines(['H₂SO₄ conc., Δ', 'HBr'], ['CC=C']), [S.notTarget(2)]);
  // HBr on propan-1-ol gives 1-bromopropane: 2-bromopropane is wrong, its atoms lit. The steps after it are judged
  // from it: E2 gives propène, then propan-2-ol, the product. One line, the mistake's.
  const carried = answerRoute(it, answered(it, ['HBr', 'NaOH, DMSO, Δ', 'H₂O, H₂SO₄'], ['CC(Br)C', 'CC=C']));
  assert.deepEqual([carried.verdict, carried.lines, carried.ids.length], ['wrong', [S.wrongCell(1, '2-bromopropane')], 4]);
  // A drawn H, or the lone pair of an ion, changes nothing.
  const withH = answered(it, ['H₂SO₄ conc., Δ', 'H₂O, H₂SO₄'], ['CC=C']), c = /** @type {M.Atom} */ (withH.atoms.at(-1));
  M.addBond(withH, c.id, M.addAtom(withH, { element: 'H', x: c.x + 20, y: c.y - 30 }).id);
  assert.equal(answerRoute(it, withH).verdict, 'right');
});

test('a partner drawn over its arrow (SPEC, Le partenaire dessiné): any the course allows; each mistake its line', () => {
  const P = S.partners;
  // Ethyne to butane: the ion, bromoethane drawn over the arrow, then H₂ in excess.
  const it = item('C#C', 'CCCC');
  const check = (/** @type {string[]} */ texts, /** @type {(string | string[] | null)[]} */ partners) => answerRoute(it, answered(it, texts, [ion('C#C', 1), 'CCC#C'], partners));
  const texts = ['NaNH₂, NH₃(l)', P.halide.text, 'H₂ (excès), Pt'];
  const right = check(texts, [null, 'CCBr', null]);
  assert.deepEqual([right.verdict, right.lines], ['right', []]);
  // A partner out of the generator's list: the ion of propyne and 1-bromobutane, hept-2-yne (figure 7.39).
  const hept = { ...item('CC#C', 'CC#CC'), target: drawn('CC#CCCCC') };
  assert.equal(answerRoute(hept, answered(hept, ['NaNH₂, NH₃(l)', P.halide.text], [ion('CC#C', 2)], [null, 'CCCCBr'])).verdict, 'right');
  // No partner; two; one the step does not take (a carbonyl on the halide's arrow), lit; a secondary halide, E2.
  assert.deepEqual(check(texts, []).lines, [S.noPartner(2)]);
  assert.deepEqual(check(texts, [null, ['CCBr', 'CBr']]).lines, [S.onePartner(2)]);
  const carbonyl = check(texts, [null, 'CC=O']);
  assert.deepEqual([carbonyl.lines, carbonyl.ids.length], [[S.badPartner(2, 'éthanal')], 3]);
  assert.deepEqual(check(texts, [null, 'CC(Br)C']).lines, [S.eliminates(2)]);
  // A partner over an arrow that takes none.
  assert.deepEqual(check(texts, ['CCBr', 'CCBr']).lines, [S.notDrawn(1)]);
  // A Grignard on the ion: conditions that do nothing here, whatever the partner.
  assert.deepEqual(check(['NaNH₂, NH₃(l)', P.grignard.text, 'H₂ (excès), Pt'], [null, 'CC=O']).lines, [S.nothing(2, 'l’ion acétylure')]);
  // A Grignard: bromoethane and oxirane, butan-1-ol; propanone drawn instead, 2-méthylbutan-2-ol, is not the target.
  const mg = item('CCBr', 'CCCCO');
  const grignard = (/** @type {string} */ partner) => answerRoute(mg, answered(mg, [P.grignard.text], [], [partner]));
  assert.deepEqual([grignard('C1CO1').verdict, grignard('CC(C)=O').lines], ['right', [S.notTarget(1)]]);
});

test('a longer route snakes (SPEC): right on the first line, down, left on the second, down; a dashed zone by each cell to fill', () => {
  // The teacher, 2026-11-30: a step added should not leave the student wondering where its molecule goes.
  const it = item('C#C', 'CCCC'), doc = drawGiven(it, 6);
  const way = (/** @type {M.ReactionArrow} */ r) => (r.x2 > r.x1 + 1 ? 'right' : r.x2 < r.x1 - 1 ? 'left' : 'down');
  assert.deepEqual(doc.reactionArrows.map(way), ['right', 'right', 'down', 'left', 'left', 'down']);
  // Each arrow from its cell to the next, the cells three a line: 0 1 2 / 5 4 3 / 6.
  const at = Array.from({ length: 7 }, (_, k) => cellAt(k));
  assert.deepEqual([at[3].x, at[5].x, at[6].x], [at[2].x, at[0].x, at[0].x]);
  assert.ok(at[3].y > at[2].y && at[3].y === at[5].y && at[6].y > at[5].y);
  doc.reactionArrows.forEach((r, k) => {
    const [p, q] = [at[k], at[k + 1]];
    assert.ok(Math.hypot(r.x1 - p.x, r.y1 - p.y) < Math.hypot(r.x1 - q.x, r.y1 - q.y) && Math.hypot(r.x2 - q.x, r.y2 - q.y) < Math.hypot(r.x2 - p.x, r.y2 - p.y), `arrow ${k + 1}`);
  });
  // The target in the last cell; a zone round each cell to fill, 1 to 5.
  const target = doc.atoms.filter((t) => Math.hypot(t.x - at[6].x, t.y - at[6].y) < 130);
  assert.equal(target.length, it.target.atoms.length);
  assert.deepEqual(zonesOf(6).map((z) => [z.x + z.w / 2, z.y + z.h / 2]), at.slice(1, 6).map((c) => [c.x, c.y]));
});

test('a molecule copied goes into the middle of the first empty cell after its own (SPEC, Recopier une molécule)', () => {
  // The teacher, 2026-12-02: the next molecule often looks much like the one before.
  const it = item('C#C', 'CCCC'), doc = drawGiven(it, 3);
  const copy = (/** @type {number} */ cell) => M.extract(doc, new Set(inCells(doc, 3).find((m) => m.cell === cell && !m.top)?.ids));
  const cells = () => inCells(doc, 3).filter((m) => !m.top).map((m) => m.cell).sort();
  const start = copy(0);
  /** Pastes the start where it goes, and says where its middle landed. */
  const put = () => {
    const at = intoNextCell(doc, 3, start);
    if (!at) return null;
    const ids = new Set(M.paste(doc, start, at.dx, at.dy));
    const xs = doc.atoms.filter((t) => ids.has(t.id)).map((t) => t.x), ys = doc.atoms.filter((t) => ids.has(t.id)).map((t) => t.y);
    return [Math.round((Math.min(...xs) + Math.max(...xs)) / 2), Math.round((Math.min(...ys) + Math.max(...ys)) / 2)];
  };
  assert.deepEqual(cells(), [0, 3]);
  assert.deepEqual(put(), [cellAt(1).x, cellAt(1).y]);
  assert.deepEqual(put(), [cellAt(2).x, cellAt(2).y]);
  assert.deepEqual(cells(), [0, 1, 2, 3]);
  // Every cell after it drawn, or copied from the target: nowhere, the copy goes beside as elsewhere.
  assert.equal(put(), null);
  assert.equal(intoNextCell(drawGiven(it, 3), 3, copy(3)), null);
});

test('a step that gives two molecules ends a route: right when one is the target, wrong when the route goes on', () => {
  // Two éthanal are one molecule: the route goes on from it.
  assert.equal(answerRoute(item('CC#CC', 'CC=O'), answered(item('CC#CC', 'CC=O'), ['H₂, catalyseur de Lindlar', '1) O₃ 2) Zn, H₃O⁺'], ['CC=CC'])).verdict, 'right');
  // Pent-2-ène cut: éthanal and propanal, either one a target.
  const cut = item('CCC#CC', 'CCC=O');
  assert.equal(answerRoute(cut, answered(cut, ['Na(s), NH₃(l)', '1) O₃ 2) Zn, H₃O⁺'], ['CCC=CC'])).verdict, 'right');
  const on = item('CCC=CC', 'CCCCC');
  assert.deepEqual(answerRoute(on, answered(on, ['1) O₃ 2) Zn, H₃O⁺', 'H₂, Pt'], ['CCC=O'])).lines, [S.split(1)]);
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
  let unnamed = 0, branched = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { items } = series('route', seed);
    assert.equal(items.length, 10, `seed ${seed}`);
    // Every molecule of its solution has a name to say.
    for (const it of items) for (const move of it.route) if (!move.docs.every((d) => label(toGraph(d)))) unnamed++;
    branched += items.filter((it) => it.route.some((m) => m.step.text === '1-bromo-2-méthylpropane')).length;
  }
  const each = (Date.now() - t0) / 40;
  assert.ok(each < 1500, `${Math.round(each)} ms a series`);
  assert.equal(unnamed, 0);
  // The halide of exemple 7.4 is one the routes take.
  assert.ok(branched > 0);
});

test('a molecule the namer leaves out is still said in a line, when a student’s step leads to one', () => {
  // Cyclopentylméthanol and HI: (iodométhyl)cyclopentane, a name in parentheses that the namer does not write.
  const it = item('OCC1CCCC1', 'OC(=O)C1CCCC1');
  assert.deepEqual(answerRoute(it, answered(it, ['HI', 'PCC, CH₂Cl₂'], ['ICC1CCCC1'])).lines, [S.nothing(2, S.unnamed)]);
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

test('a route drawn: what is given, a step added or taken off with what is drawn kept, the solution; a valid drawing each time', () => {
  const it = item('C#C', 'CCCC');
  /** The conditions over each arrow, and the molecules. @param {M.Doc} d */
  const read = (d) => ({ arrows: d.reactionArrows.map((r) => [r.above, r.below].filter(Boolean).join(' / ')), molecules: new Set(d.atoms.map((t) => [...M.component(d, t.id)].sort()[0])).size });
  // Given: the start, two arrows marked « ? » with an empty cell between them, the target.
  const given = drawGiven(it, 2);
  assert.deepEqual(read(given), { arrows: ['?', '?'], molecules: 2 });
  // A student's route of two steps, then a third: the conditions, the molecule and the partner drawn kept where they were.
  const two = answered(it, ['NaNH₂, NH₃(l)', S.partners.halide.text], ['CC#C'], [null, 'CCBr']);
  const three = resize(it, two, 3);
  assert.deepEqual(read(three), { arrows: ['NaNH₂ / NH₃(l)', 'NH₃(l)', '?'], molecules: 4 });
  const mine = (/** @type {M.Doc} */ d) => d.atoms.filter((t) => !given.atoms.some((g) => g.id === t.id)).map((t) => [Math.round(t.x), Math.round(t.y)]);
  assert.deepEqual(mine(three), mine(two));
  // The target moves to the new last cell, down the snake from the end of the first line; taken off, the step's cell
  // and what is drawn in it go too.
  const targetY = (/** @type {M.Doc} */ d) => Math.max(...d.atoms.filter((t) => given.atoms.some((g) => g.id === t.id)).map((t) => t.y));
  assert.ok(targetY(three) - targetY(two) > 100);
  assert.deepEqual(read(resize(it, three, 2)), read(two));
  assert.deepEqual(read(resize(it, two, 1)), { arrows: ['NaNH₂ / NH₃(l)'], molecules: 2 });
  // The solution: the whole route on the same grid, three arrows on two lines, the ion with its lone pair; its
  // partner, bromoéthane, drawn over its arrow, as a student draws it.
  const sol = solution(it).doc;
  assert.deepEqual(read(sol).arrows, ['NaNH₂ / NH₃(l)', 'NH₃(l)', 'H₂ (excès) / Pt']);
  assert.deepEqual(inCells(sol, 3).filter((m) => m.top).map((m) => [m.cell, label(toGraph(M.extract(sol, new Set(m.ids))))]), [[2, 'bromoéthane']]);
  assert.equal(new Set(sol.reactionArrows.map((r) => r.y1)).size, 2);
  assert.equal(sol.marks.filter((m) => m.kind === 'lonePair').length, 1);
  assert.deepEqual([given, two, three, sol].map((d) => M.validateDoc(d)), [[], [], [], []]);
  // Two molecules after a cut, in the last cell: a + between them. Two éthanal are one.
  assert.deepEqual(solution(item('CCC#CC', 'CCC=O')).doc.texts.map((t) => t.text), ['+']);
  assert.deepEqual(solution(item('CC#CC', 'CC=O')).doc.texts.map((t) => t.text), []);
});
