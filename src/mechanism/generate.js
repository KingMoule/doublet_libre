// @ts-check
import * as M from '../model.js';
import { add, angleOf, fromAngle, nextBondAngle, sub, zigzag } from '../geometry.js';
import { builder } from '../templates.js';
import { STYLE, textWidth } from '../render.js';
import { atomsOf, label, named, parts, sameProducts, sameSet } from './check.js';
import { molecule, random, shuffled } from '../naming/generate.js';
import { toGraph } from '../naming/graph.js';
import { ELECTROPHILES, NET, apex, arene, dehydrohalogenation, displacement, elimination, extension, familyOf, fixes, grignard, groupOf, outcome, oxidation, pathOf, substitution, addition as sides } from './reactions.js';
import { alkyne } from './alkynes.js';
import { POOLS } from './pools.js';
import { NamingError, nameOf } from '../naming/namer.js';
import { fr } from '../i18n/fr.js';
import { ELEMENTS as ATOMS } from '../chem.js';

/**
 * Mechanism exercises (SPEC, Exercices de mécanisme) on the alkanes of the textbook's chapter 6, and the alkenes and
 * alkynes of its chapter 7. The reactions whose mechanism is learnt draw it (WAYS: an alkane's radical halogenation;
 * HX, hydration, X₂, radical HBr; the alkynes' HX, Br₂, hydration and acetylide ion); the others are drawn as their
 * global reaction, from the table of reactions.js. The alkanes and alkenes come from the nomenclature generator,
 * already drawn and named, the alkynes from alkynes.js; those the
 * textbook would not decide, and those of more than 8 carbons, are left out. An item is the whole mechanism or
 * reaction with parts taken away, as its style says.
 * @typedef {import('./check.js').Mechanism} Mechanism
 * @typedef {'alkanehalogenation' | 'hx' | 'hydration' | 'halogenation' | 'radical' | 'hydroboration' | 'hydrogenation' | 'dihydroxylation' | 'ozonolysis' | 'cleavage'
 *   | 'alkynehx' | 'alkynehalogenation' | 'alkynehydration' | 'alkynealkylation' | 'alkynecarbonyl' | 'alkynehydrogenation'
 *   | 'alkynelindlar' | 'alkynesodium' | 'alkynehydroboration' | 'alkyneoxidation' | 'sn2' | 'sn1' | 'e2' | 'e1' | 'competition' | 'dehydrohalogenation' | 'grignard'
 *   | 'alcoholsn1' | 'alcoholsn2' | 'alcohole1' | 'alcohole2' | 'alcoholmild' | 'alcoholstrong'
 *   | 'aromatichalogenation' | 'nitration' | 'sulfonation' | 'alkylation' | 'acylation'} Reaction
 * @typedef {'arrows' | 'structures' | 'complete' | 'product' | 'reagents' | 'substrate' | 'pathway'} Style
 * @typedef {{reaction: Reaction, style: Style, alkene: string, reagent: string, x: string, product: string,
 *   cation: 'methyl' | 'primary' | 'secondary' | 'tertiary', substrate: M.Doc, given: M.Doc, answer: Mechanism, steps: number[],
 *   choices?: {reaction: Reaction, text: string, x?: string}[], once?: boolean, heated?: boolean, also?: Mechanism[]}} Item
 *   reagent: as the title writes it (HBr, H₂O (H₂SO₄), 1) O₃ 2) Zn, H₃O⁺); x: the halogen of HX; substrate: the
 *   alkene as the nomenclature drew it; given: the drawing the student starts from; steps: the steps whose arrows are asked; choices: the conditions to
 *   choose from (Réactifs); once: one equivalent of HX or Br₂ on an alkyne, the first addition only; heated: a Voie
 *   item's conditions, Δ; also: other mechanisms the teacher accepts (the sulfonation's HSO₄⁻ as the base)
 */

export const REACTIONS = /** @type {Reaction[]} */ (['alkanehalogenation', 'hx', 'hydration', 'halogenation', 'radical', 'hydroboration', 'hydrogenation', 'dihydroxylation', 'ozonolysis', 'cleavage',
  'alkynehx', 'alkynehalogenation', 'alkynehydration', 'alkynealkylation', 'alkynecarbonyl', 'alkynehydrogenation', 'alkynelindlar', 'alkynesodium', 'alkynehydroboration', 'alkyneoxidation',
  'sn2', 'sn1', 'e2', 'e1', 'competition', 'dehydrohalogenation', 'grignard', 'alcoholsn1', 'alcoholsn2', 'alcohole1', 'alcohole2', 'alcoholmild', 'alcoholstrong',
  'aromatichalogenation', 'nitration', 'sulfonation', 'alkylation', 'acylation']);
const HALIDES = ['Br', 'Cl', 'Br', 'I'];
const HALOGENS = ['Br', 'Cl']; // X₂ (figure 7.22): F₂ too violent, I₂ does not add

/**
 * What drawing an item takes: the substrate as the nomenclature drew it (d) and in zigzag (bent, for an alkyne's
 * products), what the reaction does to it (a), the halogen (x), the product alone (short: the Produit and Voie styles),
 * whether that product is asked for its choice (choice: the Produit style; a Voie item's choice is the path), one
 * equivalent (once), what an acetylide ion attacks (prey), the conditions of a global reaction, and the reaction.
 * @typedef {{d: M.Doc, bent: M.Doc, a: Addition, x: string, short: boolean, choice: boolean, once: boolean, prey: Prey | null,
 *   conditions: string[], reaction: Reaction}} Draft
 * @typedef {{x?: (k: number) => string, once?: boolean, prey?: 'halide' | 'carbonyl', skip?: (d: M.Doc, a: Addition) => boolean,
 *   draw?: (draft: Draft) => Mechanism | null, reagent?: (draft: Draft) => string, progressive?: Style[], conditions?: (x: string) => string[],
 *   styles?: Style[], also?: (draft: Draft) => Mechanism | null}} Way
 *   x: the halogen of item k (a nucleophile, a base, an electrophile for a halide); once: one equivalent every other
 *   item; prey: what an acetylide ion attacks; skip: the substrates the reaction leaves out; draw: its mechanism (a
 *   global reaction has none: drawPlain); reagent: as a title writes it (a global reaction's conditions otherwise);
 *   progressive: its own Progressif, when its other styles already show what it teaches; conditions: a global
 *   reaction's over and under its arrow when they hang on x (a Grignard reagent's electrophile); styles: those of a
 *   mechanism that leaves one out (Produit, with nothing to choose); also: another mechanism the teacher accepts
 */
const halide = (/** @type {number} */ k) => HALIDES[k % HALIDES.length], halogen = (/** @type {number} */ k) => HALOGENS[k % 2], bromine = () => 'Br';
/**
 * A carbon next to a quaternary one (neopentyl, 2,2-diméthylbutan-1-ol): an SN2 there is almost none, too crowded
 * (the teacher, 2026-12-01). @param {M.Doc} d @param {Addition} a
 */
const neopentyl = (d, a) => {
  const carbons = (/** @type {string} */ id) => M.neighbors(d, id).filter((n) => M.findAtom(d, n)?.element === 'C');
  return carbons(a.c.id).some((n) => carbons(n).length === 4);
};
/** An acetylide ion needs an H on the triple bond (its chain grows to ten carbons at most: series, prey). @param {M.Doc} d @param {Addition} a */
const acetylide = (d, a) => M.hydrogenCount(d, a.h) === 0;
/** « 1) NaNH₂, NH₃(l) 2) bromoéthane », « … 2) éthanal 3) H₃O⁺ ». @param {Draft} draft */
const grown = ({ prey }) => { const A = fr.mechanism.acetylide, p = /** @type {Prey} */ (prey); return `${A.base} ${A.then(p.name, p.by === 'carbonyl')}`; };

const AR = fr.mechanism.aromatic;

// The Progressif of a reaction whose mechanism shows the H that leaves: the major product is chosen in the Produit
// style alone, four items in ten.
const CHOOSING = /** @type {Style[]} */ (['arrows', 'arrows', 'structures', 'structures', 'complete', 'complete', 'product', 'product', 'product', 'product']);

/** What each reaction adds to a series, by reaction; the others are global reactions that take every substrate. */
const WAYS = /** @type {Partial<Record<Reaction, Way>>} */ ({
  // Cl₂ and Br₂ take turns, hν ou Δ written with them (figures 6.14, 6.15).
  alkanehalogenation: { x: halogen, draw: drawSubstitution, reagent: ({ x }) => `${x}₂ (${fr.mechanism.radical.energy})`, conditions: (x) => [`${x}₂`, fr.mechanism.radical.energy], progressive: CHOOSING },
  hx: { x: halide, draw: drawHX, reagent: ({ x }) => `H${x}` },
  // An oxonium needs room for its two H.
  hydration: { skip: (d, a) => !a.hs, draw: drawHydration, reagent: () => fr.mechanism.water },
  // X⁻ opens the bridge on the more substituted carbon: two carbons with as many H, but different, would leave it
  // to chance (as hydroboration's tie says).
  halogenation: { x: halogen, skip: (d) => !sides(d, 'hydroboration'), draw: drawHalogen, reagent: ({ x }) => `${x}₂` },
  radical: { x: bromine, draw: drawRadical, reagent: () => fr.mechanism.radical.reagent },
  // HX and Br₂ on an alkyne, one equivalent every other item, as the textbook writes them (exercise 7.33).
  alkynehx: { x: halogen, once: true, draw: drawAlkyneHX, reagent: ({ x, once }) => fr.mechanism.equivalents(`H${x}`, once) },
  alkynehalogenation: { x: bromine, once: true, skip: (d) => !sides(d, 'alkynehx'), draw: drawAlkyneBr2, reagent: ({ x, once }) => fr.mechanism.equivalents(`${x}₂`, once) },
  alkynehydration: { draw: drawAlkyneHydration, reagent: () => fr.mechanism.waterMercury },
  alkynealkylation: { x: halide, prey: 'halide', skip: acetylide, draw: drawAcetylide, reagent: grown },
  alkynecarbonyl: { prey: 'carbonyl', skip: acetylide, draw: drawAcetylide, reagent: grown },
  // The nucleophile takes turns (tables 9.2 and 9.9), its solvent written with it; an SN1's is the solvent itself
  // (solvolysis, figure 9.11). Each reaction keeps its own carbons (reactions.js displacement).
  // Their conditions, written with what they take, are what a Réactifs item offers among its decoys (choose).
  // CN⁻, HS⁻ (table 9.2) and NH₃ in excess (table 12.7, no solvent written) too. An SN2 leaves out a carbon next to a
  // quaternary one, too crowded (neopentyl).
  sn2: { skip: neopentyl, x: (k) => ['OH', 'OCH3', 'I', 'OCH2CH3', 'CN', 'SH', 'NH3'][k % 7], draw: drawSN2, reagent: ({ x }) => { const [reagent, solvent] = fr.mechanism.halide.sn2[x]; return solvent ? `${reagent} (${solvent})` : reagent; }, conditions: (x) => fr.mechanism.halide.sn2[x] },
  sn1: { x: (k) => ['OH', 'OCH3', 'OH', 'OCH2CH3'][k % 4], draw: drawSN1, conditions: (x) => [fr.mechanism.halide.sn1[x]] },
  // A strong base that is not crowded (Zaïtsev; Hofmann is told in the solution), heated; an E1's solvent, heated.
  e2: { x: (k) => ['OH', 'OCH2CH3'][k % 2], draw: drawE2, reagent: ({ x }) => { const [reagent, over] = fr.mechanism.halide.e2[x]; return `${reagent} (${over})`; }, conditions: (x) => fr.mechanism.halide.e2[x], progressive: CHOOSING },
  // The electrophile takes turns (table 9.12), written in the conditions.
  grignard: { x: (k) => ELECTROPHILES[k % ELECTROPHILES.length], conditions: (x) => fr.mechanism.grignard.conditions(x) },
  // An alcohol (chapter 10): HCl, HBr or HI take turns (figure 10.8, exercises 10.6 to 10.8). Its conditions make
  // decoys of the oxidations' Réactifs style, as the halides' do of theirs.
  alcoholsn1: { x: (k) => ['Cl', 'Br', 'I'][k % 3], draw: drawAlcoholSN1, conditions: (x) => [`H${x}`, ''] },
  // HBr or HI; HCl with ZnCl₂, heated, without which Cl⁻ is too weak a nucleophile on a primary (figure 10.9; the
  // teacher's table, Compétition SN/E des Alcools, writes the heat).
  alcoholsn2: { skip: neopentyl, x: (k) => ['Br', 'I', 'Cl'][k % 3], draw: drawAlcoholSN2, reagent: ({ x }) => (x === 'Cl' ? `HCl, ${fr.mechanism.alcohol.zinc} (${fr.mechanism.heat})` : `H${x}`),
    conditions: (x) => (x === 'Cl' ? [`HCl, ${fr.mechanism.alcohol.zinc}`, fr.mechanism.heat] : [`H${x}`, '']) },
  // The dehydration (10.3.4), concentrated H₂SO₄ heated, as the teacher's table has it (Compétition SN/E des
  // Alcools): on a 2° or 3°, through a carbocation (E1), the major alkene chosen in the Produit style; on a 1°, in one
  // step (E2), which has no Produit: one alkene, without E or Z. Their conditions alike, a Réactifs item offers them once.
  alcohole1: { draw: drawAlcoholE1, reagent: () => `${fr.mechanism.alcohol.concentrated} (${fr.mechanism.heat})`, conditions: () => [fr.mechanism.alcohol.concentrated, fr.mechanism.heat], progressive: CHOOSING },
  alcohole2: { draw: drawAlcoholE2, reagent: () => `${fr.mechanism.alcohol.concentrated} (${fr.mechanism.heat})`, conditions: () => [fr.mechanism.alcohol.concentrated, fr.mechanism.heat],
    styles: ['progressive', 'arrows', 'structures', 'complete'],
    progressive: ['arrows', 'arrows', 'arrows', 'structures', 'structures', 'structures', 'complete', 'complete', 'complete', 'complete'] },
  e1: { x: (k) => ['OH', 'OCH3'][k % 2], draw: drawE1, reagent: ({ x }) => `${fr.mechanism.halide.sn1[x]} (${fr.mechanism.heat})`, conditions: (x) => [fr.mechanism.halide.sn1[x], fr.mechanism.heat], progressive: CHOOSING },
  // Figure 7.28 cuts alkenes with an R (not éthène); figure 7.38 oxidizes R–C≡C–R only, no H on the triple bond.
  cleavage: { skip: (d, a) => M.hydrogenCount(d, a.c) === 2 },
  alkyneoxidation: { skip: (d, a) => M.hydrogenCount(d, a.h) > 0 },
  // Benzene's substitutions (chapter 8): the variants the teacher chose (x: reactions.js groupOf), the conditions as the
  // exam scheme writes them; an acyl chloride is drawn over the arrow. The sulfonation's base: H₂O, or HSO₄⁻ (also).
  aromatichalogenation: { x: (k) => ['BrFe', 'ClFe', 'ClAl'][k % 3], draw: drawAromatic, reagent: ({ x }) => AR.halogen[x], conditions: (x) => [AR.halogen[x], ''] },
  nitration: { draw: drawAromatic, reagent: () => AR.nitration, conditions: () => [AR.nitration, ''] },
  sulfonation: { draw: drawAromatic, reagent: () => AR.sulfonation, conditions: () => [AR.sulfonation, ''], also: (draft) => drawAromatic(draft, true) },
  alkylation: { x: (k) => ['Me', 'Et', 'iPr', 'tBu'][k % 4], draw: drawAromatic, reagent: ({ x }) => `${AR.alkyl[x]} + ${AR.aluminium}`, conditions: (x) => [`${AR.alkyl[x]} + ${AR.aluminium}`, ''] },
  acylation: { x: (k) => ['Me', 'Et'][k % 2], draw: drawAromatic, reagent: ({ x }) => `${AR.acyl[x]} + ${AR.aluminium}`, conditions: () => ['', `+ ${AR.aluminium}`] },
});
/**
 * The ways to run a reaction, each with what it takes (x) and its conditions over and under the arrow: one per
 * halogen, nucleophile, oxidant or electrophile of its turns (24 items: longer than any turn); none for a reaction
 * without written conditions (the Voie). What a synthesis takes its steps from (synthesis/steps.js).
 * @param {Reaction} reaction @returns {{x: string, over: string[]}[]}
 */
export function waysOf(reaction) {
  const way = WAYS[reaction] ?? {}, { conditions } = way;
  if (conditions) return [...new Set(Array.from({ length: 24 }, (_, k) => way.x?.(k) ?? ''))].map((x) => ({ x, over: conditions(x) }));
  return (/** @type {Record<string, string[][]>} */ (fr.mechanism.conditions)[reaction] ?? []).map((over) => ({ x: '', over }));
}
export const STYLES = ['progressive', 'arrows', 'structures', 'complete', 'product', 'reagents', 'substrate'];
/**
 * The styles of a reaction: those of a mechanism, or the product, the conditions and the substrate of a global
 * reaction; the conditions only when its family has four reactions at least to choose among.
 * @param {string} reaction
 */
