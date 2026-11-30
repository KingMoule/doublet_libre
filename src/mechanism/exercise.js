// @ts-check
import { fr } from '../i18n/fr.js';
import * as M from '../model.js';
import { checkMechanism, checkSubstrate, label, named, parts, sameProducts, sameSet } from './check.js';
import { NET, RATES, elimination, familyOf, fixes, outcome, substitution, zE } from './reactions.js';
import { toGraph } from '../naming/graph.js';
import { chiral } from './stereo.js';

/**
 * What a mechanism exercise shows: the verdict on a drawing, with the first thing wrong and what to
 * outline, and the solution. Pure, so the editor only displays it.
 * @typedef {import('./generate.js').Item} Item
 * @typedef {{verdict: 'right' | 'wrong' | 'empty', title: string, lines: string[], ids: string[], marks?: {ids: string[], ok: boolean}[]}} Answer empty: nothing
 *   to check yet (a Voie item without its path); ids: what is wrong, outlined; marks: a map's molecules, each marked ✓ or ✗ beside it
 */

const X = fr.mechanism;
/** The molecules of a drawing, as graphs. @param {M.Doc} d */
const molecules = (d) => parts(d, d.atoms.map((a) => a.id)).map((m) => m.g);

/**
 * A Voie item (the course's table, Compétition SN/E): the path chosen first, a wrong one told why; then the product drawn, as in the Produit
 * style of that path.
 * @param {Item} item @param {M.Doc} doc @param {string} picked a path, or nothing yet @returns {Answer}
 */
export function answerPathway(item, doc, picked) {
  const P = X.pathway;
  if (!picked) return { verdict: 'empty', title: P.pick, lines: [], ids: [] };
  if (picked !== item.reaction) return { verdict: 'wrong', title: X.wrong, lines: [P.wrong(picked, item.reaction, item.cation, item.heated)], ids: [] };
  return answerMechanism(item, doc);
}

/**
 * The conditions chosen for a Réactifs item: right when the reaction turns the alkene into the products given,
 * whichever reaction it is, stereo included; otherwise what they would give, with its (Z) or (E).
 * @param {Item} item @param {string} picked a reaction of the table @returns {Answer}
 */
export function answerReagents(item, picked) {
  // Each choice with what it takes, as its text writes it (a Grignard reagent's electrophile, a decoy's nucleophile).
  const d = item.substrate, x = item.choices?.find((c) => c.reaction === picked)?.x || undefined;
  const out = outcome(d, picked, x), mine = outcome(d, item.reaction, item.x || undefined);
  if (out && mine && sameProducts(mine, out, fixes(d, item.reaction))) return { verdict: 'right', title: fr.exercise.right, lines: [], ids: [] };
  return { verdict: 'wrong', title: X.wrong, lines: [X.findings.otherConditions({ names: out ? zE(d, picked) + named(out) : '' })], ids: [] };
}

/**
 * The reaction of the table whose products the student drew instead, on the same alkene (hydration for
 * hydroboration, KMnO₄ dilute for concentrated…), if there is one.
 * @param {Item} item @param {M.Doc} doc
 */
function otherReaction(item, doc) {
  const { states } = M.regions(doc);
  const drawn = parts(doc, states[states.length - 1]).map((m) => m.g);
  return Object.keys(NET).find((r) => {
    if (r === item.reaction) return false;
    const out = outcome(item.substrate, r, item.x || 'Br');
    return out && sameSet(drawn, molecules(out));
  });
}

/**
 * An alkane's halogenation products in %, as a minor one's message says them: the one drawn, by its name (no share
 * when it is not one of them), and the major.
 * @param {Item} item @param {string} name
 */
function shares(item, name) {
  const all = (substitution(item.substrate, item.x) ?? []).map((p) => ({ name: label(p.g), share: Math.round(100 * p.share) }));
  return { share: all.find((p) => p.name === name)?.share, major: all[0]?.name, majorShare: all[0]?.share };
}

/** The drawing against the expected mechanism: right, or the first thing wrong, said where it is. @param {Item} item @param {M.Doc} doc @returns {Answer} */
export function answerMechanism(item, doc) {
  // An alkane's halogenation has a mechanism, hence no Substrat style.
  const [f] = item.style === 'substrate' ? checkSubstrate(doc, item.answer, (d) => outcome(d, item.reaction), /** @type {'alkene' | 'alkyne'} */ (familyOf(item.reaction))) : checkMechanism(doc, item.answer, item.steps);
  // Another mechanism the teacher accepts (the sulfonation's HSO₄⁻): right too; otherwise, what the first one says.
  if (!f || item.also?.some((m) => !checkMechanism(doc, m, item.steps).length)) return { verdict: 'right', title: fr.exercise.right, lines: [], ids: [] };
  const { states, steps } = M.regions(item.answer.doc);
  const product = f.at === 'state' && f.step === (item.answer.product ?? states.length - 1);
  // A wrong product that another reaction gives: that reaction is named, rather than what is wrong with it.
  const other = product && item.style === 'product' && f.code !== 'steps' ? otherReaction(item, doc) : undefined;
  const params = { ...f.params, reaction: item.reaction, family: familyOf(item.reaction), last: product, x: item.x, ...(f.code === 'isomer' && familyOf(item.reaction) === 'alkane' ? shares(item, String(f.params.name)) : {}),
    // An elimination's isomer: the major alkene, which Zaïtsev's rule gives.
    ...(f.code === 'isomer' && 'eliminate' in NET[item.reaction] ? { major: item.product } : {}) };
  const say = /** @type {Record<string, any>} */ (X.findings)[other ? 'otherReaction' : f.code];
  const text = other ? say({ ...params, other }) : typeof say === 'function' ? say(params) : say[/** @type {string} */ (f.role)](params);
  const { titles, names } = item.answer;
  const where = f.code === 'steps' ? '' : f.at === 'step' ? X.step(f.step, titles) : names?.[f.step] ?? X.state(f.step, steps, titles);
  return { verdict: 'wrong', title: X.wrong, lines: [where ? `${where} : ${text}` : text], ids: f.ids };
}

