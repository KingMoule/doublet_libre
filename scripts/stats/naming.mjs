// Statistics of the nomenclature generator (scripts/stats.mjs): each level, seeds 1 to 100 (series of 10; a
// direction does not change the molecules), how often each molecule comes back and how hard the molecules are.
import { LEVELS, series } from '../../src/naming/generate.js';
import { fr } from '../../src/i18n/fr.js';
import { describe } from './molecule.mjs';

const SEEDS = 100;
const CURVE = [1, 2, 5, 10, 20, 40, 100];
const HALO = /^(fluoro|chloro|bromo|iodo)$/;

/** Adds one to a histogram. @param {Record<string, number>} h @param {string | number} k */
const add = (h, k) => { h[k] = (h[k] ?? 0) + 1; };

/**
 * The family of a molecule of the Mélange, as the levels file it: its suffix or the word of its parent (benzaldéhyde,
 * anisole…), an alkoxy (éthoxybenzène is an ether), benzène or toluène, then a triple, a double, a halogen, a ring or a
 * cycloalkyl.
 * @param {any} n the naming
 */
export function familyOf(n) {
  const word = /** @type {Record<string, string>} */ ({ benzaldéhyde: 'Aldéhydes', acétophénone: 'Cétones', phénol: 'Alcools', anisole: 'Éthers' });
  const end = /** @type {Record<string, string>} */ ({ one: 'Cétones', al: 'Aldéhydes', carbaldéhyde: 'Aldéhydes', ol: 'Alcools' });
  const names = n.prefixes.map((/** @type {{name: string}} */ p) => p.name);
  return end[n.suffix.end] ?? word[n.word] ?? (names.some((p) => /oxy$/.test(p)) ? 'Éthers' : ['benzène', 'toluène'].includes(n.word) ? 'Benzéniques'
    : n.triples.length ? 'Alcynes' : n.doubles.length ? 'Alcènes' : names.some((p) => HALO.test(p)) ? 'Halogénés'
      : n.ring || names.some((p) => p.startsWith('cyclo')) ? 'Cycloalcanes' : 'Alcanes');
}

/** The complexity histograms of a group, filled item by item from describe(). */
function complexity() {
  /** @type {Record<string, Record<string, number>>} */
  const h = { carbons: {}, rings: {}, branches: {}, quaternary: {}, longest: {}, benzene: {}, alkenes: {}, alkynes: {}, oh: {}, x: {}, carbonyls: {}, hetero: {} };
  let gem = 0;
  return {
    /** @param {ReturnType<typeof describe>} d */
    add(d) {
      for (const k of ['carbons', 'rings', 'branches', 'quaternary', 'longest', 'benzene']) add(h[k], /** @type {any} */ (d)[k]);
      for (const v of d.alkenes) add(h.alkenes, v);
      for (const v of d.alkynes) add(h.alkynes, v);
      for (const v of d.oh) add(h.oh, v);
      for (const v of d.x) add(h.x, v);
      for (const v of d.carbonyls) add(h.carbonyls, v);
      for (const [el, k] of Object.entries(d.hetero)) h.hetero[el] = (h.hetero[el] ?? 0) + k;
      gem += d.gem;
    },
    // Only what was seen: a histogram left empty, or all zeros where zero means none, says nothing.
    done: () => ({ ...Object.fromEntries(Object.entries(h).filter(([, v]) => Object.keys(v).length && !(Object.keys(v).length === 1 && v[0]))), ...(gem ? { gem } : {}) }),
  };
}

export async function collect() {
  /** @type {Map<string, Set<string>>} */
  const levelsOf = new Map();
  const groups = LEVELS.map((level) => {
    /** @type {Map<string, number>} */
    const count = new Map();
    const c = complexity();
    /** @type {Record<string, Record<string, number>>} */
    const dist = { prefixes: {}, prefixCount: {}, parent: {}, locants: {}, nameLength: {}, suffix: {}, multiple: {}, ring: {}, dir: {}, wrong: {}, ...(level === 'mix' ? { family: {} } : {}) };
    const curve = [];
    let n = 0, repeat = 0, dupInSeries = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { items } = series(level, seed);
      if (new Set(items.map((it) => it.name)).size < items.length) dupInSeries++;
      for (const it of items) {
        n++;
        if (count.has(it.name)) repeat++;
        count.set(it.name, (count.get(it.name) ?? 0) + 1);
        if (level !== 'mix') (levelsOf.get(it.name) ?? levelsOf.set(it.name, new Set()).get(it.name))?.add(level);
        c.add(describe(it.doc));
        const nm = it.naming;
        for (const p of nm.prefixes) add(dist.prefixes, p.name);
        add(dist.prefixCount, nm.prefixes.reduce((s, /** @type {{locants: number[]}} */ p) => s + p.locants.length, 0));
        add(dist.parent, nm.parent.length);
        add(dist.locants, (it.name.match(/\d+/g) ?? []).length);
        const len = Math.floor(it.name.length / 5) * 5;
        add(dist.nameLength, `${len}-${len + 4}`);
        if (nm.suffix.end) add(dist.suffix, nm.suffix.end);
        add(dist.multiple, nm.doubles.length + nm.triples.length);
        add(dist.ring, nm.ring ? 'cycle' : 'chaîne');
        add(dist.dir, it.dir);
        add(dist.wrong, it.wrong.length);
        if (dist.family) add(dist.family, familyOf(nm));
      }
      if (CURVE.includes(seed)) curve.push([seed, count.size]);
    }
    return {
      id: level, label: /** @type {Record<string, string>} */ (fr.exercise.levels)[level], n, series: SEEDS, distinct: count.size,
      top: [...count].sort((a, b) => b[1] - a[1]).slice(0, 15), repeat: repeat / n, curve, dupInSeries, complexity: c.done(),
      dist: Object.fromEntries(Object.entries(dist).filter(([, v]) => Object.keys(v).length)),
    };
  });
  // A molecule that several levels ask: the same name met under two headings (the Mélange, drawn from all, left out).
  const shared = [...levelsOf].filter(([, l]) => l.size > 1).map(([name, l]) => [name, [...l]]).sort((a, b) => b[1].length - a[1].length).slice(0, 20);
  return {
    seeds: SEEDS, groups, shared,
    note: `Séries de 10, graines 1 à ${SEEDS} de chaque niveau ; le sens ne change pas les molécules. Famille du Mélange : son suffixe, le mot de sa chaîne (benzène, anisole…), puis ce qu'elle porte (-oxy, triple, double, halogène, cycle).`,
  };
}
