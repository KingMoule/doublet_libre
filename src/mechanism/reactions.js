// @ts-check
import * as M from '../model.js';
import { add, angleOf, fromAngle, mid, nextBondAngle, scale, sub, zigzag } from '../geometry.js';
import { sameMolecule, toGraph } from '../naming/graph.js';
import { side } from './stereo.js';

/**
 * What each reaction of the textbook's chapter 7 makes of an alkene or an alkyne, as one table (SPEC, Exercices de
 * mécanisme): what the two carbons of its multiple bond receive, the one with more H first; or the cut
 * that gives each carbon a C=O. Pure: the generator draws products from it, the Substrat style
 * applies it to the student's alkene, the Réactifs style takes its choices from it, and a wrong product is told
 * apart as another reaction's.
 * @typedef {'H' | 'X' | 'OH'} Group X: the halogen of the item
 * @typedef {({add: [Group, Group], cation?: boolean, twice?: boolean, stereo?: 'syn' | 'anti'} | {cut: 'carbonyl' | 'acid'} | {reduce: true} | {carbonyl: 'h' | 'c'} | {extend: 'halide' | 'carbonyl'} | {substitute: true} | {displace: 1 | 2} | {eliminate: 1 | 2} | {pathway: true} | {unsaturate: true} | {grignard: true} | {oxidize: 'mild' | 'strong'} | {sear: 'X' | 'NO2' | 'SO3H' | 'R' | 'COR'}) & {family?: 'alkyne' | 'alkane' | 'halide' | 'alcohol' | 'aromatic'}} Net
 *   add: on the carbon with more H, then on the other; cation: through a carbocation, which must not rearrange;
 *   stereo: both groups on the same face (syn) or on either face (anti), drawn and checked on a ring, or as the cis or
 *   trans C=C of an alkyne added to once (fixes);
 *   cut: a C=O on each carbon, for 'acid' an aldehyde going on to the acid, and a CH₂ to CO₂ + H₂O;
 *   on an alkyne (family), add twice: each group twice, the bond single; reduce: H on each carbon until the bond is
 *   single; carbonyl: the C=O of an enol's tautomer on the carbon with more H (h) or on the other (c); cut: as an
 *   alkene's, each carbon taking one O more; extend: the acetylide ion of a terminal alkyne, then a halide or a
 *   carbonyl compound, which the table does not choose (no outcome); substitute: on an alkane (chapter 6), X in place
 *   of an H, the major product of substitution(); displace: on a halide (chapter 9), the nucleophile in place of X,
 *   in one step (2, SN2) or through a carbocation (1, SN1), the product of displacement(); eliminate: on a halide,
 *   X and a β H away, in one step (2, E2) or through a carbocation (1, E1), the major alkene of elimination();
 *   pathway: one of those four, which the conditions decide (pathOf), no product of its own; unsaturate: a dihalide's
 *   two X and two H away, the alkyne of dehydrohalogenation(); grignard: R–MgX on the item's electrophile (x), grignard().
 *   On an alcohol (chapter 10), displace and eliminate are the same with its OH leaving, protonated (10.3.1);
 *   oxidize: its C–OH to C=O, a primary on to the acid when strong, oxidation(). sear: on benzene (chapter 8), the
 *   group in place of an H.
 */
export const NET = /** @type {Record<string, Net>} */ ({
  alkanehalogenation: { family: 'alkane', substitute: true }, // figures 6.14, 6.15: Cl₂ or Br₂, hν ou Δ
  hx: { add: ['H', 'X'], cation: true }, // figure 7.6
  hydration: { add: ['H', 'OH'], cation: true }, // figure 7.14
  halogenation: { add: ['X', 'X'], stereo: 'anti' }, // figure 7.22: through the bridged ion, no carbocation to rearrange; anti (p. 333)
  radical: { add: ['X', 'H'] }, // figure 7.12: HBr with a peroxide, through the more stable radical (anti-Markovnikov)
  hydroboration: { add: ['OH', 'H'], stereo: 'syn' }, // figure 7.15: anti-Markovnikov; syn (p. 328)
  hydrogenation: { add: ['H', 'H'], stereo: 'syn' }, // figure 7.19; syn, the cis isomer on a ring (figure 7.21)
  dihydroxylation: { add: ['OH', 'OH'], stereo: 'syn' }, // figure 7.26: KMnO₄ dilute, a vicinal diol; syn (p. 337)
  ozonolysis: { cut: 'carbonyl' }, // figure 7.30: reductive, Zn, H₃O⁺
  cleavage: { cut: 'acid' }, // figure 7.28: KMnO₄ concentrated; the oxidative ozonolysis gives the same (figure 7.30)
  alkynehx: { family: 'alkyne', add: ['H', 'X'], twice: true }, // figure 7.35: two HX, a geminal dihalide (Markovnikov)
  alkynehalogenation: { family: 'alkyne', add: ['X', 'X'], twice: true, stereo: 'anti' }, // p. 346: two Br₂, a tetrabromide; at 1 éq., anti
  alkynehydration: { family: 'alkyne', carbonyl: 'c' }, // figure 7.36 a: the enol, Markovnikov, then its ketone
  alkynehydrogenation: { family: 'alkyne', reduce: true }, // figure 7.37 a: H₂ in excess, to the alkane
  alkynelindlar: { family: 'alkyne', add: ['H', 'H'], stereo: 'syn' }, // figure 7.37 b: one H₂ on Lindlar's catalyst, the cis alkene
  alkynesodium: { family: 'alkyne', add: ['H', 'H'], stereo: 'anti' }, // figure 7.37 c: Na(s) in NH₃(l), the trans alkene
  alkynehydroboration: { family: 'alkyne', carbonyl: 'h' }, // figure 7.36 b: the enol, anti-Markovnikov, then its aldehyde
  alkyneoxidation: { family: 'alkyne', cut: 'acid' }, // figure 7.38: KMnO₄ concentrated or the ozonolysis, the acids
  alkynealkylation: { family: 'alkyne', extend: 'halide' }, // figure 7.39: NaNH₂, then a primary halide (SN2)
  alkynecarbonyl: { family: 'alkyne', extend: 'carbonyl' }, // p. 351: NaNH₂, then an aldehyde or a ketone, then H₃O⁺
  sn2: { family: 'halide', displace: 2 }, // figure 9.8: one step, on a methyl, primary or secondary carbon (table 9.9)
  sn1: { family: 'halide', displace: 1 }, // figure 9.11: through a carbocation, on a secondary or tertiary carbon
  e2: { family: 'halide', eliminate: 2 }, // figure 9.17: one step, a strong base, on a secondary or tertiary carbon
  e1: { family: 'halide', eliminate: 1 }, // figure 9.23: through a carbocation, the solvent a weak base
  competition: { family: 'halide', pathway: true }, // the course's table (Compétition SN/E): which path, by the conditions (pathOf)
  dehydrohalogenation: { family: 'halide', unsaturate: true }, // figure 9.29: NaNH₂ in excess, a dihalide to the alkyne
  grignard: { family: 'halide', grignard: true }, // table 9.12: R–MgX, then an electrophile and H₃O⁺ (grignard())
  alcoholsn1: { family: 'alcohol', displace: 1 }, // figure 10.8: HX, the OH protonated, then a carbocation, on a 2° or 3°
  alcoholsn2: { family: 'alcohol', displace: 2 }, // figure 10.9: HBr or HI, or HCl with ZnCl₂, on a 1° or methanol
  alcohole1: { family: 'alcohol', eliminate: 1 }, // figure 10.13: through a carbocation, on a 2° or 3°; concentrated H₂SO₄, heated (the teacher's table)
  alcohole2: { family: 'alcohol', eliminate: 2 }, // figure 10.14: concentrated H₂SO₄, heated, in one step, on a 1°
  alcoholmild: { family: 'alcohol', oxidize: 'mild' }, // figure 10.19: PCC or Swern, a 1° to its aldehyde, a 2° to its ketone
  alcoholstrong: { family: 'alcohol', oxidize: 'strong' }, // figure 10.18: Jones, KMnO₄ or K₂Cr₂O₇, a 1° on to its acid
  // The electrophilic substitutions of benzene (chapter 8, the teacher's table « Types de SE+ »), mechanisms only.
  aromatichalogenation: { family: 'aromatic', sear: 'X' }, // figure 8.11: X₂ + FeX₃ or AlX₃
  nitration: { family: 'aromatic', sear: 'NO2' }, // figure 8.12: HNO₃ + H₂SO₄
  sulfonation: { family: 'aromatic', sear: 'SO3H' }, // figure 8.13: H₂SO₄ + H₂SO₄
  alkylation: { family: 'aromatic', sear: 'R' }, // figure 8.14: R–X + AlX₃
  acylation: { family: 'aromatic', sear: 'COR' }, // figure 8.15: R–CO–X + AlX₃
});