/**
 * Why an alkane's halogenation gives its product: one product when all its H are equivalent (figure 6.7); for a
 * chlorination, each kind of H by its number × its radical's rate, and each product's share (example 6.2); for a
 * bromination, the most stable radical (figure 6.15).
 * @param {Item} item
 */
function regioselectivity({ substrate, x }) {
  const S = X.solution, all = substitution(substrate, x) ?? [];
  if (all.length === 1) return S.alkane.same;
  if (x === 'Br') return S.alkane.bromination;
  return S.alkane.chlorination(all.map((p) => ({ hs: p.hs, cation: S.cations[p.cation], rate: RATES[p.cation] })), all.map((p) => ({ name: label(p.g), share: Math.round(100 * p.share) })));
}

/** The minor alkenes of an elimination, by their names: a halide's, or an alcohol's dehydration (figure 10.16). @param {Item} item */
const minorsOf = ({ substrate, reaction }) => (elimination(substrate, /** @type {{eliminate: 1 | 2}} */ (NET[reaction]).eliminate, familyOf(reaction) === 'alcohol') ?? [])
  .slice(1).map((p) => label(toGraph(p.doc)));

/**
 * An elimination's steps (figures 9.17 and 9.23), then Zaïtsev's rule with the minor alkenes, and for an E2 Hofmann's.
 * @param {Item} item
 */
function eliminated(item) {
  const S = X.solution.halide, H = X.halide, { x, product, reaction, style } = item, short = style === 'product' || style === 'pathway';
  const minors = minorsOf(item);
  const steps = reaction === 'e2' ? [(short ? S.e2Product : S.e2)(H.ion[x], product)]
    : short ? [S.e1Product(H.sn1[x], product)] : [S.ionization(X.solution.cations[item.cation]), S.e1(H.sn1[x], product)];
  return [...steps, S.zaitsev(minors), ...(reaction === 'e2' ? [S.hofmann] : [])];
}

/**
 * An aromatic substitution (SPEC, Composés aromatiques): step 1, given done (figures 8.11 to 8.15), step 2 and the
 * resonance forms, why the base takes the H (figure 8.10); a Produit item in a sentence.
 * @param {Item} item
 */
function substituted({ reaction, x, product, style, reagent }) {
  const S = X.solution.aromatic, A = fr.mechanism.aromatic, E = S.electrophile, sear = /** @type {{sear: string}} */ (NET[reaction]).sear;
  if (style === 'product') return [S.product(reagent, product)];
  const [h, m] = sear === 'X' ? [x.slice(0, 2), x.slice(2)] : ['Cl', 'Al'];
  const primary = sear === 'R' && (x === 'Me' || x === 'Et');
  const [first, e] = sear === 'X' ? [S.halogen(h, m), E.halogen(h, m)] : sear === 'NO2' ? [S.nitration, E.nitration] : sear === 'SO3H' ? [S.sulfonation, E.sulfonation]
    : sear === 'COR' ? [S.acylium(A.named[`CO${x}`]), E.acylium] : primary ? [S.primary(A.named[x]), E.primary]
      : [S.cation(A.named[x], X.solution.cations[x === 'tBu' ? 'tertiary' : 'secondary']), E.cation];
  const water = sear === 'NO2' || sear === 'SO3H';
  return [first, S.attack(e), S.base(water ? 'H₂O' : `${m}${h}₄⁻`, product), ...(water ? [] : [S.catalyst(`${m}${h}₃`)]), S.forms, S.why];
}

