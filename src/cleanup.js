// @ts-check
import * as M from './model.js';
import { add, angleDiff, angleOf, angularGaps, dist, fromAngle, normDeg, polygon, ringOnAtom, ringOnBond, sub } from './geometry.js';

/**
 * Nettoyer (SPEC, Nettoyer une molécule): one molecule redrawn with the lengths and angles of a textbook, keeping
 * the sides it was drawn with. Each bond 40 long; 120° between the bonds of an atom (GR-3.2.1), 180° through an sp
 * one (ST-2.1), four as the nomenclature exercises draw them; each ring regular (GR-3.4.2, GR-3.4.3), a fused one on
 * the shared bond, a spiro one on the shared atom. Each neighbour goes to the regular place nearest the one it was drawn in, measured from a bond
 * already placed: a branch drawn up stays up, a Z alkene Z, a wedged centre of the same hand. Pure: moves the atoms.
 * @typedef {{x: number, y: number}} Vec
 */

const L = 40;

/**
 * Cleans the molecule made of the given atoms (all those of one molecule). False, nothing moved, when a bond does
 * not come out 40 long: a bridged ring system (norbornane), rings sharing more than a bond, which this does not draw.
 * @param {M.Doc} doc @param {Set<string>} ids
 */
export function cleanUp(doc, ids) {
  const old = new Map(doc.atoms.filter((a) => ids.has(a.id)).map((a) => [a.id, { x: a.x, y: a.y }]));
  const nb = new Map([...old.keys()].map((id) => [id, M.neighbors(doc, id).filter((n) => old.has(n))]));
  const rings = ringsOf(nb);
  /** @type {Map<string, Vec>} */
  const pos = new Map();
  const queue = /** @type {string[]} */ ([]);
  /** The turn taken at each atom of a chain, +1 or −1, so that a chain drawn straight zigzags. */
  const turn = new Map();
  const drawnDir = (/** @type {string} */ from, /** @type {string} */ to) => angleOf(sub(/** @type {Vec} */ (old.get(to)), /** @type {Vec} */ (old.get(from))));
  const dir = (/** @type {string} */ from, /** @type {string} */ to) => angleOf(sub(/** @type {Vec} */ (pos.get(to)), /** @type {Vec} */ (pos.get(from))));
  const place = (/** @type {string[]} */ order, /** @type {Vec[]} */ pts) => order.forEach((id, i) => { if (!pos.has(id)) { pos.set(id, pts[i]); queue.push(id); } });

  // The largest ring, where it was drawn, turned as the textbook draws a ring alone (ringAt), each atom at the corner
  // nearest the one it was drawn at; or a chain from its leftmost end, its first bond along the nearest edge of the
  // canvas's hexagons, 30° from the horizontal or upright (GR-3.2.1).
  if (rings.length) {
    const r = rings[0];
    const c = mean(r.map((id) => /** @type {Vec} */ (old.get(id))));
    const n = r.length, step = 360 / n;
    const order = sameSense(r, polygon(c, n, 0, L), old);
    const fit = angleOf(order.map((id, i) => fromAngle(angleOf(sub(/** @type {Vec} */ (old.get(id)), c)) - i * step)).reduce(add));
    const base = n === 6 ? 30 : 270 - 180 / n;
    place(order, polygon(c, n, base + Math.round((fit - base) / step) * step, L));
  } else {
    const ends = [...old.keys()].filter((id) => /** @type {string[]} */ (nb.get(id)).length <= 1);
    const root = ends.reduce((a, b) => (/** @type {Vec} */ (old.get(b)).x < /** @type {Vec} */ (old.get(a)).x ? b : a));
    pos.set(root, /** @type {Vec} */ (old.get(root)));
    queue.push(root);
    const [first] = /** @type {string[]} */ (nb.get(root));
    if (first) place([first], [add(/** @type {Vec} */ (old.get(root)), fromAngle(30 + Math.round((drawnDir(root, first) - 30) / 60) * 60, L))]);
  }

  while (queue.length) {
    const a = /** @type {string} */ (queue.shift());
    const p = /** @type {Vec} */ (pos.get(a));
    for (const r of rings) {
      if (!r.includes(a) || r.every((id) => pos.has(id))) continue;
      const done = r.filter((id) => pos.has(id));
      if (done.length === 1) {
        // On one atom (a spiro ring, or one hung from a chain): its centre straight out, in the largest free angle.
        const placed = /** @type {string[]} */ (nb.get(a)).filter((n) => pos.has(n)).map((n) => dir(a, n));
        const pts = ringOnAtom(p, angularGaps(placed)[0]?.mid ?? 0, r.length, L);
        place(sameSense(from(r, a), pts, old), pts);
        continue;
      }
      // On a bond of a ring already placed, on the side away from what is there. Sharing more (a bridged ring): left to
      // the atoms' own bonds, and to the check of the lengths below.
      const [x, y] = from(r, done[0])[1] === done[1] ? done : [done[1], done[0]];
      if (done.length > 2 || from(r, x)[1] !== y) continue;
      const sides = [1, -1].map((s) => ringOnBond(/** @type {Vec} */ (pos.get(x)), /** @type {Vec} */ (pos.get(y)), r.length, s));
      const room = (/** @type {Vec[]} */ pts) => Math.min(...pts.slice(2).flatMap((q) => [...pos.values()].map((v) => dist(q, v))));
      place(from(r, x), room(sides[0]) >= room(sides[1]) ? sides[0] : sides[1]);
    }
    const free = /** @type {string[]} */ (nb.get(a)).filter((n) => !pos.has(n));
    if (!free.length) continue;
    const done = /** @type {string[]} */ (nb.get(a)).filter((n) => pos.has(n));
    const options = slotsFor(doc, a, done.map((n) => dir(a, n)), free.length);
    // Each neighbour to the slot nearest the direction it was drawn in, both measured from a neighbour placed. A chain
    // drawn within 30° of straight turns the other way from its last turn, which zigzags: the two slots 120° from the
    // bond behind are then less than 60° apart in cost, which the penalty below outweighs.
    const ref = done[0];
    const chain = options.length === 2 && free.length === 1;
    const side = (/** @type {number} */ slot) => Math.sign(normDeg(slot - dir(a, ref)) - 180);
    const off = (/** @type {number} */ slot, /** @type {string} */ n) => angleDiff(slot - dir(a, ref), drawnDir(a, n) - drawnDir(a, ref));
    const cost = (/** @type {number[]} */ slots) => slots.reduce((s, slot, i) => s + off(slot, free[i]), 0)
      + (chain && side(slots[0]) === turn.get(ref) ? 60 : 0);
    const best = options.flatMap((o) => orders(free.length).map((pick) => pick.map((k) => o[k])))
      .reduce((x, y) => (cost(y) < cost(x) - 1e-6 ? y : x));
    if (chain) turn.set(a, side(best[0]));
    free.forEach((n, i) => place([n], [add(p, fromAngle(best[i], L))]));
  }
  const at = (/** @type {string} */ id) => /** @type {Vec} */ (pos.get(id));
  if ([...nb].some(([a, ns]) => ns.some((b) => Math.abs(dist(at(a), at(b)) - L) > 0.5))) return false;

  // Back where it was drawn; the lone pairs and charges turned by hand back to their own places.
  const shift = sub(mean([...old.values()]), mean([...pos.values()]));
  for (const a of doc.atoms) {
    const q = pos.get(a.id);
    if (!q) continue;
    a.x = M.r2(q.x + shift.x); a.y = M.r2(q.y + shift.y);
    delete a.chargeAngle;
  }
  for (const m of doc.marks) if (ids.has(m.atom)) delete m.angle;
  return true;
}