export const stylesOf = (reaction) => (reaction === 'competition' ? ['pathway'] : WAYS[/** @type {Reaction} */ (reaction)]?.styles ?? (WAYS[/** @type {Reaction} */ (reaction)]?.draw ? STYLES.slice(0, 5)
  // A halide's global reaction has no Substrat: several halides give its product (a geminal and a vicinal; Cl, Br or I).
  : familyOf(reaction) === 'halide' ? ['progressive', 'product', 'reagents']
  : REACTIONS.filter((r) => familyOf(r) === familyOf(reaction)).length >= 4 ? ['progressive', 'product', 'reagents', 'substrate'] : ['progressive', 'product', 'substrate']));
/**
 * What a mixed series asks of a reaction (SPEC, Séries mélangées): a mechanism learned, Flèches, Structures or Complet;
 * a global reaction, its own among Produit, Réactifs and Substrat; the competition, its Voie.
 * @param {string} reaction @returns {Style[]}
 */
export const mixStyles = (reaction) => {
  const own = /** @type {Style[]} */ (stylesOf(reaction));
  return own.includes('pathway') ? ['pathway'] : own.filter((s) => (own.includes('arrows') ? ['arrows', 'structures', 'complete'] : ['product', 'reagents', 'substrate']).includes(s));
};
/** The mixed series: each family of several reactions (not the alkanes), the reactions whose mechanism is learned, all. */
export const MIXES = [.../** @type {string[]} */ ([...new Set(REACTIONS.map((r) => familyOf(r)))].filter((f) => REACTIONS.filter((r) => familyOf(r) === f).length > 1)), 'mech', 'all'];
/** A level is a reaction and one of its styles: hx-progressive, hydration-arrows, ozonolysis-substrate…; or a mix: mix-alkene, mix-mech, mix-all. */
export const LEVELS = [...REACTIONS.flatMap((r) => stylesOf(r).map((s) => `${r}-${s}`)), ...MIXES.map((m) => `mix-${m}`)];
/**
 * How many questions a series of the level may have (SPEC, Dix ou vingt-cinq questions): 10 or 25, but for two that
 * cannot ask 25 different ones. The aromatics' mix: all from benzene, nitration and sulfonation ask 3 questions each,
 * 21 at most. The alcohols' E1 in Produit: one reagent, and 19 alcohols at most whose E1 leaves a choice.
 * @param {string} level
 */
export const countsOf = (level) => (['mix-aromatic', 'alcohole1-product'].includes(level) ? [10] : [10, 25]);
const PROGRESSIVE = /** @type {Style[]} */ (['arrows', 'arrows', 'arrows', 'structures', 'structures', 'structures', 'complete', 'complete', 'product', 'product']);
const PLAIN_PROGRESSIVE = /** @type {Style[]} */ ([...Array(4).fill('product'), ...Array(3).fill('reagents'), ...Array(3).fill('substrate')]);
// The lone pairs of a neutral atom of a product, as a mechanism draws them; a carbanion's C⁻ has one.
const PAIRS = /** @type {Record<string, number>} */ ({ C: 0, N: 1, O: 2, S: 2, F: 3, Cl: 3, Br: 3, I: 3 });
const L = 40;
const GAP = 30; // between a molecule and a + or a reaction arrow
const ARROW = 70;

/** One more bond out of a point, in the free direction among the given ones. @param {{x: number, y: number}} p @param {{x: number, y: number}[]} others */
const beyond = (p, others) => add(p, fromAngle(nextBondAngle(others.map((o) => angleOf(sub(o, p)))), L));

/**
 * What an electrophile does to an alkene (reactions.js), or null when the textbook would not decide, with where
 * the group goes on the carbon that becomes C⁺ (x) or on the other (xh, for a radical), for an oxonium where its
 * two H go (hs, null without room), and where the bridge of a bromonium ion goes (top). Also left out: a group on
 * top of another atom. An alkane has no π bond: the carbon whose H leaves toward the major product (reactions.js
 * substitution) stands for both carbons, its radical's class for the cation's, and x is where that H, then X, goes.
 * @param {M.Doc} d @param {Reaction} reaction @param {string} x the halogen of the item
 */
function addition(d, reaction, x) {
  const net = NET[reaction];
  const s = familyOf(reaction) === 'alkane' ? substitution(d, x) : null;
  // A halide: X that leaves (h), its carbon (c) and what that carbon is (reactions.js displacement, elimination); an
  // alcohol's OH the same, and the O it oxidizes.
  const h = 'displace' in net ? displacement(d, net.displace, x, net.family === 'alcohol') : 'eliminate' in net ? elimination(d, net.eliminate, net.family === 'alcohol')?.[0] ?? null
    : 'oxidize' in net ? oxidation(d, net.oxidize === 'strong') : null;
  const u = 'unsaturate' in net ? dehydrohalogenation(d) : 'grignard' in net ? grignard(d, x) : null;
  // Their pi is never read, nor a halide's x, xh and top.
  /** @param {M.Atom} p @param {M.Atom} q @param {string} cation */
  const cast = (p, q, cation) => /** @type {NonNullable<ReturnType<typeof sides>>} */ (/** @type {unknown} */ ({ h: p, c: q, cation }));
  // Benzene: its first carbon, whose benzenium ion is a secondary carbocation (figure 8.11); drawAromatic draws the rest.
  const a = s ? cast(s[0].c, s[0].c, s[0].cation) : h ? cast(h.x, h.c, h.cation) : u ? cast(u.x, u.c, 'primary')
    : 'sear' in net ? cast(d.atoms[0], d.atoms[0], 'secondary') : sides(d, reaction);
  if (!a) return null;
  const free = (/** @type {{x: number, y: number}} */ pt) => d.atoms.every((t) => Math.hypot(t.x - pt.x, t.y - pt.y) >= 0.75 * L);
  const out = (/** @type {M.Atom} */ t) => beyond(t, M.neighbors(d, t.id).map((n) => /** @type {M.Atom} */ (M.findAtom(d, n))));
  const at = out(a.c), xh = out(a.h), top = apex(d, a.h, a.c);
  // A global reaction checks its own products (drawPlain).
  // HX, hydration and an alkane's halogenation draw their group at x; the others check their products (crowded).
  if (['hx', 'hydration', 'alkanehalogenation'].includes(reaction) && !free(at)) return null;
  if ((reaction === 'halogenation' && !free(top)) || (reaction === 'radical' && !free(xh))) return null;
  const h1 = beyond(at, [a.c]), h2 = beyond(at, [a.c, h1]);
  return { ...a, x: at, xh, top, hs: free(h1) && free(h2) ? [h1, h2] : null };
}

/** Whether two atoms of a molecule stand on top of each other (closer than 3/4 of a bond). @param {M.Doc} out */
function crowded(out) {
  const of = new Map(parts(out, out.atoms.map((t) => t.id)).flatMap((m, k) => m.ids.map((id) => [id, k])));
  return out.atoms.some((p, i) => out.atoms.slice(i + 1).some((q) => of.get(p.id) === of.get(q.id) && Math.hypot(p.x - q.x, p.y - q.y) < 0.75 * L));
}
/** @typedef {NonNullable<ReturnType<typeof addition>>} Addition */

/**
 * Draws a mechanism left to right: copies of the alkene, the small species beside them, reaction arrows between.
 * @param {M.Doc} d the alkene @param {Addition} a
 */
function pen(d, a) {
  const b = builder();
  const ys = d.atoms.map((t) => t.y), xs = d.atoms.map((t) => t.x);
  const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
  // The double bond faces the reagents on its right, as in the textbook: an alkene whose C=C is on its left is
  // drawn mirrored, the same molecule, so that no arrow goes around it.
  const mirror = (a.h.x + a.c.x) / 2 < (Math.min(...xs) + Math.max(...xs)) / 2 ? -1 : 1;
  /** @param {{x: number, y: number}} p */
  const turn = (p) => ({ x: mirror * p.x, y: p.y });
  let left = 0;
  /** @type {M.ReactionArrow['kind'][]} */
  const kinds = [];
  /** @param {number} x @param {number} [y] */
  const put = (x, y = 0) => /** @type {[number, number]} */ ([M.r2(x), M.r2(y)]);
  return {
    b,
    /**
     * The alkene at the current place: as it is, as the carbocation, single-bonded with a group on that carbon
     * (X; the OH of an alcohol; the O⁺ of an oxonium with its two H drawn), bridged by X⁺ (a bromonium ion), or with
     * X on the carbon with more H (onH) and on the other the + of a carbocation (X₂, figure 7.23) or the single
     * electron of a radical (figure 7.12).
     * @param {{cation?: boolean, group?: {el: string, charge: number, pairs: number, hs?: boolean}, bridge?: string, onH?: string, radical?: boolean}} [o]
     */
    alkene({ cation = false, group, bridge, onH, radical = false } = {}) {
      const at = turn(a.x), hs = group?.hs && a.hs ? a.hs.map(turn) : [], top = turn(a.top), xh = turn(a.xh);
      const pts = [...d.atoms.map(turn), ...(group ? [at, ...hs] : []), ...(bridge ? [top] : []), ...(onH ? [xh] : [])];
      const shift = left - Math.min(...pts.map((p) => p.x));
      /** @param {{x: number, y: number}} p */
      const place = (p) => put(p.x + shift, p.y - midY);
      const ids = new Map(d.atoms.map((t) => [t.id, b.atom(t.element, ...place(turn(t)), cation && t.id === a.c.id ? 1 : 0, 0, radical && t.id === a.c.id ? 1 : 0)]));
      const bonds = new Map(d.bonds.map((bd) => [bd.id, b.bond(/** @type {{id: string}} */ (ids.get(bd.a)), /** @type {{id: string}} */ (ids.get(bd.b)), cation || group || bridge || onH ? 1 : bd.order)]));
      const atom = (/** @type {string} */ id) => /** @type {{id: string}} */ (ids.get(id));
      const held = onH ? b.atom(onH, ...place(xh), 0, 3) : null;
      if (held) b.bond(atom(a.h.id), held);
      /** @type {{g: {id: string}, bond: string, hs: {h: {id: string}, bond: string, x: number}[]} | null} */
      let on = null;
      if (group) {
        const g = b.atom(group.el, ...place(at), group.charge, group.pairs);
        on = { g, bond: b.bond(atom(a.c.id), g), hs: hs.map((p) => { const h = b.atom('H', ...place(p)); return { h, bond: b.bond(h, g), x: p.x + shift }; }) };
      }
      // The bridge: X⁺ with two lone pairs; the bond to the more substituted carbon is the one that opens.
      /** @type {{g: {id: string}, opens: string} | null} */
      let ring = null;
      if (bridge) {
        const g = b.atom(bridge, ...place(top), 1, 2);
        b.bond(atom(a.h.id), g);
        ring = { g, opens: b.bond(atom(a.c.id), g) };
      }
      left = Math.max(...pts.map((p) => p.x)) + shift;
      /** The single electron of the radical's carbon. */
      const single = () => /** @type {{rad: string[]}} */ (ids.get(a.c.id)).rad[0];
      return { atom: (/** @type {string} */ id) => atom(id).id, bonds, on, ring, single, held };
    },
    plus() { left += GAP; b.plus(left); left += GAP; },
    /** H–X with its three lone pairs. @param {string} x */
    hx(x) { const h = b.atom('H', ...put(left)); const hal = b.atom(x, ...put(left + L), 0, 3); left += L; return { h, x: hal, bond: b.bond(h, hal) }; },
    /** X⁻ with its four lone pairs. @param {string} x */
    halide(x) { return b.atom(x, ...put(left), -1, 4); },
    /** X–X, each X with its three lone pairs; the nearer faces the alkene. @param {string} x */
    x2(x) { const near = b.atom(x, ...put(left), 0, 3); const far = b.atom(x, ...put(left + L), 0, 3); left += L; return { near, far, bond: b.bond(near, far) }; },
    // The species of a radical chain (figure 7.12), R any group, each O with its two lone pairs.
    /** R–O–O–R, a peroxide. */
    ror() {
      const [r1, o1, o2, r2] = ['R', 'O', 'O', 'R'].map((el, k) => b.atom(el, ...put(left + k * L), 0, el === 'O' ? 2 : 0));
      b.bond(r1, o1); b.bond(o2, r2); left += 3 * L;
      return { o1, o2, bond: b.bond(o1, o2) };
    },
    /** R–O•. */
    ro() { const r = b.atom('R', ...put(left)); const o = b.atom('O', ...put(left + L), 0, 2, 1); b.bond(r, o); left += L; return o; },
    /** R–O–H, its H drawn: the one it took. */
    roh() { const r = b.atom('R', ...put(left)); const o = b.atom('O', ...put(left + L), 0, 2); b.bond(r, o); b.bond(o, b.atom('H', ...put(left + 2 * L))); left += 2 * L; },
    /** X• with its three lone pairs. @param {string} x */
    single(x) { return b.atom(x, ...put(left), 0, 3, 1); },
    /** A coefficient before the next species (2 R–O•). @param {number} n */
    coefficient(n) { b.text(left, 0, String(n)); left += 25; },
    /** H₃O⁺ as the textbook draws it, H–O⁺(H)–H with a lone pair; the H on the left faces the alkene. */
    hydronium() {
      const h = b.atom('H', ...put(left));
      const o = b.atom('O', ...put(left + L), 1, 1);
      for (const [x, y] of [[left + 2 * L, 0], [left + L, L]]) b.bond(b.atom('H', ...put(x, y)), o);
      left += 2 * L;
      return { h, o, bond: b.bond(h, o) };
    },
    /** H₂O, its H implicit, with its two lone pairs; its label H₂O reaches left of the O, so it stands a little further. */
    water() { left += 12; return b.atom('O', ...put(left), 0, 2); },
    /** NH₂⁻ (of NaNH₂, Na⁺ not drawn) or NH₃, their H implicit; their label reaches right of the N. @param {-1 | 0} charge */
    nitrogen(charge) { const n = b.atom('N', ...put(left), charge, 1 - charge); left += 16; return n; },
    /**
     * Any molecule of a drawing (the ids of its atoms) at the current place, turned as the alkene is: a product
     * drawn where reactions.js put it, with the lone pairs of its O and X as a mechanism draws them (pairs). A lone
     * O or S is H₂O or HS⁻, whose label reaches left; a lone N is NH₃ or NH₄⁺, whose label reaches right (as
     * nitrogen()). Returns the new atoms and bonds by their ids in src.
     * @param {M.Doc} src @param {string[]} [ids] all its atoms by default @param {boolean} [pairs]
     */
    molecule(src, ids = src.atoms.map((t) => t.id), pairs = false) {
      const atoms = ids.map((id) => /** @type {M.Atom} */ (M.findAtom(src, id)));
      const alone = atoms.length === 1 ? atoms[0].element : '';
      if (alone === 'O' || alone === 'S') left += 12;
      const pts = atoms.map(turn);
      const shift = left - Math.min(...pts.map((p) => p.x));
      // Lone pairs: a neutral atom's, one fewer for a + (X⁺ of a bridge), one more for a − (C⁻, O⁻).
      // What its valence electrons leave once its bonds, its H and its charge are counted, in pairs: O 2, O⁺ 1, O⁻ 3,
      // X 3, X⁻ 4, N 1, C⁻ 1, C⁺ 0, the S of H₂SO₄ 0 (six bonds, GR-8.2).
      const lone = (/** @type {M.Atom} */ t) => {
        if (!pairs || PAIRS[t.element] === undefined) return 0;
        const bonds = src.bonds.filter((b) => b.a === t.id || b.b === t.id).reduce((sum, b) => sum + b.order, 0);
        return Math.max(0, Math.floor((ATOMS[t.element].electrons - t.charge - bonds - M.hydrogenCount(src, t)) / 2));
      };
      const made = new Map(atoms.map((t, i) => [t.id, b.atom(t.element, ...put(pts[i].x + shift, pts[i].y - midY), t.charge, lone(t))]));
      /** @type {Map<string, string>} */
      const bonds = new Map();
      for (const bd of src.bonds) { const p = made.get(bd.a), q = made.get(bd.b); if (p && q) bonds.set(bd.id, b.bond(p, q, bd.order, bd.stereo)); }
      left = Math.max(...pts.map((p) => p.x)) + shift + (alone === 'N' ? 16 : 0);
      return { atom: (/** @type {string} */ id) => /** @type {{id: string, lp: string[]}} */ (made.get(id)), bond: (/** @type {string} */ id) => /** @type {string} */ (bonds.get(id)) };
    },
    /**
     * A reaction arrow, long enough for what is written over and under it, and for a partner drawn over it, centred
     * (oxirane, an ester: SPEC, Réactifs de Grignard), 45 up, within the arrow's length: no state takes it (M.regions).
     * @param {string} [above] @param {M.ReactionArrow['kind']} [kind] @param {string} [below] @param {M.Doc} [partner]
     */
    step(above = '', kind = 'forward', below = '', partner = undefined) {
      const xs = partner?.atoms.map((t) => t.x) ?? [0], ys = partner?.atoms.map((t) => t.y) ?? [0];
      const long = Math.max(ARROW, Math.max(...xs) - Math.min(...xs) + 2 * 24, ...[above, below].map((t) => textWidth(t, STYLE.small) + 16));
      left += GAP; b.step(left, left + long, above, below); kinds.push(kind);
      if (partner) {
        const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
        const ids = new Map(partner.atoms.map((t) => [t.id, b.atom(t.element, ...put(left + long / 2 + t.x - cx, t.y - cy - 45))]));
        for (const bd of partner.bonds) b.bond(/** @type {{id: string}} */ (ids.get(bd.a)), /** @type {{id: string}} */ (ids.get(bd.b)), bd.order);
      }
      left += long + GAP;
    },
    turn,
    done() { const doc = b.done(); doc.reactionArrows.forEach((r, i) => { r.kind = kinds[i]; }); return doc; },
  };
}