/** The whole mechanism, and how it goes, step by step; a global reaction in a sentence, and the way back to its alkene. @param {Item} item */
export function solution(item) {
  const { x, product, style, reaction } = item;
  const S = X.solution, cation = S.cations[item.cation];
  const net = NET[reaction];
  // A Voie item: its path's product, as in the Produit style, after the case of the course's table that gives that path.
  const short = style === 'product' || style === 'pathway';
  const steps = reaction === 'alkanehalogenation' ? [...(short ? [S.alkane.product(x, product)] : [S.alkane.initiation(x), S.alkane.first(x, cation), S.alkane.second(x, product)]), regioselectivity(item)]
    : reaction === 'hx' ?(short ? [S.hx.product(x, product)] : [S.hx.first(x, cation), S.hx.second(x, product)])
    : reaction === 'hydration' ? (short ? [S.hydration.product(product)] : [S.hydration.first(cation), S.hydration.second(), S.hydration.third(product)])
      : reaction === 'halogenation' ? (short ? [S.halogenation.product(x, product)] : [S.halogenation.first(x), S.halogenation.second(x), S.halogenation.third(x, product)])
        : reaction === 'radical' ? (short ? [S.radical.product(product)] : [S.radical.initiation(), S.radical.first(), S.radical.second(cation, product)])
          // One equivalent (once): the first addition, then where it stops.
          : reaction === 'alkynehx' ? (item.once ? [...(short ? [] : [S.alkynehx.first(x, cation)]), S.alkynehx.once(x, product)]
            : short ? [S.alkynehx.product(x, product)] : [S.alkynehx.first(x, cation), S.alkynehx.second(x, product)])
          : reaction === 'alkynehalogenation' ? (item.once ? [...(short ? [] : [S.alkynehalogenation.first()]), S.alkynehalogenation.once(product)]
            : short ? [S.alkynehalogenation.product(product)] : [S.alkynehalogenation.first(), S.alkynehalogenation.second(product)])
          : reaction === 'alkynehydration' ? (short ? [S.alkynehydration.product(product)] : [S.alkynehydration.first(cation), S.alkynehydration.second(product)])
          : reaction === 'alkynealkylation' ? (short ? [S.acetylide.halide(product)] : [S.acetylide.ion(), S.acetylide.sn2(product)])
          : reaction === 'alkynecarbonyl' ? (short ? [S.acetylide.carbonyl(product)] : [S.acetylide.ion(), S.acetylide.addition(), S.acetylide.protonation(product)])
          // NH₃ in excess: the SN2, then the ammonium ion's H to NH₃ again (exemple 9.2).
          : reaction === 'sn2' && x === 'NH3' ? (short ? [S.halide.ammoniaProduct(product)] : [S.halide.ammonia, S.halide.ammoniaBase(product), S.halide.inversion])
          : reaction === 'sn2' ? (short ? [S.halide.sn2Product(X.halide.ion[x], product)] : [S.halide.sn2(X.halide.ion[x], product), S.halide.inversion])
          : reaction === 'sn1' ? (short ? [S.halide.sn1Product(X.halide.sn1[x], product)]
            : [S.halide.ionization(cation), S.halide.attack(X.halide.sn1[x]), S.halide.base(X.halide.sn1[x], product), S.halide.racemic])
          : reaction === 'e2' || reaction === 'e1' ? eliminated(item)
          // An alcohol + HX (figure 10.8): the OH protonated, the water away, X⁻ on the carbocation.
          : reaction === 'alcoholsn1' ? (short ? [S.alcohol.sn1Product(x, product)] : [S.alcohol.protonation, S.alcohol.water(cation), S.alcohol.attack(x, product), S.halide.racemic])
          // A primary (figure 10.9): the OH protonated, or bonded to ZnCl₂ for HCl, then X⁻ in one step.
          : reaction === 'alcoholsn2' ? (short ? [S.alcohol.sn2Product(x, product)]
            : x === 'Cl' ? [S.alcohol.zinc, S.alcohol.sn2Zinc(product), S.alcohol.lucas, S.halide.inversion] : [S.alcohol.protonation, S.alcohol.sn2(x, product), S.halide.inversion])
          // The dehydration: E1 through the carbocation, Zaïtsev's minors (figures 10.13, 10.16); E2 and its ether (10.14, 10.15).
          : reaction === 'alcohole1' ? [...(short ? [S.alcohol.e1Product(product)] : [S.alcohol.protonation, S.alcohol.water(cation), S.alcohol.e1(product)]), S.halide.zaitsev(minorsOf(item))]
          : reaction === 'alcohole2' ? [S.alcohol.e2Protonation, S.alcohol.e2(product), S.alcohol.ether]
          : reaction === 'grignard' ? [S.grignard(x, product)]
          : familyOf(reaction) === 'aromatic' ? substituted(item)
          : [/** @type {Record<string, any>} */ (S)[reaction](product),
          ...(style === 'substrate' ? [(/** @type {Record<string, (s: string) => string>} */ (S.back)[reaction] ?? S.back[reaction === 'hydrogenation' ? 'any' : 'cut' in net ? 'cut' : 'add'])(item.alkene)] : [])];
  // The stereo the reaction fixes on a ring, and the enantiomer formed as much (stereo.js).
  const { doc, stereo = [] } = item.answer;
  const faces = stereo.length ? [`${X.findings.stereo({ reaction, group: x })}${chiral(doc, stereo) ? ` ${S.racemic}` : ''}`] : [];
  return { doc: structuredClone(doc), steps: [...(style === 'pathway' ? [X.pathway.row(reaction, item.cation, item.heated)] : []), ...steps, ...faces] };
}
