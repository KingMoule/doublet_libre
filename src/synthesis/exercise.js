// @ts-check
import * as M from '../model.js';
import { fr } from '../i18n/fr.js';
import { sameMolecule, toGraph } from '../naming/graph.js';
import { label, parts, sameSet } from '../mechanism/check.js';
import { eliminates } from '../mechanism/reactions.js';
import { STEPS, act, kindOf } from './steps.js';
import { anchorOf, centred, drawMap, drawRoute, inCells, labelOf, nameOf } from './generate.js';

/**
 * The syntheses corrected (SPEC, Voies de synthèse et casse-têtes): the engine takes each step from what the student
 * drew before it.
 * @typedef {import('./generate.js').RouteItem} RouteItem
 * @typedef {import('./generate.js').MapItem} MapItem
 * @typedef {import('./steps.js').Move} Move
 * @typedef {import('../mechanism/exercise.js').Answer} Answer
 */
const S = fr.synthesis;
/** The molecules a step gave, as a line names them. @param {Move} move */
const names = (move) => move.docs.map(nameOf).join(' + ');

/** A molecule the student drew, as a step takes it: alone, its H and its marks left out. @param {M.Doc} doc @param {string[]} ids */
function own(doc, ids) {
  const d = M.extract(doc, new Set(ids));
  for (const h of d.atoms.filter((t) => t.element === 'H')) M.removeAtom(d, h.id);
  d.marks = [];
  return d;
}

/**
 * A route the student drew, checked step by step from the molecule before it as the student drew it (the start for
 * the first): the conditions over arrow k, taken on it, give the molecule of cell k, or the target for the last
 * arrow (among two, for a cut). A line for each mistake, in the route's order: no conditions, an empty cell or two
 * molecules in one, conditions that do nothing here, a drawing that is not what they give (its atoms lit), a cut
 * that the route goes on after, a last arrow that does not lead to the target. An arrow whose partner is drawn over
 * it (SPEC, Le partenaire dessiné) wants one, and one its step takes: none, two, one it does not take (lit), the
 * ion's E2 on a secondary or tertiary halide; a partner over an arrow that takes none is told. A mistake is not
 * carried: the next step starts from the student's drawing. Right without one, with a remark when longer than the
 * shortest route (« plusieurs solutions possibles », p. 352); empty with nothing chosen nor drawn.
 * @param {RouteItem} item @param {M.Doc} doc @returns {Answer}
 */
export function answerRoute(item, doc) {
  const arrows = doc.reactionArrows, n = arrows.length;
  const steps = arrows.map((a) => STEPS.find((s) => s.over[0] === a.above && s.over[1] === a.below) ?? null);
  /** The molecules the student drew in each cell, 1 to n − 1, and over each arrow, 1 to n. @type {string[][][]} */
  const cells = Array.from({ length: n }, () => []), tops = Array.from({ length: n + 1 }, () => []);
  for (const { ids, cell, top } of inCells(doc, n)) if (top) tops[cell].push(ids); else if (cell > 0 && cell < n) cells[cell].push(ids);
  if ([...cells, ...tops].every((c) => !c.length) && steps.every((s) => !s)) return { verdict: 'empty', title: S.pick, lines: [], ids: [] };
  const goal = toGraph(item.target);
  /** @type {string[]} */ const lines = [];
  /** @type {string[]} */ const ids = [];
  /** The molecule before arrow k, as the student drew it; null when it cannot be told. @type {M.Doc | null} */
  let before = item.start;
  for (let k = 1; k <= n; k++) {
    const step = steps[k - 1], mine = cells[k] ?? [], over = tops[k], last = k === n;
    /** @type {import('./steps.js').Move | null} */
    let move = null;
    if (!step) lines.push(S.noConditions(k));
    else if (!step.drawn) {
      if (over.length) lines.push(S.notDrawn(k));
      move = before && act(before, step);
      if (before && !move) lines.push(S.nothing(k, nameOf(before)));
    } else if (over.length !== 1) lines.push(over.length ? S.onePartner(k) : S.noPartner(k));
    else if (before) {
      const partner = own(doc, over[0]);
      move = act(before, step, partner);
      // Not this step's molecule, whatever the partner; or a partner it does not take.
      if (!move && step.ways[0].family !== kindOf(before)) lines.push(S.nothing(k, nameOf(before)));
      else if (!move) { lines.push(eliminates(before, partner) ? S.eliminates(k) : S.badPartner(k, nameOf(partner))); ids.push(...over[0]); }
    }
    if (last) { if (move && !move.docs.some((d) => sameMolecule(toGraph(d), goal))) lines.push(S.notTarget(k)); break; }
    if (mine.length !== 1) { lines.push(mine.length ? S.oneCell(k) : S.missingCell(k)); before = null; continue; }
    const drew = own(doc, mine[0]);
    if (move && move.docs.length > 1) { lines.push(S.split(k)); before = null; continue; }
    if (move && !sameMolecule(toGraph(drew), toGraph(move.docs[0]))) { lines.push(S.wrongCell(k, nameOf(drew))); ids.push(...mine[0]); }
    before = drew;
  }
  if (lines.length) return { verdict: 'wrong', title: fr.mechanism.wrong, lines, ids };
  const longer = n > item.route.length;
  return { verdict: 'right', title: longer ? fr.exercise.remark : fr.exercise.right, lines: longer ? [S.shorter(item.route.length)] : [], ids };
}