/** Four bonds as the nomenclature exercises draw them: a chain at 120°, the two branches 60° apart in between. */
const FOUR = [0, 120, 180, 240];

/**
 * The ways of placing the k bonds still to draw from an atom whose placed bonds point at `done`, each k directions,
 * the drawing choosing among them: one more bond on a chain at 120° on either side, straight through an sp atom;
 * three bonds at 120°; four as FOUR, the bond placed at any of its places. Else spread over the largest free angle
 * (a ring's atom).
 * @param {M.Doc} doc @param {string} a @param {number[]} done @param {number} k @returns {number[][]}
 */
function slotsFor(doc, a, done, k) {
  const total = done.length + k;
  const bonds = doc.bonds.filter((b) => b.a === a || b.b === a).map((b) => b.order);
  const sp = bonds.includes(3) || bonds.filter((o) => o === 2).length >= 2;
  if (done.length === 1) {
    const [d] = done;
    if (total === 2) return sp ? [[d + 180]] : [[d + 120], [d - 120]];
    if (total === 3) return [[d + 120, d - 120]];
    if (total === 4) return FOUR.map((x) => FOUR.filter((y) => y !== x).map((y) => d + y - x));
    return [Array.from({ length: k }, (_, i) => d + ((i + 1) * 360) / total)];
  }
  const gap = angularGaps(done)[0];
  if (k === 2) return [[gap.mid - 30, gap.mid + 30], [gap.mid, gap.mid + 60], [gap.mid - 60, gap.mid]];
  return [Array.from({ length: k }, (_, i) => gap.start + (gap.size * (i + 1)) / (k + 1))];
}