/**
 * HX: alkene + H–X, → carbocation + X⁻, → haloalkane, with its three curved arrows (π to the H, forming the
 * C–H bond on the carbon with more H; H–X to X; X⁻ to C⁺) and « Étape lente », « Étape rapide » over the
 * reaction arrows (figure 7.6). Short: the reactants → the product.
 * @param {Draft} draft @returns {Mechanism}
 */
function drawHX({ d, a, x, short }) {
  const p = pen(d, a);
  const alkene = p.alkene();
  p.plus();
  const hx = p.hx(x);
  p.step(short ? '' : fr.mechanism.slow);
  if (!short) {
    const cation = p.alkene({ cation: true });
    p.plus();
    const ion = p.halide(x);
    p.step(fr.mechanism.fast);
    p.b.arrow({ bond: /** @type {string} */ (alkene.bonds.get(a.pi.id)) }, { atom: hx.h.id });
    p.b.arrow({ bond: hx.bond }, { atom: hx.x.id });
    p.b.arrow({ mark: ion.lp[3] }, { atom: cation.atom(a.c.id) });
  }
  p.alkene({ group: { el: x, charge: 0, pairs: 3 } });
  const doc = p.done();
  // H–X polarised, δ+ on the H that the π bond attacks; below, as in the textbook (figure 7.6), clear of the
  // arrow curling above from H–X to X. The check does not ask for them.
  M.addMark(doc, hx.h.id, 'partial', { value: 'δ+', angle: 225 });
  M.addMark(doc, hx.x.id, 'partial', { value: 'δ−', angle: 315 });
  return mechanism(doc, ['pi', 'leaving', 'attack'], short ? null : [alkene.atom(a.h.id), hx.h.id]);
}

/**
 * Acid hydration as the textbook draws it (figure 7.14): alkene + H₃O⁺, → carbocation + H₂O, → oxonium + H₂O
 * (the solvent, a base), ⇌ alcohol + H₃O⁺; five curved arrows (π to an H of H₃O⁺ and H–O to O; H₂O to C⁺;
 * the base to an H of the oxonium and O–H to O⁺). Short: alkene + H₂O, H₂SO₄ over the arrow, → alcohol (figure 7.13).
 * @param {Draft} draft @returns {Mechanism}
 */
function drawHydration({ d, a, short }) {
  const p = pen(d, a);
  const alkene = p.alkene();
  p.plus();
  if (short) {
    p.water();
    p.step(fr.mechanism.acid);
  } else {
    const acid = p.hydronium();
    p.step();
    const cation = p.alkene({ cation: true });
    p.plus();
    const water = p.water();
    p.step();
    const oxonium = p.alkene({ group: { el: 'O', charge: 1, pairs: 1, hs: true } });
    p.plus();
    const base = p.water();
    p.step('', 'equilibrium');
    // The H the base takes: the one facing it.
    const [far] = [...(oxonium.on?.hs ?? [])].sort((u, v) => v.x - u.x);
    p.b.arrow({ bond: /** @type {string} */ (alkene.bonds.get(a.pi.id)) }, { atom: acid.h.id });
    p.b.arrow({ bond: acid.bond }, { atom: acid.o.id });
    p.b.arrow({ mark: water.lp[0] }, { atom: cation.atom(a.c.id) });
    p.b.arrow({ mark: base.lp[0] }, { atom: far.h.id });
    p.b.arrow({ bond: far.bond }, { atom: /** @type {{id: string}} */ (oxonium.on?.g).id });
    p.alkene({ group: { el: 'O', charge: 0, pairs: 2 } });
    p.plus();
    p.hydronium();
    return mechanism(p.done(), ['pi', 'leaving', 'attack', 'base', 'leaving'], [alkene.atom(a.h.id), acid.h.id]);
  }
  p.alkene({ group: { el: 'O', charge: 0, pairs: 2 } });
  return mechanism(p.done(), [], null);
}

/**
 * X₂ as the textbook draws it (figures 7.23 and 7.24), in three steps: alkene + X–X, polarised by induction (δ+ on
 * the nearer X), → the carbocation, X on the carbon with more H, + X⁻ (π to the nearer X; X–X to the farther);
 * → the bromonium (or chloronium) ion + X⁻ (a lone pair of that X closing the bridge on C⁺); → vicinal dihalide
 * (X⁻ opening it on the more substituted carbon; that C–X⁺ bond to X⁺). Short: the reactants, CH₂Cl₂ over the
 * arrow (figure 7.25), the product. Null when the product would stand on itself.
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawHalogen({ d, a, x, short }) {
  const out = /** @type {M.Doc} */ (outcome(d, 'halogenation', x));
  if (crowded(out)) return null;
  const p = pen(d, a);
  const alkene = p.alkene();
  p.plus();
  const x2 = p.x2(x);
  p.step(short ? fr.mechanism.conditions.halogenation[0][1] : '');
  if (!short) {
    // The carbocation, X on the carbon with more H (in brackets in figure 7.23), then the bridge it closes.
    const cation = p.alkene({ cation: true, onH: x });
    p.plus();
    p.halide(x);
    p.step();
    const ion = p.alkene({ bridge: x });
    p.plus();
    const halide = p.halide(x);
    p.step();
    const ring = /** @type {{g: {id: string}, opens: string}} */ (ion.ring);
    const held = /** @type {{id: string, lp: string[]}} */ (cation.held);
    p.b.arrow({ bond: /** @type {string} */ (alkene.bonds.get(a.pi.id)) }, { atom: x2.near.id });
    p.b.arrow({ bond: x2.bond }, { atom: x2.far.id });
    p.b.arrow({ mark: held.lp[0] }, { atom: cation.atom(a.c.id) });
    p.b.arrow({ mark: halide.lp[0] }, { atom: ion.atom(a.c.id) });
    p.b.arrow({ bond: ring.opens }, { atom: ring.g.id });
  }
  const all = out.atoms.map((t) => t.id);
  const stereo = fixed(d, 'halogenation', all, p.molecule(out, all, true));
  const doc = p.done();
  // The dipole induced in X–X (figure 7.23), below as for H–X; drawn, not asked.
  M.addMark(doc, x2.near.id, 'partial', { value: 'δ+', angle: 225 });
  M.addMark(doc, x2.far.id, 'partial', { value: 'δ−', angle: 315 });
  return { ...mechanism(doc, short ? [] : ['pi', 'leaving', 'bridge', 'open', 'leaving'], null), stereo };
}

/**
 * An alkane's radical halogenation toward its major product (reactions.js substitution), on three lines of half
 * arrows titled as figures 6.9 and 6.10: amorçage, X–X, hν ou Δ, → 2 X•; propagation, étape 1, the alkane, the H that
 * leaves drawn on its carbon (figure 6.13), + X• → the radical + H–X; propagation, étape 2, the radical + X–X → the
 * product, X where the H was, + X•. A new bond takes an electron from each side (two half arrows to it). Short: the
 * alkane + X–X, hν ou Δ over the arrow, → the product + H–X, which may be left out (figure 6.4). Null for a
 * chlorination whose minor products the namer leaves out: the solution names them all; and, its product asked for its
 * choice, for an alkane whose H are all equivalent: one product, no major one to choose (figure 6.7).
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawSubstitution({ d, a, x, short, choice }) {
  const all = /** @type {NonNullable<ReturnType<typeof substitution>>} */ (substitution(d, x));
  if ((x === 'Cl' && all.some((p) => !label(p.g))) || (choice && all.length === 1)) return null;
  const R = fr.mechanism.radical, held = { el: x, charge: 0, pairs: 3 };
  if (short) {
    const p = pen(d, a);
    p.alkene(); p.plus(); p.x2(x); p.step(R.energy); p.alkene({ group: held }); p.plus();
    const hx = p.hx(x);
    return { ...mechanism(p.done(), [], null), optional: [hx.h.id, hx.x.id] };
  }
  const half = (/** @type {ReturnType<typeof pen>} */ p, /** @type {import('../model.js').Anchor} */ from, /** @type {import('../model.js').Anchor} */ to, /** @type {1 | -1} */ side) => p.b.arrow(from, to, side, 1);
  // Amorçage: the X–X bond breaks, an electron to each X, both looping over the bond.
  const l1 = pen(d, a);
  const split = l1.x2(x);
  l1.step(R.energy); l1.coefficient(2); l1.single(x);
  half(l1, { bond: split.bond }, { atom: split.near.id }, -1);
  half(l1, { bond: split.bond }, { atom: split.far.id }, 1);
  // Propagation, étape 1: X• takes the H; the other electron of C–H stays on the carbon.
  const l2 = pen(d, a);
  const alkane = l2.alkene({ group: { el: 'H', charge: 0, pairs: 0 } }); l2.plus(); const xr = l2.single(x);
  l2.step(); l2.alkene({ radical: true }); l2.plus(); l2.hx(x);
  const { g: h, bond: ch } = /** @type {{g: {id: string}, bond: string}} */ (alkane.on);
  half(l2, { mark: xr.rad[0] }, { between: [xr.id, h.id] }, 1);
  half(l2, { bond: ch }, { between: [xr.id, h.id] }, -1);
  half(l2, { bond: ch }, { atom: alkane.atom(a.c.id) }, 1);
  // Propagation, étape 2: the radical takes the nearer X of X–X, where the H was.
  const l3 = pen(d, a);
  const rad = l3.alkene({ radical: true }); l3.plus(); const x2 = l3.x2(x);
  l3.step(); l3.alkene({ group: held }); l3.plus(); l3.single(x);
  const c = rad.atom(a.c.id);
  half(l3, { mark: rad.single() }, { between: [c, x2.near.id] }, 1);
  half(l3, { bond: x2.bond }, { between: [c, x2.near.id] }, -1);
  half(l3, { bond: x2.bond }, { atom: x2.far.id }, 1);
  const roles = ['homolysis', 'homolysis', ...Array(2).fill(['radical', 'half', 'homolysis']).flat()];
  return { ...mechanism(stack([l1.done(), l2.done(), l3.done()], R.titles).doc, roles, null), titles: R.titles };
}

/**
 * HBr with a peroxide as figure 7.12 draws it, on three lines of half arrows, each line with its title:
 * amorçage, RO–OR, hν ou Δ, → 2 RO•; propagation, étape 1, RO• + H–Br → RO–H + Br•; propagation, étape 2, on one
 * line, the alkene + Br• → the radical (Br on the carbon with more H, the single electron on the more substituted
 * one) + H–Br → the anti-Markovnikov bromide + Br•. A new bond takes an electron from each side (two half arrows
 * to it). Short: alkene + HBr, ROOR and hν ou Δ on the arrow. Null when the product would stand on itself.
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawRadical({ d, a, short }) {
  const out = /** @type {M.Doc} */ (outcome(d, 'radical'));
  if (crowded(out)) return null;
  const R = fr.mechanism.radical;
  if (short) {
    const p = pen(d, a);
    p.alkene(); p.plus(); p.hx('Br'); p.step(R.peroxide, 'forward', R.energy); p.molecule(out, out.atoms.map((t) => t.id), true);
    return mechanism(p.done(), [], null);
  }
  const half = (/** @type {ReturnType<typeof pen>} */ p, /** @type {import('../model.js').Anchor} */ from, /** @type {import('../model.js').Anchor} */ to, /** @type {1 | -1} */ side) => p.b.arrow(from, to, side, 1);
  // Amorçage: the O–O bond breaks, an electron to each O.
  const l1 = pen(d, a);
  const peroxide = l1.ror();
  l1.step(R.energy); l1.coefficient(2); l1.ro();
  // Both looping over the bond, as the figure draws them.
  half(l1, { bond: peroxide.bond }, { atom: peroxide.o1.id }, -1);
  half(l1, { bond: peroxide.bond }, { atom: peroxide.o2.id }, 1);
  // Propagation, étape 1: RO• takes the H of HBr.
  const l2 = pen(d, a);
  const ro = l2.ro(); l2.plus(); const hbr = l2.hx('Br');
  l2.step(); l2.roh(); l2.plus(); l2.single('Br');
  half(l2, { mark: ro.rad[0] }, { between: [ro.id, hbr.h.id] }, 1);
  half(l2, { bond: hbr.bond }, { between: [ro.id, hbr.h.id] }, -1);
  half(l2, { bond: hbr.bond }, { atom: hbr.x.id }, 1);
  // Propagation, étape 2: Br• on the carbon with more H, the more substituted radical; it takes the H of HBr.
  const l3 = pen(d, a);
  const alkene = l3.alkene(); l3.plus(); const br = l3.single('Br');
  l3.step();
  const rad = l3.alkene({ onH: 'Br', radical: true }); l3.plus(); const hbr2 = l3.hx('Br');
  l3.step(); l3.molecule(out, out.atoms.map((t) => t.id), true); l3.plus(); l3.single('Br');
  const pi = /** @type {string} */ (alkene.bonds.get(a.pi.id)), h = alkene.atom(a.h.id), c = rad.atom(a.c.id);
  half(l3, { mark: br.rad[0] }, { between: [br.id, h] }, 1);
  half(l3, { bond: pi }, { between: [br.id, h] }, -1);
  half(l3, { bond: pi }, { atom: alkene.atom(a.c.id) }, 1);
  half(l3, { mark: rad.single() }, { between: [c, hbr2.h.id] }, 1);
  half(l3, { bond: hbr2.bond }, { between: [c, hbr2.h.id] }, -1);
  half(l3, { bond: hbr2.bond }, { atom: hbr2.x.id }, 1);
  const roles = ['homolysis', 'homolysis', ...Array(3).fill(['radical', 'half', 'homolysis']).flat()];
  const titles = [R.titles[0], R.titles[1], R.titles[2], R.titles[2]];
  return { ...mechanism(stack([l1.done(), l2.done(), l3.done()], R.titles).doc, roles, null), titles };
}

/**
 * The lines of a mechanism one under the other (figure 7.12), each with its title above its left end: each
 * drawing far enough below the one before for its lone pairs, its arrows and its title, and for model.js regions to
 * see another line. at: the id an atom of line k has in the whole.
 * @param {M.Doc[]} docs @param {string[]} titles
 */
function stack(docs, titles) {
  const doc = M.emptyDoc();
  /** @type {Map<string, string>[]} */
  const ids = [];
  let bottom = -Infinity, arrow = -Infinity;
  docs.forEach((d, k) => {
    const ys = [...d.atoms.map((t) => t.y), ...d.reactionArrows.map((r) => r.y1)];
    const top = Math.min(...ys) - 1.5 * L; // the title, over the curved arrows
    const dy = Math.max(bottom - top + L / 2, arrow + 3 * L, 0);
    const part = M.extract(d, new Set([...d.atoms, ...d.texts, ...d.reactionArrows].map((o) => o.id)));
    const fresh = M.paste(doc, part, 0, dy);
    ids.push(new Map(part.atoms.map((t, i) => [t.id, fresh[i]])));
    const size = STYLE.small + 2;
    M.addText(doc, { x: M.r2(Math.min(...d.atoms.map((t) => t.x)) + textWidth(titles[k], size) / 2), y: M.r2(top + dy), text: titles[k], size });
    bottom = Math.max(...ys) + dy + L / 2;
    arrow = d.reactionArrows[0].y1 + dy;
  });
  return { doc, at: (/** @type {number} */ k, /** @type {string} */ id) => /** @type {string} */ (ids[k].get(id)) };
}

/**
 * Two HX on an alkyne as figure 7.35 draws it, on two lines, each an addition as on an alkene (figure 7.6): the π
 * bond to the H of HX (to the C–H bond it forms on the carbon with more H), H–X to X, X⁻ to C⁺. Première addition:
 * the alkyne, drawn straight, → the vinyl carbocation, its C⁺ still sp and straight, + X⁻ → the vinyl halide;
 * Deuxième addition: the vinyl halide + HX → the carbocation on the carbon that carries X, stabilised by resonance,
 * + X⁻ → the geminal dihalide. Both from the alkyne drawn in zigzag (bent). Short: the alkyne + 2 HX → the product.
 * One equivalent (once): the first line alone, or HX → the vinyl halide. Null when the product would stand on itself.
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawAlkyneHX({ d, bent, a, x, short, once }) {
  const out = /** @type {M.Doc} */ (outcome(bent, 'alkynehx', x));
  if (crowded(out)) return null;
  const vinyl = variant(bent, a, x, { order: 2, onC: 1 });
  if (short) {
    const p = pen(d, a);
    p.molecule(d); p.plus(); if (!once) p.coefficient(2); p.hx(x); p.step(); p.molecule(once ? vinyl : out, undefined, true);
    return mechanism(p.done(), [], null);
  }
  /** One addition: what it starts from, HX, the carbocation, X⁻, what it gives; its three arrows; the C–H bond formed. */
  const addition = (/** @type {M.Doc} */ from, /** @type {M.Doc} */ cation, /** @type {M.Doc} */ to) => {
    const p = pen(d, a);
    const s = p.molecule(from, undefined, true); p.plus(); const hx = p.hx(x);
    p.step();
    const k = p.molecule(cation, undefined, true); p.plus(); const ion = p.halide(x);
    p.step();
    p.molecule(to, undefined, true);
    p.b.arrow({ bond: s.bond(a.pi.id) }, { atom: hx.h.id });
    p.b.arrow({ bond: hx.bond }, { atom: hx.x.id });
    p.b.arrow({ mark: ion.lp[0] }, { atom: k.atom(a.c.id).id });
    return { doc: p.done(), ch: [s.atom(a.h.id).id, hx.h.id] };
  };
  const T = fr.mechanism.additions;
  const lines = [addition(d, variant(d, a, x, { order: 2, charge: 1 }), vinyl), addition(vinyl, variant(bent, a, x, { order: 1, onC: 1, charge: 1 }), out)];
  // One equivalent: the first addition, on one untitled line.
  if (once) return mechanism(lines[0].doc, ['pi', 'leaving', 'attack'], /** @type {[string, string]} */ (lines[0].ch));
  const { doc, at } = stack(lines.map((l) => l.doc), T);
  // Each π arrow is drawn to the H, as in figure 7.6: it forms the C–H bond on the carbon with more H.
  const forms = Object.fromEntries(lines.map((l, k) => [3 * k, /** @type {[string, string]} */ (l.ch.map((id) => at(k, id)))]));
  return { ...mechanism(doc, ['pi', 'leaving', 'attack', 'pi', 'leaving', 'attack'], forms), titles: [T[0], T[0], T[1], T[1]] };
}