/**
 * What the student drew on a map, letter by letter: the molecules that have none of the given atoms (the start, a
 * partner drawn over an arrow), each at the nearest place, its letter erased or not.
 * @param {MapItem} item @param {M.Doc} doc
 */
function placed(item, doc) {
  const given = new Set(drawMap(item).atoms.map((t) => t.id));
  const drawn = parts(doc, doc.atoms.map((t) => t.id)).filter((m) => !m.ids.some((id) => given.has(id)));
  /** @type {(typeof drawn)[]} */
  const by = item.spots.map(() => []);
  for (const m of drawn) {
    const atoms = m.ids.map((id) => /** @type {M.Atom} */ (M.findAtom(doc, id)));
    const x = atoms.reduce((s, t) => s + t.x, 0) / atoms.length, y = atoms.reduce((s, t) => s + t.y, 0) / atoms.length;
    // Only the places of letters: an arrow to find has its molecule given.
    const far = item.spots.map((spot) => (spot.hidden ? Infinity : Math.hypot(anchorOf(spot).x - x, anchorOf(spot).y - y)));
    by[far.indexOf(Math.min(...far))].push(m);
  }
  return { drawn, by };
}

/**
 * What an arrow to find is answered with: the step written over and under it (arrow k is spot k's, drawMap), or null.
 * @param {M.Doc} doc @param {number} i
 */
function stepOver(doc, i) {
  const a = doc.reactionArrows[i];
  return (a && STEPS.find((s) => !s.drawn && s.over[0] === a.above && s.over[1] === a.below)) ?? null;
}

/**
 * A map filled, each letter corrected at its place; or one letter alone (letters), the others unsaid, that a student
 * correcting a letter has not the whole map spoilt (the teacher, 2026-11-30). A letter is right when it has the
 * molecules its arrow gives, two in any order. A wrong letter is named with what is drawn there, its molecules marked
 * ✗ (a right one's ✓, as a teacher marks on paper); a missing one is told. A wrong letter that is what its arrow gives
 * from the student's own letter before it, itself wrong, says so, unmarked: a mistake carried forward, as on paper.
 * An arrow to find (SPEC) is right when the conditions written on it give, from the molecule before it as it truly is,
 * the one drawn after it: any that do, not only the generator's; its ✓ or ✗ by the arrow. Empty with nothing drawn
 * nor chosen, all the letters asked.
 * @param {MapItem} item @param {M.Doc} doc @param {string} [letters] one letter's, « G + H » for two, or an arrow's label
 * @returns {import('../mechanism/exercise.js').Answer}
 */