/** Whether a reaction is an alkane's, an alkene's, an alkyne's, a halide's, an alcohol's or benzene's. @param {string} reaction a key of NET */
export const familyOf = (reaction) => NET[reaction]?.family ?? 'alkene';

const L = 40;
/** The carbon atoms bonded to an atom. @param {M.Doc} d @param {string} id */
const carbons = (d, id) => M.neighbors(d, id).filter((n) => M.findAtom(d, n)?.element === 'C');

/** A substituent's atom at angle a (degrees) from its first atom, in units of a bond. @param {number} a @returns {[number, number]} */
const fan = (a) => [1 + Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
/**
 * The groups an aromatic substitution puts on benzene (the teacher's table « Types de SE+ »), in units of a bond, the
 * ring's carbon at the origin and the group's first atom at (1, 0): [element, x, y, charge, bond order, the atom it
 * hangs on (its index; −1: the ring)]. The others of the first atom spread at −60°, 0° and 60° (GR-3.2.1, 120°).
 * @type {Record<string, [string, number, number, number, 1 | 2, number][]>}
 */
const GROUPS = {
  Br: [['Br', 1, 0, 0, 1, -1]], Cl: [['Cl', 1, 0, 0, 1, -1]],
  NO2: [['N', 1, 0, 1, 1, -1], ['O', ...fan(-60), 0, 2, 0], ['O', ...fan(60), -1, 1, 0]],
  SO3H: [['S', 1, 0, 0, 1, -1], ['O', ...fan(-60), 0, 2, 0], ['O', ...fan(60), 0, 2, 0], ['O', ...fan(0), 0, 1, 0]],
  Me: [['C', 1, 0, 0, 1, -1]], Et: [['C', 1, 0, 0, 1, -1], ['C', ...fan(-60), 0, 1, 0]],
  iPr: [['C', 1, 0, 0, 1, -1], ['C', ...fan(-60), 0, 1, 0], ['C', ...fan(60), 0, 1, 0]],
  tBu: [['C', 1, 0, 0, 1, -1], ['C', ...fan(-60), 0, 1, 0], ['C', ...fan(0), 0, 1, 0], ['C', ...fan(60), 0, 1, 0]],
  COMe: [['C', 1, 0, 0, 1, -1], ['O', ...fan(-60), 0, 2, 0], ['C', ...fan(60), 0, 1, 0]],
  // The ethyl's CH₃ one bond right of its CH₂: 120° at the CH₂.
  COEt: [['C', 1, 0, 0, 1, -1], ['O', ...fan(-60), 0, 2, 0], ['C', ...fan(60), 0, 1, 0], ['C', fan(60)[0] + 1, fan(60)[1], 0, 1, 2]],
};
/**
 * The group of a substitution's variant x (generate.js WAYS): the halogen of X₂ + its Lewis acid (BrFe, ClFe, ClAl), the
 * alkyl of an alkylation (Me, Et, iPr, tBu), the acyl of an acylation (Me, Et: COMe, COEt). @param {string} sear @param {string} x
 */
export const groupOf = (sear, x) => (sear === 'X' ? x.slice(0, 2) : sear === 'R' ? x : sear === 'COR' ? `CO${x}` : sear);

/**
 * Benzene in Kekulé as the app draws a ring (GR-3.2.1), C0 at (0, 0) and the ring on its left, carbon k at 60k°
 * around (−40, 0): with nothing on it (group ''); the product of a substitution, its group straight right (form 0);
 * or a resonance form of the benzenium ion (figure 8.11), C0 sp³ with the group up right (−30°) and its H down right
 * (30°), the + on C1, C3 or C5 (form 1, 2, 3) and the two double bonds of the other four carbons. Null for a group not
 * in GROUPS. c: the ring's carbons, ring: its bonds (ring[k] from carbon k to k + 1), e: the group's first atom, h
 * and ch: the H of a form and its bond to C0.
 * @param {string} group @param {0 | 1 | 2 | 3} form
 */
export function arene(group, form) {
  const spec = group ? GROUPS[group] : [];
  if (!spec) return null;
  const d = M.emptyDoc();
  const plus = [0, 1, 3, 5][form];
  const c = [0, 1, 2, 3, 4, 5].map((k) => M.addAtom(d, { element: 'C', x: M.r2(-L + L * Math.cos((k * Math.PI) / 3)), y: M.r2(L * Math.sin((k * Math.PI) / 3)), charge: plus && k === plus ? 1 : 0 }).id);
  const doubles = [[0, 2, 4], [2, 4], [1, 4], [1, 3]][form];
  const ring = c.map((id, k) => M.addBond(d, id, c[(k + 1) % 6], doubles.includes(k) ? 2 : 1).id);
  // The group along −30° on a form, 0° on the product: x' = x cos θ − y sin θ, y' = x sin θ + y cos θ.
  const t = form ? -Math.PI / 6 : 0;
  /** @type {string[]} */
  const ids = [];
  for (const [element, x, y, charge, order, on] of spec) {
    const id = M.addAtom(d, { element, x: M.r2(L * (x * Math.cos(t) - y * Math.sin(t))), y: M.r2(L * (x * Math.sin(t) + y * Math.cos(t))), charge }).id;
    M.addBond(d, on < 0 ? c[0] : ids[on], id, order);
    ids.push(id);
  }
  const h = form ? M.addAtom(d, { element: 'H', x: M.r2(L * Math.cos(Math.PI / 6)), y: M.r2(L / 2) }).id : '';
  const ch = h ? M.addBond(d, c[0], h).id : '';
  return { doc: d, c, ring, e: ids[0] ?? '', h, ch };
}

/**
 * Whether a drawing is benzene: six carbons, each with two neighbours and one double bond (a ring of six, as two rings
 * of three cannot share their double bonds out). @param {M.Doc} d
 */
const isBenzene = (d) => d.atoms.length === 6 && d.atoms.every((t) => {
  const own = d.bonds.filter((b) => b.a === t.id || b.b === t.id);
  return t.element === 'C' && !t.charge && own.length === 2 && own.reduce((s, b) => s + b.order, 0) === 3;
});

/**
 * Which carbon of an alkene's double bond takes what, or null when the textbook would not decide: two C=C or a
 * C≡C; two different carbons with as many H when the reaction puts two different groups
 * on them and both ways give different products (but-2-ène and cyclohexène are decided); through a carbocation, a
 * secondary one next to a carbon with three carbons or more (it would rearrange by a hydride or methyl shift).
 * h: the carbon with more H (Markovnikov's), c: the other, cation: what c would be as a carbocation, even: two
 * different groups that give the same product either way (but-2-ène), nothing to choose.
 * @param {M.Doc} d @param {string} reaction a key of NET
 */
export function addition(d, reaction) {
  const net = NET[reaction];
  if (net.family === 'alkane' || net.family === 'halide') return null;
  // An alkene's reaction wants one C=C and no C≡C; an alkyne's one C≡C and no C=C.
  const order = net.family === 'alkyne' ? 3 : 2;
  const pis = d.bonds.filter((b) => b.order === order);
  if (pis.length !== 1 || d.bonds.some((b) => b.order === 5 - order)) return null;
  const [p, q] = [pis[0].a, pis[0].b].map((id) => /** @type {M.Atom} */ (M.findAtom(d, id)));
  if (p.element !== 'C' || q.element !== 'C') return null;
  const [h, c] = M.hydrogenCount(d, p) >= M.hydrogenCount(d, q) ? [p, q] : [q, p];
  const two = ('add' in net && net.add[0] !== net.add[1]) || 'carbonyl' in net;
  // Both ways alike means as many H on each carbon: the group on c keeps c's H, which h would keep otherwise.
  const tie = two && M.hydrogenCount(d, p) === M.hydrogenCount(d, q);
  const even = tie && sameMolecule(toGraph(made(d, net, p, q)), toGraph(made(d, net, q, p)));
  if (tie && !even) return null;
  const n = carbons(d, c.id).length;
  if ('cation' in net && n === 2 && carbons(d, c.id).some((id) => id !== h.id && carbons(d, id).length >= 3)) return null;
  return { pi: pis[0], h, c, cation: /** @type {'primary' | 'secondary' | 'tertiary'} */ (['primary', 'primary', 'secondary', 'tertiary'][n]), even };
}

/**
 * The products of a reaction on an alkene, in one drawing where the alkene was, its molecules apart; null when
 * addition() leaves the alkene out, or when they hang on a second reagent (extend).
 * @param {M.Doc} d @param {string} reaction a key of NET @param {string} [x] the halogen of HX
 */
export function outcome(d, reaction, x = 'Br') {
  const net = NET[reaction];
  if ('substitute' in net) return substitution(d, x)?.[0].doc ?? null;
  if ('displace' in net) return displacement(d, net.displace, x, net.family === 'alcohol')?.doc ?? null;
  if ('eliminate' in net) return elimination(d, net.eliminate, net.family === 'alcohol')?.[0].doc ?? null;
  if ('unsaturate' in net) return dehydrohalogenation(d)?.doc ?? null;
  if ('grignard' in net) return grignard(d, x)?.doc ?? null;
  if ('oxidize' in net) return oxidation(d, net.oxidize === 'strong')?.doc ?? null;
  if ('sear' in net) return isBenzene(d) ? arene(groupOf(net.sear, x), 0)?.doc ?? null : null;
  const a = addition(d, reaction);
  return a && !('extend' in NET[reaction]) ? made(d, NET[reaction], a.h, a.c, x) : null;
}

// How fast each radical forms in a chlorination at 25 °C, a primary one taken as 1 (table 6.3).
export const RATES = { primary: 1, secondary: 3.8, tertiary: 5 };

/**
 * The monohalogenation of an alkane (6.3.2): X in place of an H, on each carbon that has some. H are equivalent when
 * they give the same product (p. 292): those products are one, their H added up. Each has its share: in a
 * chlorination, its number of H × how fast its radical forms (example 6.2); in a bromination, the most stable
 * radical's product alone (figure 6.15, 99 %). The major first; null when the molecule is not an alkane (only the H
 * of an sp³ carbon, p. 291), or when the textbook would not decide: two shares alike in a chlorination, two
 * products of the most stable radicals in a bromination (pentane's 2- and 3-bromopentane).
 * Each product: its drawing (doc, g), the first carbon that gives it (c), its H, its radical's class, its share.
 * @param {M.Doc} d @param {string} x Cl or Br
 * @returns {{doc: M.Doc, g: import('../naming/graph.js').Graph, c: M.Atom, hs: number, cation: 'primary' | 'secondary' | 'tertiary', share: number}[] | null}
 */
export function substitution(d, x) {
  if (!d.atoms.length || d.atoms.some((t) => t.element !== 'C') || d.bonds.some((b) => b.order !== 1)) return null;
  /** @type {NonNullable<ReturnType<typeof substitution>>} */
  const out = [];
  for (const c of d.atoms) {
    const hs = M.hydrogenCount(d, c);
    if (!hs) continue;
    const doc = structuredClone(d);
    hang(doc, c.id, x);
    const g = toGraph(doc), same = out.find((p) => sameMolecule(p.g, g));
    if (same) { same.hs += hs; continue; }
    out.push({ doc, c, hs, cation: /** @type {const} */ (['primary', 'primary', 'secondary', 'tertiary'])[carbons(d, c.id).length], share: 0, g });
  }
  const best = Math.max(...out.map((p) => RATES[p.cation]));
  const weight = (/** @type {typeof out[number]} */ p) => (x === 'Br' ? (RATES[p.cation] === best ? 1 : 0) : p.hs * RATES[p.cation]);
  const total = out.reduce((s, p) => s + weight(p), 0);
  for (const p of out) p.share = weight(p) / total;
  out.sort((p, q) => q.share - p.share);
  if (out.length > 1 && Math.abs(out[0].share - out[1].share) < 1e-9) return null;
  return out;
}

// What each nucleophile puts in place of X, from the atom bonded to the carbon (tables 9.2 and 9.3): HO⁻ or H₂O an
// OH, CH₃O⁻ or CH₃OH a methoxy, CH₃CH₂O⁻ or CH₃CH₂OH an ethoxy, I⁻ an iodo, CN⁻ a nitrile (its N by a triple bond),
// HS⁻ a thiol's SH, NH₃ an amine's NH₂ once the ammonium ion has lost its H (exemple 9.2); Cl⁻, Br⁻ or I⁻ in place
// of an alcohol's OH (figure 10.8).
const NUCLEOPHILES = /** @type {Record<string, string[]>} */ ({ OH: ['O'], OCH3: ['O', 'C'], OCH2CH3: ['O', 'C', 'C'], I: ['I'], CN: ['C', 'N'], SH: ['S'], NH3: ['N'], Cl: ['Cl'], Br: ['Br'] });

/**
 * Where a halide reacts: its X and the carbon of X, with that carbon's class (its number of carbons, n). Null unless
 * the molecule has one X (Cl, Br or I: no F, p. 407) and carbons alone otherwise, all bonds single (an X on an sp²
 * carbon does not leave, p. 408), and unless ok(n, carbon) holds. For an alcohol, its OH in place of X: an O bonded to
 * one carbon, which leaves as H₂O once protonated (10.3.1).
 * @param {M.Doc} d @param {(n: number, at: string) => boolean} ok @param {boolean} [alcohol]
 */
function site(d, ok, alcohol = false) {
  const xs = d.atoms.filter((t) => t.element !== 'C');
  if (xs.length !== 1 || !(alcohol ? xs[0].element === 'O' : ['Cl', 'Br', 'I'].includes(xs[0].element)) || d.bonds.some((b) => b.order !== 1)) return null;
  if (M.neighbors(d, xs[0].id).length !== 1) return null;
  const [x] = xs, [at] = M.neighbors(d, x.id);
  const n = at ? carbons(d, at).length : 0;
  return at && ok(n, at) ? { x, c: /** @type {M.Atom} */ (M.findAtom(d, at)), n } : null;
}
/** A carbocation that forms and stays (SN1, E1): tertiary, or secondary with no neighbour of three carbons or more, which would shift to it (Complément d'info). @param {M.Doc} d @param {number} n @param {string} at */
const cationic = (d, n, at) => n === 3 || (n === 2 && !carbons(d, at).some((id) => carbons(d, id).length >= 3));

/**
 * A nucleophilic substitution on a halide (9.3): the nucleophile's atoms where X was, then the rest of its chain. Null
 * on another molecule (site), unless its carbon is methyl or primary for an SN2 (order 2: a secondary makes an E2 in
 * the course's table, Compétition SN/E, the SN2 minor; a tertiary is too crowded, figure 9.10), a carbocation that
 * stays for an SN1; and for I⁻ on an iodide, which changes nothing. On an alcohol, X⁻ in place of its OH (10.3.2).
 * @param {M.Doc} d @param {1 | 2} order @param {string} nu a key of NUCLEOPHILES @param {boolean} [alcohol]
 * @returns {{doc: M.Doc, c: M.Atom, x: M.Atom, cation: 'methyl' | 'primary' | 'secondary' | 'tertiary'} | null}
 */
export function displacement(d, order, nu, alcohol = false) {
  const group = NUCLEOPHILES[nu], s = site(d, (n, at) => (order === 2 ? n <= 1 : cationic(d, n, at)), alcohol);
  if (!group || !s || (nu === 'I' && s.x.element === 'I')) return null;
  const doc = structuredClone(d);
  const head = /** @type {M.Atom} */ (M.findAtom(doc, s.x.id));
  head.element = group[0];
  // A nitrile's N straight on from the C–C bond, its carbon sp (ST-2.1, linear): at head + L × the unit vector c → head.
  if (nu === 'CN') M.addBond(doc, head.id, M.addAtom(doc, { element: 'N', ...add(head, fromAngle(angleOf(sub(head, s.c)), L)) }).id, 3);
  else group.slice(1).reduce((prev, el) => /** @type {M.Bond} */ (M.findBond(doc, hang(doc, prev, el))).b, s.x.id);
  return { doc, c: s.c, x: s.x, cation: /** @type {const} */ (['methyl', 'primary', 'secondary', 'tertiary'])[s.n] };
}

/**
 * An elimination on a halide (9.4): X leaves, and an H of a β carbon (a neighbour of X's carbon, figure 9.14), which
 * makes the C=C between them. One alkene per β carbon that has an H, those alike made one; the most substituted, with
 * the fewest H on its C=C, first (Zaïtsev, figure 9.17). Null on another molecule (site), unless X's carbon has a β
 * carbon for an E2 (order 2: a primary heated too, as the course's table has it, Compétition SN/E), a carbocation that
 * stays for an E1; and when two different alkenes are as substituted (hex-2-ène and hex-3-ène).
 * Each alkene: its drawing (doc, g), the β carbon whose H leaves, the H left on its C=C; the major's C=C drawn E when
 * it has two isomers (figure 9.21), its id then in bond. An alcohol's dehydration (10.3.4) the same, its OH leaving:
 * E1 through a carbocation that stays, E2 on a primary alone (figure 10.14), both by concentrated H₂SO₄ heated (the
 * teacher's table, Compétition SN/E des Alcools).
 * @param {M.Doc} d @param {1 | 2} order @param {boolean} [alcohol]
 * @returns {{doc: M.Doc, g: import('../naming/graph.js').Graph, beta: M.Atom, c: M.Atom, x: M.Atom, cation: 'primary' | 'secondary' | 'tertiary', hs: number, bond: string | null}[] | null}
 */
export function elimination(d, order, alcohol = false) {
  const s = site(d, (n, at) => (order === 2 ? (alcohol ? n === 1 : n >= 1) : cationic(d, n, at)), alcohol);
  if (!s) return null;
  /** @type {NonNullable<ReturnType<typeof elimination>>} */
  const out = [];
  for (const id of carbons(d, s.c.id)) {
    const beta = /** @type {M.Atom} */ (M.findAtom(d, id));
    if (!M.hydrogenCount(d, beta)) continue;
    const doc = structuredClone(d);
    M.removeAtom(doc, s.x.id);
    M.setBondOrder(doc, /** @type {M.Bond} */ (M.bondBetween(doc, s.c.id, id)).id, 2);
    const g = toGraph(doc);
    if (!out.some((p) => sameMolecule(p.g, g))) out.push({ doc, g, beta, c: s.c, x: s.x, cation: /** @type {const} */ (['primary', 'primary', 'secondary', 'tertiary'])[s.n], hs: M.hydrogenCount(d, s.c) + M.hydrogenCount(d, beta) - 1, bond: null });
  }
  out.sort((p, q) => p.hs - q.hs);
  if (!out.length || (out.length > 1 && out[0].hs === out[1].hs)) return null;
  out[0].bond = entgegen(out[0].doc, s.c.id, out[0].beta.id);
  return out;
}

/**
 * An alcohol's oxidation (10.3.5, figure 10.17): the carbon of its OH loses an H, C–OH becoming C=O. A primary gives
 * its aldehyde (mild: PCC or Swern, figure 10.19), or goes on to its acid (strong: Jones, KMnO₄ or K₂Cr₂O₇, figure
 * 10.18), an OH on that carbon; a secondary its ketone either way. Null on a tertiary, without an H on that carbon,
 * on methanol, neither primary nor secondary (10.1.2), and on another molecule (site).
 * @param {M.Doc} d @param {boolean} strong
 * @returns {{doc: M.Doc, c: M.Atom, x: M.Atom, cation: 'primary' | 'secondary'} | null}
 */
export function oxidation(d, strong) {
  const s = site(d, (n) => n === 1 || n === 2, true);
  if (!s) return null;
  const doc = structuredClone(d);
  /** @type {M.Bond} */ (M.bondBetween(doc, s.c.id, s.x.id)).order = 2;
  if (strong && s.n === 1) hang(doc, s.c.id, 'O');
  return { doc, c: s.c, x: s.x, cation: s.n === 1 ? 'primary' : 'secondary' };
}

/**
 * The acetylide ion of a terminal alkyne (7.7, figure 7.41): NaNH₂ takes the H of its triple bond, that carbon left
 * with a −. Null on another molecule: carbons alone, one C≡C, an H on it.
 * @param {M.Doc} d @returns {M.Doc | null}
 */
export function acetylide(d) {
  const a = d.atoms.every((t) => t.element === 'C') ? addition(d, 'alkynealkylation') : null;
  if (!a || !M.hydrogenCount(d, a.h)) return null;
  const e = structuredClone(d);
  /** @type {M.Atom} */ (M.findAtom(e, a.h.id)).charge = -1;
  return e;
}

/**
 * The chain an acetylide ion grows (figure 7.39, p. 351): on its C⁻, a primary halide's n carbons in place of X
 * (SN2), or the carbon of an aldehyde or a ketone, its O become an OH once H₃O⁺ is added, with its n − 1 other
 * carbons (méthanal, éthanal, propanone). The new carbon in line with the triple bond, then R in zigzag, or O above.
 * Branched, a methyl on R's second carbon: the 1-bromo-2-méthylpropane of exemple 7.4. Null without a C⁻ on a
 * triple bond.
 * @param {M.Doc} d the ion @param {'halide' | 'carbonyl'} by @param {number} n @param {boolean} [branched]
 * @returns {M.Doc | null}
 */
export function extension(d, by, n, branched = false) {
  const h = d.atoms.find((t) => t.element === 'C' && t.charge === -1);
  const pi = h && d.bonds.find((b) => b.order === 3 && (b.a === h.id || b.b === h.id));
  if (!h || !pi) return null;
  const c = /** @type {M.Atom} */ (M.findAtom(d, pi.a === h.id ? pi.b : pi.a));
  const dir = angleOf(sub(h, c)), ahead = add(h, fromAngle(dir, L));
  // Above or below the triple bond, whichever is up.
  const up = fromAngle(dir + 60, L).y < fromAngle(dir - 60, L).y ? 1 : -1;
  const e = structuredClone(d);
  /** @type {M.Atom} */ (M.findAtom(e, h.id)).charge = 0;
  const first = M.addAtom(e, ahead);
  M.addBond(e, h.id, first.id);
  const more = (/** @type {M.Atom} */ from, /** @type {{x: number, y: number}} */ p, el = 'C') => { const t = M.addAtom(e, { element: el, ...p }); M.addBond(e, from.id, t.id); return t; };
  if (by === 'halide') {
    const chain = [first];
    for (const p of zigzag(first, dir + 30 * up, n - 1, L, up)) chain.push(more(/** @type {M.Atom} */ (chain.at(-1)), p));
    if (branched) hang(e, chain[1].id, 'C');
  } else [dir + 60 * up, dir - 60 * up, dir].slice(0, n).forEach((deg, k) => more(first, add(first, fromAngle(deg, L)), k ? 'C' : 'O'));
  return e;
}

/**
 * A double dehydrohalogenation (9.6, figure 9.29): two X and two H away, a C≡C drawn straight (its sp carbons, each
 * neighbour turned in line). Vicinal, X on two neighbours each with an H: between them. Geminal, two X on one carbon:
 * toward a neighbour with two H, a CH₂ inside the chain before a CH₃ (the internal alkyne: 2,2-dibromobutane gives
 * but-2-yne, exercise 9.30). Null when two ways give different alkynes (3,3-dibromohexane), in a ring, or on another molecule
 * (two X of Cl, Br or I and carbons alone, all bonds single).
 * @param {M.Doc} d @returns {{doc: M.Doc, c: M.Atom, x: M.Atom} | null}
 */
export function dehydrohalogenation(d) {
  const xs = d.atoms.filter((t) => t.element !== 'C');
  if (xs.length !== 2 || xs.some((t) => !['Cl', 'Br', 'I'].includes(t.element)) || d.bonds.some((b) => b.order !== 1)) return null;
  const [p, q] = xs.map((t) => M.neighbors(d, t.id)[0]);
  const hs = (/** @type {string} */ id) => M.hydrogenCount(d, /** @type {M.Atom} */ (M.findAtom(d, id)));
  const two = p === q ? carbons(d, p).filter((n) => hs(n) >= 2) : [];
  const inner = two.filter((n) => carbons(d, n).length > 1);
  const ends = !p || !q ? [] : p !== q ? (M.bondBetween(d, p, q) && hs(p) && hs(q) ? [q] : []) : inner.length ? inner : two;
  // Never in a ring: a triple bond wants its two neighbours in line (7.2).
  const outs = ends.filter((b) => !cyclic(d, p, b)).map((b) => {
    const e = structuredClone(d);
    for (const t of xs) M.removeAtom(e, t.id);
    M.setBondOrder(e, /** @type {M.Bond} */ (M.bondBetween(e, p, b)).id, 3);
    for (const [s, o] of [[p, b], [b, p]]) {
      const at = /** @type {M.Atom} */ (M.findAtom(e, s));
      for (const n of M.neighbors(e, s).filter((id) => id !== o)) turn(e, at, n, angleOf(sub(at, /** @type {M.Atom} */ (M.findAtom(e, o)))));
    }
    return e;
  });
  if (!outs.length || outs.some((e) => !sameMolecule(toGraph(e), toGraph(outs[0])))) return null;
  return { doc: outs[0], c: /** @type {M.Atom} */ (M.findAtom(d, p)), x: xs[0] };
}

// The electrophiles of a Grignard reagent (table 9.12), and what each puts on its carbon, where X was, besides R,
// after the acid work-up: water nothing (an H: the alkane, figure 9.35); methanal an OH; ethanal an OH and a CH₃;
// propanone an OH and two CH₃; oxirane a CH₂ that carries the OH; CO₂ an =O and an OH (the acid); an ester R'COOCH₃
// (éthanoate, propanoate de méthyle) R a second time, an OH and its R'.
export const ELECTROPHILES = ['water', 'methanal', 'ethanal', 'propanone', 'oxirane', 'co2', 'acetate', 'propanoate'];

/**
 * A Grignard reagent (9.8): R–X with Mg in dry ether, R–MgX, its carbon a nucleophile (figure 9.33), on an electrophile
 * of table 9.12, then H₃O⁺. The electrophile's carbon stands where X was; an ester's second R is a copy of the first,
 * turned half round that carbon. Null on another molecule than R–X (one Cl, Br or I, carbons alone, single bonds).
 * @param {M.Doc} d @param {string} e one of ELECTROPHILES @returns {{doc: M.Doc, c: M.Atom, x: M.Atom} | null}
 */
export function grignard(d, e) {
  const s = site(d, () => true);
  if (!s || !ELECTROPHILES.includes(e)) return null;
  const doc = structuredClone(d);
  if (e === 'water') { M.removeAtom(doc, s.x.id); return { doc, c: s.c, x: s.x }; }
  const k = /** @type {M.Atom} */ (M.findAtom(doc, s.x.id));
  k.element = 'C';
  /** One more atom on an atom, its id. @param {string} at @param {string} el @param {M.Bond['order']} [order] */
  const more = (at, el, order = 1) => /** @type {M.Bond} */ (M.findBond(doc, hang(doc, at, el, order))).b;
  if (e === 'acetate' || e === 'propanoate') {
    const copy = new Map(d.atoms.filter((t) => t.id !== s.x.id).map((t) => [t.id, M.addAtom(doc, { element: t.element, x: 2 * k.x - t.x, y: 2 * k.y - t.y }).id]));
    for (const b of d.bonds) { const p = copy.get(b.a), q = copy.get(b.b); if (p && q) M.addBond(doc, p, q, b.order); }
    M.addBond(doc, k.id, /** @type {string} */ (copy.get(s.c.id)));
  }
  if (e === 'co2') { more(k.id, 'O', 2); more(k.id, 'O'); return { doc, c: s.c, x: s.x }; }
  if (e === 'oxirane') { more(more(k.id, 'C'), 'O'); return { doc, c: s.c, x: s.x }; }
  more(k.id, 'O');
  for (let n = { ethanal: 1, propanone: 2, acetate: 1, propanoate: 1 }[e] ?? 0; n > 0; n--) { const c = more(k.id, 'C'); if (e === 'propanoate') more(c, 'C'); }
  return { doc, c: s.c, x: s.x };
}

/**
 * What a partner drawn on an arrow is (SPEC, Le partenaire dessiné): a halide R–X (its carbon and that carbon's
 * carbons, n); an aldehyde or a ketone (one O, double-bonded to a carbon); oxirane; CO₂; an ester R′COOR″ (the
 * carbon of its C=O, and the O it shares with R″). Null for any other molecule, or a charged one.
 * @param {M.Doc} p
 * @returns {{kind: 'halide', c: M.Atom, x: M.Atom, n: number} | {kind: 'carbonyl' | 'co2' | 'oxirane', c: M.Atom, o: M.Atom} | {kind: 'ester', c: M.Atom, o: M.Atom, o1: M.Atom} | null}
 */
export function partnerOf(p) {
  if (p.atoms.some((t) => t.charge)) return null;
  const rx = site(p, () => true);
  if (rx) return { kind: 'halide', ...rx };
  const os = p.atoms.filter((t) => t.element !== 'C');
  const pis = p.bonds.filter((b) => b.order !== 1);
  if (!os.length || os.some((t) => t.element !== 'O')) return null;
  const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(p, id));
  if (os.length === 1 && !pis.length) {
    // Oxirane: two carbons and the O, each bound to the other two.
    const [o] = os, cs = M.neighbors(p, o.id);
    return p.atoms.length === 3 && cs.length === 2 && M.bondBetween(p, cs[0], cs[1]) ? { kind: 'oxirane', c: at(cs[0]), o } : null;
  }
  if (pis.length !== 1 && !(os.length === 2 && pis.length === 2 && p.atoms.length === 3)) return null;
  // The O of a C=O, and its carbon.
  const o = os.find((t) => M.neighbors(p, t.id).length === 1 && p.bonds.some((b) => b.order === 2 && (b.a === t.id || b.b === t.id)));
  const c = o && at(M.neighbors(p, o.id)[0]);
  if (!o || !c || c.element !== 'C') return null;
  if (os.length === 1) return { kind: 'carbonyl', c, o };
  if (pis.length === 2) return pis.every((b) => b.order === 2) ? { kind: 'co2', c, o } : null;
  const o1 = /** @type {M.Atom} */ (os.find((t) => t !== o));
  const both = M.neighbors(p, o1.id);
  return both.length === 2 && both.includes(c.id) && both.every((id) => at(id).element === 'C') ? { kind: 'ester', c, o, o1 } : null;
}