/**
 * An alkyne, drawn straight or bent (alkynes.js), as a mechanism goes through it: its triple bond made double or
 * single, X on the carbon with fewer H (c), then on the other (h), each in the free direction, but h's first X
 * across the double bond from c's (anti, trans); the charge of c.
 * @param {M.Doc} src @param {Addition} a @param {string} x
 * @param {{order: 1 | 2, onC?: number, onH?: number, charge?: number}} o
 */
function variant(src, a, x, { order, onC = 0, onH = 0, charge = 0 }) {
  const e = structuredClone(src);
  M.setBondOrder(e, a.pi.id, order);
  const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(e, id));
  const c = at(a.c.id), h = at(a.h.id);
  const free = (/** @type {M.Atom} */ t) => beyond(t, M.neighbors(e, t.id).map(at));
  const hang = (/** @type {M.Atom} */ t, /** @type {{x: number, y: number}} */ p) => { M.addBond(e, t.id, M.addAtom(e, { element: x, ...p }).id); return p; };
  /** @type {{x: number, y: number} | null} */
  let first = null;
  for (let k = 0; k < onC; k++) { const p = hang(c, free(c)); if (!first) first = p; }
  // Parallel to c's first X, the other way: trans (in a zigzag, h's free direction too).
  for (let k = 0; k < onH; k++) hang(h, k === 0 && first ? sub(h, sub(first, c)) : free(h));
  c.charge = charge;
  return e;
}

/**
 * Two Br₂ on an alkyne, on two lines (tests/mechanism-alkyne-halogen.test.js). Première addition, as X₂ on an alkene
 * (figure 7.23): π to the nearer Br, Br–Br to the farther: the vinyl carbocation, Br on the carbon with more H, its
 * C⁺ still sp and straight, + Br⁻; a lone pair of that Br closes the bridge on C⁺; Br⁻ opens it on the more
 * substituted carbon: the dibromoalkene, its two Br trans (anti). Deuxième addition: the Br already there crowd the
 * double bond, no second bridge: π to the nearer Br, which bonds to the carbon with more H; Br–Br to the farther; Br⁻
 * on the carbocation, which carries a Br. Straight until the bridge opens, then bent. Short: the alkyne + 2 Br₂,
 * CH₂Cl₂ over the arrow, → the tetrabromide. One equivalent (once): the first line alone, or Br₂ → the
 * dibromoalkene. Null when two atoms would stand on each other.
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawAlkyneBr2({ d, bent, a, x, short, once }) {
  const cation = variant(d, a, x, { order: 2, onH: 1, charge: 1 }), ion = variant(d, a, x, { order: 2 });
  const alkene = variant(bent, a, x, { order: 2, onC: 1, onH: 1 }), second = variant(bent, a, x, { order: 1, onC: 1, onH: 2, charge: 1 });
  const out = variant(bent, a, x, { order: 1, onC: 2, onH: 2 });
  // The bridge: X⁺ over the double bond; its bond to the more substituted carbon is the one that opens.
  const top = M.addAtom(ion, { element: x, ...apex(ion, a.h, a.c), charge: 1 });
  M.addBond(ion, a.h.id, top.id);
  const opens = M.addBond(ion, a.c.id, top.id).id;
  if ([cation, ion, alkene, second, out].some(crowded)) return null;
  if (short) {
    const p = pen(d, a);
    p.molecule(d); p.plus(); if (!once) p.coefficient(2); p.x2(x); p.step(fr.mechanism.conditions.alkynehalogenation[0][1]);
    const made = p.molecule(once ? alkene : out, undefined, true);
    // One equivalent: the C=C left, its two Br trans (anti), is corrected so.
    return { ...mechanism(p.done(), [], null), stereo: once ? [made.bond(a.pi.id)] : [] };
  }
  const p1 = pen(d, a);
  const s = p1.molecule(d); p1.plus(); const x1 = p1.x2(x);
  p1.step();
  const k = p1.molecule(cation, undefined, true); p1.plus(); p1.halide(x);
  p1.step();
  const b = p1.molecule(ion, undefined, true); p1.plus(); const ion1 = p1.halide(x);
  p1.step();
  const first = p1.molecule(alkene, undefined, true);
  const held =/** @type {string} */ (M.neighbors(cation, a.h.id).find((n) => M.findAtom(cation, n)?.element === x));
  p1.b.arrow({ bond: s.bond(a.pi.id) }, { atom: x1.near.id });
  p1.b.arrow({ bond: x1.bond }, { atom: x1.far.id });
  p1.b.arrow({ mark: k.atom(held).lp[0] }, { atom: k.atom(a.c.id).id });
  p1.b.arrow({ mark: ion1.lp[0] }, { atom: b.atom(a.c.id).id });
  p1.b.arrow({ bond: b.bond(opens) }, { atom: b.atom(top.id).id });
  const p2 = pen(d, a);
  const r = p2.molecule(alkene, undefined, true); p2.plus(); const x2 = p2.x2(x);
  p2.step();
  const n = p2.molecule(second, undefined, true); p2.plus(); const ion2 = p2.halide(x);
  p2.step();
  p2.molecule(out, undefined, true);
  p2.b.arrow({ bond: r.bond(a.pi.id) }, { atom: x2.near.id });
  p2.b.arrow({ bond: x2.bond }, { atom: x2.far.id });
  p2.b.arrow({ mark: ion2.lp[0] }, { atom: n.atom(a.c.id).id });
  const T = fr.mechanism.additions;
  // One equivalent: the first addition, on one untitled line.
  const { doc, at } = once ? { doc: p1.done(), at: (/** @type {number} */ _k, /** @type {string} */ id) => id } : stack([p1.done(), p2.done()], T);
  // The dipole induced in each Br–Br (figure 7.23), below as for H–X; drawn, not asked.
  [x1, x2].slice(0, once ? 1 : 2).forEach((m, line) => {
    M.addMark(doc, at(line, m.near.id), 'partial', { value: 'δ+', angle: 225 });
    M.addMark(doc, at(line, m.far.id), 'partial', { value: 'δ−', angle: 315 });
  });
  const roles = ['pi', 'leaving', 'bridge', 'open', 'leaving', 'pi', 'leaving', 'attack'];
  return once ? { ...mechanism(doc, roles.slice(0, 5), null), stereo: [first.bond(a.pi.id)] } : { ...mechanism(doc, roles, null), titles: [T[0], T[0], T[0], T[1], T[1]] };
}

/**
 * An alkyne's acid hydration, then its enol's tautomerism, on two lines (tests/mechanism-alkyne-hydration.test.js).
 * Hydratation, as an alkene's (figure 7.14): alkyne + H₃O⁺ → the vinyl carbocation, its C⁺ straight, + H₂O → the
 * oxonium + H₂O, the base, which takes the H facing it, ⇌ the enol + H₃O⁺. Tautomérie, in the same molecule as the
 * course draws it: the π bond takes the H of the OH, which bonds to the carbon with more H, and the O–H bond forms the
 * C=O; that H drawn facing that carbon. Short: the alkyne + H₂O, H₂SO₄ and HgSO₄ over and under the arrow (figure
 * 7.36 a), → the ketone. Null when two atoms would stand on each other.
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawAlkyneHydration({ d, bent, a, short }) {
  const out = /** @type {M.Doc} */ (outcome(bent, 'alkynehydration'));
  /** The bent alkyne made double, an O on c with its charge and its H, the first facing h; that O's id. */
  const withO = (/** @type {number} */ hs, /** @type {number} */ charge) => {
    const e = variant(bent, a, 'O', { order: 2, onC: 1 });
    const at = (/** @type {string} */ id) => /** @type {M.Atom} */ (M.findAtom(e, id));
    const c = at(a.c.id), h = at(a.h.id), o = at(/** @type {string} */ (M.neighbors(e, c.id).find((n) => at(n).element === 'O')));
    o.charge = charge;
    const far = (/** @type {{x: number, y: number}} */ p) => Math.hypot(p.x - h.x, p.y - h.y);
    const spots = [120, -120].map((deg) => add(o, fromAngle(angleOf(sub(c, o)) + deg, L))).sort((u, v) => far(u) - far(v));
    for (const p of spots.slice(0, hs)) M.addBond(e, o.id, M.addAtom(e, { element: 'H', ...p }).id);
    return { doc: e, o: o.id };
  };
  const oxonium = withO(2, 1), enol = withO(1, 0);
  if ([oxonium.doc, enol.doc, out].some(crowded)) return null;
  if (short) {
    const p = pen(d, a);
    p.molecule(d); p.plus(); p.water(); p.step(fr.mechanism.acid, 'forward', fr.mechanism.mercury); p.molecule(out, undefined, true);
    return mechanism(p.done(), [], null);
  }
  const hOf = (/** @type {{doc: M.Doc, o: string}} */ m) => M.neighbors(m.doc, m.o).filter((n) => M.findAtom(m.doc, n)?.element === 'H');
  const bondOf = (/** @type {M.Doc} */ e, /** @type {string} */ u, /** @type {string} */ v) => /** @type {M.Bond} */ (M.bondBetween(e, u, v)).id;
  // Hydratation.
  const p1 = pen(d, a);
  const s = p1.molecule(d); p1.plus(); const acid = p1.hydronium();
  p1.step();
  const k = p1.molecule(variant(d, a, '', { order: 2, charge: 1 })); p1.plus(); const water = p1.water();
  p1.step();
  const ox = p1.molecule(oxonium.doc, undefined, true); p1.plus(); const base = p1.water();
  p1.step('', 'equilibrium');
  p1.molecule(enol.doc, undefined, true); p1.plus(); p1.hydronium();
  // The H the base takes: the one facing it.
  const [taken] = hOf(oxonium).sort((u, v) => p1.turn(/** @type {M.Atom} */ (M.findAtom(oxonium.doc, v))).x - p1.turn(/** @type {M.Atom} */ (M.findAtom(oxonium.doc, u))).x);
  p1.b.arrow({ bond: s.bond(a.pi.id) }, { atom: acid.h.id });
  p1.b.arrow({ bond: acid.bond }, { atom: acid.o.id });
  p1.b.arrow({ mark: water.lp[0] }, { atom: k.atom(a.c.id).id });
  p1.b.arrow({ mark: base.lp[0] }, { atom: ox.atom(taken).id });
  p1.b.arrow({ bond: ox.bond(bondOf(oxonium.doc, taken, oxonium.o)) }, { atom: ox.atom(oxonium.o).id });
  // Tautomérie.
  const p2 = pen(d, a);
  const r = p2.molecule(enol.doc, undefined, true);
  p2.step('', 'equilibrium');
  p2.molecule(out, undefined, true);
  const [eh] = hOf(enol);
  p2.b.arrow({ bond: r.bond(a.pi.id) }, { atom: r.atom(eh).id });
  p2.b.arrow({ bond: r.bond(bondOf(enol.doc, eh, enol.o)) }, { bond: r.bond(bondOf(enol.doc, a.c.id, enol.o)) });
  const T = fr.mechanism.tautomerism;
  const { doc, at } = stack([p1.done(), p2.done()], T);
  // Each π arrow is drawn to the H: it forms the C–H bond on the carbon with more H.
  const forms = { 0: /** @type {[string, string]} */ ([at(0, s.atom(a.h.id).id), at(0, acid.h.id)]), 5: /** @type {[string, string]} */ ([at(1, r.atom(a.h.id).id), at(1, r.atom(eh).id)]) };
  // The enol that opens the tautomerism draws again what line 1 makes: given, it would tell it.
  return { ...mechanism(doc, ['pi', 'leaving', 'attack', 'base', 'leaving', 'enol', 'carbonyl'], forms), titles: [T[0], T[0], T[0], T[1]], again: [4] };
}

/**
 * What an acetylide ion attacks, drawn as it meets it from the left: a primary halide of n carbons, its C–X carbon
 * first, X on its right (the SN2 comes from the other side), the rest of R above; or methanal, ethanal or propanone
 * (n carbons), O above, its R below; with the id of the carbon attacked, and its name. Branched, a methyl on the
 * halide's second carbon (exemple 7.4), which only the syntheses take.
 * @param {'halide' | 'carbonyl'} by @param {number} n @param {string} x @param {boolean} [branched]
 * @typedef {ReturnType<typeof electrophile>} Prey
 */
export function electrophile(by, n, x, branched = false) {
  const e = M.emptyDoc();
  const c = M.addAtom(e, { x: 0, y: 0 });
  const hang = (/** @type {M.Atom} */ from, /** @type {{x: number, y: number}} */ p, el = 'C', /** @type {M.Bond['order']} */ order = 1) => { const t = M.addAtom(e, { element: el, ...p }); M.addBond(e, from.id, t.id, order); return t; };
  if (by === 'halide') {
    hang(c, { x: L, y: 0 }, x);
    const chain = [c];
    for (const p of zigzag(c, 90, n - 1, L)) chain.push(hang(/** @type {M.Atom} */ (chain.at(-1)), p));
    // Its second carbon's methyl (the 1-bromo-2-méthylpropane of exemple 7.4), where its two bonds leave room.
    if (branched) {
      const at = chain[1], taken = M.neighbors(e, at.id).map((id) => angleOf(sub(/** @type {M.Atom} */ (M.findAtom(e, id)), at)));
      hang(at, add(at, fromAngle(nextBondAngle(taken), L)));
    }
  } else {
    hang(c, fromAngle(90, L), 'O', 2);
    for (const deg of [-30, 210].slice(0, n - 1)) hang(c, fromAngle(deg, L));
  }
  return { by, n, doc: e, c: c.id, name: nameOf(toGraph(e)).name };
}

/**
 * A Grignard reagent's electrophile (table 9.12) drawn, as it stands over an arrow: methanal, ethanal and propanone
 * as the acetylide's carbonyls (electrophile()); oxirane a triangle; CO₂ in line; a methyl ester in zigzag, its C=O
 * up. Undefined for water, which is no partner.
 * @param {string} e one of ELECTROPHILES
 */
export function partnerDrawing(e) {
  const n = { methanal: 1, ethanal: 2, propanone: 3 }[e];
  if (n) return electrophile('carbonyl', n, '').doc;
  // Atoms (element, x, y) and bonds (two atoms, an order): a zigzag's vertices are 34.64 apart, 20 up or down.
  /** @type {Record<string, [[string, number, number][], [number, number, 1 | 2][]]>} */
  const plans = {
    oxirane: [[['C', 0, 0], ['C', 40, 0], ['O', 20, -34.64]], [[0, 1, 1], [1, 2, 1], [2, 0, 1]]],
    co2: [[['O', -40, 0], ['C', 0, 0], ['O', 40, 0]], [[0, 1, 2], [1, 2, 2]]],
    acetate: [[['C', 0, 0], ['C', 34.64, -20], ['O', 34.64, -60], ['O', 69.28, 0], ['C', 103.92, -20]], [[0, 1, 1], [1, 2, 2], [1, 3, 1], [3, 4, 1]]],
    propanoate: [[['C', 0, -20], ['C', 34.64, 0], ['C', 69.28, -20], ['O', 69.28, -60], ['O', 103.92, 0], ['C', 138.56, -20]], [[0, 1, 1], [1, 2, 1], [2, 3, 2], [2, 4, 1], [4, 5, 1]]],
  };
  if (!plans[e]) return undefined;
  const d = M.emptyDoc(), [atoms, bonds] = plans[e];
  const ids = atoms.map(([element, x, y]) => M.addAtom(d, { element, x, y }).id);
  for (const [a, b, order] of bonds) M.addBond(d, ids[a], ids[b], order);
  return d;
}

/**
 * The Grignard electrophiles the conditions draw rather than name, over the arrow (SPEC, Réactifs de Grignard): the
 * teacher's students know them by their drawings (2026-11-30). The others keep their names.
 */
export const DRAWN = ['oxirane', 'acetate', 'propanoate'];

/**
 * A drawing at 3/4 of its size, round its middle: a partner over an arrow, its bonds of 30, its symbols as large as
 * ever (SPEC; the teacher, 2026-11-30: « pour que ça se place mieux »).
 * @param {M.Doc} d
 */
