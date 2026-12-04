// @ts-check
import * as M from '../model.js';
import { isomorphisms, toGraph } from '../naming/graph.js';

/**
 * The stereo a reaction fixes, read off a drawing as a student draws it (SPEC, Exercices de mécanisme, Correction):
 * a centre on a ring by its wedges, the ring flat on the page; a C=C by the sides of its two substituents. Pure: the
 * check compares a drawing with the expected one through the matches of their atoms it has already found.
 * @typedef {{x: number, y: number, z: number}} V
 */

/**
 * A neighbour of a centre, from the centre: where it is drawn, and how high it stands: +1 on a wedge, −1 on a hash,
 * the narrow end on the centre (IUPAC ST-0.3); 0 otherwise, a wedge the other way round included.
 * @param {M.Doc} d @param {M.Atom} c @param {string} n @returns {V}
 */
function arm(d, c, n) {
  const a = /** @type {M.Atom} */ (M.findAtom(d, n)), b = M.bondBetween(d, c.id, n);
  return { x: a.x - c.x, y: a.y - c.y, z: b?.stereo && b.a === c.id ? (b.stereo === 'wedge' ? 1 : -1) : 0 };
}
const det = (/** @type {V} */ a, /** @type {V} */ b, /** @type {V} */ c) => a.x * (b.y * c.z - b.z * c.y) - a.y * (b.x * c.z - b.z * c.x) + a.z * (b.x * c.y - b.y * c.x);
const minus = (/** @type {V} */ a, /** @type {V} */ b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

/**
 * The hand of a centre: the sign of the volume of its neighbours, taken in the order given, then its H, drawn or
 * left implicit; 0 when the drawing does not show it (all flat).
 * Three neighbours and an implicit H: the H stands opposite them, at about h = −(a + b + c), and the volume
 * det[b − a, c − a, h − a] is then −4 det[a, b, c] (expand det[b − a, c − a, −2a − b − c] by its last column).
 * @param {M.Doc} d @param {string} id @param {string[]} around its neighbours but its H, in the order to read them
 */
export function hand(d, id, around) {
  const c = /** @type {M.Atom} */ (M.findAtom(d, id));
  const hs = M.neighbors(d, id).filter((n) => M.findAtom(d, n)?.element === 'H');
  const [a, b, e, h] = [...around, ...hs].map((n) => arm(d, c, n));
  const volume = h ? det(minus(b, a), minus(e, a), minus(h, a)) : e ? -det(a, b, e) : 0;
  return Math.abs(volume) < 1e-6 ? 0 : Math.sign(volume);
}

/**
 * The side of a C=C between atoms a and b: +1 when p (on a) and q (on b) are on the same side of it (cis), −1 when on
 * either side (trans), 0 when one is drawn in line with it.
 * @param {M.Doc} d @param {string} a @param {string} b @param {string} p @param {string} q
 */
export function side(d, a, b, p, q) {
  const [A, B, P, Q] = [a, b, p, q].map((id) => /** @type {M.Atom} */ (M.findAtom(d, id)));
  const of = (/** @type {M.Atom} */ s) => { const z = (B.x - A.x) * (s.y - A.y) - (B.y - A.y) * (s.x - A.x); return Math.abs(z) < 1e-6 ? 0 : Math.sign(z); };
  return of(P) * of(Q);
}

/** An atom's neighbours but its H. @param {M.Doc} d @param {string} id */
const heavy = (d, id) => M.neighbors(d, id).filter((n) => M.findAtom(d, n)?.element !== 'H');

/**
 * What is wrong with the stereo a drawn molecule shows, against the expected one; nothing when one match of their
 * atoms shows it all: the centres all of the same hand, or all of the other (the enantiomer is as good, the product
 * being a racemic mixture), each C=C on the same side. wedgeBackwards: a centre drawn flat but for a wedge whose
 * narrow end is off it; stereoMissing: a centre drawn flat; stereo: the rest.
 * @param {M.Doc} drawn @param {M.Doc} expected @param {string[]} fixed the centres and C=C the reaction fixes, by their ids in expected
 * @param {Map<string, string>[]} matches each a match of the expected molecule's atoms to the drawn one's, by id
 * @returns {'' | 'stereo' | 'stereoMissing' | 'wedgeBackwards'}
 */
export function stereoWrong(drawn, expected, fixed, matches) {
  const centres = fixed.filter((id) => M.findAtom(expected, id));
  const bonds = fixed.map((id) => M.findBond(expected, id)).filter((b) => b !== undefined);
  const [first] = matches;
  if (!first || (!centres.length && !bonds.length)) return '';
  for (const id of centres) {
    const c = /** @type {string} */ (first.get(id));
    if (hand(drawn, c, heavy(drawn, c))) continue;
    return drawn.bonds.some((b) => b.stereo && b.b === c) ? 'wedgeBackwards' : 'stereoMissing';
  }
  const right = matches.some((m) => {
    const to = (/** @type {string} */ id) => /** @type {string} */ (m.get(id));
    const hands = centres.map((id) => { const around = heavy(expected, id); return hand(expected, id, around) * hand(drawn, to(id), around.map(to)); });
    return hands.every((h) => h === hands[0]) && bonds.every(({ a, b }) => {
      const p = heavy(expected, a).find((n) => n !== b), q = heavy(expected, b).find((n) => n !== a);
      return !p || !q || side(expected, a, b, p, q) === side(drawn, to(a), to(b), to(p), to(q));
    });
  });
  return right ? '' : 'stereo';
}

/**
 * Whether a product drawn with the centres a reaction fixes has an enantiomer, formed as much (a racemic mixture):
 * unless a match of the molecule onto itself turns each of them to the other hand, its own mirror image (méso:
 * cis-1,2-diméthylcyclohexane).
 * @param {M.Doc} d @param {string[]} fixed
 */
export function chiral(d, fixed) {
  const centres = fixed.filter((id) => M.findAtom(d, id));
  if (!centres.length) return false;
  const g = toGraph(d, M.component(d, centres[0]));
  const ids = /** @type {string[]} */ (g.ids);
  for (const iso of isomorphisms(g, g)) {
    const to = (/** @type {string} */ id) => ids[iso[ids.indexOf(id)]];
    if (centres.every((id) => { const around = heavy(d, id); return hand(d, id, around) === -hand(d, to(id), around.map(to)); })) return false;
  }
  return true;
}
