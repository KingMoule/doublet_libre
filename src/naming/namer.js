// @ts-check
import { fr } from '../i18n/fr.js';
import { adjacency } from './graph.js';

/**
 * Names a molecule by the rules of the course's textbook (Girouard, Marrano and Lapierre,
 * Chimie organique, 3e éd., ch. 2, section 2.5), even where IUPAC 2013 has changed them.
 * Alkanes, cycloalkanes, halogen compounds, alkenes, alkynes, benzene rings, ethers, alcohols, aldehydes
 * and ketones (2.5.1 to 2.5.10); of annexe C, the primary amines, thiols and nitriles that chapter 9's substitutions
 * make (12.1.5, 12.1.7, 12.1.9), one of these groups alone.
 * Outside that, or where the textbook does not decide, it throws a NamingError, and the
 * exercise generator draws another molecule.
 * @typedef {import('./graph.js').Graph} Graph
 * @typedef {{name: string, locants: number[]}} Prefix
 * @typedef {{end: string, at: number[], omit?: boolean}} Suffix -ol, -al, -carbaldéhyde, -amine, -nitrile…; omit: never with
 *   its locants (-al, -nitrile)
 * @typedef {{name: string, parent: number[], ring: boolean, prefixes: Prefix[], doubles: number[], triples: number[],
 *   suffix: Suffix, word: string, also: {name: string, remark?: 'retained'}[]}} Naming
 *   parent: the parent chain's atoms in numbering order; prefixes: in the order the name cites them;
 *   doubles, triples: the locants of its double and triple bonds; suffix: its principal group's (2.5.8, 2.5.9);
 *   word: benzène, toluène, anisole or phénol for a benzene ring;
 *   also: the other names accepted (o-, m-, p-; the systematic name of a toluène, with a remark)
 */

