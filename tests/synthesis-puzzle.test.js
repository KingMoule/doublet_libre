import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { fromSmiles, sameMolecule, toGraph } from '../src/naming/graph.js';
import { label, parts } from '../src/mechanism/check.js';
import { fr } from '../src/i18n/fr.js';
import { anchorOf, drawMap, hide, labelOf, mapOf, nameOf, series } from '../src/synthesis/generate.js';
import { STEPS } from '../src/synthesis/steps.js';
import { answerMap, kept, revealLetter, solution } from '../src/synthesis/exercise.js';

// Phase 33: the puzzle (SPEC, Voies de synthèse et casse-têtes): a map of reactions, its letters to find.

/** A molecule written in SMILES as a drawing, its atoms one bond apart. @param {string} smiles */
function drawn(smiles) {
  const g = fromSmiles(smiles);
  const d = M.emptyDoc();
  const ids = g.atoms.map((a, i) => M.addAtom(d, { element: a.el, x: 30 * i, y: 20 * (i % 2) }).id);
  for (const b of g.bonds) M.addBond(d, ids[b.a], ids[b.b], /** @type {1 | 2 | 3} */ (b.order));
  return d;
}
/** The acetylide ion of propyne, as a student draws it: the − on the end of the triple bond. */
function propynide() {
  const d = drawn('CC#C');
  d.atoms[2].charge = -1;
  return d;
}
const S = fr.synthesis;
/** The teacher's map (SPEC, Carte de l'enseignant): propyne, three arrows from it, two letters that go on. */
const teacher = () => /** @type {NonNullable<ReturnType<typeof mapOf>>} */ (mapOf(drawn('CC#C'), [
  [-1, 'NaNH₂, NH₃(l)', 'right'], [0, 'bromométhane', 'right'], [1, 'H₂O, H₂SO₄, HgSO₄', 'down'],
  [-1, 'Br₂ (2 éq.), CH₂Cl₂', 'left'], [-1, 'H₂, catalyseur de Lindlar', 'down'], [4, 'HBr', 'right'], [4, '1) O₃ 2) Zn, H₃O⁺', 'down'],
]));
const RIGHT = { A: [propynide()], B: ['CC#CC'], C: ['CCC(=O)C'], D: ['CC(Br)(Br)C(Br)Br'], E: ['CC=C'], F: ['CC(Br)C'], 'G + H': ['CC=O', 'C=O'] };
/**
 * A map as a student filled it: each molecule drawn a little off its place, its letter left.
 * @param {NonNullable<ReturnType<typeof mapOf>>} item @param {Record<string, (string | M.Doc)[]>} answers by letters
 */
function filled(item, answers) {
  const doc = drawMap(item);
  for (const spot of item.spots) (answers[spot.letters] ?? []).forEach((m, k) => {
    const mol = typeof m === 'string' ? drawn(m) : m, at = anchorOf(spot);
    M.paste(doc, mol, at.x - 30 + 70 * k, at.y + 25);
  });
  return doc;
}

test('the teacher’s map: its letters in reading order, each at its place on the grid, each arrow with its conditions', () => {
  const item = teacher();
  assert.equal(item.from, 'propyne');
  assert.deepEqual(item.spots.map((s) => [s.letters, s.move.docs.map(nameOf).join(' + '), s.col, s.row]), [
    ['A', 'l’ion acétylure', 1, 0], ['B', 'but-2-yne', 2, 0], ['C', 'butanone', 2, 1], ['D', '1,1,2,2-tétrabromopropane', -1, 0],
    ['E', 'propène', 0, 1], ['F', '2-bromopropane', 1, 1], ['G + H', 'éthanal + méthanal', 0, 2],
  ]);
  // What is given: propyne alone, the letters, the seven arrows.
  const given = drawMap(item);
  assert.equal(given.atoms.length, 3);
  assert.deepEqual(given.texts.map((t) => t.text), ['A', 'B', 'C', 'D', 'E', 'F', 'G + H']);
  assert.equal(given.reactionArrows.length, 7);
  assert.deepEqual(M.validateDoc(given), []);
  // An arrow to the right or down reads as written; one to the left too, its conditions over it.
  const cond = (/** @type {string} */ above) => /** @type {M.ReactionArrow} */ (given.reactionArrows.find((r) => r.above === above || r.below === above));
  assert.deepEqual([cond('NaNH₂').x2 > cond('NaNH₂').x1, cond('NaNH₂').below], [true, 'NH₃(l)']);
  assert.ok(cond('HgSO₄').y2 > cond('HgSO₄').y1 && cond('HgSO₄').x1 === cond('HgSO₄').x2);
  const left = cond('Br₂ (2 éq.)');
  assert.deepEqual([left.x2 < left.x1, left.above, left.below], [true, 'Br₂ (2 éq.)', 'CH₂Cl₂']);
  // No step that does not act, no place taken twice.
  assert.equal(mapOf(drawn('CC#C'), [[-1, 'PCC, CH₂Cl₂', 'right']]), null);
  assert.equal(mapOf(drawn('CC#C'), [[-1, 'NaNH₂, NH₃(l)', 'right'], [-1, 'H₂, catalyseur de Lindlar', 'right']]), null);
});

