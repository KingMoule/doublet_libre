// The reservoirs of the mechanism exercises' substrates (SPEC, Réservoirs de substrats): every molecule each recipe
// makes, once, by the first seed that draws it, so that a series can draw each with the same chance. A recipe has
// given them all when QUIET seeds in a row bring no new one. Writes src/mechanism/pools.js; run it again after
// changing a recipe (naming/generate.js, mechanism/alkynes.js).
// Usage: node scripts/pools.mjs
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { molecule } from '../src/naming/generate.js';
import { alkyne } from '../src/mechanism/alkynes.js';

const QUIET = 4000;
// Eight carbons at most, as a mechanism's substrate (mechanism/generate.js series): the alkenes of the nomenclature
// level have up to a dozen.
const CARBONS = 8;
/** @type {Record<string, (seed: number) => {name: string} | null>} */
const RECIPES = {
  alkynes: alkyne,
  ...Object.fromEntries(['substrateAlkanes', 'haloalkanes', 'simpleAlcohols', 'alkenes', 'cycloalkenes'].map((f) => [f, (/** @type {number} */ s) => molecule(f, s, CARBONS)])),
};
/** @type {Record<string, number[]>} */
const pools = {};
for (const [name, draw] of Object.entries(RECIPES)) {
  const t0 = performance.now();
  const seen = new Set(), seeds = [];
  for (let s = 1, last = 0; s - last <= QUIET; s++) {
    const m = draw(s);
    if (!m || seen.has(m.name)) continue;
    seen.add(m.name);
    seeds.push(s);
    last = s;
  }
  pools[name] = seeds;
  console.log(`${name} : ${seeds.length} molécules, dernière nouvelle à la graine ${seeds.at(-1)} (${Math.round((performance.now() - t0) / 1000)} s)`);
}
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/mechanism/pools.js');
writeFileSync(out, `// @ts-check
// Written by scripts/pools.mjs: do not edit, run it again after changing a recipe. The reservoirs of the mechanism
// exercises' substrates (SPEC, Réservoirs de substrats): for each recipe, the seed that draws each of its molecules,
// once (naming/generate.js molecule, alkynes.js alkyne).
/** @type {Record<string, number[]>} */
export const POOLS = {
${Object.entries(pools).map(([k, seeds]) => `  ${k}: [${seeds.join(', ')}],`).join('\n')}
};
`);
console.log(out);
