// @ts-check
import * as M from '../model.js';
import { add, angleOf, fromAngle, nextBondAngle, ringAt, ringOnAtom, sub, zigzag } from '../geometry.js';
import { fromSmiles, toGraph } from './graph.js';
import { NamingError, nameOf, wrongNames } from './namer.js';
import { attachGroup } from '../groups.js';
import { fr } from '../i18n/fr.js';

/**
 * Molecules for the nomenclature exercises, one level per section of the textbook. A molecule is
 * drawn as it grows, with the app's own drawing: a zigzag at 120°, each branch in the free direction
 * of its atom, rings as regular polygons. One whose drawing overlaps, or that the namer cannot name
 * (out of scope, or not decided by the textbook), is drawn again. A seed gives everyone the same series.
 * @typedef {{dir: 'name' | 'draw', doc: M.Doc, name: string, naming: import('./namer.js').Naming,
 *   wrong: {name: string, rule: string}[], parentIds: string[]}} Item parentIds: the parent's atoms, in numbering order
 */

const L = 40;
const FAMILIES = ['alkanes', 'cycloalkanes', 'halogens', 'alkenes', 'alkynes', 'aromatics', 'ethers', 'alcohols', 'aldehydes', 'ketones'];
export const LEVELS = [...FAMILIES, 'mix'];
// A series of one direction only, its level written after the family's (alkanes-name, alkanes-draw): the same
// molecules for the same seed, all to name or all to draw (SPEC, Choisir la série, Le sens). Without, they alternate.
export const ONLY = /** @type {const} */ (['name', 'draw']);
// Branches written from their first atom (tableau 2.6); methyl and ethyl come up most often.
const ALKYLS = ['C', 'C', 'C', 'CC', 'CC', 'CCC', 'C(C)C', 'CCCC', 'CC(C)C', 'C(C)CC', 'C(C)(C)C'];
const HALOGENS = ['F', 'Cl', 'Br', 'I'];