export function reduced(d) {
  const xs = d.atoms.map((t) => t.x), ys = d.atoms.map((t) => t.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const e = structuredClone(d);
  for (const t of e.atoms) Object.assign(t, { x: cx + 0.75 * (t.x - cx), y: cy + 0.75 * (t.y - cy) });
  return e;
}

/**
 * A terminal alkyne's acetylide ion and the chain it grows, one line per operation (tests/mechanism-alkyne-acetylide.test.js).
 * Ion acétylure: NH₂⁻ (Na⁺ not drawn, p. 351) takes the H of the triple bond, drawn in line with it: the acetylide,
 * its lone pair in line too, + NH₃. Then, by a primary halide (figure 7.39), the SN2: R on that carbon, + X⁻; or by an
 * aldehyde or a ketone, the addition to C=O: the alkoxide; and H₃O⁺: the alcohol + H₂O. The new carbon in line with
 * the triple bond, then R in zigzag, or O above. Short: the alkyne, the conditions over and under the arrow, the
 * product. Null when two atoms would stand on each other.
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawAcetylide({ d, a, prey: what, x, short }) {
  const prey = /** @type {Prey} */ (what);
  const { by, n } = prey;
  // Ethyne's two ends both carry an H: the one that leaves faces the reagents, on the right once the pen turns it.
  const turned = pen(d, a).turn;
  if (turned(a.h).x < turned(a.c).x) a = { ...a, h: a.c, c: a.h };
  const ahead = add(a.h, fromAngle(angleOf(sub(a.h, a.c)), L));
  const withH = structuredClone(d);
  const hid = M.addAtom(withH, { element: 'H', ...ahead }).id;
  const ch = M.addBond(withH, a.h.id, hid).id;
  const ion = structuredClone(d);
  /** @type {M.Atom} */ (M.findAtom(ion, a.h.id)).charge = -1;
  // The grown chain (reactions.js extension); before H₃O⁺, an aldehyde's or a ketone's O still carries its −.
  const out = /** @type {M.Doc} */ (extension(ion, by, n)), alkoxide = structuredClone(out);
  for (const t of alkoxide.atoms) if (t.element === 'O') t.charge = -1;
  if (crowded(out)) return null;
  const A = fr.mechanism.acetylide;
  if (short) {
    const p = pen(d, a);
    p.molecule(d); p.step(A.base, 'forward', A.then(prey.name, by === 'carbonyl')); p.molecule(out, undefined, true);
    return mechanism(p.done(), [], null);
  }
  // Ion acétylure.
  const p1 = pen(d, a);
  const s = p1.molecule(withH); p1.plus(); const base = p1.nitrogen(-1);
  p1.step();
  p1.molecule(ion, undefined, true); p1.plus(); p1.nitrogen(0);
  p1.b.arrow({ mark: base.lp[0] }, { atom: s.atom(hid).id });
  p1.b.arrow({ bond: s.bond(ch) }, { atom: s.atom(a.h.id).id });
  // What the ion attacks, as electrophile() drew it: turned so that the pen turns it back.
  const p2 = pen(d, a);
  const r = p2.molecule(ion, undefined, true); p2.plus();
  const as = structuredClone(prey.doc);
  for (const t of as.atoms) Object.assign(t, p2.turn(t));
  const t = p2.molecule(as, undefined, true);
  p2.step();
  // Its X, or the O of its C=O: where the electrons of that bond go.
  const [cx] = M.neighbors(prey.doc, prey.c).filter((id) => M.findAtom(prey.doc, id)?.element !== 'C');
  p2.b.arrow({ mark: r.atom(a.h.id).lp[0] }, { atom: t.atom(prey.c).id });
  p2.b.arrow({ bond: t.bond(/** @type {M.Bond} */ (M.bondBetween(prey.doc, prey.c, cx)).id) }, { atom: t.atom(cx).id });
  const T = A.titles;
  if (by === 'halide') {
    p2.molecule(out, undefined, true); p2.plus(); p2.halide(x);
    const { doc } = stack([p1.done(), p2.done()], [T[0], T[1]]);
    return { ...mechanism(doc, ['deprotonation', 'leaving', 'sn2', 'leaving'], null), titles: [T[0], T[1]] };
  }
  p2.molecule(alkoxide, undefined, true);
  // H₃O⁺, on its own line: the alkoxide's O⁻ takes an H.
  const p3 = pen(d, a);
  const o = /** @type {string} */ (alkoxide.atoms.find((u) => u.element === 'O')?.id);
  const v = p3.molecule(alkoxide, undefined, true); p3.plus(); const acid = p3.hydronium();
  p3.step();
  p3.molecule(out, undefined, true); p3.plus(); p3.water();
  p3.b.arrow({ mark: v.atom(o).lp[0] }, { atom: acid.h.id });
  p3.b.arrow({ bond: acid.bond }, { atom: acid.o.id });
  const { doc } = stack([p1.done(), p2.done(), p3.done()], [T[0], T[2], T[3]]);
  return { ...mechanism(doc, ['deprotonation', 'leaving', 'addition', 'oxygen', 'protonation', 'leaving'], null), titles: [T[0], T[2], T[3]] };
}

/**
 * A halide turned about the carbon of its C–X bond, that bond pointing right, as figure 9.8 draws it: a nucleophile
 * on the left attacks the carbon on the side opposite X, and X leaves to the right. Null when another atom stands as
 * far right as X: the arrows would cross it.
 * @param {M.Doc} d @param {M.Atom} c @param {M.Atom} x
 */
function aligned(d, c, x) {
  const by = -angleOf(sub(x, c));
  const e = structuredClone(d);
  for (const t of e.atoms) {
    const r = Math.hypot(t.x - c.x, t.y - c.y);
    if (r) Object.assign(t, add(c, fromAngle(angleOf(sub(t, c)) + by, r)));
  }
  const far = /** @type {M.Atom} */ (M.findAtom(e, x.id)).x;
  return e.atoms.some((t) => t.id !== x.id && t.x > far - 1) ? null : e;
}

/**
 * A nucleophile of a substitution alone, its O (or I, C, S, N) facing the halide, its chain away from it in zigzag:
 * HO⁻, CH₃O⁻, CH₃CH₂O⁻, I⁻, CN⁻ (straight, ST-2.1) or HS⁻ (charge −1), or NH₃ (0), on the halide's left (side −1);
 * the solvent H₂O, CH₃OH or CH₃CH₂OH (0), or its conjugate acid H₃O⁺, CH₃OH₂⁺ (+1), NH₃ the base and NH₄⁺, on the
 * right (side 1). Its H implicit.
 * @param {string} nu @param {number} charge @param {1 | -1} side
 */
function nucleophile(nu, charge, side) {
  const e = M.emptyDoc();
  const o = M.addAtom(e, { element: /** @type {Record<string, string>} */ ({ I: 'I', CN: 'C', SH: 'S', NH3: 'N' })[nu] ?? 'O', x: 0, y: 0, charge });
  if (nu === 'CN') M.addBond(e, o.id, M.addAtom(e, { element: 'N', x: side * L, y: 0 }).id, 3);
  [...Array(nu === 'OCH3' ? 1 : nu === 'OCH2CH3' ? 2 : 0).keys()].reduce((prev, k) => {
    const t = M.addAtom(e, { x: side * L * Math.cos(Math.PI / 6) * (k + 1), y: k % 2 ? 0 : -L / 2 });
    M.addBond(e, prev.id, t.id);
    return t;
  }, o);
  return { doc: e, id: o.id };
}

/**
 * The product's atom where X was (id), with its + and its H drawn: an SN1's oxonium (water's two H, an alcohol's one,
 * figure 9.11), NH₃'s ammonium ion (three, exemple 9.2); and the H the base, on its right, takes: the one facing it.
 * Null when crowded.
 * @param {M.Doc} made @param {string} id @param {number} count
 */
function onium(made, id, count) {
  const doc = structuredClone(made);
  const o = /** @type {M.Atom} */ (M.findAtom(doc, id));
  o.charge = 1;
  /** @type {{h: string, bond: string}[]} */
  const hs = [];
  for (let k = count; k > 0; k--) {
    const h = M.addAtom(doc, { element: 'H', ...beyond(o, M.neighbors(doc, o.id).map((n) => /** @type {M.Atom} */ (M.findAtom(doc, n)))) });
    hs.push({ h: h.id, bond: M.addBond(doc, o.id, h.id).id });
  }
  const at = (/** @type {string} */ h) => /** @type {M.Atom} */ (M.findAtom(doc, h)).x;
  return crowded(doc) ? null : { doc, taken: hs.reduce((u, v) => (at(v.h) > at(u.h) ? v : u)) };
}

/**
 * An SN2 as figure 9.8 draws it, flat: the nucleophile (Na⁺ left out, p. 407) + the halide, its C–X bond pointing
 * right, its solvent over the arrow, → the product, the nucleophile where X was, + X⁻. One step: a lone pair of the
 * nucleophile to the carbon, the C–X bond to X. NH₃ in excess (exemple 9.2) in two: → the ammonium ion, its H drawn,
 * + X⁻ + NH₃ again, the base; → the amine + NH₄⁺ + X⁻ (the base to an H, N–H to N⁺), X⁻ optional past its step.
 * Short: the reactants → the products, without arrows, X⁻ (and NH₄⁺) optional. Null when crowded.
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawSN2({ d, a, x: nu, short }) {
  const s = aligned(d, a.c, a.h);
  const made = s && displacement(s, 2, nu)?.doc;
  if (!s || !made || crowded(made)) return null;
  const x = /** @type {M.Atom} */ (M.findAtom(s, a.h.id));
  const ammonia = nu === 'NH3', ammonium = ammonia ? onium(made, x.id, 3) : null;
  if (ammonia && !ammonium) return null;
  const p = pen(s, { ...a, h: x, c: x });
  const n = nucleophile(nu, ammonia ? 0 : -1, -1);
  const attacker = p.molecule(n.doc, undefined, true).atom(n.id);
  p.plus();
  const r = p.molecule(s, undefined, true);
  p.step(fr.mechanism.halide.sn2[nu][1]);
  /** @type {(() => void)[]} */
  const second = [];
  if (ammonium && !short) {
    const am = p.molecule(ammonium.doc, undefined, true);
    p.plus(); p.halide(x.element); p.plus();
    const b = nucleophile(nu, 0, 1), base = p.molecule(b.doc, undefined, true).atom(b.id);
    p.step();
    second.push(() => p.b.arrow({ mark: base.lp[0] }, { atom: am.atom(ammonium.taken.h).id }), () => p.b.arrow({ bond: am.bond(ammonium.taken.bond) }, { atom: am.atom(x.id).id }));
  }
  p.molecule(made, undefined, true);
  /** @type {string[]} */
  const optional = [];
  if (ammonia) { p.plus(); const acid = nucleophile(nu, 1, 1); const id = p.molecule(acid.doc, undefined, true).atom(acid.id).id; if (short) optional.push(id); }
  p.plus();
  const ion = p.halide(x.element);
  if (short || ammonia) optional.push(ion.id);
  if (!short) {
    p.b.arrow({ mark: attacker.lp[0] }, { atom: r.atom(a.c.id).id });
    p.b.arrow({ bond: r.bond(/** @type {M.Bond} */ (M.bondBetween(s, a.c.id, x.id)).id) }, { atom: r.atom(x.id).id });
    for (const f of second) f();
  }
  return { ...mechanism(p.done(), short ? [] : ammonia ? ['sn2', 'leaving', 'base', 'leaving'] : ['sn2', 'leaving'], null), optional };
}

/**
 * An SN1 as figure 9.11 draws it, flat, in three steps: the halide, its C–X bond pointing right, → (Étape lente) the
 * carbocation + the solvent + X⁻ (C–X to X); → (Étape rapide) the oxonium ion, its H drawn, + the solvent again, the
 * base, + X⁻ (a lone pair of the solvent to C⁺); → (Étape rapide) the product + the solvent's conjugate acid + X⁻ (the
 * base to an H of the oxonium, O–H to O⁺). X⁻ may be left out past its own step. Short: the halide + the solvent → the
 * product, the acid and X⁻ optional. Null when crowded.
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawSN1({ d, a, x: nu, short }) {
  const s = aligned(d, a.c, a.h);
  const made = s && displacement(s, 1, nu)?.doc;
  if (!s || !made || crowded(made)) return null;
  const x = /** @type {M.Atom} */ (M.findAtom(s, a.h.id));
  const oxonium = onium(made, x.id, nu === 'OH' ? 2 : 1);
  if (!oxonium) return null;
  const cation = structuredClone(s);
  M.removeAtom(cation, x.id);
  /** @type {M.Atom} */ (M.findAtom(cation, a.c.id)).charge = 1;
  const p = pen(s, { ...a, h: x, c: x });
  const solvent = (charge = 0) => { const n = nucleophile(nu, charge, 1); return p.molecule(n.doc, undefined, true).atom(n.id); };
  const r = p.molecule(s, undefined, true);
  /** @type {string[]} */
  let optional = [];
  if (short) {
    p.plus(); solvent(); p.step();
  } else {
    p.step(fr.mechanism.slow);
    const cp = p.molecule(cation, undefined, true);
    p.plus(); const water = solvent(); p.plus(); p.halide(x.element);
    p.step(fr.mechanism.fast);
    const ox = p.molecule(oxonium.doc, undefined, true);
    p.plus(); const base = solvent(); p.plus(); optional = [p.halide(x.element).id];
    p.step(fr.mechanism.fast);
    p.b.arrow({ bond: r.bond(/** @type {M.Bond} */ (M.bondBetween(s, a.c.id, x.id)).id) }, { atom: r.atom(x.id).id });
    p.b.arrow({ mark: water.lp[0] }, { atom: cp.atom(a.c.id).id });
    p.b.arrow({ mark: base.lp[0] }, { atom: ox.atom(oxonium.taken.h).id });
    p.b.arrow({ bond: ox.bond(oxonium.taken.bond) }, { atom: ox.atom(x.id).id });
  }
  p.molecule(made, undefined, true);
  p.plus(); const acid = solvent(1).id; p.plus(); const ion = p.halide(x.element).id;
  return { ...mechanism(p.done(), short ? [] : ['ionization', 'attack', 'base', 'leaving'], null), optional: short ? [acid, ion] : [...optional, ion] };
}

/**
 * An SN1 of an alcohol as figure 10.8 draws it, flat, from H₃O⁺ (the HX of the solution has given it, with X⁻): the
 * alcohol, its C–O bond pointing right, + H₃O⁺ → (Étape rapide: a lone pair of its O to an H of H₃O⁺, H–O to O⁺) the
 * alkyloxonium ion, its two H drawn, + H₂O → (Étape lente: C–O to O) the carbocation + H₂O + X⁻ → (Étape rapide: a lone
 * pair of X⁻ to C⁺) the halide + H₂O, which may be left out. Short: the alcohol + H–X → the halide + H₂O, H₂O optional.
 * Null when crowded.
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawAlcoholSN1({ d, a, x: hal, short }) {
  const s = aligned(d, a.c, a.h);
  const made = s && displacement(s, 1, hal, true)?.doc;
  if (!s || !made || crowded(made)) return null;
  const o = /** @type {M.Atom} */ (M.findAtom(s, a.h.id));
  const oxonium = onium(s, o.id, 2);
  if (!oxonium) return null;
  const cation = structuredClone(s);
  M.removeAtom(cation, o.id);
  /** @type {M.Atom} */ (M.findAtom(cation, a.c.id)).charge = 1;
  const p = pen(s, { ...a, h: o, c: o });
  const r = p.molecule(s, undefined, true);
  p.plus();
  if (short) {
    p.hx(hal); p.step();
    p.molecule(made, undefined, true); p.plus();
    return { ...mechanism(p.done(), [], null), optional: [p.water().id] };
  }
  const acid = p.hydronium();
  p.step(fr.mechanism.fast);
  const ox = p.molecule(oxonium.doc, undefined, true);
  p.plus(); p.water();
  p.step(fr.mechanism.slow);
  const cp = p.molecule(cation, undefined, true);
  p.plus(); p.water(); p.plus(); const ion = p.halide(hal);
  p.step(fr.mechanism.fast);
  p.molecule(made, undefined, true); p.plus(); const last = p.water().id;
  p.b.arrow({ mark: r.atom(o.id).lp[0] }, { atom: acid.h.id });
  p.b.arrow({ bond: acid.bond }, { atom: acid.o.id });
  p.b.arrow({ bond: ox.bond(/** @type {M.Bond} */ (M.bondBetween(oxonium.doc, a.c.id, o.id)).id) }, { atom: ox.atom(o.id).id });
  p.b.arrow({ mark: ion.lp[0] }, { atom: cp.atom(a.c.id).id });
  return { ...mechanism(p.done(), ['protonation', 'leaving', 'ionization', 'attack'], null), optional: [last] };
}

/**
 * Zn and its two Cl at `at`, in a drawing: ZnCl₂ alone (o null), its Cl to the right at ±30° so that Zn faces the O
 * that attacks it; or Zn⁻ bonded to an O, its Cl away from it.
 * @param {M.Doc} e @param {M.Atom | null} o @param {{x: number, y: number}} at
 */
function zinc(e, o, at) {
  const zn = M.addAtom(e, { element: 'Zn', ...at, charge: o ? -1 : 0 });
  if (o) M.addBond(e, o.id, zn.id);
  for (const side of [-1, 1]) {
    const near = M.neighbors(e, zn.id).map((n) => /** @type {M.Atom} */ (M.findAtom(e, n)));
    M.addBond(e, zn.id, M.addAtom(e, { element: 'Cl', ...(o ? beyond(zn, near) : add(zn, fromAngle(30 * side, L))) }).id);
  }
  return zn;
}