/** Each order of the numbers 0 to k − 1. @param {number} k @returns {number[][]} */
const orders = (k) => (k === 0 ? [[]] : orders(k - 1).flatMap((o) => Array.from({ length: k }, (_, i) => [...o.slice(0, i), k - 1, ...o.slice(i)])));

/**
 * The rings of a molecule: through each bond, the shortest cycle, each cycle once. For a fused or spiro ring system,
 * the smallest set of smallest rings; a bridged one shows up as two rings sharing more than a bond.
 * @param {Map<string, string[]>} nb
 */
function ringsOf(nb) {
  /** @type {string[][]} */
  const out = [];
  const seen = new Set();
  for (const [a, ns] of nb) for (const b of ns) {
    if (a > b) continue;
    // The shortest path from b back to a without their bond.
    const back = new Map([[b, '']]);
    const todo = [b];
    while (todo.length && !back.has(a)) {
      const x = /** @type {string} */ (todo.shift());
      for (const y of /** @type {string[]} */ (nb.get(x))) if (!back.has(y) && !(x === b && y === a)) { back.set(y, x); todo.push(y); }
    }
    if (!back.has(a)) continue;
    const cycle = [a];
    for (let x = /** @type {string} */ (back.get(a)); x; x = /** @type {string} */ (back.get(x))) cycle.push(x);
    const key = [...cycle].sort().join();
    if (!seen.has(key)) { seen.add(key); out.push(cycle); }
  }
  return out.sort((p, q) => q.length - p.length);
}

/** A ring's atoms in order from one of them. @param {string[]} r @param {string} a */
const from = (r, a) => [...r.slice(r.indexOf(a)), ...r.slice(0, r.indexOf(a))];

/** The ring's order from its first atom, turned round if needed to go the way the points do. @param {string[]} r @param {Vec[]} pts @param {Map<string, Vec>} old */
function sameSense(r, pts, old) {
  const area = (/** @type {Vec[]} */ ps) => ps.reduce((s, p, i) => s + p.x * ps[(i + 1) % ps.length].y - ps[(i + 1) % ps.length].x * p.y, 0);
  return Math.sign(area(r.map((id) => /** @type {Vec} */ (old.get(id))))) === Math.sign(area(pts)) ? r : [r[0], ...r.slice(1).reverse()];
}
/** @param {Vec[]} ps */
const mean = (ps) => ({ x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length });