/** The acetylide ion's C⁻, on its triple bond, or null. @param {M.Doc} d */
const anion = (d) => d.atoms.find((t) => t.element === 'C' && t.charge === -1 && d.bonds.some((b) => b.order === 3 && (b.a === t.id || b.b === t.id))) ?? null;

/**
 * Whether the acetylide ion, a strong base, eliminates on a drawn halide rather than lengthen with it: a secondary or
 * tertiary one, E2 (the course's table, Compétition SN/E).
 * @param {M.Doc} d @param {M.Doc} partner
 */
export function eliminates(d, partner) {
  const p = partnerOf(partner);
  return !!anion(d) && p?.kind === 'halide' && p.n >= 2;
}

/**
 * A carbon nucleophile on a partner drawn by the student (SPEC, Le partenaire dessiné): the acetylide ion's C⁻ on a
 * methyl or primary halide, X gone (SN2, figure 7.39), or on the C=O of an aldehyde or a ketone, its O an OH once
 * H₃O⁺ is added (p. 351); a halide's carbon as a Grignard reagent (9.8, table 9.12), X gone, on an aldehyde or a ketone,
 * oxirane (two carbons, then the OH), CO₂ (the acid) or an ester R′COOR″ (R twice on its carbon, then the OH; R″OH not
 * drawn). Bonds only: the partner is set beside, as drawn; the product is compared, never shown. Null on another pair.
 * @param {M.Doc} d the ion, or R–X @param {M.Doc} partner @returns {M.Doc | null}
 */