test('a map filled: right when each letter has its molecule, in any order for two; a drawn H changes nothing', () => {
  const item = teacher();
  const right = answerMap(item, filled(item, RIGHT));
  assert.deepEqual([right.verdict, right.lines, right.ids], ['right', [], []]);
  assert.equal(answerMap(item, filled(item, { ...RIGHT, 'G + H': ['C=O', 'CC=O'] })).verdict, 'right');
  // Propène with one of its H drawn.
  const withH = drawn('CC=C');
  M.addBond(withH, withH.atoms[2].id, M.addAtom(withH, { element: 'H', x: 90, y: -20 }).id);
  assert.equal(answerMap(item, filled(item, { ...RIGHT, E: [withH] })).verdict, 'right');
  // Nothing drawn yet.
  assert.deepEqual([answerMap(item, drawMap(item)).verdict, answerMap(item, drawMap(item)).title], ['empty', S.drawLetters]);
});

test('each letter replaced, as on paper: erased, its molecule drawn at its place, two side by side for G + H', () => {
  const item = teacher(), doc = drawMap(item);
  for (const t of [...doc.texts]) M.removeText(doc, t.id);
  for (const spot of item.spots) RIGHT[spot.letters].forEach((m, k, all) => {
    const mol = typeof m === 'string' ? drawn(m) : m, w = Math.max(...mol.atoms.map((t) => t.x));
    M.paste(doc, mol, anchorOf(spot).x - w / 2 + 120 * (k - (all.length - 1) / 2), anchorOf(spot).y);
  });
  assert.deepEqual(answerMap(item, doc).verdict, 'right');
});

/** What a map's answer marks, as its molecules' elements: ✓ for each right one, ✗ for each wrong one. @param {M.Doc} doc @param {import('../src/mechanism/exercise.js').Answer} answer */
const marked = (doc, answer) => (answer.marks ?? []).map((m) => `${m.ok ? '✓' : '✗'} ${m.ids.map((id) => /** @type {M.Atom} */ (M.findAtom(doc, id)).element).sort().join('')}`).sort();

test('a map checked: a ✓ by each right molecule, a ✗ by each wrong one, as a teacher marks on paper; the missing told', () => {
  // Reported 2026-11-30: a right D among letters not yet drawn read « Pas tout à fait », nothing said of D; then, the
  // teacher's choice: a green ✓ or a red ✗ beside each molecule, no atom circled.
  const item = teacher(), doc = filled(item, { D: RIGHT.D, C: ['CCC(O)C'] }), some = answerMap(item, doc);
  assert.equal(some.verdict, 'wrong');
  // D, 1,1,2,2-tétrabromopropane, right; C, butan-2-ol, wrong. Nothing circled.
  assert.deepEqual([marked(doc, some), some.ids], [['✓ BrBrBrBrCCC', '✗ CCCCO'], []]);
  assert.ok(some.lines.includes(S.missing('A')) && !some.lines.some((l) => l.startsWith('D')));
  // All right: a ✓ by each molecule, G + H's two among them.
  const all = filled(item, RIGHT), right = answerMap(item, all);
  assert.deepEqual([right.marks?.length, right.marks?.every((m) => m.ok)], [8, true]);
});