/** Numbers from a seed (mulberry32), the same series for everyone. @param {number} seed */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** @typedef {() => number} Rand */
const int = (/** @type {Rand} */ r, /** @type {number} */ lo, /** @type {number} */ hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (/** @type {Rand} */ r, /** @type {any[]} */ xs) => xs[Math.floor(r() * xs.length)];
/** A copy in an order drawn from r (Fisher–Yates). @template T @param {Rand} r @param {T[]} xs @returns {T[]} */
export function shuffled(r, xs) {
  const s = [...xs];
  for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
  return s;
}

/** Directions of the bonds of an atom. @param {M.Doc} doc @param {string} id */
function bondAngles(doc, id) {
  const a = /** @type {M.Atom} */ (M.findAtom(doc, id));
  return doc.bonds.filter((b) => b.a === id || b.b === id).map((b) => angleOf(sub(/** @type {M.Atom} */ (M.findAtom(doc, b.a === id ? b.b : b.a)), a)));
}
/** Carbons that can take one more single bond: fewer than four, a double bond counting twice. @param {M.Doc} doc @param {string[]} ids */
const free = (doc, ids) => ids.filter((id) => doc.bonds.filter((b) => b.a === id || b.b === id).reduce((s, b) => s + b.order, 0) < 4);

/** Of those, the ones with single bonds only, which can carry an OH. @param {M.Doc} doc @param {string[]} ids */
const saturated = (doc, ids) => free(doc, ids).filter((id) => doc.bonds.every((b) => (b.a !== id && b.b !== id) || b.order === 1));

/**
 * With chance p, a branch on a carbon of the group (an OH, a halogen) that has two carbon neighbours: a tertiary
 * alcohol or halide. Returns whether it was hung. The teacher, 2026-12-01: about one molecule in four of the
 * Alcools and Halogénés levels, which had 6 % and 14 %.
 * @param {Rand} r @param {M.Doc} doc @param {string[]} ids @param {string[]} els @param {number} p
 */
function tertiary(r, doc, ids, els, p) {
  const carbons = (/** @type {string} */ id) => M.neighbors(doc, id).map((x) => M.findAtom(doc, x)?.element ?? '');
  const f = saturated(doc, ids).filter((id) => carbons(id).filter((e) => e === 'C').length === 2 && carbons(id).some((e) => els.includes(e)));
  if (!f.length || r() >= p) return false;
  attach(doc, pick(r, f), pick(r, ALKYLS));
  return true;
}

/**
 * Hangs a branch, written in SMILES from its first atom, from an atom: each atom in the free direction.
 * @param {M.Doc} doc @param {string} at @param {string} smiles @param {M.Bond['order']} [order] of the bond to the branch
 */
function attach(doc, at, smiles, order = 1) {
  const t = fromSmiles(smiles);
  const place = (/** @type {number} */ i, /** @type {string} */ from, /** @type {M.Bond['order']} */ order) => {
    const p = add(/** @type {M.Atom} */ (M.findAtom(doc, from)), fromAngle(nextBondAngle(bondAngles(doc, from)), L));
    const atom = M.addAtom(doc, { element: t.atoms[i].el, ...p });
    M.addBond(doc, from, atom.id, order);
    for (const b of t.bonds) if (b.a === i) place(b.b, atom.id, /** @type {M.Bond['order']} */ (b.order));
  };
  place(0, at, order);
}

/** Hangs a bare ring of n carbons from an atom. @param {M.Doc} doc @param {string} at @param {number} n */
function attachRing(doc, at, n) {
  const dir = nextBondAngle(bondAngles(doc, at));
  const root = M.addAtom(doc, add(/** @type {M.Atom} */ (M.findAtom(doc, at)), fromAngle(dir, L)));
  M.addBond(doc, at, root.id);
  M.addRing(doc, ringOnAtom(root, dir, n, L));
}

const chain = (/** @type {M.Doc} */ doc, /** @type {number} */ n) => M.addPath(doc, [{ x: 0, y: 0 }, ...zigzag({ x: 0, y: 0 }, 0, n - 1, L)]).ids;

/**
 * A chain of n carbons with triple bonds at the given bond indexes: a zigzag at 120° (±30° from the
 * horizontal), but straight through each carbon of a triple bond, which is sp and linear.
 * @param {M.Doc} doc @param {number} n @param {Set<number>} triple
 */
function chainWithTriples(doc, n, triple) {
  const pts = [{ x: 0, y: 0 }];
  for (let k = 0, dir = 30, turn = -60; k < n - 1; k++) {
    if (k > 0 && !triple.has(k - 1) && !triple.has(k)) { dir += turn; turn = -turn; }
    pts.push(add(pts[k], fromAngle(dir, L)));
  }
  const ids = M.addPath(doc, pts).ids;
  for (const k of triple) M.setBondOrder(doc, /** @type {M.Bond} */ (M.bondBetween(doc, ids[k], ids[k + 1])).id, 3);
  return ids;
}
const ring = (/** @type {M.Doc} */ doc, /** @type {number} */ n) => M.addRing(doc, ringAt({ x: 0, y: 0 }, n, L));

/**
 * A halide or an alcohol of the mechanism exercises (BUILD substrateHalides, substrateAlcohols): a chain of 1 to 7
 * carbons or a ring of 5 to 7, up to 3 methyls, two possible on one carbon, then its group on the chain or the ring.
 * @param {Rand} r @param {string} group Cl, Br, I or O
 */
function substrate(r, group) {
  const d = M.emptyDoc();
  const isRing = r() < 0.3;
  const ids = isRing ? ring(d, int(r, 5, 7)) : chain(d, int(r, 1, 7));
  for (let k = int(r, 0, 3); k > 0; k--) { const at = free(d, isRing ? ids : ids.slice(1, -1)); if (at.length) attach(d, pick(r, at), 'C'); }
  attach(d, pick(r, free(d, ids)), group);
  return d;
}

/** @type {Record<string, (r: Rand) => M.Doc>} */
const BUILD = {
  // 2.5.1: a chain of 4 to 8 carbons with 1 to 3 branches.
  alkanes: (r) => {
    const d = M.emptyDoc();
    const ids = chain(d, int(r, 4, 8));
    for (let k = int(r, 1, 3); k > 0; k--) attach(d, pick(r, free(d, ids.slice(1, -1))), pick(r, ALKYLS));
    return d;
  },
  // 2.5.2: a ring of 3 to 8 carbons with 1 to 3 branches, or a bare ring on a chain.
  cycloalkanes: (r) => {
    const d = M.emptyDoc();
    if (r() < 0.6) {
      const ids = ring(d, int(r, 3, 8));
      for (let k = int(r, 1, 3); k > 0; k--) attach(d, pick(r, free(d, ids)), pick(r, ALKYLS));
    } else {
      const n = int(r, 3, 6);
      const ids = chain(d, int(r, n + 1, 9));
      attachRing(d, pick(r, ids), n);
      if (r() < 0.5) attach(d, pick(r, free(d, ids.slice(1, -1))), 'C');
    }
    return d;
  },
  // Not a level: a chain of 3 to 6 carbons with up to 2 methyls, or a ring of 5 or 6 with up to 1, for the radical
  // halogenation of the mechanism exercises (chapter 6: propane, butane, 2-méthylpropane, cyclopentane…).
  simpleAlkanes: (r) => {
    const d = M.emptyDoc();
    const isRing = r() < 0.25;
    const ids = isRing ? ring(d, int(r, 5, 6)) : chain(d, int(r, 3, 6));
    for (let k = int(r, 0, isRing ? 1 : 2); k > 0; k--) attach(d, pick(r, free(d, isRing ? ids : ids.slice(1, -1))), 'C');
    return d;
  },
  // Not a level: an alkane of the mechanism exercises (SPEC, Réservoirs de substrats), wider than the syntheses' above:
  // a chain of 3 to 8 carbons or a ring of 4 to 7, up to 3 methyls or ethyls, two possible on one carbon; 8 carbons at
  // most is the reservoir's (scripts/pools.mjs).
  substrateAlkanes: (r) => {
    const d = M.emptyDoc();
    const isRing = r() < 0.3;
    const ids = isRing ? ring(d, int(r, 4, 7)) : chain(d, int(r, 3, 8));
    for (let k = int(r, 0, 3); k > 0; k--) { const at = free(d, isRing ? ids : ids.slice(1, -1)); if (at.length) attach(d, pick(r, at), r() < 0.25 ? 'CC' : 'C'); }
    return d;
  },
  // Not a level: a halide or an alcohol of the mechanism exercises (substrate), wider than the syntheses' below.
  substrateHalides: (r) => substrate(r, pick(r, ['Cl', 'Br', 'I'])),
  substrateAlcohols: (r) => substrate(r, 'O'),
  // Not a level: a cycloalkene of the mechanism exercises whose stereo shows (SPEC, Réservoirs de substrats): a ring of
  // 5 or 6 carbons, a methyl or an ethyl on each carbon of its C=C or not, two methyls on another carbon or not (one
  // would make it a stereocentre, its configuration left undecided).
  substrateCycloalkenes: (r) => {
    const d = M.emptyDoc();
    const ids = ring(d, int(r, 5, 6));
    M.setBondOrder(d, /** @type {M.Bond} */ (M.bondBetween(d, ids[0], ids[1])).id, 2);
    for (const id of ids.slice(0, 2)) if (r() < 0.6) attach(d, id, pick(r, ['C', 'CC']));
    if (r() < 0.4) { const at = pick(r, ids.slice(2)); attach(d, at, 'C'); attach(d, at, 'C'); }
    return d;
  },
  // Not a level: a chain of 1 to 6 carbons or a ring of 5 or 6, up to 2 methyls, one Cl, Br or I (no F, p. 407), for
  // the nucleophilic substitutions and eliminations of the mechanism exercises (chapter 9).
  haloalkanes: (r) => {
    const d = M.emptyDoc();
    const isRing = r() < 0.25;
    const ids = isRing ? ring(d, int(r, 5, 6)) : chain(d, int(r, 1, 6));
    for (let k = int(r, 0, 2); k > 0; k--) { const at = free(d, isRing ? ids : ids.slice(1, -1)); if (at.length) attach(d, pick(r, at), 'C'); }
    attach(d, pick(r, free(d, ids)), pick(r, ['Cl', 'Br', 'I']));
    return d;
  },
  // Not a level: the same with an OH in place of X, for the reactions of the alcohols (chapter 10).
  simpleAlcohols: (r) => {
    const d = M.emptyDoc();
    const isRing = r() < 0.25;
    const ids = isRing ? ring(d, int(r, 5, 6)) : chain(d, int(r, 1, 6));
    for (let k = int(r, 0, 2); k > 0; k--) { const at = free(d, isRing ? ids : ids.slice(1, -1)); if (at.length) attach(d, pick(r, at), 'C'); }
    attach(d, pick(r, free(d, ids)), 'O');
    return d;
  },
  // 2.5.4: 1 or 2 double bonds, never side by side, in a chain of 2 to 8 carbons or a ring of 5 to 7, with up to 2 branches.
  alkenes: (r) => {
    const d = M.emptyDoc();
    const isRing = r() < 0.3;
    const ids = isRing ? ring(d, int(r, 5, 7)) : chain(d, int(r, 2, 8));
    const links = ids.slice(isRing ? 0 : 1).map((id, k) => M.bondBetween(d, ids[isRing ? (k + ids.length - 1) % ids.length : k], id));
    for (let k = int(r, 1, 2); k > 0; k--) {
      const b = pick(r, links.filter((x) => x && !d.bonds.some((y) => y.order === 2 && [y.a, y.b].some((a) => a === x.a || a === x.b))));
      if (b) M.setBondOrder(d, b.id, 2);
    }
    for (let k = int(r, 0, 2); k > 0; k--) attach(d, pick(r, free(d, ids)), pick(r, ALKYLS));
    return d;
  },
  // Not a level: a ring of 5 to 7 carbons and its C=C, a methyl or an ethyl on each of its two carbons or not, for the
  // stereo of an addition on a ring in the mechanism exercises (figure 7.21).
  cycloalkenes: (r) => {
    const d = M.emptyDoc();
    const ids = ring(d, int(r, 5, 7));
    M.setBondOrder(d, /** @type {M.Bond} */ (M.bondBetween(d, ids[0], ids[1])).id, 2);
    for (const id of ids.slice(0, 2)) if (r() < 0.6) attach(d, id, pick(r, ['C', 'C', 'CC']));
    return d;
  },
  // 2.5.5: 1 or 2 triple bonds in a chain of 2 to 9 carbons, sometimes a double bond too, never two side by side;
  // up to 2 branches on the other carbons.
  alkynes: (r) => {
    const d = M.emptyDoc();
    const n = int(r, 2, 9);
    /** @type {Set<number>} */
    const triple = new Set();
    const apart = (/** @type {number} */ k) => ![...triple].some((x) => Math.abs(x - k) < 2);
    for (let t = int(r, 1, 2); t > 0; t--) { const k = int(r, 0, n - 2); if (apart(k)) triple.add(k); }
    const ids = chainWithTriples(d, n, triple);
    const k = int(r, 0, n - 2);
    if (r() < 0.4 && apart(k)) M.setBondOrder(d, /** @type {M.Bond} */ (M.bondBetween(d, ids[k], ids[k + 1])).id, 2);
    for (let b = int(r, 0, 2); b > 0; b--) {
      const f = free(d, ids.slice(1, -1));
      if (f.length) attach(d, pick(r, f), pick(r, ALKYLS));
    }
    return d;
  },
  // 2.5.6: a benzene ring with 1 to 3 groups: methyls (toluène) most often, other alkyls, halogens, nitro.
  // The nitro is drawn as the Groupe tool draws it, charge-separated.
  aromatics: (r) => {
    const d = M.emptyDoc();
    const ids = M.addRing(d, ringAt({ x: 0, y: 0 }, 6, L), true);
    for (let k = int(r, 1, 3); k > 0; k--) {
      const at = pick(r, free(d, ids));
      const group = pick(r, ['C', 'C', 'C', 'CC', 'CCC', 'C(C)C', 'C(C)(C)C', 'F', 'Cl', 'Br', 'I', 'NO2', 'NO2']);
      if (group === 'NO2') attachGroup(d, at, 'NO2', nextBondAngle(bondAngles(d, at)));
      else attach(d, at, group);
    }
    return d;
  },
  // 2.5.7: 1 or 2 alkoxy groups (méthoxy to hexyloxy) on a chain of 1 to 7 carbons or a benzene ring
  // (anisole), sometimes with a methyl or a halogen.
  ethers: (r) => {
    const d = M.emptyDoc();
    const ids = r() < 0.3 ? M.addRing(d, ringAt({ x: 0, y: 0 }, 6, L), true) : chain(d, int(r, 1, 7));
    for (let k = int(r, 1, 2); k > 0; k--) attach(d, pick(r, free(d, ids)), pick(r, ['OC', 'OC', 'OCC', 'OCC', 'OCCC', 'OCCCC', 'OCCCCC', 'OCCCCCC']));
    if (r() < 0.4) attach(d, pick(r, free(d, ids)), pick(r, ['C', 'CC', 'Cl', 'Br']));
    return d;
  },
  // 2.5.8: 1 or 2 OH on different carbons with single bonds only, on a chain of 1 to 8 carbons that sometimes
  // has a double or triple bond, or on a saturated ring; up to 2 branches. Or one OH on a benzene ring (phénol)
  // with 1 or 2 other groups.
  alcohols: (r) => {
    const d = M.emptyDoc();
    const kind = r();
    if (kind < 0.2) {
      const ids = M.addRing(d, ringAt({ x: 0, y: 0 }, 6, L), true);
      attach(d, pick(r, ids), 'O');
      for (let k = int(r, 1, 2); k > 0; k--) attach(d, pick(r, free(d, ids)), pick(r, ['C', 'CC', 'CCC', 'C(C)C', 'Cl', 'Br', 'OC']));
      return d;
    }
    const n = int(r, 1, 8);
    const multiple = kind < 0.35 || n < 3 ? 0 : r() < 0.4 ? int(r, 2, 3) : 0;
    const k = int(r, 0, Math.max(0, n - 2));
    const ids = kind < 0.35 ? ring(d, int(r, 5, 6)) : chainWithTriples(d, n, new Set(multiple === 3 ? [k] : []));
    if (multiple === 2) M.setBondOrder(d, /** @type {M.Bond} */ (M.bondBetween(d, ids[k], ids[k + 1])).id, 2);
    for (let oh = int(r, 1, 2); oh > 0; oh--) {
      const f = saturated(d, ids).filter((id) => !d.bonds.some((b) => (b.a === id || b.b === id) && M.findAtom(d, b.a === id ? b.b : b.a)?.element === 'O'));
      if (f.length) attach(d, pick(r, f), 'O');
    }
    if (!tertiary(r, d, ids, ['O'], 0.55) && r() < 0.5) { const f = free(d, ids); if (f.length) attach(d, pick(r, f), pick(r, ALKYLS)); }
    return d;
  },
  // 2.5.9: a CHO at one end of a chain of 1 to 8 carbons, sometimes at both (-dial), sometimes with a double bond
  // away from the CHO carbons; up to 2 branches, halogens or OH (hydroxy-) on the carbons between. Or a CHO
  // on a ring of 5 or 6 (-carbaldéhyde) or on a benzene ring (benzaldéhyde) with up to 2 other groups.
  aldehydes: (r) => {
    const d = M.emptyDoc();
    const kind = r();
    if (kind < 0.35) {
      const ids = kind < 0.2 ? M.addRing(d, ringAt({ x: 0, y: 0 }, 6, L), true) : ring(d, int(r, 5, 6));
      attach(d, ids[0], 'C=O');
      for (let k = int(r, 0, kind < 0.2 ? 2 : 1); k > 0; k--) attach(d, pick(r, free(d, ids.slice(1))), pick(r, ['C', 'CC', 'Cl', 'Br', 'O', 'OC']));
      return d;
    }
    const n = int(r, 1, 8);
    const two = n > 1 && r() < 0.25;
    const ids = chain(d, n);
    const inner = ids.slice(1, two ? -1 : undefined);
    for (const end of two ? [ids[0], ids[n - 1]] : [ids[0]]) attach(d, end, 'O', 2);
    // The double bond between inner carbons only: ids[k] to ids[k + 1], with k from 1 to the last inner bond.
    const last = n - (two ? 3 : 2);
    if (last >= 1 && r() < 0.3) { const k = int(r, 1, last); M.setBondOrder(d, /** @type {M.Bond} */ (M.bondBetween(d, ids[k], ids[k + 1])).id, 2); }
    for (let b = int(r, 0, 2); b > 0; b--) {
      const group = pick(r, [...ALKYLS, 'Cl', 'Br', 'O']);
      const f = group === 'O' ? saturated(d, inner) : free(d, inner);
      if (f.length) attach(d, pick(r, f), group);
    }
    return d;
  },
  // 2.5.10: 1 or 2 C=O inside a chain of 3 to 8 carbons that sometimes has a double or triple bond, on carbons
  // with single bonds only, and sometimes a CHO at its end (oxo-); or in a ring of 4 to 7. Up to 2 branches,
  // halogens or OH (hydroxy-). Or an acetyl on a benzene ring (acétophénone) with up to 2 other groups.
  ketones: (r) => {
    const d = M.emptyDoc();
    const kind = r();
    if (kind < 0.15) {
      const ids = M.addRing(d, ringAt({ x: 0, y: 0 }, 6, L), true);
      attach(d, ids[0], 'C(=O)C');
      for (let k = int(r, 0, 2); k > 0; k--) attach(d, pick(r, free(d, ids.slice(1))), pick(r, ['C', 'CC', 'Cl', 'Br', 'O', 'OC']));
      return d;
    }
    const isRing = kind < 0.4;
    const n = isRing ? int(r, 4, 7) : int(r, 3, 8);
    // The C=O carbons first (inside the chain), then the multiple bond on a bond that touches none of them.
    const ones = new Set(Array.from({ length: int(r, 1, 2) }, () => (isRing ? int(r, 0, n - 1) : int(r, 1, n - 2))));
    const away = [...Array(n - 1).keys()].filter((k) => !ones.has(k) && !ones.has(k + 1));
    const multiple = isRing || !away.length || r() > 0.3 ? 0 : int(r, 2, 3);
    const k = pick(r, away);
    const ids = isRing ? ring(d, n) : chainWithTriples(d, n, new Set(multiple === 3 ? [k] : []));
    if (multiple === 2) M.setBondOrder(d, /** @type {M.Bond} */ (M.bondBetween(d, ids[k], ids[k + 1])).id, 2);
    for (const c of ones) attach(d, ids[c], 'O', 2);
    const inner = isRing ? ids : ids.slice(1, -1);
    if (!isRing && r() < 0.2 && saturated(d, [ids[0]]).length) attach(d, ids[0], 'O', 2);
    for (let b = int(r, 0, 2); b > 0; b--) {
      const group = pick(r, [...ALKYLS, 'Cl', 'Br', 'O']);
      const f = group === 'O' ? saturated(d, inner) : free(d, inner);
      if (f.length) attach(d, pick(r, f), group);
    }
    return d;
  },
  // 2.5.3: 1 to 3 halogens on a chain or a ring, with up to 2 branches.
  halogens: (r) => {
    const d = M.emptyDoc();
    const ids = r() < 0.7 ? chain(d, int(r, 2, 7)) : ring(d, int(r, 3, 6));
    for (let k = int(r, 0, 2); k > 0; k--) attach(d, pick(r, free(d, ids)), pick(r, ALKYLS));
    for (let k = int(r, 1, 3); k > 0; k--) attach(d, pick(r, free(d, ids)), pick(r, HALOGENS));
    tertiary(r, d, ids, HALOGENS, 0.25);
    return d;
  },
};

/** No two atoms on top of each other, no crossing bonds. @param {M.Doc} doc */
export function tidy(doc) {
  const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(doc, id));
  if (doc.atoms.some((p, i) => doc.atoms.slice(i + 1).some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 0.75 * L))) return false;
  const side = (/** @type {M.Atom} */ p, /** @type {M.Atom} */ q, /** @type {M.Atom} */ s) => Math.sign((q.x - p.x) * (s.y - p.y) - (q.y - p.y) * (s.x - p.x));
  return !doc.bonds.some((b, i) => doc.bonds.slice(i + 1).some((c) => {
    if ([b.a, b.b].some((x) => x === c.a || x === c.b)) return false;
    const [p, q, s, t] = [at(b.a), at(b.b), at(c.a), at(c.b)];
    return side(p, q, s) * side(p, q, t) < 0 && side(s, t, p) * side(s, t, q) < 0;
  }));
}

