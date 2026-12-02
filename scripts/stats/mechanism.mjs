// Statistics of the mechanism generator (scripts/stats.mjs): for each reaction, over all its styles, and for each
// mix, seeds 1 to 40 of every level, series of 10 — how often each substrate comes back, how hard the substrates
// are (scripts/stats/molecule.mjs), and what the questions ask (styles, reagents, carbocations, wedges, steps).
import { LEVELS, REACTIONS, series } from '../../src/mechanism/generate.js';
import { familyOf } from '../../src/mechanism/reactions.js';
import { fr } from '../../src/i18n/fr.js';
import { describe } from './molecule.mjs';

const SEEDS = 40;
const CURVE = [1, 2, 5, 10, 20, 40];

/** @param {Record<string, number>} h @param {unknown} v */
const add = (h, v) => { const k = String(v); h[k] = (h[k] ?? 0) + 1; };
/** The n most frequent keys of a histogram, as [key, count]. @param {Record<string, number>} h @param {number} n */
const top = (h, n) => Object.entries(h).sort((a, b) => b[1] - a[1]).slice(0, n);
/** Histograms without their empty ones. @param {Record<string, Record<string, number>>} hs */
const kept = (hs) => Object.fromEntries(Object.entries(hs).filter(([, h]) => Object.keys(h).length));

/**
 * A group's statistics: the items of some levels, seeds 1 to SEEDS, in that order.
 * @param {{id: string, label: string, family: string, levels: string[]}} g
 */
function group({ id, label, family, levels }) {
  const seen = new Map(), products = {}, subs = {};
  /** @type {Record<string, Record<string, number>>} */
  const cx = { carbons: {}, rings: {}, branches: {}, quaternary: {}, longest: {}, benzene: {}, alkenes: {}, gem: {}, alkynes: {}, oh: {}, x: {}, carbonyls: {}, hetero: {} };
  /** @type {Record<string, Record<string, number>>} */
  const dist = { style: {}, reagent: {}, x: {}, cation: {}, stereo: {}, steps: {}, curved: {}, once: {}, choices: {}, reaction: {}, family: {} };
  let n = 0, again = 0, dup = 0, count = 0;
  const curve = [];
  for (let seed = 1; seed <= SEEDS; seed++) {
    for (const level of levels) {
      const { items } = series(level, seed);
      count++;
      const asked = items.map((it) => `${it.reaction}|${it.alkene}|${it.reagent}|${it.style}`);
      if (new Set(asked).size < asked.length) dup++;
      for (const it of items) {
        n++;
        if (seen.has(it.alkene)) again++;
        seen.set(it.alkene, true);
        add(subs, it.alkene);
        add(products, it.product);
        const d = describe(it.substrate);
        for (const k of ['carbons', 'rings', 'branches', 'quaternary', 'longest', 'benzene']) add(cx[k], /** @type {any} */ (d)[k]);
        for (const deg of d.alkenes) add(cx.alkenes, deg);
        if (d.gem) add(cx.gem, d.gem);
        for (const a of d.alkynes) add(cx.alkynes, a);
        for (const c of d.oh) add(cx.oh, c);
        for (const c of d.x) add(cx.x, c);
        for (const c of d.carbonyls) add(cx.carbonyls, c);
        for (const [el, k] of Object.entries(d.hetero)) cx.hetero[el] = (cx.hetero[el] ?? 0) + k;
        add(dist.style, it.style);
        add(dist.reagent, it.reagent);
        if (it.x) add(dist.x, it.x);
        if (it.cation) add(dist.cation, it.cation);
        add(dist.stereo, it.answer.stereo?.length ? 'oui' : 'non');
        const { doc } = it.answer;
        add(dist.steps, doc.reactionArrows.length);
        add(dist.curved, doc.curvedArrows.length);
        if (it.once !== undefined) add(dist.once, it.once ? 'oui' : 'non');
        if (it.choices) add(dist.choices, it.choices.length);
        if (family === 'mix') { add(dist.reaction, it.reaction); add(dist.family, familyOf(it.reaction)); }
      }
    }
    if (CURVE.includes(seed)) curve.push([seed, seen.size]);
  }
  return {
    id, label, family, n, series: count, distinct: seen.size, top: top(subs, 15), repeat: n ? again / n : 0, curve, dupInSeries: dup,
    complexity: kept(cx),
    dist: { ...kept(dist), productDistinct: Object.keys(products).length, productTop: top(products, 10) },
  };
}

/** The style at each of the 10 positions of a reaction's Progressif, over the seeds. @param {string} reaction */
function progressive(reaction) {
  const level = `${reaction}-progressive`;
  if (!LEVELS.includes(level)) return null;
  /** @type {Record<string, number>[]} */
  const at = Array.from({ length: 10 }, () => ({}));
  for (let seed = 1; seed <= SEEDS; seed++) series(level, seed).items.forEach((it, k) => add(at[k], it.style));
  return at;
}

export async function collect() {
  const R = /** @type {Record<string, string>} */ (fr.mechanism.reactions), X = /** @type {Record<string, string>} */ (fr.mechanism.mixes);
  const groups = [
    ...REACTIONS.map((r) => group({ id: r, label: R[r] ?? r, family: familyOf(r), levels: LEVELS.filter((l) => l.startsWith(`${r}-`)) })),
    ...LEVELS.filter((l) => l.startsWith('mix-')).map((l) => group({ id: l, label: X[l.slice(4)] ?? l, family: 'mix', levels: [l] })),
  ];
  /** @type {Record<string, number>} */
  const families = {};
  for (const g of groups) if (g.family !== 'mix') families[g.family] = (families[g.family] ?? 0) + g.n;
  return {
    seeds: SEEDS,
    note: 'Chaque niveau de chaque réaction (tous ses styles) et chaque méli-mélo, graines 1 à 40, séries de 10. Substrat repéré par son nom (it.alkene) ; une question Voie est rangée sous sa voie (E2, SN1…).',
    groups, families,
    progressive: Object.fromEntries(REACTIONS.map((r) => [r, progressive(r)]).filter(([, p]) => p)),
  };
}
