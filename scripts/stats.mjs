// Statistics of the generators, to review what the exercises ask: for each exercise, level and reaction, how often
// each family, reaction and molecule comes back, and how hard the molecules are (scripts/stats/molecule.mjs).
// Usage: node scripts/stats.mjs out.json [naming] [mechanism] [synthesis]   (all three by default; a few minutes)
import { writeFileSync } from 'node:fs';

const [out, ...asked] = process.argv.slice(2);
if (!out?.endsWith('.json')) { console.log('Usage : node scripts/stats.mjs out.json [naming] [mechanism] [synthesis]'); process.exit(1); }
const kinds = asked.length ? asked : ['naming', 'mechanism', 'synthesis'];
/** @type {Record<string, unknown>} */
const stats = { date: new Date().toLocaleDateString('fr-CA') };
for (const kind of kinds) {
  const t0 = performance.now();
  const { collect } = await import(`./stats/${kind}.mjs`);
  stats[kind] = { ...(await collect()), seconds: Math.round((performance.now() - t0) / 1000) };
  console.log(`${kind} : ${/** @type {any} */ (stats[kind]).seconds} s`);
}
writeFileSync(out, JSON.stringify(stats));
console.log(out);