export function couple(d, partner) {
  const p = partnerOf(partner), ion = anion(d), rx = ion ? null : site(d, () => true);
  if (!p || !(ion || rx)) return null;
  if (ion ? !(p.kind === 'halide' ? p.n <= 1 : p.kind === 'carbonyl') : p.kind === 'halide') return null;
  const e = structuredClone(d);
  const nu = ion ? ion.id : /** @type {NonNullable<typeof rx>} */ (rx).c.id;
  if (ion) /** @type {M.Atom} */ (M.findAtom(e, nu)).charge = 0;
  else M.removeAtom(e, /** @type {NonNullable<typeof rx>} */ (rx).x.id);
  /** A drawing set to the right of the product, its atoms' new ids by their old. @param {M.Doc} part */
  const beside = (part) => {
    const dx = Math.max(...e.atoms.map((t) => t.x)) + 2 * L - Math.min(...part.atoms.map((t) => t.x));
    const ids = M.paste(e, part, dx, 0);
    return new Map(part.atoms.map((t, i) => [t.id, ids[i]]));
  };
  const to = beside(partner), c = /** @type {string} */ (to.get(p.c.id));
  M.addBond(e, nu, c);
  const bond = (/** @type {string} */ a, /** @type {string} */ b) => /** @type {M.Bond} */ (M.bondBetween(e, a, b));
  if (p.kind === 'halide') M.removeAtom(e, /** @type {string} */ (to.get(p.x.id)));
  else if (p.kind === 'oxirane') M.removeBond(e, bond(c, /** @type {string} */ (to.get(p.o.id))).id);
  else M.setBondOrder(e, bond(c, /** @type {string} */ (to.get(p.o.id))).id, 1);
  if (p.kind === 'ester') {
    // R″O leaves; a second R comes on.
    const o1 = /** @type {string} */ (to.get(p.o1.id));
    M.removeBond(e, bond(c, o1).id);
    for (const id of M.component(e, o1)) M.removeAtom(e, id);
    const r = structuredClone(d);
    M.removeAtom(r, /** @type {NonNullable<typeof rx>} */ (rx).x.id);
    M.addBond(e, c, /** @type {string} */ (beside(r).get(nu)));
  }
  return e;
}