export class NamingError extends Error {
  /** @param {'scope' | 'undecided'} reason */
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

const N = fr.naming;
const HALOGENS = ['F', 'Cl', 'Br', 'I'];
const scope = () => new NamingError('scope');

/** Alphabetical key of a prefix: no accents, no italic sec- or tert- (2.5.1, règle 3d). @param {string} name */
function sortKey(name) {
  const italic = N.italic.find((p) => name.startsWith(p));
  return (italic ? name.slice(italic.length) : name).normalize('NFD').replace(/[̀-ͯ]/g, '');
}
/** @param {string} a @param {string} b */
const alphabetical = (a, b) => (sortKey(a) < sortKey(b) ? -1 : sortKey(a) > sortKey(b) ? 1 : a < b ? -1 : a > b ? 1 : 0);
/** Locants compared at the first point of difference, never added up (2.5.1, règle 2). @param {number[]} a @param {number[]} b */
function firstDifference(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}
const ascending = (/** @type {number[]} */ xs) => [...xs].sort((a, b) => a - b);

/**
 * The French name from its pieces. Locants are left out when they could only be 1: methane, a single
 * prefix on ethane, ethene or a saturated ring; prefixes are then written together. A single double bond
 * has no locant on two or three carbons or in a ring; several take a multiplying prefix, and the chain
 * an a before it: buta-1,3-diène (2.5.4). The same for triple bonds; with both, -ène comes first and
 * loses its e before a single -yne (hex-1-én-5-yne), and the a comes only with several -ène (2.5.5).
 * @param {Prefix[]} prefixes in citation order @param {number} size carbons of the parent @param {boolean} ring
 * A benzene ring is named by its word, benzène or toluène; on benzène a single prefix takes no locant (2.5.6).
 * @param {number[]} [doubles] locants of the double bonds @param {number[]} [triples] locants of the triple bonds
 * @param {string} [word] the parent's name when the textbook gives one: benzène, toluène
 * The principal group's suffix (-ol, 2.5.8) follows: the parent loses its final e before a single one
 * (heptan-3-ol, hex-4-én-2-ol) and keeps it before a multiplied one (heptane-2,5-diol); tétra- loses its
 * a (tétrol); no locant on one or two carbons nor on a ring (méthanol, éthanol, cyclohexanol).
 * @param {Suffix} [suffix] -al is always on carbon 1: its locants are never written (2.5.9)
 */
export function spell(prefixes, size, ring, doubles = [], triples = [], word = '', suffix = { end: '', at: [] }) {
  const count = prefixes.reduce((s, p) => s + p.locants.length, 0);
  const saturated = !doubles.length && !triples.length;
  const principal = suffix.at.length > 0;
  const omit = size === 1 || (count === 1 && !principal && (size === 2 || (ring && saturated && (!word || word === N.benzene))));
  const words = prefixes.map(({ name, locants }) => {
    const mult = N.multipliers[locants.length];
    const word = mult + (mult && N.italic.some((p) => name.startsWith(p)) ? '-' : '') + name; // di-tert-butyl
    return omit ? word : `${locants.join(',')}-${word}`;
  });
  const stem = (ring ? N.cyclo : '') + N.stems[size - 1];
  const part = (/** @type {number[]} */ at, /** @type {string} */ end) => `-${at.join(',')}-${N.multipliers[at.length]}${end}`;
  const one = doubles.length + triples.length === 1 && (ring || size <= 3) && !principal; // éthène, propyne, cyclohexène; but prop-2-yn-1-ol
  let parent = word || saturated ? word || stem + N.ane
    : one ? stem + (doubles.length ? N.ene : N.yne)
      : !triples.length ? stem + (doubles.length > 1 ? N.euphonic : '') + part(doubles, N.ene)
        : !doubles.length ? stem + (triples.length > 1 ? N.euphonic : '') + part(triples, N.yne)
          : stem + (doubles.length > 1 ? N.euphonic : '') + part(doubles, triples.length > 1 ? N.ene : N.en) + part(triples, N.yne);
  if (principal) {
    const many = suffix.at.length > 1;
    const vowel = /^[aeiouyéè]/.test(suffix.end);
    if (!many && vowel) parent = parent.endsWith(N.ene) ? parent.slice(0, -N.ene.length) + N.en : parent.replace(/e$/, '');
    const mult = N.multipliers[suffix.at.length].replace(vowel ? /a$/ : /^$/, '');
    parent += (suffix.omit || (!many && (size <= 2 || ring)) ? '' : `-${suffix.at.join(',')}-`) + mult + suffix.end;
  }
  return words.join(omit ? '' : '-') + parent;
}

/**
 * What the naming works on: the ring (one at most) and every chain of carbons outside it.
 * @param {Graph} g
 */
function skeleton(g) {
  const adj = adjacency(g);
  const el = (/** @type {number} */ i) => g.atoms[i].el;
  const carbons = g.atoms.map((_, i) => i).filter((i) => el(i) === 'C');
  // Carbons bonded by single, double, triple or aromatic bonds (2.5.4 to 2.5.6); halogens and nitro groups on a carbon.
  const nitro = (/** @type {number} */ i) => el(i) === 'N' && adj[i].size === 3
    && [...adj[i]].filter(([j, o]) => el(j) === 'O' && o === 2 && adj[j].size === 1).length === 2 && [...adj[i]].some(([j, o]) => el(j) === 'C' && o === 1);
  if (!carbons.length) throw scope();
  for (const b of g.bonds) {
    const cc = el(b.a) === 'C' && el(b.b) === 'C';
    const pair = [el(b.a), el(b.b)].sort().join();
    if (b.order !== 1 && !(cc && [1.5, 2, 3].includes(b.order)) && !(b.order === 2 && (pair === 'N,O' || pair === 'C,O')) && !(b.order === 3 && pair === 'C,N')) throw scope();
  }
  const { isOH, isCO, isCN, isNH2, isSH, carbonyls, aldehydes, ketones, acetyls, kind, annex, ends, pendant } = groups(g, adj);
  // Annexe C for the products of chapter 9 only (SPEC): one kind of its groups, without oxygen (no amino-, sulfanyl-
  // or cyano- prefix: figures 12.6 g, 12.16, 12.12 e) nor a benzene ring (aniline).
  if (annex.length > 1 || (annex.length && (g.atoms.some((a) => a.el === 'O') || g.bonds.some((b) => b.order === 1.5)))) throw scope();
  for (const [i, a] of g.atoms.entries()) {
    const [first] = [...adj[i].keys()];
    if (a.charge !== 0) throw scope();
    if (HALOGENS.includes(a.el) && (adj[i].size !== 1 || el(first) !== 'C')) throw scope();
    // An amine's NH₂ or a thiol's SH on a carbon with single bonds only (no enamine), as an alcohol's OH.
    const onCarbon = (isNH2(i) || isSH(i)) && el(first) === 'C' && [...adj[first].values()].every((o) => o === 1);
    if (a.el === 'N' && !nitro(i) && !onCarbon && !isCN(i)) throw scope();
    if (a.el === 'S' && !onCarbon) throw scope();
    // An oxygen is a nitro's, an ether's between two carbons (2.5.7), an alcohol's OH on a carbon with
    // single or aromatic bonds only, one OH per carbon (2.5.8: no enol, no gem-diol), or a C=O's (2.5.9, 2.5.10).
    const hydroxyl = isOH(i) && el(first) === 'C' && [...adj[first]].every(([, o]) => o === 1 || o === 1.5)
      && [...adj[first].keys()].filter(isOH).length === 1;
    if (a.el === 'O' && !(adj[i].size === 1 && nitro(first)) && !hydroxyl && !(isCO(i) && carbonyls.includes(first))
      && !(adj[i].size === 2 && [...adj[i]].every(([j, o]) => el(j) === 'C' && o === 1))) throw scope();
    if (!['C', 'N', 'O', 'S', ...HALOGENS].includes(a.el)) throw scope();
  }
  // A C=O's carbon bears its =O and up to two carbons by single bonds, nothing else: no acid, ester or ketene
  // (annexe C); two CHO at most (2.5.9).
  if (aldehydes.length > 2 || carbonyls.some((c) => adj[c].size > 3 || [...adj[c]].some(([j, o]) => (el(j) === 'C' ? o !== 1 : !isCO(j)))
    || [...adj[c].keys()].filter(isCO).length > 1)) throw scope();
  const reached = new Set([0]);
  for (const q = [0]; q.length;) for (const j of adj[/** @type {number} */ (q.pop())].keys()) if (!reached.has(j)) { reached.add(j); q.push(j); }
  if (reached.size !== g.atoms.length) throw scope(); // two molecules

  // The ring: what is left of the carbon skeleton once its ends are pruned, one simple cycle at most.
  const cNext = (/** @type {number} */ i) => [...adj[i].keys()].filter((j) => el(j) === 'C');
  const core = new Set(carbons);
  for (let pruned = true; pruned;) {
    pruned = false;
    for (const i of core) if (cNext(i).filter((j) => core.has(j)).length <= 1) { core.delete(i); pruned = true; }
  }
  /** @type {number[]} */
  const ring = [];
  if (core.size) {
    for (let at = Math.min(...core), prev = -1; !ring.includes(at);) {
      ring.push(at);
      const next = cNext(at).filter((j) => core.has(j));
      if (next.length !== 2) throw scope(); // fused or bridged rings
      [prev, at] = [at, next[0] === prev ? next[1] : next[0]];
    }
    if (ring.length !== core.size) throw scope(); // two rings
    if (g.bonds.some((b) => b.order === 3 && core.has(b.a) && core.has(b.b))) throw scope(); // no triple bond in a ring
  }
  // No ring through an oxygen: cyclic ethers are left out (2.5.7). A connected molecule has bonds − atoms + 1 rings.
  if (g.bonds.length - g.atoms.length + 1 > (ring.length ? 1 : 0)) throw scope();
  // Aromatic bonds only around a benzene ring, all six of them.
  const aromatic = g.bonds.filter((b) => b.order === 1.5);
  if (aromatic.length && (aromatic.length !== 6 || ring.length !== 6 || aromatic.some((b) => !core.has(b.a) || !core.has(b.b)))) throw scope();

  // Chains: every path through the carbons outside the ring.
  /** @type {number[][]} */
  const chains = [];
  const walk = (/** @type {number[]} */ path) => {
    chains.push(path);
    for (const j of cNext(path[path.length - 1])) if (!core.has(j) && !path.includes(j)) walk([...path, j]);
  };
  for (const s of carbons) if (!core.has(s)) walk([s]);
  const longest = Math.max(0, ...chains.map((c) => c.length));
  const branches = (/** @type {number[]} */ c) => c.reduce((s, i) => s + [...adj[i].keys()].filter((j) => !c.includes(j)).length, 0);
  // Double and triple bonds; a benzene ring's aromatic bonds are not alkenes (2.5.6).
  const multiples = (/** @type {number[]} */ c) => g.bonds.filter((b) => (b.order === 2 || b.order === 3) && c.includes(b.a) && c.includes(b.b)).length;
  // How many principal groups a parent holds: an aldehyde's or a nitrile's carbon in a chain, or one hanging from a
  // ring (-carbaldéhyde, 2.5.9; -carbonitrile, 12.1.7); a ketone's carbon, or an acetyl hanging from a benzene ring
  // (2.5.10); an OH, an SH or an NH₂ (2.5.8, 12.1.9, 12.1.5).
  const hangs = (/** @type {number} */ i, /** @type {number[]} */ xs) => [...adj[i].keys()].some((j) => xs.includes(j));
  const principal = (/** @type {number[]} */ c, isRing = false) => c.filter((i) => (ends ? (isRing ? hangs(i, ends) : ends.includes(i))
    : kind === 'one' ? ketones.includes(i) || (isRing && hangs(i, acetyls)) : !!pendant && [...adj[i].keys()].some(pendant))).length;
  if (pendant && ring.length && principal(ring) && multiples(ring)) throw scope(); // cyclohex-2-énol and the like: not in the textbook
  return { adj, core, ring, chains, longest, branches, multiples, principal };
}

/**
 * The oxygen groups and the principal one (figure 2.21): an aldehyde, then a ketone, then an alcohol; or the one
 * a wrong name takes (g.kind). A C=O's carbon with one carbon at most is an aldehyde's, with two a ketone's; a
 * ketone between a methyl and a benzene ring is an acetyl, which makes the ring acétophénone (2.5.6).
 * @param {Graph} g @param {Map<number, number>[]} adj
 */
function groups(g, adj) {
  const one = (/** @type {number} */ j, /** @type {number} */ order, el = 'O') => g.atoms[j].el === el && adj[j].size === 1 && [...adj[j].values()][0] === order;
  const isOH = (/** @type {number} */ j) => one(j, 1);
  const isCO = (/** @type {number} */ j) => one(j, 2);
  // Annexe C: an amine's NH₂, a thiol's SH, a nitrile's ≡N (12.1.5, 12.1.9, 12.1.7).
  const isNH2 = (/** @type {number} */ j) => one(j, 1, 'N'), isSH = (/** @type {number} */ j) => one(j, 1, 'S'), isCN = (/** @type {number} */ j) => one(j, 3, 'N');
  const carbons = (/** @type {number} */ i) => [...adj[i].keys()].filter((j) => g.atoms[j].el === 'C');
  const carbonyls = g.atoms.flatMap((a, i) => (a.el === 'C' && [...adj[i].keys()].some(isCO) ? [i] : []));
  const aldehydes = carbonyls.filter((i) => carbons(i).length <= 1);
  const ketones = carbonyls.filter((i) => carbons(i).length === 2);
  const acetyls = ketones.filter((i) => carbons(i).some((j) => adj[j].size === 1) && carbons(i).some((j) => [...adj[j].values()].includes(1.5)));
  const nitriles = g.atoms.flatMap((a, i) => (a.el === 'C' && [...adj[i].keys()].some(isCN) ? [i] : []));
  const has = (/** @type {(j: number) => boolean} */ f) => g.atoms.some((_, i) => f(i));
  const annex = Object.entries({ nitrile: nitriles.length > 0, thiol: has(isSH), amine: has(isNH2) }).flatMap(([k, yes]) => (yes ? [k] : []));
  // An annexe C group is alone (skeleton): its rank among the others never comes up.
  const kind = g.kind ?? (aldehydes.length ? 'al' : ketones.length ? 'one' : has(isOH) ? 'ol' : annex[0] ?? '');
  // The principal group's carbon ends a chain or hangs from a ring (-al, -nitrile), or the group is on a carbon (-ol, -thiol, -amine).
  const ends = kind === 'al' ? aldehydes : kind === 'nitrile' ? nitriles : null;
  const pendant = kind === 'ol' ? isOH : kind === 'thiol' ? isSH : kind === 'amine' ? isNH2 : null;
  return { isOH, isCO, isCN, isNH2, isSH, carbonyls, aldehydes, ketones, acetyls, kind, annex, ends, pendant };
}

/** @param {Graph} g @returns {Naming} */
export function nameOf(g) {
  const { adj, core, ring, chains, branches, multiples, principal } = skeleton(g);
  // The parent holds the most principal groups (2.5.8), then the most double and triple bonds, even when shorter
  // (2.5.4, 2.5.5); then it is the longest, a ring against a chain by their sizes, a tie the textbook does not
  // decide (2.5.2); then the most branched (2.5.1, règle 1).
  /** @typedef {{atoms: number[], ring: boolean}} Candidate */
  const most = (/** @type {Candidate[]} */ cs, /** @type {(c: Candidate) => number} */ f) => cs.filter((c) => f(c) === Math.max(...cs.map(f)));
  const all = [...(ring.length ? [{ atoms: ring, ring: true }] : []), ...chains.map((atoms) => ({ atoms, ring: false }))];
  let top = most(most(most(all, (c) => principal(c.atoms, c.ring)), (c) => multiples(c.atoms)), (c) => c.atoms.length);
  if (top.some((c) => c.ring) && top.some((c) => !c.ring)) throw new NamingError('undecided');
  top = most(top, (c) => (c.ring ? 0 : branches(c.atoms)));
  const named = top.map((c) => numbered(g, adj, c.atoms, c.ring, core));
  if (new Set(named.map((n) => n.name)).size > 1) throw new NamingError('undecided');
  // A simple ether R–O–R′ is also « oxyde de R et de R′ », in alphabetical order (2.5.7, radicofunctional).
  const oxygens = g.atoms.flatMap((a, i) => (a.el === 'O' ? [i] : []));
  if (oxygens.length === 1 && adj[oxygens[0]].size === 2 && g.atoms.every((a) => a.el === 'C' || a.el === 'O')) {
    try {
      const groups = [...adj[oxygens[0]].keys()].map((c) => prefix(g, adj, c, new Set(oxygens), core) + 'e').sort(alphabetical);
      const of = (/** @type {string} */ x) => (/^[aeiouyéèh]/i.test(x) ? N.ofElided : N.of) + x;
      named[0].also.push({ name: groups[0] === groups[1] ? `${N.oxide} ${N.of}${N.multipliers[2]}${groups[0]}` : `${N.oxide} ${of(groups[0])} ${N.and} ${of(groups[1])}` });
    } catch (e) { if (!(e instanceof NamingError)) throw e; }
  }
  return named[0];
}

/**
 * Names a student could write by breaking one rule of the textbook at a time, each with that rule
 * (a key of fr.naming.rules). The exercise compares a wrong answer with these to say which rule it breaks.
 * @param {Graph} g @returns {{name: string, rule: string}[]}
 */
export function wrongNames(g) {
  const right = nameOf(g);
  const sk = skeleton(g);
  const { adj, core, ring, chains } = sk;
  /** @type {Map<string, string>} */
  const wrong = new Map();
  const add = (/** @type {string} */ name, /** @type {string} */ rule) => { if (name !== right.name && !wrong.has(name)) wrong.set(name, rule); };
  const n = right.parent.length;
  const [d, t, o] = [right.doubles, right.triples, right.suffix.at];
  const sfx = (/** @type {number[]} */ at) => ({ ...right.suffix, at });
  const end = right.suffix.end;

  // On the right parent, every other numbering, by the rule it breaks.
  const { others } = otherNumberings(g, adj, right.parent, right.ring, core, right);
  for (const r of ['ringDoubleBond', 'principalFirst', 'eneFirst', 'unsaturationFirst', 'sum', 'alphabeticalNumbering', 'numbering']) for (const x of others) if (x.rule === r) add(x.name, r);

  // Prefixes cited by locant, with di- or sec-/tert- counted; identical ones not grouped, or grouped without di-.
  const p = right.prefixes;
  const key = (/** @type {Prefix} */ x) => (N.multipliers[x.locants.length] + x.name).normalize('NFD').replace(/[̀-ͯ]/g, '');
  for (const order of [[...p].sort((a, b) => a.locants[0] - b.locants[0]), [...p].sort((a, b) => (key(a) < key(b) ? -1 : 1))]) add(spell(order, n, right.ring, d, t, right.word, sfx(o)), 'alphabetical');
  add(spell(p.flatMap((x) => x.locants.map((l) => ({ name: x.name, locants: [l] }))), n, right.ring, d, t, right.word, sfx(o)), 'multiplier');
  add(p.reduce((name, x) => name.replace(N.multipliers[x.locants.length] + x.name, x.name), right.name), 'multiplier');
  if (p.length === 1 && p[0].locants.length === 1 && !o.length && (n === 2 || (right.ring && !d.length && !t.length && (!right.word || right.word === N.benzene)))) add(`1-${right.name}`, 'locant');
  // A multiple bond written with both its carbons (2.5.4, 2.5.5). A linking vowel off (buta-1,3-diène, hept-1-én-5-yne,
  // heptane-2,5-diol) is a slip of writing, not a rule: check.js counts it right, with a remark.
  const one = d.length + t.length === 1 ? (d.length ? { at: d[0], end: N.ene } : { at: t[0], end: N.yne }) : null;
  if (one) add(right.name.replace(`-${one.at}-${one.end}`, `-${one.at},${one.at + 1}-${one.end}`), 'bothLocants');
  const stem = (right.ring ? N.cyclo : '') + N.stems[n - 1];
  // Méthyloxy for méthoxy, pentoxy for pentyloxy (2.5.7).
  for (const x of p) {
    const k = N.stems.findIndex((s, i) => x.name === (i < 4 ? s : s + N.yl) + N.oxy);
    if (k >= 0) add(right.name.replace(x.name, (k < 4 ? N.stems[k] + N.yl : N.stems[k]) + N.oxy), 'alkoxy');
  }
  // Hept-3-ol for heptan-3-ol, pent-2-one for pentan-2-one: the « an » of the chain left out (2.5.8, 2.5.10).
  if ((end === N.ol || end === N.one) && o.length === 1) add(right.name.replace(`${stem}an-`, `${stem}-`), 'olStem');
  // « Alcool isopropylique » for propan-2-ol: a familiar name the textbook does not accept (2.5.8).
  const { isOH, kind } = groups(g, adj);
  const oh = g.atoms.flatMap((_, i) => (isOH(i) ? [i] : []));
  if (end === N.ol && oh.length === 1 && g.atoms.every((a) => a.el === 'C' || a.el === 'O')) {
    try { add(`${N.alcohol} ${prefix(g, adj, [...adj[oh[0]].keys()][0], new Set(oh), core)}${N.ique}`, 'familiar'); } catch (e) { if (!(e instanceof NamingError)) throw e; }
  }
  // The alcohol taken as the suffix under an aldehyde or a ketone (figure 2.21): 4-oxobutan-2-ol.
  if (kind !== 'ol' && oh.length) {
    try { add(nameOf({ ...g, kind: 'ol' }).name, 'priority'); } catch (e) { if (!(e instanceof NamingError)) throw e; }
  }
  // Butan-1-al, cyclohexanal for cyclohexanecarbaldéhyde, acétaldéhyde (2.5.9); a lone -ol or -one on a ring with
  // its locant 1, acétone (2.5.10).
  if (o.length === 1 && (end === N.al || (right.ring && (end === N.ol || end === N.one)))) add(right.name.replace(new RegExp(`${end}$`), `-1-${end}`), end === N.al ? 'alLocant' : 'ringLocant');
  if (end === N.carbaldehyde && o.length === 1) add(right.name.replace(`${stem}${N.ane}${N.carbaldehyde}`, `${stem}an${N.al}`), 'carbaldehyde');
  const bare = !p.length && !d.length && !t.length && !right.ring;
  if (end === N.al && o.length === 1 && bare && n <= N.familiarAldehydes.length) add(N.familiarAldehydes[n - 1], 'familiar');
  if (end === N.one && bare && n === 3) add(N.acetone, 'familiar');

  // Another parent: a shorter or less branched chain, or the ring and the chain the other way round.
  const attempt = (/** @type {number[]} */ parent, /** @type {boolean} */ isRing) => {
    try { add(numbered(g, adj, parent, isRing, core).name, parentRule(sk, right, parent, isRing)); } catch (e) { if (!(e instanceof NamingError)) throw e; }
  };
  if (ring.length && !right.ring) attempt(ring, true);
  for (const c of chains) if (c[0] <= c[c.length - 1]) attempt(c, false);
  return [...wrong].map(([name, rule]) => ({ name, rule }));
}

/**
 * Every numbering of a parent but the best, the name it spells and the rule it breaks: a ring numbered across its
 * double bond, the principal group not first, the triple bond before the double one on a tie, the branches before the
 * multiple bonds, the sum of locants, the alphabet ignored on a tie, or simply the other way (2.5.1 to 2.5.10).
 * @param {Graph} g @param {Map<number, number>[]} adj @param {number[]} parent @param {boolean} isRing
 * @param {Set<number>} core @param {Naming} right
 */
function otherNumberings(g, adj, parent, isRing, core, right) {
  const { cited, scored } = numberings(g, adj, parent, isRing, core);
  const best = scored[0];
  const sum = (/** @type {{all: number[]}} */ s) => s.all.reduce((x, y) => x + y, 0);
  const leastSum = scored.filter((s) => s.valid).sort((a, b) => sum(a) - sum(b))[0];
  const others = scored.slice(1).map((s) => {
    const same = firstDifference(s.multiples, best.multiples) === 0;
    return {
      order: s.order,
      name: spell(cited.map((name) => ({ name, locants: s.of(name) })), parent.length, isRing, s.doubles, s.triples, right.word, { ...right.suffix, at: s.principals }),
      rule: !s.valid ? 'ringDoubleBond'
        : firstDifference(s.principals, best.principals) > 0 ? 'principalFirst'
        : same && firstDifference(s.doubles, best.doubles) > 0 ? 'eneFirst'
          : firstDifference(s.multiples, best.multiples) > 0 && firstDifference(s.all, best.all) < 0 ? 'unsaturationFirst'
            : same && firstDifference(s.doubles, best.doubles) === 0 && firstDifference(s.all, best.all) === 0 ? 'alphabeticalNumbering'
              : s === leastSum && sum(s) < sum(best) ? 'sum' : 'numbering',
    };
  });
  return { best, others };
}

/**
 * The rule a parent breaks when it is not the textbook's, in the order nameOf takes it: a ring for a chain or the
 * other way round (2.5.2), fewer principal groups (2.5.8 to 2.5.10), fewer double and triple bonds (2.5.4, 2.5.5),
 * then fewer carbons, or as many with fewer branches (2.5.1). wrongNames tries only the chains the namer can name,
 * which hold the principal groups and the multiple bonds; a student can highlight any (nameAlong).
 * @param {ReturnType<typeof skeleton>} sk @param {Naming} right @param {number[]} parent @param {boolean} isRing
 */
function parentRule(sk, right, parent, isRing) {
  if (isRing !== right.ring) return 'ringChain';
  if (sk.principal(parent, isRing) < sk.principal(right.parent, right.ring)) return 'principalChain';
  if (sk.multiples(parent) < sk.multiples(right.parent)) return 'multiplesChain';
  if (!isRing && parent.length >= right.parent.length && sk.branches(parent) < sk.branches(right.parent)) return 'branches';
  return 'chain';
}

/**
 * What a student's marks lead to (SPEC, Annotations): on the chain they highlighted, its name and the rule it breaks
 * when it is not the parent; on the right parent, numbered from their carbon 1, the name of that numbering and the
 * rule it breaks. Null when the marks lead to the right name (an equivalent chain, a numbering with the same name) or
 * the molecule is out of the textbook. The name is '' when the namer leaves it out (an unsaturated branch), or when a
 * familiar name's group is not at 1 (toluène: its numberings all start there, 2.5.6).
 * @param {Graph} g @param {number[]} order the highlighted atoms one after another, from carbon 1 when fromOne
 * @param {boolean} isRing @param {boolean} fromOne
 * @returns {{on: 'chain' | 'numbering', name: string, rule: string} | null} on: what is wrong, the chain or its numbering
 */
export function nameAlong(g, order, isRing, fromOne) {
  /** @template T @param {() => T} f @param {T} none */
  const or = (f, none) => { try { return f(); } catch (e) { if (e instanceof NamingError) return none; throw e; } };
  const right = or(() => nameOf(g), null);
  if (!right) return null;
  const sk = skeleton(g);
  if (order.some((i) => g.atoms[i].el !== 'C')) return { on: 'chain', name: '', rule: 'chain' };
  const name = or(() => numbered(g, sk.adj, order, isRing, sk.core).name, '');
  if (name !== right.name) return { on: 'chain', name, rule: parentRule(sk, right, order, isRing) };
  if (!fromOne) return null;
  const { best, others } = otherNumberings(g, sk.adj, order, isRing, sk.core, right);
  if (best.order.join() === order.join()) return null;
  const mine = others.find((o) => o.order.join() === order.join());
  return !mine ? { on: 'numbering', name: '', rule: 'retainedFirst' } : mine.name === right.name ? null : { on: 'numbering', name: mine.name, rule: mine.rule };
}

/**
 * Names the molecule on a given parent: its prefixes, then the numbering with the lowest locants,
 * and on equal locants the lowest to the prefix cited first (2.5.1, règle 2).
 * @param {Graph} g @param {Map<number, number>[]} adj @param {number[]} parent @param {boolean} ring @param {Set<number>} core
 * @returns {Naming}
 */
function numbered(g, adj, parent, ring, core, plain = false) {
  const { cited, scored, word, end } = numberings(g, adj, parent, ring, core, plain);
  const best = scored[0];
  const prefixes = cited.map((name) => ({ name, locants: best.of(name) }));
  // -al is always at 1 (2.5.9); a lone -one at 2 on three or four carbons has that place only: its locant « peut
  // être omis » (2.5.10, propanone). Both forms count; the name shown keeps it beside an -ène or -yne (but-3-yn-2-one).
  const only = end === N.one && !ring && best.principals.length === 1 && best.principals[0] === 2 && parent.length <= 4;
  const saturated = !best.doubles.length && !best.triples.length;
  // -nitrile, like -al, is on carbon 1 (12.1.7).
  const suffix = { end, at: best.principals, omit: end === N.al || end === N.nitrile || (only && saturated) };
  const name = spell(prefixes, parent.length, ring, best.doubles, best.triples, word, suffix);
  /** @type {{name: string, remark?: 'retained'}[]} */
  const also = only ? [{ name: spell(prefixes, parent.length, ring, best.doubles, best.triples, word, { ...suffix, omit: !suffix.omit }) }] : [];
  // Also accepted on a benzene ring (2.5.6): o-, m-, p- for two substituents, and for a toluène its
  // systematic name, with a remark since the textbook asks for the familiar one; the same for a bare acétophénone.
  if (word === N.acetophenone && !prefixes.length) also.push({ name: spell([{ name: N.phenyl, locants: [1] }], 2, false, [], [], '', { end: N.one, at: [1] }), remark: 'retained' });
  const locs = prefixes.flatMap((p) => p.locants);
  const relative = /** @type {Record<number, string[]>} */ (N.omp);
  if (word && word !== N.benzene) {
    // Only a familiar name given by a prefix (toluène, anisole) has a systematic one beside it; phénol and benzaldéhyde do not.
    if (N.retained.find((r) => r.word === word)?.prefix) also.push({ name: numbered(g, adj, parent, ring, core, true).name, remark: 'retained' });
    if (locs.length === 1) for (const a of relative[locs[0]] ?? []) also.push({ name: `${a}-${prefixes[0].name}${word}` });
  }
  if (word === N.benzene && locs.length === 2) {
    const two = prefixes.length === 1 ? N.multipliers[2] + (N.italic.some((p) => prefixes[0].name.startsWith(p)) ? '-' : '') + prefixes[0].name : prefixes.map((p) => p.name).join('');
    for (const a of relative[Math.max(...locs)] ?? []) also.push({ name: `${a}-${two}${word}` });
  }
  return { name, parent: best.order, ring, prefixes, doubles: best.doubles, triples: best.triples, suffix, word, also };
}

/**
 * Every numbering of a parent, the best first: the prefixes in citation order, and for each numbering
 * the locants of its double bonds, of all prefixes and of each one. The double bonds take the lowest
 * locants first (2.5.4); in a ring, the two carbons of a double bond must follow each other, so a
 * numbering that crosses one from 1 to the last carbon is not valid. A benzene ring with a single methyl
 * is toluène, its methyl at 1; with none, or several, it is benzène (2.5.6, unless `plain`: always benzène).
 * @param {Graph} g @param {Map<number, number>[]} adj @param {number[]} parent @param {boolean} ring @param {Set<number>} core
 * @param {boolean} [plain]
 */
function numberings(g, adj, parent, ring, core, plain = false) {
  const inParent = new Set(parent);
  // The principal group is the parent's suffix, not a prefix: its OH (2.5.8), SH or NH₂, the =O of its aldehyde or
  // ketone, the ≡N of its nitrile, or on a ring the group hanging from it: a CHO (-carbaldéhyde, 2.5.9), a CN
  // (-carbonitrile, 12.1.7), an acetyl (acétophénone, 2.5.10).
  const { isCO, isCN, ketones, acetyls, kind, ends, pendant } = groups(g, adj);
  const own = ends ?? (kind === 'one' ? ketones : []);
  const hanging = !ring ? [] : ends ?? (kind === 'one' ? acetyls : []);
  // The parent's atoms that carry the principal group; their locants are the suffix's (-ol, -al, -one).
  const principals = parent.filter((p) => (pendant ? [...adj[p].keys()].some(pendant) : own.includes(p) || [...adj[p].keys()].some((q) => hanging.includes(q))));
  const suffix = (/** @type {number} */ p, /** @type {number} */ q) => (pendant ? pendant(q) : hanging.includes(q) || ((isCO(q) || isCN(q)) && own.includes(p)));
  let subs = parent.flatMap((p) => [...adj[p].keys()].filter((q) => !inParent.has(q) && !suffix(p, q)).map((q) => ({ at: p, name: prefix(g, adj, q, inParent, core) })));
  const aromatic = ring && g.bonds.some((b) => b.order === 1.5 && inParent.has(b.a) && inParent.has(b.b));
  if (aromatic && principals.length > 1) throw scope(); // catéchol, phtalaldéhyde…: not in these levels
  // On a benzene ring, the principal group gives its familiar name: benzaldéhyde, acétophénone, phénol (figure 2.21). Otherwise a
  // group alone that gives one takes it; one repeated keeps benzène; two of the same rank leave it undecided (2.5.6).
  const found = aromatic && !plain && !principals.length ? N.retained.map((r) => ({ ...r, subs: subs.filter((s) => s.name === r.prefix) })).filter((r) => r.subs.length) : [];
  const kept = found.length === 1 && found[0].subs.length === 1 ? found[0] : null;
  if (!kept && found.length > 1 && found.every((r) => r.subs.length === 1)) throw new NamingError('undecided');
  const methyls = aromatic && principals.length ? [{ at: principals[0], name: '' }] : kept ? kept.subs : [];
  if (kept) subs = subs.filter((s) => s !== methyls[0]);
  const word = !aromatic ? '' : principals.length ? (kind === 'al' ? N.benzaldehyde : kind === 'one' ? N.acetophenone : N.phenol) : kept ? kept.word : N.benzene;
  const suffixed = aromatic ? [] : principals;
  const end = !suffixed.length ? '' : /** @type {Record<string, string>} */ ({ ol: N.ol, one: N.one, thiol: N.thiol, amine: N.amine,
    al: ring ? N.carbaldehyde : N.al, nitrile: ring ? N.carbonitrile : N.nitrile })[kind];
  const cited = [...new Set(subs.map((s) => s.name))].sort(alphabetical);
  const bonds = (/** @type {number} */ o) => g.bonds.filter((b) => b.order === o && inParent.has(b.a) && inParent.has(b.b));
  const [double, triple] = [bonds(2), bonds(3)];
  const n = parent.length;
  const orders = (ring
    ? parent.flatMap((_, s) => [1, -1].map((dir) => parent.map((__, k) => parent[(((s + dir * k) % n) + n) % n])))
    : [parent, [...parent].reverse()]).filter((o) => methyls.length !== 1 || o[0] === methyls[0].at);
  const scored = orders.map((order) => {
    const locant = (/** @type {number} */ at) => order.indexOf(at) + 1;
    const of = (/** @type {string} */ name) => ascending(subs.filter((s) => s.name === name).map((s) => locant(s.at)));
    const ends = double.map((b) => [locant(b.a), locant(b.b)]);
    const doubles = ascending(ends.map(([x, y]) => Math.min(x, y)));
    const triples = ascending(triple.map((b) => Math.min(locant(b.a), locant(b.b))));
    return {
      order, of, all: ascending(subs.map((s) => locant(s.at))), cited: cited.flatMap(of),
      valid: ends.every(([x, y]) => Math.abs(x - y) === 1),
      doubles, triples, multiples: ascending([...doubles, ...triples]), principals: ascending(suffixed.map(locant)),
    };
  });
  // The principal group first (2.5.8), then double and triple bonds together, the double bonds on a tie (2.5.5), then the prefixes.
  scored.sort((a, b) => Number(b.valid) - Number(a.valid) || firstDifference(a.principals, b.principals) || firstDifference(a.multiples, b.multiples)
    || firstDifference(a.doubles, b.doubles) || firstDifference(a.all, b.all) || firstDifference(a.cited, b.cited));
  return { cited, scored, word, end };
}

/**
 * The prefix for what hangs from the parent at atom root: a halogen, a straight alkyl, one of
 * isopropyl, isobutyl, sec-butyl, tert-butyl (tableau 2.6), or a bare ring (cycloalkyl).
 * Anything else would need parentheses (Enrichissement), which the exercises leave out.
 * @param {Graph} g @param {Map<number, number>[]} adj @param {number} root @param {Set<number>} parent @param {Set<number>} core
 */
function prefix(g, adj, root, parent, core) {
  const el = g.atoms[root].el;
  if (el === 'N') return N.nitro;
  // An OH or a ketone's =O when a higher group takes the suffix (2.5.9, 2.5.10).
  if (el === 'O' && adj[root].size === 1) return [...adj[root].values()][0] === 2 ? N.oxo : N.hydroxy;
  if (el === 'O') {
    // An ether: the oxygen and the group beyond it, méthoxy to butoxy, then pentyloxy…, phényloxy, benzyloxy (tableau 2.8).
    const c = [...adj[root].keys()].find((j) => !parent.has(j));
    if (c === undefined) throw scope();
    const r = prefix(g, adj, c, new Set([...parent, root]), core);
    const short = N.stems.slice(0, 4).findIndex((s) => r === s + N.yl);
    if (short >= 0) return N.stems[short] + N.oxy;
    if (r === N.phenyl || r === N.benzyl || N.stems.slice(4).some((s) => r === s + N.yl)) return r + N.oxy;
    throw scope(); // isopropoxy and the like: not in the textbook's table
  }
  if (el !== 'C') return /** @type {Record<string, string>} */ (N.halo)[el];
  const branch = new Set([root]);
  for (const q = [root]; q.length;) for (const j of adj[/** @type {number} */ (q.pop())].keys()) if (!parent.has(j) && !branch.has(j)) { branch.add(j); q.push(j); }
  if ([...branch].some((i) => g.atoms[i].el !== 'C')) throw scope();
  // A double bond in a branch (vinyl, allyl…) or towards it is left out by the textbook (2.5.4).
  if ([...branch].some((i) => [...adj[i].values()].some((o) => o !== 1 && o !== 1.5))) throw scope();
  const aromatic = g.bonds.some((b) => b.order === 1.5);
  if ([...branch].some((i) => core.has(i))) {
    // A bare ring: cycloalkyl, or phényl for a benzene ring; benzyl is CH₂ and a phényl (tableau 2.6).
    if (core.has(root) && branch.size === core.size) return aromatic ? N.phenyl : N.cyclo + N.stems[core.size - 1] + N.yl;
    if (!core.has(root) && aromatic && branch.size === core.size + 1) return N.benzyl;
    throw scope(); // a ring with its own branches
  }
  const degree = (/** @type {number} */ i) => [...adj[i].keys()].filter((j) => branch.has(j)).length;
  const size = branch.size;
  if (degree(root) <= 1 && [...branch].every((i) => degree(i) <= 2) && size <= N.stems.length) return N.stems[size - 1] + N.yl;
  if (size === 3 && degree(root) === 2) return N.isopropyl;
  if (size === 4 && degree(root) === 3) return N.tertButyl;
  if (size === 4 && degree(root) === 2) return N.secButyl;
  if (size === 4 && degree([...adj[root].keys()].find((j) => branch.has(j)) ?? root) === 3) return N.isobutyl;
  throw scope();
}
