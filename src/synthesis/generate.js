// @ts-check
import * as M from '../model.js';
import { fr } from '../i18n/fr.js';
import { sameMolecule, toGraph } from '../naming/graph.js';
import { random, series as namingSeries } from '../naming/generate.js';
import { label } from '../mechanism/check.js';
import { alkynes } from '../mechanism/alkynes.js';
import { acetylide } from '../mechanism/reactions.js';
import { STEPS, act, route } from './steps.js';

/**
 * Series of syntheses (SPEC, Voies de synthèse et casse-têtes), the same for the same seed. A route: a molecule to
 * start from, another to reach, and the steps to find; made by walking forward from a substrate, a step drawn at
 * random among those that act, then measured by the search (steps.js route), which gives its shortest route.
 * @typedef {import('./steps.js').Move} Move
 * @typedef {{start: M.Doc, target: M.Doc, from: string, to: string, route: Move[]}} RouteItem
 *   from, to: their names; route: the shortest, each step with what it gives
 */

/** A molecule as a message calls it. @param {M.Doc} d */
export const nameOf = (d) => label(toGraph(d));

// How many steps each route of a series takes at least, and what its substrates are, in turn.
const LENGTHS = [2, 2, 2, 2, 3, 3, 3, 3, 4, 4];
const FAMILIES = ['alkynes', 'alkenes', 'simpleAlcohols', 'haloalkanes', 'simpleAlkanes'];

/**
 * A route item from its two molecules: their names and the shortest route. Null without a route, or when the target
 * has no name of its own (an acid the namer leaves out, an ion).
 * @param {M.Doc} start @param {M.Doc} target @returns {RouteItem | null}
 */
export function routeOf(start, target) {
  const found = route(start, target), to = nameOf(target);
  return found && to && !Object.values(fr.mechanism.kinds).includes(to) ? { start, target, from: nameOf(start), to, route: found } : null;
}

/**
 * Where n steps lead from a molecule: at each, a reaction drawn among those that act, then one of its conditions (a
 * reaction written ten ways comes up no more often than another). Only steps that give one molecule, of 8 carbons at
 * most, never one the walk has been through. Null when it gets stuck (a ketone reacts with nothing).
 * The same numbers of r give the same walk.
 * @param {M.Doc} start @param {number} n @param {() => number} r
 */
function walk(start, n, r) {
  const pick = (/** @type {any[]} */ list) => list[Math.floor(r() * list.length)];
  const seen = [toGraph(start)];
  let d = start;
  for (let k = 0; k < n; k++) {
    const moves = STEPS.flatMap((s) => act(d, s) ?? []).filter(({ docs }) => docs.length === 1 && docs[0].atoms.filter((t) => t.element === 'C').length <= 8
      && !seen.some((g) => sameMolecule(g, toGraph(docs[0]))));
    if (!moves.length) return null;
    // A terminal alkyne opens with its ion one time in two: the textbook's syntheses grow its chain (7.8).
    const reactions = [...new Set(moves.map((m) => m.way.reaction))];
    const reaction = k === 0 && reactions.includes('acetylide') && r() < 0.5 ? 'acetylide' : pick(reactions);
    [d] = pick(moves.filter((m) => m.way.reaction === reaction)).docs;
    seen.push(toGraph(d));
  }
  return d;
}

/**
 * A series of routes: 4 that take two steps, 4 three, 2 four, from each family of substrates in turn. A walk is kept
 * when its shortest route is as long as wanted (one step would be a Réactifs item), its target new to the series,
 * and no more than three routes open with the same reaction.
 * @param {string} level 'route' @param {number} seed @param {number} [count]
 * @returns {{level: string, seed: number, items: RouteItem[]}}
 */
export function series(level, seed, count = 10) {
  const r = random(seed);
  /** @type {RouteItem[]} */
  const items = [];
  /** @type {Map<string, M.Doc[]>} */
  const pools = new Map();
  for (let tries = 0; items.length < count; tries++) {
    if (tries > 2000) throw new Error(`synthesis: no ${level} after ${tries} tries`);
    const i = items.length, family = FAMILIES[(seed + i) % FAMILIES.length];
    // Other substrates of the family every twenty tries. An alkyne is terminal, éthyne among them: its ion grows a
    // chain, the heart of the textbook's syntheses (7.8).
    const s = seed * 53 + Math.floor(tries / 20), key = `${family} ${s}`;
    if (!pools.has(key)) pools.set(key, family === 'alkynes' ? alkynes(s, 20).map((a) => a.doc).filter((d) => acetylide(d)) : namingSeries(family, s, 10).items.map((it) => it.doc));
    const pool = /** @type {M.Doc[]} */ (pools.get(key)), start = pool[Math.floor(r() * pool.length)];
    const target = start ? walk(start, LENGTHS[i % LENGTHS.length], r) : null;
    const item = target && routeOf(start, target);
    if (!item || item.route.length !== LENGTHS[i % LENGTHS.length] || items.some((it) => it.to === item.to)) continue;
    if (items.filter((it) => it.route[0].way.reaction === item.route[0].way.reaction).length >= 3) continue;
    items.push(item);
  }
  return { level, seed, items };
}