test('one letter at a time (SPEC): Vérifier judges it alone; its answer, shown, takes its place in the drawing', () => {
  // The teacher, 2026-11-30: a student correcting a letter should not have the whole map spoilt.
  const item = teacher(), doc = filled(item, { D: RIGHT.D, C: ['CCC(O)C'], E: ['CCC=C'], F: ['CCC(Br)C'] });
  const one = (/** @type {string} */ letters) => { const a = answerMap(item, doc, letters); return [a.verdict, a.lines, marked(doc, a)]; };
  assert.deepEqual(one('D'), ['right', [], ['✓ BrBrBrBrCCC']]);
  assert.deepEqual(one('C'), ['wrong', [S.wrongLetter('C', 'butan-2-ol')], ['✗ CCCCO']]);
  assert.deepEqual(one('A'), ['wrong', [S.missing('A')], []]);
  // F alone still knows E before it: its mistake carried forward.
  assert.deepEqual(one('F'), ['wrong', [S.carried('F', 'E')], []]);
  // C's answer shown: butanone in place of the student's butan-2-ol, its letter gone; D and the others as they were.
  const shown = revealLetter(item, doc, 'C');
  assert.deepEqual(answerMap(item, shown, 'C').verdict, 'right');
  assert.deepEqual(answerMap(item, shown, 'D').verdict, 'right');
  assert.ok(!shown.texts.some((t) => t.text === 'C') && shown.texts.some((t) => t.text === 'A'));
  assert.equal(shown.atoms.length, doc.atoms.length - 5 + 5);
  // Two molecules for G + H, side by side with a + between.
  const both = revealLetter(item, drawMap(item), 'G + H');
  assert.deepEqual([answerMap(item, both, 'G + H').verdict, both.texts.filter((t) => t.text === '+').length], ['right', 1]);
});

test('an arrow to find (SPEC): its conditions hidden, the molecule after it drawn; any conditions that give it are right', () => {
  // The teacher, 2026-11-30: a map hides one or two arrows' conditions, the letters still the most of what to find.
  const item = hide(teacher(), [4]), E = item.spots[4], label = labelOf(E);
  // E, propène by Lindlar, hidden: no letter of its own, the others named again in reading order.
  assert.deepEqual([E.hidden, item.spots.map((s) => s.letters), label], [true, ['A', 'B', 'C', 'D', '', 'E', 'F + G'], 'Flèche → propène']);
  const given = drawMap(item), id = given.reactionArrows[4].id;
  assert.deepEqual([given.reactionArrows[4].above, given.reactionArrows[4].below], ['?', '']);
  assert.deepEqual(given.texts.map((t) => t.text).filter((t) => t !== '+').sort(), ['A', 'B', 'C', 'D', 'E', 'F + G']);
  // Propène drawn after it: given, nothing for the student to draw there.
  assert.equal(answerMap(item, given).verdict, 'empty');
  /** The arrow answered with a step's conditions ('' for none), checked alone. @param {string} text */
  const one = (text) => {
    const d = drawMap(item), s = STEPS.find((x) => x.text === text);
    if (s) Object.assign(d.reactionArrows[4], { above: s.over[0], below: s.over[1] });
    const a = answerMap(item, d, label);
    return [a.verdict, a.lines, (a.marks ?? []).map((m) => `${m.ok ? '✓' : '✗'} ${m.ids.join()}`)];
  };
  // Lindlar, the generator's, and Na in NH₃ both give propène; HBr does not; none chosen.
  assert.deepEqual(one('H₂, catalyseur de Lindlar'), ['right', [], [`✓ ${id}`]]);
  assert.deepEqual(one('Na(s), NH₃(l)'), ['right', [], [`✓ ${id}`]]);
  assert.deepEqual(one('HBr'), ['wrong', [S.wrongArrow(label)], [`✗ ${id}`]]);
  assert.deepEqual(one(''), ['wrong', [S.chooseArrow(label)], []]);
  // Its answer shown: the generator's conditions written on it.
  assert.equal(answerMap(item, revealLetter(item, drawMap(item), label), label).verdict, 'right');
  // The solution right, with a line for the arrow.
  const sol = solution(item);
  assert.equal(answerMap(item, sol.doc).verdict, 'right');
  assert.ok(sol.steps.includes(S.arrowLine(label, 'H₂, catalyseur de Lindlar', fr.mechanism.reactions.alkynelindlar)), sol.steps.join('\n'));
});

test('a letter checked right keeps its ✓ while it stays as it was: it is not to change (SPEC)', () => {
  // The teacher, 2026-11-30: the ✓ of a letter checked alone stays when the next one is checked.
  const item = teacher(), doc = filled(item, { D: RIGHT.D, C: ['CCC(O)C'] });
  // D and C checked: D right is kept, C wrong is not.
  const once = kept(item, doc, ['D', 'C']);
  assert.deepEqual([once.letters, marked(doc, { verdict: 'right', title: '', lines: [], ids: [], marks: once.marks })], [['D'], ['✓ BrBrBrBrCCC']]);
  // D redrawn wrong: its ✓ goes, until it is checked again.
  const changed = filled(item, { D: ['CC(Br)C(Br)Br'], C: ['CCC(O)C'] });
  assert.deepEqual(kept(item, changed, ['D']), { letters: [], marks: [] });
});