/**
 * The major path of a halide, as the course's table gives it in bold (« Tableau 1. Compétition SN/E », the one of the
 * exam, over the textbook's table 9.11). A weak nucleophile in a polar protic solvent (the solvent alone): SN1 on a
 * secondary or tertiary carbon (E1 minor), no reaction on a primary; the table has no temperature there. A strong
 * nucleophile, concentrated, in a polar aprotic solvent: SN2 on a methyl or primary carbon (E2 minor), E2 on a
 * secondary (SN2 minor) or tertiary one; heated, E2 whatever the class, but on a methyl, which has no β carbon. Null
 * otherwise, and for NH₃, which the table leaves out (table 12.7).
 * @param {string} cation the class of X's carbon @param {string} x the nucleophile, a key of NUCLEOPHILES
 * @param {boolean} solvent whether it is the solvent alone @param {boolean} heated
 * @returns {'sn2' | 'sn1' | 'e2' | null}
 */
export function pathOf(cation, x, solvent, heated) {
  if (x === 'NH3') return null;
  const primary = cation === 'methyl' || cation === 'primary';
  if (solvent) return primary ? null : 'sn1';
  if (heated) return cation === 'methyl' ? null : 'e2';
  return primary ? 'sn2' : 'e2';
}

// Atomic numbers, for the CIP rules.
const Z = /** @type {Record<string, number>} */ ({ H: 1, C: 6, N: 7, O: 8, F: 9, S: 16, Cl: 17, Br: 35, I: 53 });