/**
 * One molecule of a recipe (a level, or a recipe of the mechanism exercises' substrates), drawn from a seed of its own,
 * kept as a series keeps it: drawn clear, named, its parent ten carbons at most. The reservoirs of the mechanism
 * exercises are made of them (mechanism/pools.js; SPEC, Réservoirs de substrats).
 * @param {string} family @param {number} seed @param {number} [carbons] the most it may have (a substrate, 8)
 * @returns {{doc: M.Doc, name: string} | null}
 */
export function molecule(family, seed, carbons = Infinity) {
  const doc = BUILD[family](random(seed));
  if (doc.atoms.filter((a) => a.element === 'C').length > carbons || !tidy(doc)) return null;
  try {
    const naming = nameOf(toGraph(doc));
    return naming.parent.length > 10 ? null : { doc, name: naming.name };
  } catch (e) { if (e instanceof NamingError) return null; throw e; }
}

/**
 * A series of molecules of a level, to name and to draw in turn, all different; or all in one direction (ONLY).
 * @param {string} level one of LEVELS, or with one of ONLY after it @param {number} seed @param {number} [count] @returns {{level: string, seed: number, items: Item[]}}
 */
export function series(level, seed, count = 10) {
  const [family, only] = /** @type {[string, Item['dir'] | undefined]} */ (level.split('-'));
  const r = random(seed);
  /** @type {Item[]} */
  const items = [];
  // Mélange: the ten families in turn, in an order drawn from the seed when the series reaches it (a series of 25 starts
  // as the one of ten); each drawn again until it gives a molecule, whose principal group figure 2.21 then chooses
  // (SPEC, phase 56).
  /** @type {string[]} */
  const turns = [];
  for (let tries = 0; items.length < count; tries++) {
    if (tries > 1000) throw new Error(`generate: no ${level} after ${tries} tries`);
    if (family === 'mix' && turns.length === items.length) turns.push(...shuffled(r, FAMILIES));
    const doc = BUILD[turns[items.length] ?? family](r);
    if (!tidy(doc)) continue;
    const g = toGraph(doc);
    let naming;
    try { naming = nameOf(g); } catch (e) { if (e instanceof NamingError) continue; throw e; }
    // Ten carbons at most in the parent, as in the textbook's exercises; and no molecule twice.
    if (naming.parent.length > 10 || items.some((i) => i.name === naming.name)) continue;
    // Two methyls alone on a benzene ring: xylène or diméthylbenzène, the textbook does not settle it (2.5.6).
    if (naming.word && naming.prefixes.length === 1 && naming.prefixes[0].name === fr.naming.stems[0] + fr.naming.yl && naming.prefixes[0].locants.length === 2) continue;
    const parentIds = naming.parent.map((i) => /** @type {string[]} */ (g.ids)[i]);
    items.push({ dir: only ?? (items.length % 2 ? 'draw' : 'name'), doc, name: naming.name, naming, wrong: wrongNames(g), parentIds });
  }
  return { level, seed, items };
}