export function answerMap(item, doc, letters = '') {
  const { drawn, by } = placed(item, doc);
  const chosen = item.spots.some((s, i) => s.hidden && stepOver(doc, i));
  if (!drawn.length && !chosen && !letters) return { verdict: 'empty', title: S.drawLetters, lines: [], ids: [] };
  /** @type {string[]} */ const lines = [];
  /** @type {{ids: string[], ok: boolean}[]} */ const marks = [];
  /** The letters drawn but not right, a mistake carried forward among them: every letter is judged, one alone told. @type {Set<number>} */
  const off = new Set();
  item.spots.forEach((spot, i) => {
    const told = !letters || labelOf(spot) === letters;
    if (spot.hidden) {
      if (!told) return;
      const step = stepOver(doc, i), name = labelOf(spot), arrow = doc.reactionArrows[i];
      const before = spot.parent < 0 ? item.start : item.spots[spot.parent].move.docs[0];
      const gives = step ? act(before, step) : null;
      if (!step) lines.push(S.chooseArrow(name));
      else if (gives?.docs.some((d) => sameMolecule(toGraph(d), toGraph(spot.move.docs[0])))) marks.push({ ids: [arrow.id], ok: true });
      else { lines.push(S.wrongArrow(name)); marks.push({ ids: [arrow.id], ok: false }); }
      return;
    }
    const mine = by[i], gs = mine.map((m) => m.g);
    if (!mine.length) { if (told) lines.push(S.missing(spot.letters)); return; }
    if (sameSet(gs, spot.move.docs.map((d) => toGraph(d)))) { if (told) marks.push(...mine.map((m) => ({ ids: m.ids, ok: true }))); return; }
    off.add(i);
    if (!told) return;
    // From the letter before as the student drew it: what this arrow gives.
    const follows = off.has(spot.parent) && by[spot.parent].length === 1 ? act(own(doc, by[spot.parent][0].ids), spot.move.step) : null;
    if (follows && sameSet(gs, follows.docs.map((d) => toGraph(d)))) { lines.push(S.carried(spot.letters, item.spots[spot.parent].letters)); return; }
    lines.push(S.wrongLetter(spot.letters, gs.map(label).filter(Boolean).join(' + ')));
    marks.push(...mine.map((m) => ({ ids: m.ids, ok: false })));
  });
  return { verdict: lines.length ? 'wrong' : 'right', title: lines.length ? fr.mechanism.wrong : fr.exercise.right, lines, ids: [], marks };
}

/**
 * The letters checked right that still are, and their ✓: a letter checked keeps its ✓ while it stays as it was, that
 * the student knows not to change it (the teacher, 2026-11-30); changed, it waits for the next check.
 * @param {MapItem} item @param {M.Doc} doc @param {string[]} letters those checked right
 */
export function kept(item, doc, letters) {
  const right = letters.map((l) => ({ l, a: answerMap(item, doc, l) })).filter(({ a }) => a.verdict === 'right');
  return { letters: right.map(({ l }) => l), marks: right.flatMap(({ a }) => a.marks ?? []) };
}

/**
 * One letter's answer shown in the student's drawing (SPEC): what is drawn at its place and its letter taken away, its
 * molecules put there as the solution draws them; the other letters as they were, to go on with.
 * @param {MapItem} item @param {M.Doc} doc @param {string} letters
 */
export function revealLetter(item, doc, letters) {
  const i = item.spots.findIndex((s) => labelOf(s) === letters), next = structuredClone(doc);
  if (i < 0) return next;
  // An arrow to find: the generator's conditions written on it.
  if (item.spots[i].hidden) {
    const [above, below] = item.spots[i].move.step.over;
    if (next.reactionArrows[i]) Object.assign(next.reactionArrows[i], { above, below });
    return next;
  }
  for (const m of placed(item, doc).by[i]) for (const id of m.ids) M.removeAtom(next, id);
  for (const t of [...next.texts]) if (t.text === letters) M.removeText(next, t.id);
  centred(next, item.spots[i].move.docs, anchorOf(item.spots[i]));
  return next;
}

/**
 * A synthesis's solution. A route: its shortest, drawn, and a line per step: its reaction, its conditions, what it
 * gives. A map: filled, and a line per letter: its molecules, its reaction.
 * @param {RouteItem | MapItem} item
 */
export function solution(item) {
  const R = /** @type {Record<string, string>} */ (fr.mechanism.reactions);
  if ('spots' in item) return { doc: drawMap(item, true), steps: item.spots.map((spot) => (spot.hidden ? S.arrowLine(labelOf(spot), spot.move.step.text, R[spot.move.way.reaction]) : S.letter(spot.letters, names(spot.move), R[spot.move.way.reaction]))) };
  return { doc: drawRoute(item.start, item.route), steps: item.route.map((move) => S.step(move.step.text, R[move.way.reaction], names(move))) };
}