/**
 * How two branches rank by the CIP rules (P-92.1.4), each followed away from the atom it hangs from (fa, fb): the
 * higher atomic number first; then the atoms each carries, highest first, its H implicit; then those branches in
 * turn, the higher first. Positive when a ranks higher, 0 when they are alike; an atom met again round a ring ends there.
 * @param {M.Doc} d @param {string} a @param {string} fa @param {string} b @param {string} fb @param {Set<string>} [seen]
 * @returns {number}
 */
function cip(d, a, fa, b, fb, seen = new Set()) {
  const z = (/** @type {string} */ id) => (id ? Z[/** @type {M.Atom} */ (M.findAtom(d, id)).element] ?? 0 : 1);
  if (z(a) !== z(b)) return z(a) - z(b);
  if (seen.has(a) || seen.has(b)) return 0;
  const path = new Set([...seen, a, b]);
  /** Two branches of one atom: an H (id '') or another atom. @param {{id: string, from: string}} u @param {{id: string, from: string}} v */
  const rank = (u, v) => (u.id && v.id ? cip(d, u.id, u.from, v.id, v.from, path) : z(u.id) - z(v.id));
  /** An atom's branches, H included, the higher first. @param {string} at @param {string} from */
  const kids = (at, from) => [...M.neighbors(d, at).filter((n) => n !== from), ...Array(M.hydrogenCount(d, /** @type {M.Atom} */ (M.findAtom(d, at)))).fill('')]
    .map((id) => ({ id, from: at })).sort((u, v) => rank(v, u));
  const ka = kids(a, fa), kb = kids(b, fb);
  for (let i = 0; i < Math.max(ka.length, kb.length); i++) if ((ka[i] ? z(ka[i].id) : 0) !== (kb[i] ? z(kb[i].id) : 0)) return (ka[i] ? z(ka[i].id) : 0) - (kb[i] ? z(kb[i].id) : 0);
  for (let i = 0; i < ka.length; i++) { const r = rank(ka[i], kb[i]); if (r) return r; }
  return 0;
}

/**
 * The C=C between a and b drawn E when it has two isomers (P-93.4.2.1.1): on each carbon the branch of higher priority
 * (CIP), those two on either side of the bond, what hangs from b mirrored across it if need be. The bond's id; null
 * when a carbon carries two branches alike (two H, two CH₃) or the bond is in a ring, which keeps it cis.
 * @param {M.Doc} d @param {string} a @param {string} b
 */
function entgegen(d, a, b) {
  if (cyclic(d, a, b)) return null;
  /** @param {string} at @param {string} other */
  const top = (at, other) => {
    const ns = M.neighbors(d, at).filter((n) => n !== other);
    const r = ns.length === 2 ? cip(d, ns[0], at, ns[1], at) : ns.length === 1 && M.hydrogenCount(d, /** @type {M.Atom} */ (M.findAtom(d, at))) === 1 ? 1 : 0;
    return r > 0 ? ns[0] : r < 0 ? ns[1] : null;
  };
  const p = top(a, b), q = top(b, a);
  if (!p || !q) return null;
  if (side(d, a, b, p, q) > 0) {
    const A = /** @type {M.Atom} */ (M.findAtom(d, a)), B = /** @type {M.Atom} */ (M.findAtom(d, b));
    const len = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / len, uy = (B.y - A.y) / len;
    // What hangs from b, away from a, mirrored across the line of the C=C.
    const far = new Set([b]);
    for (const t of far) for (const n of M.neighbors(d, t)) if (n !== a) far.add(n);
    for (const id of far) {
      if (id === b) continue;
      const t = /** @type {M.Atom} */ (M.findAtom(d, id)), k = (t.x - A.x) * ux + (t.y - A.y) * uy;
      Object.assign(t, { x: 2 * (A.x + k * ux) - t.x, y: 2 * (A.y + k * uy) - t.y });
    }
  }
  return /** @type {M.Bond} */ (M.bondBetween(d, a, b)).id;
}