test('a map with mistakes: a wrong letter named and marked, a missing one, one molecule where two are expected', () => {
  const item = teacher();
  const doc = filled(item, { ...RIGHT, C: ['CCC(O)C'] }), wrong = answerMap(item, doc);
  assert.deepEqual([wrong.verdict, wrong.lines], ['wrong', [S.wrongLetter('C', 'butan-2-ol')]]);
  // A ✗ by butan-2-ol, its five atoms.
  assert.deepEqual(marked(doc, wrong).filter((m) => m.startsWith('✗')), ['✗ CCCCO']);
  const missing = answerMap(item, filled(item, { ...RIGHT, D: [] }));
  assert.deepEqual([missing.verdict, missing.lines, missing.ids], ['wrong', [S.missing('D')], []]);
  const one = answerMap(item, filled(item, { ...RIGHT, 'G + H': ['CC=O'] }));
  assert.deepEqual([one.verdict, one.lines], ['wrong', [S.wrongLetter('G + H', 'éthanal')]]);
  // The ion without its charge is propyne again.
  assert.deepEqual(answerMap(item, filled(item, { ...RIGHT, A: ['CC#C'] })).lines, [S.wrongLetter('A', 'propyne')]);
  // A lone C is methane, named as ethane is, not by its symbol.
  assert.deepEqual(answerMap(item, filled(item, { ...RIGHT, B: ['C'] })).lines, [S.wrongLetter('B', 'méthane')]);
});

test('a mistake carried forward: a letter that follows from the student’s own wrong letter says so (as on paper)', () => {
  const item = teacher();
  // But-1-ène for E: then 2-bromobutane for F, and propanal + méthanal for G + H, follow from it.
  const chain = filled(item, { ...RIGHT, E: ['CCC=C'], F: ['CCC(Br)C'], 'G + H': ['CCC=O', 'C=O'] }), carried = answerMap(item, chain);
  assert.deepEqual([carried.verdict, carried.lines], ['wrong', [S.wrongLetter('E', 'but-1-ène'), S.carried('F', 'E'), S.carried('G + H', 'E')]]);
  // A ✗ by E alone: F and G + H, which follow from it, are neither right nor wrong on their own.
  assert.deepEqual(marked(chain, carried).filter((m) => !m.startsWith('✓')), ['✗ CCCC']);
  // Wrong on its own: 1-bromobutane does not follow from but-1-ène and HBr. G + H, as the map has them, stay right.
  const both = answerMap(item, filled(item, { ...RIGHT, E: ['CCC=C'], F: ['CCCCBr'] }));
  assert.deepEqual(both.lines, [S.wrongLetter('E', 'but-1-ène'), S.wrongLetter('F', '1-bromobutane')]);
  // A letter after a right one is never carried: it is wrong.
  assert.deepEqual(answerMap(item, filled(item, { ...RIGHT, F: ['CCCBr'] })).lines, [S.wrongLetter('F', '1-bromopropane')]);
});

test('the solution: the map filled, each molecule under its letter, and a line per letter', () => {
  const item = teacher(), { doc, steps } = solution(item);
  assert.deepEqual(M.validateDoc(doc), []);
  assert.equal(answerMap(item, doc).verdict, 'right');
  assert.deepEqual(steps.slice(0, 2), [
    S.letter('A', 'l’ion acétylure', fr.mechanism.reactions.acetylide),
    S.letter('B', 'but-2-yne', fr.mechanism.reactions.alkynealkylation),
  ]);
  assert.equal(steps.length, 7);
});

test('a series of maps: five, of 5 to 8 letters, each with a branch, no molecule nor conditions twice, 6 carbons at most', () => {
  // Seeds 23 and 36: their walk makes a map in one line, which the generator must turn down.
  for (const seed of [1, 2, 3, 23, 36]) {
    const { items } = series('puzzle', seed);
    assert.equal(items.length, 5);
    for (const item of items) {
      const letters = item.spots.reduce((n, s) => n + s.move.docs.length, 0), where = `seed ${seed}, ${item.from}`;
      assert.ok(letters >= 5 && letters <= 8, `${where}: ${letters} letters`);
      // A branch: two arrows from one molecule.
      assert.ok(item.spots.some((s, i) => item.spots.some((t, j) => j > i && t.parent === s.parent)), where);
      const all = [item.start, ...item.spots.flatMap((s) => s.move.docs)].map((d) => toGraph(d));
      assert.ok(all.every((g, i) => all.every((h, j) => i === j || !sameMolecule(g, h))), `${where}: a molecule twice`);
      assert.equal(new Set(item.spots.map((s) => s.move.step.text)).size, item.spots.length, `${where}: conditions twice`);
      for (const d of [item.start, ...item.spots.flatMap((s) => s.move.docs)]) assert.ok(d.atoms.filter((t) => t.element === 'C').length <= 6, where);
      assert.equal(new Set(item.spots.map((s) => `${s.col},${s.row}`)).size, item.spots.length, `${where}: a place twice`);
      assert.ok(item.spots.every((s) => s.col >= -1 && s.col <= 2 && s.row <= 3), where);
      // Its own solution is right, and what is given is a valid drawing.
      assert.equal(answerMap(item, solution(item).doc).verdict, 'right', where);
      assert.deepEqual(M.validateDoc(drawMap(item)), [], where);
    }
  }
});

