// @ts-check
import * as M from '../model.js';
import { add, angleOf, fromAngle, nextBondAngle, sub } from '../geometry.js';
import { toGraph } from '../naming/graph.js';
import { NamingError, nameOf } from '../naming/namer.js';

/**
 * Alkynes for the mechanism exercises (SPEC, Exercices de mécanisme): a chain of 2 to 7 carbons with one triple
 * bond, and up to two methyl or ethyl branches, never on a carbon of the triple bond nor at an end; 8 carbons at
 * most. Each is drawn twice with the same atom ids: straight through the triple bond, its carbons sp and linear,
 * for the alkyne; in zigzag at 120°, for its products, which have no sp carbon left (an alkane, an aldehyde).
 * @typedef {{n: number, k: number, branches: [number, number][]}} Recipe k: the triple bond, between carbons k and
 *   k + 1; branches: [carbon, length]
 */

const L = 40;

/** Numbers in [0, 1), the same for the same seed. @param {number} seed */
function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A recipe drawn: the chain zigzags at 120° (±30° from the horizontal, GR-3.2.1), straight through the carbons
 * of the triple bond when straight; each branch in the free direction.
 * @param {Recipe} recipe @param {boolean} straight
 */
export function draw({ n, k, branches }, straight) {
  const d = M.emptyDoc();
  const pts = [{ x: 0, y: 0 }];
  for (let i = 0, dir = 30, turn = -60; i < n - 1; i++) {
    if (i > 0 && !(straight && (i - 1 === k || i === k))) { dir += turn; turn = -turn; }
    pts.push(add(pts[i], fromAngle(dir, L)));
  }
  const ids = M.addPath(d, pts).ids;
  M.setBondOrder(d, /** @type {M.Bond} */ (M.bondBetween(d, ids[k], ids[k + 1])).id, 3);
  for (const [at, length] of branches) {
    let from = ids[at];
    for (let j = 0; j < length; j++) {
      const a = /** @type {M.Atom} */ (M.findAtom(d, from));
      const dir = nextBondAngle(M.neighbors(d, from).map((nb) => angleOf(sub(/** @type {M.Atom} */ (M.findAtom(d, nb)), a))));
      const next = M.addAtom(d, add(a, fromAngle(dir, L)));
      M.addBond(d, from, next.id);
      from = next.id;
    }
  }
  return d;
}

/** Whether two atoms stand on top of each other. @param {M.Doc} d */
const crowded = (d) => d.atoms.some((p, i) => d.atoms.slice(i + 1).some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 0.75 * L));

/**
 * One alkyne drawn with r, straight (doc) and in zigzag (bent), with its name: a chain of 2 to 7 carbons, its triple
 * bond anywhere, up to 2 branches of 1 or 2 carbons, 8 carbons at most; null when it does not make one. Wide, for
 * the mechanism exercises (SPEC, Réservoirs de substrats): a chain of 2 to 8, up to 3 branches, a methyl sometimes
 * with another on the same carbon (3,3-diméthylbut-1-yne).
 * @param {() => number} r @param {boolean} [wide] @returns {{doc: M.Doc, bent: M.Doc, name: string} | null}
 */
function one(r, wide = false) {
  const int = (/** @type {number} */ lo, /** @type {number} */ hi) => lo + Math.floor(r() * (hi - lo + 1));
  const n = int(2, wide ? 8 : 7), k = int(0, n - 2);
  const free = [...Array(n).keys()].filter((i) => i > 0 && i < n - 1 && i !== k && i !== k + 1);
  /** @type {[number, number][]} */
  const branches = [];
  for (let b = int(0, wide ? 3 : 2); b > 0 && free.length; b--) {
    const [at] = free.splice(int(0, free.length - 1), 1), length = int(1, 2);
    branches.push([at, length]);
    if (wide && length === 1 && r() < 0.3) branches.push([at, 1]);
  }
  if (n + branches.reduce((s, [, length]) => s + length, 0) > 8) return null;
  const doc = draw({ n, k, branches }, true), bent = draw({ n, k, branches }, false);
  if (crowded(doc) || crowded(bent)) return null;
  try { return { doc, bent, name: nameOf(toGraph(doc)).name }; } catch (e) { if (e instanceof NamingError) return null; throw e; }
}

/**
 * A series of different alkynes, the same for the same seed: each drawn straight (doc) and in zigzag (bent),
 * with its name.
 * @param {number} seed @param {number} count @returns {{doc: M.Doc, bent: M.Doc, name: string}[]}
 */
export function alkynes(seed, count) {
  const r = random(seed);
  /** @type {{doc: M.Doc, bent: M.Doc, name: string}[]} */
  const out = [];
  const seen = new Set();
  for (let tries = 0; out.length < count && tries < 50 * count; tries++) {
    const a = one(r);
    if (!a || seen.has(a.name)) continue;
    seen.add(a.name);
    out.push(a);
  }
  return out;
}

/** One alkyne of the mechanism exercises, wide, drawn from a seed of its own (their reservoir, pools.js). @param {number} seed */
export const alkyne = (seed) => one(random(seed), true);
