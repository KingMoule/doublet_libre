// @ts-check
import { fr } from '../i18n/fr.js';
import { sameMolecule, toGraph } from '../naming/graph.js';
import { STEPS, act } from './steps.js';
import { drawRoute, nameOf } from './generate.js';

/**
 * The syntheses corrected (SPEC, Voies de synthèse et casse-têtes): the engine replays what the student chose.
 * @typedef {import('./generate.js').RouteItem} RouteItem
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

/** A route's solution: its shortest route, drawn, and a line per step: its conditions, its reaction, what it gives. @param {RouteItem} item */
export function solution(item) {
  const R = /** @type {Record<string, string>} */ (fr.mechanism.reactions);
  return { doc: drawRoute(item.start, item.route), steps: item.route.map((move) => S.step(move.step.text, R[move.way.reaction], names(move))) };
}