/**
 * An SN2 of a primary alcohol (figure 10.9), flat, its C–O bond pointing right. HBr or HI: the alcohol + H₃O⁺ → (a
 * lone pair of its O to an H of H₃O⁺, H–O to O⁺) X⁻ + the alkyloxonium ion, its two H drawn, + H₂O → (a lone pair of
 * X⁻ to the carbon, opposite the O; C–O to O) the halide + H₂O. HCl, ZnCl₂ (the test de Lucas): the alcohol + ZnCl₂ →
 * (a lone pair of its O to Zn) Cl⁻ + the complex, O⁺ with its H, Zn⁻ with its two Cl → (Cl⁻ to the carbon, C–O to O)
 * the chloride + [Zn(OH)Cl₂]⁻. The last H₂O may be left out. Short: the alcohol + H–X, ZnCl₂ over the arrow for HCl,
 * → the halide + H₂O, H₂O optional. Null when crowded.
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawAlcoholSN2({ d, a, x: hal, short }) {
  const s = aligned(d, a.c, a.h);
  const made = s && displacement(s, 2, hal, true)?.doc;
  if (!s || !made || crowded(made)) return null;
  const o = /** @type {M.Atom} */ (M.findAtom(s, a.h.id));
  const lucas = hal === 'Cl';
  const p = pen(s, { ...a, h: o, c: o });
  if (short) {
    p.molecule(s, undefined, true); p.plus(); p.hx(hal); p.step(lucas ? fr.mechanism.alcohol.zinc : '', 'forward', lucas ? fr.mechanism.heat : '');
    p.molecule(made, undefined, true); p.plus();
    return { ...mechanism(p.done(), [], null), optional: [p.water().id] };
  }
  // The O⁺ of step 1: the alkyloxonium ion, its two H (H₃O⁺ gave one); or its H and Zn⁻ with its two Cl.
  let complex = onium(s, o.id, 2)?.doc;
  if (lucas) {
    complex = structuredClone(s);
    const oc = /** @type {M.Atom} */ (M.findAtom(complex, o.id));
    oc.charge = 1;
    const near = () => M.neighbors(/** @type {M.Doc} */ (complex), oc.id).map((n) => /** @type {M.Atom} */ (M.findAtom(/** @type {M.Doc} */ (complex), n)));
    M.addBond(complex, oc.id, M.addAtom(complex, { element: 'H', ...beyond(oc, near()) }).id);
    zinc(complex, oc, beyond(oc, near()));
  }
  if (!complex || crowded(complex)) return null;
  const r = p.molecule(s, undefined, true);
  p.plus();
  /** @type {{id: string}} */
  let target;
  /** @type {{bond: string, h: {id: string}, o: {id: string}} | null} */
  let acid = null;
  if (lucas) {
    const e = M.emptyDoc(), zn = zinc(e, null, { x: 0, y: 0 });
    target = p.molecule(e, undefined, true).atom(zn.id);
  } else {
    acid = p.hydronium();
    target = acid.h;
  }
  p.step();
  const ion = p.halide(hal);
  p.plus();
  const cx = p.molecule(complex, undefined, true);
  if (!lucas) { p.plus(); p.water(); }
  p.step();
  p.molecule(made, undefined, true); p.plus();
  /** @type {string} */
  let last = '';
  if (lucas) {
    const e = M.emptyDoc();
    const oh = M.addAtom(e, { element: 'O', x: 0, y: 0 });
    zinc(e, oh, { x: L, y: 0 });
    p.molecule(e, undefined, true);
  } else last = p.water().id;
  p.b.arrow({ mark: r.atom(o.id).lp[0] }, { atom: target.id });
  if (acid) p.b.arrow({ bond: acid.bond }, { atom: acid.o.id });
  p.b.arrow({ mark: ion.lp[0] }, { atom: cx.atom(a.c.id).id });
  p.b.arrow({ bond: cx.bond(/** @type {M.Bond} */ (M.bondBetween(complex, a.c.id, o.id)).id) }, { atom: cx.atom(o.id).id });
  return { ...mechanism(p.done(), lucas ? ['coordination', 'sn2', 'leaving'] : ['protonation', 'leaving', 'sn2', 'leaving'], null), optional: last ? [last] : [] };
}

/**
 * H₂SO₄ as figure 10.14 draws it, H–O–S(=O)₂–O–H, the H it gives drawn on the left (charge 0); or HSO₄⁻, that O left
 * with its − (charge −1). The S at 2L, its two =O above and below, its OH on the right.
 * @param {0 | -1} charge
 */
function sulfuric(charge) {
  const e = M.emptyDoc();
  const s = M.addAtom(e, { element: 'S', x: 2 * L, y: 0 }), o = M.addAtom(e, { element: 'O', x: L, y: 0, charge });
  M.addBond(e, o.id, s.id);
  for (const y of [-L, L]) M.addBond(e, s.id, M.addAtom(e, { element: 'O', x: 2 * L, y }).id, 2);
  M.addBond(e, s.id, M.addAtom(e, { element: 'O', x: 3 * L, y: 0 }).id);
  const h = charge ? null : M.addAtom(e, { element: 'H', x: 0, y: 0 });
  return { doc: e, o: o.id, h: h?.id ?? '', bond: h ? M.addBond(e, h.id, o.id).id : '' };
}

/**
 * The E1 of an alcohol as figure 10.13 draws it, flat, its C–O bond pointing right: the alcohol + H₃O⁺ ⇌ (Étape
 * rapide: its O to an H of H₃O⁺, H–O to O⁺) the alkyloxonium ion + H₂O → (Étape lente: C–O to O) the carbocation, the
 * H of the β carbon toward the major alkene drawn, + H₂O ⇌ (Étape rapide: a lone pair of H₂O to that H, C–H to C–C⁺)
 * the alkene (E when it has two isomers) + H₃O⁺, the acid back. Short: the alcohol, H₂SO₄ conc. over the arrow and
 * Δ under, → the alkene + H₂O, H₂O optional. Concentrated, as the teacher's table has it (Compétition SN/E des Alcools:
 * dilute H₂SO₄ on a 2° is an SN1); H₃O⁺ drawn as figure 10.13 does (the teacher's choice, 2026-12-12). Null when crowded or without a choice to make (alkenesOf).
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawAlcoholE1({ d, a, short, choice }) {
  const s = aligned(d, a.c, a.h);
  const all = s && alkenesOf(s, 1, choice, true);
  if (!s || !all) return null;
  const [major] = all, o = /** @type {M.Atom} */ (M.findAtom(s, a.h.id));
  const oxonium = onium(s, o.id, 2);
  const bare = structuredClone(s);
  M.removeAtom(bare, o.id);
  /** @type {M.Atom} */ (M.findAtom(bare, a.c.id)).charge = 1;
  const cation = withH(bare, major.beta.id);
  if (!oxonium || crowded(cation.doc)) return null;
  const p = pen(s, { ...a, h: o, c: o });
  const r = p.molecule(s, undefined, true);
  if (short) {
    p.step(fr.mechanism.alcohol.concentrated, 'forward', fr.mechanism.heat);
    const alkene = p.molecule(major.doc, undefined, true); p.plus();
    return { ...mechanism(p.done(), [], null), optional: [p.water().id], ...(major.bond ? { stereo: [alkene.bond(major.bond)] } : {}) };
  }
  p.plus(); const acid = p.hydronium();
  p.step(fr.mechanism.fast, 'equilibrium');
  const ox = p.molecule(oxonium.doc, undefined, true);
  p.plus(); p.water();
  p.step(fr.mechanism.slow);
  const cp = p.molecule(cation.doc, undefined, true);
  p.plus(); const water = p.water();
  p.step(fr.mechanism.fast, 'equilibrium');
  const alkene = p.molecule(major.doc, undefined, true);
  p.plus(); const back = nucleophile('OH', 1, 1); p.molecule(back.doc, undefined, true);
  p.b.arrow({ mark: r.atom(o.id).lp[0] }, { atom: acid.h.id });
  p.b.arrow({ bond: acid.bond }, { atom: acid.o.id });
  p.b.arrow({ bond: ox.bond(/** @type {M.Bond} */ (M.bondBetween(oxonium.doc, a.c.id, o.id)).id) }, { atom: ox.atom(o.id).id });
  p.b.arrow({ mark: water.lp[0] }, { atom: cp.atom(cation.h).id });
  p.b.arrow({ bond: cp.bond(cation.bond) }, { bond: cp.bond(/** @type {M.Bond} */ (M.bondBetween(bare, a.c.id, major.beta.id)).id) });
  return { ...mechanism(p.done(), ['protonation', 'leaving', 'ionization', 'beta', 'double'], null), ...(major.bond ? { stereo: [alkene.bond(major.bond)] } : {}) };
}

/**
 * The E2 of a primary alcohol as figure 10.14 draws it, flat, its C–O bond pointing right and the H of its β carbon
 * drawn: the alcohol + H₂SO₄ → (its O to the H of H₂SO₄, H–O to O) H₂O, the base (an alcohol or the water of a
 * dehydration before, figure 10.14) + the alkyloxonium ion + HSO₄⁻ ⇌ (in one step: a lone pair of H₂O to the β H, C–H to
 * C–C, C–O to O) the alkene + H₃O⁺ + H₂O. Null when crowded. It has no short form: no Produit (stylesOf).
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawAlcoholE2({ d, a }) {
  const s = aligned(d, a.c, a.h);
  const all = s && alkenesOf(s, 2, false, true);
  if (!s || !all) return null;
  const [major] = all, o = /** @type {M.Atom} */ (M.findAtom(s, a.h.id));
  const r0 = withH(s, major.beta.id);
  const oxonium = onium(r0.doc, o.id, 2);
  if (!oxonium || crowded(r0.doc)) return null;
  const p = pen(s, { ...a, h: o, c: o });
  const r = p.molecule(r0.doc, undefined, true);
  p.plus();
  const acid = sulfuric(0), drawnAcid = p.molecule(acid.doc, undefined, true);
  p.step();
  // The base before the ion, beside its β H, as in drawE2: its arrow stays short.
  const base = p.water();
  p.plus(); const ox = p.molecule(oxonium.doc, undefined, true);
  p.plus(); p.molecule(sulfuric(-1).doc, undefined, true);
  p.step('', 'equilibrium');
  p.molecule(major.doc, undefined, true);
  p.plus(); const back = nucleophile('OH', 1, 1); p.molecule(back.doc, undefined, true);
  p.plus(); p.water();
  p.b.arrow({ mark: r.atom(o.id).lp[0] }, { atom: drawnAcid.atom(acid.h).id });
  p.b.arrow({ bond: drawnAcid.bond(acid.bond) }, { atom: drawnAcid.atom(acid.o).id });
  p.b.arrow({ mark: base.lp[0] }, { atom: ox.atom(r0.h).id });
  p.b.arrow({ bond: ox.bond(r0.bond) }, { bond: ox.bond(/** @type {M.Bond} */ (M.bondBetween(oxonium.doc, a.c.id, major.beta.id)).id) });
  p.b.arrow({ bond: ox.bond(/** @type {M.Bond} */ (M.bondBetween(oxonium.doc, a.c.id, o.id)).id) }, { atom: ox.atom(o.id).id });
  return mechanism(p.done(), ['protonation', 'leaving', 'beta', 'double', 'leaving'], null);
}

/** A copy of a drawing, an H drawn on an atom in its free direction: the copy, that H and its bond, by their ids. @param {M.Doc} d @param {string} at */
function withH(d, at) {
  const e = structuredClone(d), t = /** @type {M.Atom} */ (M.findAtom(e, at));
  const h = M.addAtom(e, { element: 'H', ...beyond(t, M.neighbors(e, at).map((n) => /** @type {M.Atom} */ (M.findAtom(e, n)))) });
  return { doc: e, h: h.id, bond: M.addBond(e, at, h.id).id };
}

/**
 * The alkenes of an elimination on the turned halide, its major checked: null without one, when crowded, or when the
 * product is asked for its choice (the Produit style) and there is nothing to choose: a single alkene without E and Z.
 * @param {M.Doc} s @param {1 | 2} order @param {boolean} choice @param {boolean} [alcohol] an alcohol's dehydration
 */
function alkenesOf(s, order, choice, alcohol = false) {
  const all = elimination(s, order, alcohol);
  return !all || crowded(all[0].doc) || (choice && all.length === 1 && !all[0].bond) ? null : all;
}

/**
 * An E2 as figure 9.17 draws it, flat: the base (Na⁺ left out) + the halide, its C–X bond pointing right and the H of
 * the β carbon toward the major alkene drawn, Δ over the arrow, → the alkene (E when it has two isomers, fixed) + the
 * base's conjugate acid + X⁻. One step: a lone pair of the base to that H, the C–H bond to the C–C bond, C–X to X.
 * Short: without arrows, the acid and X⁻ optional. Null when crowded or without a choice to make (alkenesOf).
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawE2({ d, a, x: nu, short, choice }) {
  const s = aligned(d, a.c, a.h);
  const all = s && alkenesOf(s, 2, choice);
  if (!s || !all) return null;
  const [major] = all, x = /** @type {M.Atom} */ (M.findAtom(s, a.h.id));
  const r0 = withH(s, major.beta.id);
  if (crowded(r0.doc)) return null;
  const p = pen(s, { ...a, h: x, c: x });
  const n = nucleophile(nu, -1, -1);
  const base = p.molecule(n.doc, undefined, true).atom(n.id);
  p.plus();
  const r = p.molecule(r0.doc, undefined, true);
  p.step(fr.mechanism.halide.e2[nu][1]);
  const alkene = p.molecule(major.doc, undefined, true);
  const b = nucleophile(nu, 0, 1);
  p.plus(); const acid = p.molecule(b.doc, undefined, true).atom(b.id).id;
  p.plus(); const ion = p.halide(x.element).id;
  if (!short) {
    p.b.arrow({ mark: base.lp[0] }, { atom: r.atom(r0.h).id });
    p.b.arrow({ bond: r.bond(r0.bond) }, { bond: r.bond(/** @type {M.Bond} */ (M.bondBetween(s, a.c.id, major.beta.id)).id) });
    p.b.arrow({ bond: r.bond(/** @type {M.Bond} */ (M.bondBetween(s, a.c.id, x.id)).id) }, { atom: r.atom(x.id).id });
  }
  return { ...mechanism(p.done(), short ? [] : ['beta', 'double', 'leaving'], null), optional: short ? [acid, ion] : [], ...(major.bond ? { stereo: [alkene.bond(major.bond)] } : {}) };
}

/**
 * An E1 as figure 9.23 draws it, flat, in two steps: the halide, its C–X bond pointing right, → (Étape lente) the
 * carbocation, the H of the β carbon toward the major alkene drawn, + the solvent + X⁻ (C–X to X); → (Étape rapide) the
 * alkene (E when it has two isomers, fixed) + the solvent's conjugate acid + X⁻ (a lone pair of the solvent to that H,
 * the C–H bond to the C–C⁺ bond); X⁻ may be left out past its step. Short: the halide + the solvent, Δ, → the alkene,
 * the acid and X⁻ optional. Null when crowded or without a choice to make (alkenesOf).
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawE1({ d, a, x: nu, short, choice }) {
  const s = aligned(d, a.c, a.h);
  const all = s && alkenesOf(s, 1, choice);
  if (!s || !all) return null;
  const [major] = all, x = /** @type {M.Atom} */ (M.findAtom(s, a.h.id));
  const bare = structuredClone(s);
  M.removeAtom(bare, x.id);
  /** @type {M.Atom} */ (M.findAtom(bare, a.c.id)).charge = 1;
  const cation = withH(bare, major.beta.id);
  if (crowded(cation.doc)) return null;
  const p = pen(s, { ...a, h: x, c: x });
  const solvent = (charge = 0) => { const n = nucleophile(nu, charge, 1); return p.molecule(n.doc, undefined, true).atom(n.id); };
  const r = p.molecule(s, undefined, true);
  if (short) {
    p.plus(); solvent(); p.step(fr.mechanism.heat);
  } else {
    p.step(fr.mechanism.slow);
    const cp = p.molecule(cation.doc, undefined, true);
    p.plus(); const water = solvent(); p.plus(); p.halide(x.element);
    p.step(fr.mechanism.fast);
    p.b.arrow({ bond: r.bond(/** @type {M.Bond} */ (M.bondBetween(s, a.c.id, x.id)).id) }, { atom: r.atom(x.id).id });
    p.b.arrow({ mark: water.lp[0] }, { atom: cp.atom(cation.h).id });
    p.b.arrow({ bond: cp.bond(cation.bond) }, { bond: cp.bond(/** @type {M.Bond} */ (M.bondBetween(bare, a.c.id, major.beta.id)).id) });
  }
  const alkene = p.molecule(major.doc, undefined, true);
  p.plus(); const acid = solvent(1).id; p.plus(); const ion = p.halide(x.element).id;
  return { ...mechanism(p.done(), short ? [] : ['ionization', 'beta', 'double'], null), optional: short ? [acid, ion] : [ion], ...(major.bond ? { stereo: [alkene.bond(major.bond)] } : {}) };
}