test('a Grignard’s oxirane or ester is drawn on its arrow, at 3/4, the rest of its conditions under it; the map stays right', async () => {
  const { DRAWN } = await import('../src/mechanism/generate.js');
  const drawnOver = (/** @type {NonNullable<ReturnType<typeof mapOf>>} */ it) => it.spots.find((s) => s.move.way.reaction === 'grignard' && DRAWN.includes(s.move.way.x));
  const item = [...Array(40).keys()].flatMap((k) => series('puzzle', k + 1).items).find(drawnOver);
  assert.ok(item);
  const spot = /** @type {NonNullable<ReturnType<typeof drawnOver>>} */ (drawnOver(item)), doc = drawMap(item);
  // Its arrow: nothing over it, the Grignard's two lines under it.
  const under = fr.synthesis.partners.grignard.over[1];
  assert.equal(doc.reactionArrows.filter((r) => r.above === '' && r.below === under).length, item.spots.filter((s) => drawnOver({ ...item, spots: [s] })).length);
  // The start and the partners drawn: the partner's bonds of 30.
  const pieces = parts(doc, doc.atoms.map((t) => t.id)).map((m) => M.extract(doc, new Set(m.ids)));
  const partner = /** @type {M.Doc} */ (pieces.find((p) => !sameMolecule(toGraph(p), toGraph(item.start))));
  const [a, b] = [partner.bonds[0].a, partner.bonds[0].b].map((id) => /** @type {M.Atom} */ (M.findAtom(partner, id)));
  assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 30) < 0.5, `${spot.move.way.x}`);
  // Its solution right, the partners left out as given.
  assert.equal(answerMap(item, solution(item).doc).verdict, 'right');
});

/** Whether a drawing has an atom nearer than 16 to an arrow's line. @param {M.Doc} doc */
function against(doc) {
  return doc.reactionArrows.some((a) => doc.atoms.some((p) => {
    const dx = a.x2 - a.x1, dy = a.y2 - a.y1, t = Math.max(0, Math.min(1, ((p.x - a.x1) * dx + (p.y - a.y1) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p.x - a.x1 - t * dx, p.y - a.y1 - t * dy) < 16;
  }));
}

test('seeds 1 to 40: no series of maps crashes, and a series comes fast', () => {
  const t0 = Date.now();
  let crowded = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { items } = series('puzzle', seed);
    assert.equal(items.length, 5, `seed ${seed}`);
    // Every molecule of a map has a name: a line of the solution, or of a wrong letter, says it.
    for (const item of items) for (const spot of item.spots) assert.ok(spot.move.docs.every((d) => label(toGraph(d))), `seed ${seed}, ${item.from}: ${spot.letters}`);
    // One or two arrows to find, the letters more than twice as many; each of one molecule, no partner drawn.
    for (const item of items) {
      const hidden = item.spots.filter((s) => s.hidden), letters = item.spots.filter((s) => !s.hidden).reduce((n, s) => n + s.move.docs.length, 0);
      assert.ok(hidden.length >= 1 && hidden.length <= 2 && letters > 2 * hidden.length, `seed ${seed}, ${item.from}: ${hidden.length} arrows, ${letters} letters`);
      assert.ok(hidden.every((s) => s.move.docs.length === 1 && !s.move.way.partner), `seed ${seed}, ${item.from}`);
    }
    crowded += items.filter((item) => against(solution(item).doc)).length;
  }
  const each = (Date.now() - t0) / 40;
  assert.ok(each < 1500, `${Math.round(each)} ms a series`);
  // A place leaves the room 90 % of the molecules take (SPEC): fewer than one solution in ten has a molecule against
  // an arrow, the widest two side by side mostly.
  assert.ok(crowded < 20, `${crowded} of 200 solutions with a molecule against an arrow`);
});