/**
 * One more atom on an atom, in the free direction among its bonds; the id of the new bond, which starts on the atom.
 * @param {M.Doc} d @param {string} at @param {string} el @param {M.Bond['order']} [order]
 */
function hang(d, at, el, order = 1) {
  const atom = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(d, id));
  const a = atom(at);
  const taken = M.neighbors(d, at).map((n) => angleOf(sub(atom(n), a)));
  // On a ring, its inside is taken too (toward the middle of the two ring neighbours): the group goes outside, even
  // where a ring of seven leaves more room inside than between its outer bonds.
  const ring = M.neighbors(d, at).filter((n) => cyclic(d, at, n));
  if (ring.length === 2) taken.push(angleOf(sub(mid(atom(ring[0]), atom(ring[1])), a)));
  return M.addBond(d, at, M.addAtom(d, { element: el, ...add(a, fromAngle(nextBondAngle(taken), L)) }).id, order).id;
}

/** Whether the bond between two atoms is in a ring: another path joins them. @param {M.Doc} d @param {string} x @param {string} y */
function cyclic(d, x, y) {
  const seen = new Set([x]);
  for (const q = [x]; q.length;) {
    const t = /** @type {string} */ (q.shift());
    for (const n of M.neighbors(d, t)) {
      if (t === x && n === y) continue;
      if (n === y) return true;
      if (!seen.has(n)) { seen.add(n); q.push(n); }
    }
  }
  return false;
}

/**
 * How tangled a molecule's drawing is: its pairs of atoms closer than 3/4 of a bond, and its pairs of bonds that share
 * no atom and cross. Zero for a readable drawing.
 * @param {M.Doc} d
 */
function tangles(d) {
  let n = 0;
  d.atoms.forEach((p, i) => { for (const q of d.atoms.slice(i + 1)) if (Math.hypot(p.x - q.x, p.y - q.y) < 0.75 * L) n++; });
  const at = new Map(d.atoms.map((t) => [t.id, t]));
  /** The side of the line p → q that r is on. @param {M.Atom} p @param {M.Atom} q @param {M.Atom} r */
  const side = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  d.bonds.forEach((x, i) => {
    for (const y of d.bonds.slice(i + 1)) {
      if ([x.a, x.b].includes(y.a) || [x.a, x.b].includes(y.b)) continue;
      const [a, b, c, e] = /** @type {M.Atom[]} */ ([x.a, x.b, y.a, y.b].map((id) => at.get(id)));
      if (side(a, b, c) * side(a, b, e) < 0 && side(c, e, a) * side(c, e, b) < 0) n++;
    }
  });
  return n;
}

/**
 * A molecule's drawing untangled, for the syntheses, where each step hangs its groups on the drawing the step before
 * left, which may have turned (two Br on one place, a chain folded onto itself). While two atoms stand on each other
 * or two bonds cross, the branch beyond a single bond off any ring is flipped over that bond's line, the smaller side
 * moved, the flip that leaves the fewest left first. A flip keeps every bond's length and every angle, the zigzag at
 * 120° and the sp carbons in line among them (GR-3.2.1): the molecule stays as the student saw it the step before,
 * its branches folded the other way. Ten flips at most; as it was when none helps.
 * @param {M.Doc} d @returns {M.Doc}
 */
export function untangle(d) {
  let e = d;
  for (let k = 0, left = tangles(e); left && k < 10; k++) {
    let best = null;
    for (const b of e.bonds) {
      if (b.order !== 1 || cyclic(e, b.a, b.b)) continue;
      // The atoms beyond b.b, then those beyond b.a: the smaller side moves.
      const [beyondB, beyondA] = [[b.a, b.b], [b.b, b.a]].map(([from, to]) => {
        const seen = new Set([from, to]);
        for (const q = [to]; q.length;) for (const n of M.neighbors(e, /** @type {string} */ (q.shift()))) if (!seen.has(n)) { seen.add(n); q.push(n); }
        seen.delete(from);
        return seen;
      });
      const moved = beyondB.size <= beyondA.size ? beyondB : beyondA;
      const p = /** @type {M.Atom} */ (M.findAtom(e, b.a)), q = /** @type {M.Atom} */ (M.findAtom(e, b.b));
      const u = scale(sub(q, p), 1 / Math.hypot(q.x - p.x, q.y - p.y));
      const f = structuredClone(e);
      // Each moved atom mirrored over the line p → q: p + 2 (v·u) u − v, v from p to it.
      for (const t of f.atoms) if (moved.has(t.id)) { const v = sub(t, p), along = v.x * u.x + v.y * u.y; Object.assign(t, add(p, sub(scale(u, 2 * along), v))); }
      const n = tangles(f);
      if (n < left) { left = n; best = f; }
    }
    if (!best) break;
    e = best;
  }
  return e;
}

/**
 * On a ring, the group each carbon of the double bond had off the ring (its id, or undefined for an H), when the
 * addition makes both carbons stereocentres: each ends with two different groups off the ring, an H counting (H₂
 * on a CH leaves a CH₂). Null otherwise: an alkene in a chain (its stereo is left out), a reaction without stereo.
 * @param {M.Doc} d @param {Net} net @param {M.Atom} h @param {M.Atom} c
 */
function ringed(d, net, h, c) {
  if (!('add' in net) || !net.stereo || net.twice || !cyclic(d, h.id, c.id)) return null;
  const own = [h, c].map((t, i) => M.neighbors(d, t.id).find((n) => n !== [c, h][i].id && !cyclic(d, t.id, n)));
  return own.every((o, i) => o || net.add[i] !== 'H') ? own : null;
}

/**
 * The centres a reaction fixes, by their ids in the alkene and in its products (made keeps them): the two carbons of
 * a double bond in a ring that both become stereocentres; nothing otherwise.
 * @param {M.Doc} d @param {string} reaction a key of NET
 */
export function fixes(d, reaction) {
  const a = addition(d, reaction), net = NET[reaction];
  if (!a) return [];
  if (ringed(d, net, a.h, a.c)) return [a.h.id, a.c.id];
  // An alkyne added to once: its C=C, when each carbon keeps a group besides the other (not a CH₂=).
  return 'add' in net && net.stereo && net.family === 'alkyne' && !net.twice && [a.h, a.c].every((t, i) => beside(d, t, [a.c, a.h][i])) ? [a.pi.id] : [];
}

/** The (Z) or (E) a reaction gives the C=C it fixes, by its rule: an R before an H, a Br before a C, no CIP rules needed. @param {M.Doc} d @param {string} reaction */
export function zE(d, reaction) {
  const net = NET[reaction];
  return 'stereo' in net && fixes(d, reaction).some((id) => M.findBond(d, id)) ? (net.stereo === 'syn' ? '(Z)-' : '(E)-') : '';
}

/** The neighbour of t other than not, but an H. @param {M.Doc} d @param {M.Atom} t @param {M.Atom} not */
const beside = (d, t, not) => M.neighbors(d, t.id).find((n) => n !== not.id && M.findAtom(d, n)?.element !== 'H');

/**
 * Turns, rigidly about an atom, what hangs from it beyond its neighbour from, so that from stands at the angle deg.
 * @param {M.Doc} e @param {M.Atom} at @param {string} from @param {number} deg
 */