/**
 * A small molecule, its atoms [element, x, y, charge] and bonds [atom, atom, order], in units of a bond.
 * @param {[string, number, number, number?][]} atoms @param {[number, number, (1 | 2)?][]} bonds
 */
function small(atoms, bonds) {
  const doc = M.emptyDoc();
  const ids = atoms.map(([element, x, y, charge = 0]) => M.addAtom(doc, { element, x: M.r2(x * L), y: M.r2(y * L), charge }).id);
  return { doc, ids, bonds: bonds.map(([i, j, order = 1]) => M.addBond(doc, ids[i], ids[j], order).id) };
}
/** FeX₃ or AlCl₃, its X up, right and down; FeX₄⁻ or AlCl₄⁻ with a fourth on the left (ids[4], bonds[3]). @param {string} x @param {string} m @param {boolean} [four] */
const lewis = (x, m, four = false) => small([[m, 0, 0, four ? -1 : 0], [x, 0, -1], [x, 1, 0], [x, 0, 1], ...(four ? [/** @type {[string, number, number]} */ ([x, -1, 0])] : [])],
  [[0, 1], [0, 2], [0, 3], ...(four ? [/** @type {[number, number]} */ ([4, 0])] : [])]);
// sin 60° and cos 60°, for the 120° of a carbocation or a C=O (GR-3.2.1).
const S60 = Math.sqrt(3) / 2;

/**
 * What benzene attacks in each variant (SPEC, Composés aromatiques; the teacher's table « Types de SE+ »), drawn
 * already made, its attacked atom on the left (to): the complex X–X⁺–MX₃⁻ (figure 8.11) or R–Cl⁺–AlCl₃⁻ of a primary
 * halide (figure 8.14), whose bond to X⁺ or Cl⁺ breaks toward it (breaks, gets); NO₂⁺, a π bond of N=O toward an O
 * (figure 8.12); HSO₃⁺ (figure 8.13); a carbocation or an acylium ion, R–C⁺=O, with AlCl₄⁻ beside it (spectator).
 * @param {string} sear @param {string} x the variant
 */
function electrophileOf(sear, x) {
  if (sear === 'X') {
    const [h, m] = [x.slice(0, 2), x.slice(2)];
    const e = small([[h, -2, 0], [h, -1, 0, 1], [m, 0, 0, -1], [h, 0, -1], [h, 1, 0], [h, 0, 1]], [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5]]);
    return { e, to: e.ids[0], breaks: e.bonds[0], gets: e.ids[1], spectator: null };
  }
  if (sear === 'NO2') {
    const e = small([['O', 0, 0], ['N', 1, 0, 1], ['O', 2, 0]], [[0, 1, 2], [1, 2, 2]]);
    return { e, to: e.ids[1], breaks: e.bonds[1], gets: e.ids[2], spectator: null };
  }
  if (sear === 'SO3H') {
    const e = small([['S', 0, 0, 1], ['O', 0, -1], ['O', 0, 1], ['O', 1, 0]], [[0, 1, 2], [0, 2, 2], [0, 3]]);
    return { e, to: e.ids[0], breaks: '', gets: '', spectator: null };
  }
  if (sear === 'R' && (x === 'Me' || x === 'Et')) {
    // The CH₃ of the ethyl up left of its CH₂, 120° from the C–Cl bond.
    const e = small([['C', 0, 0], ['Cl', 1, 0, 1], ['Al', 2, 0, -1], ['Cl', 2, -1], ['Cl', 3, 0], ['Cl', 2, 1], ...(x === 'Et' ? [/** @type {[string, number, number]} */ (['C', -0.5, -S60])] : [])],
      [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5], ...(x === 'Et' ? [/** @type {[number, number]} */ ([0, 6])] : [])]);
    return { e, to: e.ids[0], breaks: e.bonds[0], gets: e.ids[1], spectator: null };
  }
  // A carbocation, its methyls at 120°; an acylium ion straight (sp), R–C⁺=O as the teacher's table writes it: its +
  // above or below C⁺, where render.js finds room, not left of it against the + before it.
  const e = sear === 'R' ? small([['C', 0, 0, 1], ['C', 0.5, -S60], ['C', 0.5, S60], ...(x === 'tBu' ? [/** @type {[string, number, number]} */ (['C', -1, 0])] : [])],
    [[0, 1], [0, 2], ...(x === 'tBu' ? [/** @type {[number, number]} */ ([0, 3])] : [])])
    : small([['C', 0, 0, 1], ['O', 1, 0], ['C', -1, 0], ...(x === 'Et' ? [/** @type {[string, number, number]} */ (['C', -1.5, -S60])] : [])],
      [[0, 1, 2], [0, 2], ...(x === 'Et' ? [/** @type {[number, number]} */ ([2, 3])] : [])]);
  return { e, to: e.ids[0], breaks: '', gets: '', spectator: lewis('Cl', 'Al', true) };
}

/**
 * An aromatic substitution, step 2, as the teacher wants it (SPEC, Composés aromatiques; figures 8.8, 8.11 to 8.15),
 * on two lines titled as the textbook's:
 * - benzene + what it attacks (electrophileOf) → (a π bond of the ring toward its atom; the bond that breaks, if any)
 *   form 1 of the benzenium ion + the base → (the base to the H of the sp³ carbon; C–H to C–C⁺) the product + what
 *   the base became, and the Lewis acid given back. The base: what is left of a complex, MX₄⁻ or AlCl₄⁻; AlCl₄⁻
 *   beside a carbocation or an acylium ion; H₂O, as the table writes it, for NO₂⁺ and HSO₃⁺, or HSO₄⁻ (hso4), which
 *   the teacher accepts for HSO₃⁺;
 * - form 1 ↔ form 2 ↔ form 3, the double bond next to C⁺ toward the bond it makes with it.
 * The product is the last state of the first line (Mechanism.product). Short (Produit): benzene, the conditions over
 * the arrow, an acyl chloride drawn there and AlCl₃ under it, → the product + HX or H₂O, optional.
 * @param {Draft} draft @param {boolean} [hso4] @returns {Mechanism}
 */
function drawAromatic({ x, short, conditions: [above, below], reaction }, hso4 = false) {
  const sear = /** @type {{sear: string}} */ (NET[reaction]).sear, group = groupOf(sear, x);
  const at = (/** @type {number} */ form) => /** @type {NonNullable<ReturnType<typeof arene>>} */ (arene(form ? group : '', /** @type {0 | 1 | 2 | 3} */ (form)));
  const bz = at(0), forms = [1, 2, 3].map(at), out = /** @type {NonNullable<ReturnType<typeof arene>>} */ (arene(group, 0));
  // pen() wants an alkene: benzene's C0, on its right, faces the reagents.
  const c0 = /** @type {M.Atom} */ (M.findAtom(bz.doc, bz.c[0]));
  const page = () => pen(bz.doc, /** @type {Addition} */ (/** @type {unknown} */ ({ h: c0, c: c0 })));
  const halogen = sear === 'X' ? x.slice(0, 2) : 'Cl', metal = sear === 'X' ? x.slice(2) : 'Al';
  const water = sear === 'NO2' || sear === 'SO3H';
  if (short) {
    const p = page();
    p.molecule(bz.doc, undefined, true);
    // The acyl chloride over the arrow, as the exam scheme draws it: C=O up, Cl down right, R down left.
    const acyl = sear === 'COR' ? small([['C', 0, 0], ['O', 0, -1], ['Cl', S60, 0.5], ['C', -S60, 0.5], ...(x === 'Et' ? [/** @type {[string, number, number]} */ (['C', -2 * S60, 0])] : [])],
      [[0, 1, 2], [0, 2], [0, 3], ...(x === 'Et' ? [/** @type {[number, number]} */ ([3, 4])] : [])]).doc : undefined;
    p.step(above, 'forward', below, acyl && reduced(acyl));
    p.molecule(out.doc, undefined, true); p.plus();
    const by = water ? [p.water().id] : (({ h, x: hal }) => [h.id, hal.id])(p.hx(halogen));
    return { ...mechanism(p.done(), [], null), optional: by };
  }
  const A = fr.mechanism.aromatic;
  // Line 1: step 2a, then 2b.
  const l1 = page();
  const ben = l1.molecule(bz.doc, undefined, true);
  l1.plus();
  const { e, to, breaks, gets, spectator } = electrophileOf(sear, x);
  const el = l1.molecule(e.doc, undefined, true);
  if (spectator) { l1.plus(); l1.molecule(spectator.doc, undefined, true); }
  l1.step(fr.mechanism.slow);
  const f1 = l1.molecule(forms[0].doc, undefined, true);
  l1.plus();
  // The base and the atom whose electrons go to the H: a lone pair of H₂O or of HSO₄⁻'s O⁻, or the M–X bond of MX₄⁻.
  const acid = hso4 ? sulfuric(-1) : null, four = water ? null : lewis(halogen, metal, true);
  const base = acid ? l1.molecule(acid.doc, undefined, true) : four ? l1.molecule(four.doc, undefined, true) : null;
  const w = base ? null : l1.water();
  l1.step(fr.mechanism.fast);
  l1.molecule(out.doc, undefined, true); l1.plus();
  if (water) { if (acid) l1.molecule(sulfuric(0).doc, undefined, true); else l1.hydronium(); } else { l1.hx(halogen); l1.plus(); l1.molecule(lewis(halogen, metal).doc, undefined, true); }
  const h = f1.atom(forms[0].h).id;
  /** @type {[string, import('../model.js').Anchor, import('../model.js').Anchor, [string, string] | null][]} */
  const moves = [
    ['ring', { bond: ben.bond(bz.ring[0]) }, { atom: el.atom(to).id }, [ben.atom(bz.c[0]).id, el.atom(to).id]],
    ...(breaks ? [/** @type {typeof moves[number]} */ ([sear === 'NO2' ? 'nitronium' : 'leaving', { bond: el.bond(breaks) }, { atom: el.atom(gets).id }, null])] : []),
    !base ? ['proton', { mark: /** @type {{lp: string[]}} */ (w).lp[0] }, { atom: h }, [/** @type {{id: string}} */ (w).id, h]]
      : acid ? ['proton', { mark: base.atom(acid.o).lp[0] }, { atom: h }, [base.atom(acid.o).id, h]]
        : ['proton', { bond: base.bond(/** @type {{bonds: string[]}} */ (four).bonds[3]) }, { atom: h }, [base.atom(/** @type {{ids: string[]}} */ (four).ids[4]).id, h]],
    ['aromatic', { bond: f1.bond(forms[0].ch) }, { bond: f1.bond(forms[0].ring[0]) }, [f1.atom(forms[0].c[0]).id, f1.atom(forms[0].c[1]).id]],
  ];
  for (const [, from, to2] of moves) l1.b.arrow(from, to2);
  // Line 2: the three forms; the + moves from C1 to C3 to C5.
  const l2 = page();
  const g = forms.map((f, k) => { if (k) l2.step('', 'resonance'); return l2.molecule(f.doc, undefined, true); });
  /** @type {[number, number, number][]} */
  const shifts = [[0, 2, 1], [1, 4, 3]]; // form, the C=C that moves, the C–C⁺ it becomes
  for (const [k, from, to2] of shifts) l2.b.arrow({ bond: g[k].bond(forms[k].ring[from]) }, { bond: g[k].bond(forms[k].ring[to2]) });
  const { doc, at: id } = stack([l1.done(), l2.done()], A.lines);
  const pairs = [...moves.map(([, , , p]) => (p ? /** @type {[string, string]} */ ([id(0, p[0]), id(0, p[1])]) : null)),
    ...shifts.map(([k, , to2]) => /** @type {[string, string]} */ ([id(1, g[k].atom(forms[k].c[to2]).id), id(1, g[k].atom(forms[k].c[to2 + 1]).id)]))];
  const ch = Object.fromEntries(pairs.flatMap((p, i) => (p ? [[i, p]] : [])));
  // Form 1 of the second line draws again what step 2a makes: given, it would tell it (SPEC).
  return { ...mechanism(doc, [...moves.map(([role]) => role), 'shift', 'shift'], ch), titles: A.steps, names: A.states, product: 2, again: [3] };
}

/**
 * A reaction whose mechanism the course leaves out, as its global reaction: the alkene or alkyne, the conditions
 * over and under the arrow as the textbook writes them, the products that reactions.js makes, left to right with +
 * between, from the substrate drawn in zigzag (bent: an alkyne's products have no sp carbon left).
 * Null when two atoms of a product would stand on top of each other.
 * @param {Draft} draft @returns {Mechanism | null}
 */
function drawPlain({ d, a, x, reaction, conditions: [above, below], bent }) {
  const out = /** @type {M.Doc} */ (outcome(bent, reaction, x || undefined));
  if (crowded(out)) return null;
  const molecules = parts(out, out.atoms.map((t) => t.id)).map((m) => m.ids);
  const p = pen(d, a);
  p.alkene();
  // A Grignard's oxirane or ester drawn over the arrow, the rest of its conditions under it, as a route writes them.
  if (reaction === 'grignard' && DRAWN.includes(x)) p.step('', 'forward', fr.synthesis.partners.grignard.over[1], reduced(/** @type {M.Doc} */ (partnerDrawing(x))));
  else p.step(above, 'forward', below);
  const leftmost = (/** @type {string[]} */ ids) => Math.min(...ids.map((id) => p.turn(/** @type {M.Atom} */ (M.findAtom(out, id))).x));
  const stereo = molecules.sort((u, v) => leftmost(u) - leftmost(v)).flatMap((ids, k) => { if (k) p.plus(); return fixed(bent, reaction, ids, p.molecule(out, ids)); });
  return { ...mechanism(p.done(), [], null), stereo };
}

/**
 * The centres and the C=C a reaction fixes (reactions.js fixes) in one of its products, by their ids once the pen drew it.
 * @param {M.Doc} d the substrate @param {Reaction} reaction @param {string[]} ids the atoms of one of its products
 * @param {{atom: (id: string) => {id: string}, bond: (id: string) => string}} drawn what the pen made of it
 */
const fixed = (d, reaction, ids, drawn) => fixes(d, reaction).flatMap((id) => {
  const b = M.findBond(d, id);
  return b ? (ids.includes(b.a) ? [drawn.bond(id)] : []) : ids.includes(id) ? [drawn.atom(id).id] : [];
});

/** Conditions over and under an arrow as a title writes them: « 1) BH₃ 2) H₂O₂, OH⁻ », « H₂, Pt ». @param {string[]} conditions */
export const written = (conditions) => conditions.filter(Boolean).join(conditions[0].startsWith('1)') ? ' ' : ', ');

/**
 * The four conditions of a Réactifs item: the reaction's, and those of three other reactions of its family that do
 * not give these products on this substrate, stereo included (never two ways to the same products; Na in NH₃
 * against Lindlar), even those the table leaves undecided (two products, a rearrangement); the right one in a place
 * that changes with k. Each with what it takes (x), as its text writes it.
 * @param {M.Doc} d @param {Reaction} reaction @param {string} text its conditions @param {number} k
 * @param {string} [x] what the item's own reaction takes (a Grignard reagent's electrophile)
 * @returns {NonNullable<Item['choices']>}
 */
function choose(d, reaction, text, k, x) {
  const mine = /** @type {M.Doc} */ (outcome(d, reaction, x || undefined));
  // Only reactions with conditions to write (not the Voie, which has none of its own); a way whose conditions change
  // with what it takes at its own, so that they say what it gives (NaI, acétone: the iodoalkane).
  const others = REACTIONS.flatMap((r) => {
    const way = WAYS[r] ?? {}, y = way.conditions && way.x?.(k);
    if (r === reaction || familyOf(r) !== familyOf(reaction) || !(way.conditions || r in fr.mechanism.conditions)) return [];
    const out = outcome(d, r, y || undefined);
    if (out && sameProducts(mine, out, fixes(d, reaction))) return [];
    return [{ reaction: r, text: written(way.conditions?.(y || '') ?? /** @type {Record<string, string[][]>} */ (fr.mechanism.conditions)[r][0]), x: y, acts: !!out }];
  });
  // Reactions written alike are one button, the one that acts on this substrate: H₂SO₄ conc., Δ is the E2 of a 1° and
  // the E1 of a 2° or 3° (the teacher's table, Compétition SN/E des Alcools).
  /** @type {Map<string, (typeof others)[number]>} */
  const alike = new Map();
  for (const o of others) if (o.text !== text && (!alike.has(o.text) || (o.acts && !alike.get(o.text)?.acts))) alike.set(o.text, o);
  const pool = [...alike.values()].map(({ acts, ...o }) => o);
  const start = k % pool.length;
  const list = [...pool.slice(start), ...pool.slice(0, start)].slice(0, 3);
  list.splice(k % 4, 0, { reaction, text, x });
  return list;
}

/**
 * The drawing with its arrows' roles and the C–H bond a π arrow forms (the first arrow's, or several by place).
 * @param {M.Doc} doc @param {string[]} roles @param {[string, string] | Record<number, [string, string]> | null} ch
 */
const mechanism = (doc, roles, ch) => ({
  doc, roles: Object.fromEntries(doc.curvedArrows.map((c, i) => [c.id, roles[i]])),
  forms: Object.fromEntries(Object.entries(Array.isArray(ch) ? { 0: ch } : ch ?? {}).map(([i, pair]) => [doc.curvedArrows[Number(i)].id, pair])),
});

/**
 * The mechanism with states taken away (their atoms and their + signs, the room kept between the reaction
 * arrows of their line) and only the curved arrows of the steps kept.
 * @param {M.Doc} doc @param {number[]} states @param {number[]} keep
 */
