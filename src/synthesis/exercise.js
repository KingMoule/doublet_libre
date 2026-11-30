// @ts-check
import * as M from '../model.js';
import { fr } from '../i18n/fr.js';
import { sameMolecule, toGraph } from '../naming/graph.js';
import { label, parts, sameSet } from '../mechanism/check.js';
import { STEPS, act } from './steps.js';
import { anchorOf, drawMap, drawRoute, nameOf } from './generate.js';

/**
 * The syntheses corrected (SPEC, Voies de synthèse et casse-têtes): the engine replays what the student chose, or
 * takes a step from what the student drew.
 * @typedef {import('./generate.js').RouteItem} RouteItem
 * @typedef {import('./generate.js').MapItem} MapItem
 * @typedef {import('./steps.js').Move} Move
 * @typedef {import('../mechanism/exercise.js').Answer & {replay: Move[], doc?: import('../model.js').Doc}} RouteAnswer
 *   replay: the steps that acted, each with what it gave, as far as the route went; doc: that replay drawn, the
 *   target still to reach after a « ? » when it is not right
 */
const S = fr.synthesis;
/** The molecules a step gave, as a line names them. @param {Move} move */
const names = (move) => move.docs.map(nameOf).join(' + ');

/**
 * A route replayed, step by step, each saying what it gives. Any route that ends on the target is right (« plusieurs
 * solutions possibles », p. 352), a longer one than the shortest with a remark. Wrong, with the reason last: a step
 * that does not act on what the one before gave, steps past the target, a route that goes on after a step that
 * gave two molecules, or one that ends elsewhere.
 * @param {RouteItem} item @param {string[]} picked the conditions of each step, as their steps write them
 * @returns {RouteAnswer}
 */
export function answerRoute(item, picked) {
  /** @type {Move[]} */
  const replay = [];
  if (!picked.length || picked.some((text) => !text)) return { verdict: 'empty', title: S.pick, lines: [], ids: [], replay };
  const goal = toGraph(item.target), last = picked.length - 1;
  /** @type {string[]} */
  const lines = [];
  const wrong = (/** @type {string} */ line) => /** @type {RouteAnswer} */ ({ verdict: 'wrong', title: fr.mechanism.wrong, lines: [...lines, line], ids: [], replay, doc: drawRoute(item.start, replay, item.target) });
  let d = item.start;
  for (const [k, text] of picked.entries()) {
    const step = STEPS.find((s) => s.text === text), move = step ? act(d, step) : null;
    if (!move) return wrong(S.nothing(k + 1, nameOf(d)));
    replay.push(move);
    lines.push(S.gives(k + 1, names(move)));
    if (move.docs.some((m) => sameMolecule(toGraph(m), goal))) {
      if (k < last) return wrong(S.past(k + 1));
      const longer = picked.length > item.route.length;
      return { verdict: 'right', title: longer ? fr.exercise.remark : fr.exercise.right, lines: longer ? [...lines, S.shorter(item.route.length)] : lines, ids: [], replay, doc: drawRoute(item.start, replay) };
    }
    if (k === last) return wrong(S.elsewhere(names(move), item.to));
    if (move.docs.length > 1) return wrong(S.split(k + 1));
    [d] = move.docs;
  }
  // Never reached: the last step always answers.
  return wrong(S.pick);
}

/**
 * A map filled, each letter corrected at its place. A molecule drawn goes to the nearest letter; a letter is right
 * when it has the molecules its arrow gives, two in any order. A wrong letter is named with what is drawn there, its
 * atoms lit; a missing one is told. A wrong letter that is what its arrow gives from the student's own letter before
 * it, itself wrong, says so, unlit: a mistake carried forward, as on paper. Empty with nothing drawn.
 * @param {MapItem} item @param {M.Doc} doc @returns {import('../mechanism/exercise.js').Answer}
 */
export function answerMap(item, doc) {
  // What the student drew: the molecules that have none of the start's atoms, which the map gives first.
  const given = new Set(drawMap(item).atoms.map((t) => t.id));
  const drawn = parts(doc, doc.atoms.map((t) => t.id)).filter((m) => !m.ids.some((id) => given.has(id)));
  if (!drawn.length) return { verdict: 'empty', title: S.drawLetters, lines: [], ids: [] };
  /** @type {(typeof drawn)[]} */
  const by = item.spots.map(() => []);
  for (const m of drawn) {
    const atoms = m.ids.map((id) => /** @type {M.Atom} */ (M.findAtom(doc, id)));
    const x = atoms.reduce((s, t) => s + t.x, 0) / atoms.length, y = atoms.reduce((s, t) => s + t.y, 0) / atoms.length;
    const far = item.spots.map((spot) => Math.hypot(anchorOf(spot).x - x, anchorOf(spot).y - y));
    by[far.indexOf(Math.min(...far))].push(m);
  }
  /** @type {string[]} */ const lines = [];
  /** @type {string[]} */ const ids = [];
  /** The letters drawn but not right, a mistake carried forward among them. @type {Set<number>} */
  const off = new Set();
  item.spots.forEach((spot, i) => {
    const mine = by[i], gs = mine.map((m) => m.g);
    if (!mine.length) { lines.push(S.missing(spot.letters)); return; }
    if (sameSet(gs, spot.move.docs.map((d) => toGraph(d)))) return;
    off.add(i);
    // From the letter before as the student drew it, its H and its lone pairs left out: what this arrow gives.
    const before = off.has(spot.parent) && by[spot.parent].length === 1 ? M.extract(doc, new Set(by[spot.parent][0].ids)) : null;
    if (before) { for (const h of before.atoms.filter((t) => t.element === 'H')) M.removeAtom(before, h.id); before.marks = []; }
    const follows = before && act(before, spot.move.step);
    if (follows && sameSet(gs, follows.docs.map((d) => toGraph(d)))) { lines.push(S.carried(spot.letters, item.spots[spot.parent].letters)); return; }
    lines.push(S.wrongLetter(spot.letters, gs.map(label).filter(Boolean).join(' + ')));
    ids.push(...mine.flatMap((m) => m.ids));
  });
  return lines.length ? { verdict: 'wrong', title: fr.mechanism.wrong, lines, ids } : { verdict: 'right', title: fr.exercise.right, lines, ids };
}

/**
 * A synthesis's solution. A route: its shortest, drawn, and a line per step: its reaction, its conditions, what it
 * gives. A map: filled, and a line per letter: its molecules, its reaction.
 * @param {RouteItem | MapItem} item
 */
export function solution(item) {
  const R = /** @type {Record<string, string>} */ (fr.mechanism.reactions);
  if ('spots' in item) return { doc: drawMap(item, true), steps: item.spots.map((spot) => S.letter(spot.letters, names(spot.move), R[spot.move.way.reaction])) };
  return { doc: drawRoute(item.start, item.route), steps: item.route.map((move) => S.step(move.step.text, R[move.way.reaction], names(move))) };
}