function turn(e, at, from, deg) {
  const by = deg - angleOf(sub(/** @type {M.Atom} */ (M.findAtom(e, from)), at));
  const seen = new Set([at.id, from]);
  for (const q = [from]; q.length;) for (const n of M.neighbors(e, /** @type {string} */ (q.shift()))) if (!seen.has(n)) { seen.add(n); q.push(n); }
  seen.delete(at.id);
  for (const t of e.atoms.filter((s) => seen.has(s.id))) Object.assign(t, add(at, fromAngle(angleOf(sub(t, at)) + by, Math.hypot(t.x - at.x, t.y - at.y))));
}

/**
 * The two carbons of an alkyne's triple bond, once it is gone, at 120° (GR-3.2.1): h's group turned to 120° from the
 * bond, on the side it was drawn (the first, in line); c's to 120° too, on the same side for cis (the C=C of a syn
 * addition), the other for trans (an anti addition's, or a zigzag). Straight or bent, the alkyne gives the same: u
 * the direction h → c, h's group at u ± 120°, c's at u ± 60°.
 * @param {M.Doc} e @param {M.Atom} h @param {M.Atom} c @param {boolean} cis
 */
function bend(e, h, c, cis) {
  const p = beside(e, h, c), q = beside(e, c, h);
  const u = angleOf(sub(c, h));
  if (p && q) {
    const side = Math.sign(off(e, p, h, u)) || 1;
    turn(e, h, p, u + 120 * side);
    turn(e, c, q, u + 60 * (cis ? side : -side));
  // A terminal alkyne has one group: turned when drawn in line; in zigzag, it stands at 120° already.
  } else if (p && inLine(e, p, h, u)) turn(e, h, p, u + 120);
  else if (q && inLine(e, q, c, u)) turn(e, c, q, u + 60);
}
/** How far off the line of a bond (its direction u) a group of one of its atoms is drawn: the sine of their angle. @param {M.Doc} e @param {string} group @param {M.Atom} at @param {number} u */
const off = (e, group, at, u) => Math.sin(((angleOf(sub(/** @type {M.Atom} */ (M.findAtom(e, group)), at)) - u) * Math.PI) / 180);
/** Whether that group is drawn in line with the bond, as on an sp carbon. @param {M.Doc} e @param {string} group @param {M.Atom} at @param {number} u */
const inLine = (e, group, at, u) => Math.abs(off(e, group, at, u)) < 1e-6;

/**
 * The wedges of an addition that fixes two centres on a ring: on each carbon the group added, on the face of the
 * addition (syn: one face for both; anti: either face), or where the reaction adds an H, left implicit, the group the
 * carbon had, on the other face. The first a wedge, the second a wedge when both stand on one face, a hash otherwise;
 * each narrow end on its centre (ST-0.3).
 * @param {M.Doc} e the products @param {boolean} anti @param {M.Atom[]} hc @param {(string | undefined)[]} own ringed
 * @param {(string | undefined)[]} added the bond to each group added, but H
 */
function wedges(e, anti, hc, own, added) {
  // The face of each wedge, the first's taken as up: the second's turns for anti, and for each wedge on a group the carbon had.
  const up = (anti ? -1 : 1) * (added[0] ? 1 : -1) * (added[1] ? 1 : -1);
  hc.forEach((t, i) => {
    const b = /** @type {M.Bond} */ (M.findBond(e, added[i] ?? /** @type {M.Bond} */ (M.bondBetween(e, t.id, /** @type {string} */ (own[i]))).id));
    if (b.a !== t.id) [b.a, b.b] = [b.b, b.a];
    M.setStereo(e, b.id, i === 0 || up > 0 ? 'wedge' : 'hash');
  });
}

/**
 * Where the atom bridging two bonded carbons goes (the Br⁺ of a bromonium ion): the top of an
 * equilateral triangle on their bond, on the side away from their other bonds (outside a ring), or with more room.
 * @param {M.Doc} d @param {M.Atom} h @param {M.Atom} c
 */
export function apex(d, h, c) {
  const u = sub(c, h), m = mid(h, c);
  const tops = [1, -1].map((s) => add(m, scale({ x: -u.y * s, y: u.x * s }, Math.sqrt(3) / 2)));
  const others = [...M.neighbors(d, h.id), ...M.neighbors(d, c.id)].filter((id) => id !== h.id && id !== c.id).map((id) => /** @type {M.Atom} */ (M.findAtom(d, id)));
  // The side of each top: + where the other bonds go, − away from them.
  const side = (/** @type {{x: number, y: number}} */ p) => others.reduce((s, o) => s + (o.x - m.x) * (p.x - m.x) + (o.y - m.y) * (p.y - m.y), 0);
  const room = (/** @type {{x: number, y: number}} */ p) => Math.min(...d.atoms.map((a) => Math.hypot(a.x - p.x, a.y - p.y)));
  if (Math.abs(side(tops[0])) > 1e-6) return side(tops[0]) < side(tops[1]) ? tops[0] : tops[1];
  return room(tops[0]) >= room(tops[1]) ? tops[0] : tops[1];
}

/** What a reaction makes of the alkene or alkyne, h taking the first group. @param {M.Doc} d @param {Net} net @param {M.Atom} h @param {M.Atom} c @param {string} [x] */
function made(d, net, h, c, x = 'Br') {
  const e = structuredClone(d);
  const pi = /** @type {M.Bond} */ (M.bondBetween(e, h.id, c.id));
  // Once its triple bond is gone, an alkyne drawn straight leaves its line (GR-3.2.1): its carbons at 120°, in
  // zigzag. Drawn in zigzag already, it stays as it is; added to once, its alkene is bent below, cis or trans.
  const half = 'add' in net && net.family === 'alkyne' && !net.twice, u = angleOf(sub(c, h));
  if (pi.order === 3 && !half && !('cut' in net) && [[h, c], [c, h]].some(([t, o]) => { const g = beside(e, t, o); return g && inLine(e, g, t, u); })) bend(e, h, c, false);
  if ('reduce' in net) {
    M.setBondOrder(e, pi.id, 1);
  } else if ('carbonyl' in net) {
    M.setBondOrder(e, pi.id, 1);
    hang(e, (net.carbonyl === 'h' ? h : c).id, 'O', 2);
  } else if ('add' in net) {
    // Once on an alkyne (Lindlar, Na in NH₃): a double bond left, cis or trans.
    M.setBondOrder(e, pi.id, half ? 2 : 1);
    if (half && net.stereo) bend(e, h, c, net.stereo === 'syn');
    /** @type {(string | undefined)[]} */
    const added = [undefined, undefined];
    for (let t = net.twice ? 2 : 1; t > 0; t--) net.add.forEach((g, i) => { if (g !== 'H') added[i] = hang(e, [h, c][i].id, g === 'X' ? x : 'O'); });
    const own = ringed(d, net, h, c);
    if (own) wedges(e, net.stereo === 'anti', [h, c], own, added);
  } else if ('cut' in net) {
    // The H each carbon had: an aldehyde's goes on to the acid's OH; a CH₂ ends as CO₂, drawn straight, and H₂O.
    // Cut from a triple bond, each carbon takes one O more: R–C≡ the acid, H–C≡ CO₂ and H₂O (figure 7.38).
    const hs = [h, c].map((t) => M.hydrogenCount(d, t) + (pi.order === 3 ? 1 : 0));
    // Not M.removeBond, which would take a carbon left alone (a CH₂) away with it, as the eraser does.
    e.bonds = e.bonds.filter((b) => b.id !== pi.id);
    [h, c].forEach((t, i) => {
      if (net.cut === 'acid' && hs[i] === 2) {
        for (const s of [1, -1]) M.addBond(e, t.id, M.addAtom(e, { element: 'O', x: t.x + s * L, y: t.y }).id, 2);
        M.addAtom(e, { element: 'O', x: t.x + 3 * L, y: t.y });
        return;
      }
      hang(e, t.id, 'O', 2);
      if (net.cut === 'acid' && hs[i] === 1) hang(e, t.id, 'O');
    });
  }
  return e;
}