function hide(doc, states, keep) {
  const d = structuredClone(doc);
  const { arrows, states: atoms, steps, line, ys } = M.regions(d);
  const stateOf = (/** @type {string} */ id) => atoms.findIndex((s) => s.includes(id));
  // An arrow belongs to the step that leaves the state its electrons are in.
  d.curvedArrows = d.curvedArrows.filter((c) => keep.includes(steps.findIndex((s) => s.from === stateOf(atomsOf(d, c.from)[0])) + 1));
  const lineOf = (/** @type {number} */ y) => ys.reduce((best, v, i) => (Math.abs(v - y) < Math.abs(ys[best] - y) ? i : best), 0);
  for (const k of states) {
    for (const id of atoms[k]) M.removeAtom(d, id);
    const before = steps.findIndex((s) => s.to === k), next = steps.findIndex((s) => s.from === k);
    const lo = before < 0 ? -Infinity : Math.max(arrows[before].x1, arrows[before].x2), hi = next < 0 ? Infinity : Math.min(arrows[next].x1, arrows[next].x2);
    // A line's title (stack's, the only text with a size) stays, over the state that opens its line or not.
    d.texts = d.texts.filter((t) => t.size || t.x < lo || t.x > hi || lineOf(t.y) !== line[k]);
  }
  return d;
}

/**
 * A dihalide for a double dehydrohalogenation (9.6), from an alkyne of the reservoir, which it gives back: 2 HBr on
 * it, geminal (figure 7.35), or Br₂ on its cis alkene, vicinal, every other one (k); named, drawn in zigzag. Null when
 * the namer leaves it out, or when it would not give one alkyne.
 * @param {M.Doc} bent the alkyne in zigzag @param {number} k its place in the series' order
 */
function dihalide(bent, k) {
  const cis = k % 2 ? null : outcome(bent, 'alkynelindlar');
  const d = k % 2 ? outcome(bent, 'alkynehx') : cis && outcome(cis, 'halogenation');
  if (!d || !dehydrohalogenation(d)) return null;
  try { return { doc: d, bent: d, name: nameOf(toGraph(d)).name }; } catch (e) { if (e instanceof NamingError) return null; throw e; }
}

/** The recipe a reaction draws its substrates from (pools.js): the dihalides, a halide's reaction, from the alkynes. @param {Reaction} reaction */
const recipeOf = (reaction) => (reaction === 'dehydrohalogenation' ? 'alkynes'
  : ({ alkane: 'substrateAlkanes', halide: 'substrateHalides', alcohol: 'substrateAlcohols', alkyne: 'alkynes' })[/** @type {string} */ (familyOf(reaction))] ?? 'alkenes');

/**
 * The substrates of a reaction in an order drawn from the seed (SPEC, Réservoirs de substrats): each molecule of its
 * recipe's reservoir once (pools.js), every one with the same chance to come early, drawn when reached. The
 * dihalides, each from an alkyne of the reservoir. An addition whose stereo shows on a ring: every other alkene
 * followed, while there are some, by a cycloalkene whose two centres it fixes (figure 7.21), and only those.
 * @param {Reaction} reaction @param {number} seed @param {(s: {doc: M.Doc}) => boolean} fixing
 * @returns {Generator<{doc: M.Doc, bent: M.Doc, name: string}>}
 */
function* substrates(reaction, seed, fixing) {
  const r = random(seed * 53);
  /** @param {string} recipe */
  const order = (recipe) => shuffled(r, POOLS[recipe]);
  const recipe = recipeOf(reaction);
  if (recipe === 'alkynes') {
    for (const [k, s] of order('alkynes').entries()) {
      const a = /** @type {{doc: M.Doc, bent: M.Doc, name: string}} */ (alkyne(s));
      const d = reaction === 'dehydrohalogenation' ? dihalide(a.bent, k) : a;
      if (d) yield d;
    }
    return;
  }
  const drawn = (/** @type {string} */ family, /** @type {number} */ s) => { const m = /** @type {{doc: M.Doc, name: string}} */ (molecule(family, s)); return { doc: m.doc, bent: m.doc, name: m.name }; };
  const rings = recipe === 'alkenes' ? order('substrateCycloalkenes').map((s) => drawn('substrateCycloalkenes', s)).filter(fixing) : [];
  let k = 0;
  for (const s of order(recipe)) {
    const m = drawn(recipe, s);
    if (recipe === 'alkenes' && fixing(m)) continue;
    yield m;
    if (k++ % 2 && rings.length) yield /** @type {typeof m} */ (rings.shift());
  }
}

// The four paths of a Voie item, in the order of its buttons.
const PATHS = /** @type {Reaction[]} */ (['sn2', 'sn1', 'e2', 'e1']);
// The cases of the course's table (Compétition SN/E) a Voie item asks for in turn, by their major path, heated or not:
// SN2 (a strong nucleophile on a primary), SN1 (the solvent alone), E2 (a strong nucleophile on a secondary or tertiary),
// E2 heated (whatever the class). E1 is never the major one: its button stays, never right.
const CASES = /** @type {[Reaction, boolean][]} */ ([['sn2', false], ['sn1', false], ['e2', false], ['e2', true]]);

/**
 * A Voie series (exercise 9.8, by the course's table): each item a halide and its conditions, taken from its path drawn
 * as its product (no alkene to choose asked: a primary's E2 has one), when the table makes that path the major one
 * (reactions.js pathOf); the four paths to choose from, then that product to draw.
 * @param {number} seed @param {number} count @returns {Item[]}
 */
function pathways(seed, count) {
  /** @type {Item[]} */
  const items = [];
  for (let k = 0; items.length < count; k++) {
    if (k > 100 * count) throw new Error('mechanism: no competition-pathway');
    const [path, heated] = CASES[(seed + items.length) % CASES.length];
    const [it] = series(`${path}-pathway`, seed * 31 + k, 1).items;
    if (items.some((u) => u.alkene === it.alkene) || pathOf(it.cation, it.x, path === 'sn1', heated) !== path) continue;
    // The conditions as the table's columns write them, in the title: the protic solvent alone; a strong nucleophile in
    // its aprotic solvent (an SN2's), Δ when heated. Nothing over the arrow, which the path's own drawing wrote.
    const [nu, solvent] = fr.mechanism.halide.sn2[it.x] ?? [];
    const reagent = path === 'sn1' ? fr.mechanism.halide.sn1[it.x] : `${nu} (${solvent}${heated ? `, ${fr.mechanism.heat}` : ''})`;
    for (const doc of [it.given, it.answer.doc]) doc.reactionArrows[0].above = '';
    items.push({ ...it, style: 'pathway', reagent, heated, choices: PATHS.map((r) => ({ reaction: r, text: fr.mechanism.pathway.names[r] })) });
  }
  return items;
}

/**
 * A mixed series (SPEC, Séries mélangées): each question draws its reaction, then a style it allows (mixStyles), and
 * comes in the order drawn. A family's reactions, each at most twice and never twice in a row; the méli-mélos, ten
 * different reactions, among those whose mechanism is learned (mech) or all. Never the same question twice: the same
 * reaction, molecule, conditions and style, not the molecule alone, benzene being every aromatic's substrate. Each item
 * is one of its reaction's own series, checked as there.
 * @param {string} scope a family, 'mech' or 'all' @param {number} seed @param {number} count @returns {Item[]}
 */
function mixed(scope, seed, count) {
  const rand = random(seed);
  const pool = scope === 'all' ? [...REACTIONS] : scope === 'mech' ? REACTIONS.filter((r) => stylesOf(r).includes('arrows')) : REACTIONS.filter((r) => familyOf(r) === scope);
  const every = [...pool];
  const once = scope === 'all' || scope === 'mech';
  /** @type {Item[]} */
  const items = [];
  // The reaction each item was drawn for: a Voie item is filed under its path (Élimination (E2)), not the competition.
  /** @type {Reaction[]} */
  const drawn = [];
  const seen = new Set();
  // A family's: a reaction twice a ten at most (5 times out of 25; SPEC, Dix ou vingt-cinq questions).
  const most = Math.ceil((2 * count) / 10);
  for (let k = 0; items.length < count; k++) {
    if (k > 50 * count) throw new Error(`mechanism: no mix-${scope}`);
    // Each reaction once; all asked (25 out of the 23 mechanisms), the draw starts again on all, but the one just asked.
    if (once && !pool.length) pool.push(...every.filter((r) => r !== drawn.at(-1)));
    const free = once ? pool : pool.filter((r) => drawn.filter((x) => x === r).length < most && r !== drawn.at(-1));
    // A dead end, the only free reaction being the one just asked: the draw starts again, the same for the same seed.
    if (!free.length) { items.length = 0; drawn.length = 0; seen.clear(); continue; }
    const reaction = once ? pool.splice(Math.floor(rand() * pool.length), 1)[0] : free[Math.floor(rand() * free.length)];
    const styles = mixStyles(reaction);
    const style = styles[Math.floor(rand() * styles.length)];
    const [it] = series(`${reaction}-${style}`, seed * 131 + k, 1).items;
    const question = `${it.reaction}|${it.alkene}|${it.reagent}|${it.style}`;
    if (seen.has(question)) { if (once) pool.push(reaction); continue; }
    seen.add(question);
    items.push(it);
    drawn.push(reaction);
  }
  return items;
}

/**
 * A series of a reaction in one style, or going from arrows to whole mechanisms; the same seed gives everyone
 * the same series.
 * @param {string} level one of LEVELS @param {number} seed @param {number} [count] @returns {{level: string, seed: number, items: Item[]}}
 */
export function series(level, seed, count = 10) {
  if (level.startsWith('mix-')) return { level, seed, items: mixed(level.slice(4), seed, count) };
  const [reaction, chosen] = /** @type {[Reaction, string]} */ (level.split('-'));
  if (reaction === 'competition') return { level, seed, items: pathways(seed, count) };
  const way = WAYS[reaction] ?? {};
  const plain = !way.draw;
  // An addition whose stereo shows on a ring (syn or anti): cycloalkenes too, for one item in three.
  const onRing = familyOf(reaction) === 'alkene' && 'stereo' in NET[reaction];
  /** @type {Item[]} */
  const items = [];
  const seen = new Set();
  // Benzene's substitutions take benzene alone (SPEC, Composés aromatiques): their items differ by their variant only.
  const arene0 = familyOf(reaction) === 'aromatic' ? /** @type {M.Doc} */ (arene('', 0)?.doc) : null;
  // The other alkenes leave the stereo out: one substrate in three, while there are some, a cycloalkene whose two
  // centres the reaction fixes (substrates).
  const fixing = (/** @type {{doc: M.Doc}} */ s) => onRing && fixes(s.doc, reaction).length > 0;
  /**
   * The substrates, each one refused by a question (Cl₂ where only Br₂ applies, a style it cannot have) tried once more
   * at the next: dropped there, it would lose its chance to those any question takes (SPEC, Réservoirs de substrats).
   * @template T @param {Iterable<T>} pool @returns {Generator<T>}
   */
  function* retried(pool) {
    /** @type {T[]} */
    const held = [];
    for (const s of pool) {
      const n = items.length;
      yield s;
      if (items.length === n) { held.push(s); continue; }
      for (const h of held.splice(0)) yield h;
    }
  }
  for (let pass = 0; items.length < count; pass++) {
    if (pass > 1) throw new Error(`mechanism: no ${level} after its reservoir twice`);
    // The reservoir gone through (a series of 25 of a few alkanes or alkynes): a substrate comes back with another
    // reagent or in another style, never the same question (SPEC, Dix ou vingt-cinq questions).
    const again = pass > 0;
    const pool = arene0 ? Array(count).fill({ doc: arene0, bent: arene0, name: nameOf(toGraph(arene0)).name }) : substrates(reaction, seed, fixing);
    for (const { doc: d, bent, name } of retried(pool)) {
      if (items.length >= count) break;
      if (seen.has(name) && !arene0 && !again) continue;
      const i = items.length;
      // Gone through once, a reagent the substrate was not asked with yet, and that the reaction takes with it, when
      // the reaction has another (Br₂ after Cl₂, or Br₂ where Cl₂ leaves no choice).
      const xs = [0, 1].map((k) => way.x?.(seed + i + k) ?? '');
      const fits = (/** @type {string} */ v) => { const t = addition(d, reaction, v); return !!t && !way.skip?.(d, t); };
      const x = (again && xs.find((v) => !seen.has(`${name}|${v}`) && fits(v))) || xs[0];
      const a = addition(d, reaction, x);
      if (!a || way.skip?.(d, a)) continue;
      // At most one item in three with wedges.
      if (fixing({ doc: d }) && 3 * items.filter((t) => t.answer.stereo?.length).length >= i + 1) continue;
      // Progressive: a style the reaction has not (Réactifs, for the alkynes) gives the product to draw.
      // Over 25 questions, the climb of ten stretched: question i takes the style of question ⌊i × 10 / count⌋.
      const turn = (way.progressive ?? (plain ? PLAIN_PROGRESSIVE : PROGRESSIVE))[Math.floor((i * 10) / count)];
      const style = chosen !== 'progressive' ? /** @type {Style} */ (chosen) : stylesOf(reaction).includes(turn) ? turn : 'product';
      // Produit asks where each group goes: at most one item in three where either way gives the same product
      // (éthène, cyclohexène), unless its stereo shows; or which oxidant: a secondary alcohol, whose ketone both give.
      const bare = (/** @type {M.Doc} */ s) => ('oxidize' in NET[reaction] ? oxidation(s, false)?.cation === 'secondary' : !!sides(s, reaction)?.even && !fixes(s, reaction).length);
      const shown = items.filter((t) => t.style === 'product');
      if (style === 'product' && bare(d) && 3 * shown.filter((t) => bare(t.substrate)).length >= shown.length + 1) continue;
      const ways = /** @type {Record<string, string[][]>} */ (fr.mechanism.conditions)[reaction] ?? [];
      const conditions = way.conditions?.(x) ?? ways[(seed + i) % (ways.length || 1)];
      const once = !!way.once && i % 2 === 1;
      // Methyl, ethyl or propyl; methanal, ethanal or propanone: ten carbons at most in all (an alkyne of 8, the first two).
      const prey = way.prey ? electrophile(way.prey, 1 + ((seed + i) % Math.min(3, 10 - d.atoms.filter((t) => t.element === 'C').length)), x) : null;
      /** @type {Draft} */
      const draft = { d, bent, a, x, short: style === 'product' || style === 'pathway', choice: style === 'product', once, prey, conditions, reaction };
      const answer = (way.draw ?? drawPlain)(draft);
      if (!answer) continue;
      const also = way.also && !draft.short ? way.also(draft) : null;
      const { states: all, steps: arrows } = M.regions(answer.doc);
      // What a step makes, and a state that draws it again on its own line (a benzenium ion's form 1, an enol), drawn by
      // the student.
      const later = arrows.map((_, k) => k + 1), made = [...arrows.map((s) => s.to), ...(answer.again ?? [])];
      // What each style takes away: the curved arrows, what each step makes, the product or the alkene. The arrows
      // given are those that leave a state still drawn: step 1's on one line, each line's on several.
      const states = { arrows: [], structures: made, complete: made, product: [all.length - 1], pathway: [all.length - 1], reagents: [], substrate: [0] }[style];
      const keep = style === 'structures' ? later.filter((s) => !states.includes(arrows[s - 1].from)) : [];
      const given = hide(answer.doc, states, keep);
      // Réactifs: the whole reaction, a « ? » over its arrow; a partner drawn over it goes with its conditions.
      if (style === 'reagents') {
        Object.assign(given.reactionArrows[0], { above: '?', below: '' });
        for (const t of [...given.atoms]) if (!all.some((s) => s.includes(t.id))) M.removeAtom(given, t.id);
      }
      const last = all[answer.product ?? all.length - 1];
      // A mechanism names its organic product; a global reaction all its products, as the messages call them.
      const organic = M.component(answer.doc, /** @type {string} */ (last.find((id) => M.findAtom(answer.doc, id)?.element === 'C')));
      const called = plain ? named(answer.doc, last) : label(toGraph(answer.doc, organic));
      // A product the namer leaves out (a 3-(bromométhyl)heptane, with parentheses): another alkene.
      if (!called) continue;
      // The C=C an alkyne added to once keeps (Lindlar, Na in NH₃, one Br₂): (Z) for syn, (E) for anti.
      const product = (answer.stereo?.some((id) => M.findBond(answer.doc, id)) ? (/** @type {{stereo?: string}} */ (NET[reaction]).stereo === 'syn' ? '(Z)-' : '(E)-') : '') + called;
      const reagent = way.reagent ? way.reagent(draft) : written(conditions);
      const choices = style === 'reagents' ? choose(d, reaction, reagent, seed + i, x) : undefined;
      // Réactifs wants three conditions at least: with fewer reactions that apply (an alkyne), another substrate.
      if (choices && choices.length < 3) continue;
      const question = `${name}|${reagent}|${style}`;
      if (again && seen.has(question)) continue;
      seen.add(name).add(question).add(`${name}|${x}`);
      items.push({ reaction, style, alkene: name, reagent, x, product, cation: a.cation, substrate: d, given, answer, steps: style === 'arrows' || style === 'complete' ? later : [], choices, once,
        ...(also ? { also: [also] } : {}) });
    }
  }
  return { level, seed, items };
}
