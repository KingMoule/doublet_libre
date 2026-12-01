// Compares the series of this checkout's generators (uncommitted changes included) with those of a fresh copy of
// origin/main, field by field (CLAUDE.md): nomenclature and syntheses, seeds 1 to 40 of each level; mechanisms, seeds
// 1 to 40 of each Progressif, 1 to 3 of the other levels. Says which levels and which fields differ, how often, with
// one example of each field (main → here), and each series that crashes here.
// Usage: node scripts/compare-main.mjs [naming] [mechanism] [synthesis]   (all three by default; exits 1 on a crash)
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GENERATORS = { naming: 'nomenclature', mechanism: 'mécanismes', synthesis: 'synthèses' };
const asked = process.argv.slice(2);
const kinds = asked.length ? asked : Object.keys(GENERATORS);
const unknown = kinds.filter((k) => !(k in GENERATORS));
if (unknown.length) { console.log(`Inconnu : ${unknown.join(', ')}. Au choix : ${Object.keys(GENERATORS).join(', ')}.`); process.exit(1); }
/** The seeds of a level: 40 for what a student opens first, 3 for the other styles of a mechanism. @param {string} kind @param {string} level */
const seeds = (kind, level) => (kind !== 'mechanism' || level.endsWith('-progressive') ? 40 : 3);

/** @param {string[]} args */
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
git('fetch', '--quiet', 'origin', 'main');
const copy = mkdtempSync(path.join(tmpdir(), 'doublet-main-'));
git('worktree', 'add', '--quiet', '--detach', copy, 'origin/main');
let crashed = false;
try {
  console.log(`main : ${git('-C', copy, 'log', '--oneline', '-1').trim()}`);
  for (const kind of kinds) {
    const load = (/** @type {string} */ dir) => import(pathToFileURL(path.join(dir, 'src', kind, 'generate.js')).href);
    const [main, here] = await Promise.all([load(copy), load(root)]);
    /** @type {Map<string, number>} */ const levels = new Map(), fields = new Map();
    /** @type {Map<string, string>} */ const example = new Map();
    const crashes = [];
    let n = 0;
    // A series as lines of JSON, one field a line: a line that differs is that field's.
    const lines = (/** @type {any} */ series, /** @type {string} */ level, /** @type {number} */ seed) => JSON.stringify(series(level, seed).items, null, 1).split('\n');
    for (const level of here.LEVELS) for (let seed = 1; seed <= seeds(kind, level); seed++) {
      n++;
      let b;
      try { b = lines(here.series, level, seed); } catch (e) { crashes.push(`${level} ${seed} (${/** @type {Error} */ (e).message})`); continue; }
      if (!main.LEVELS.includes(level)) continue;
      let a;
      try { a = lines(main.series, level, seed); } catch { a = ['(plantait sur main)']; }
      let changed = false;
      const differ = (/** @type {string} */ field, /** @type {string} */ change) => {
        changed = true;
        fields.set(field, (fields.get(field) ?? 0) + 1);
        if (!example.has(field)) example.set(field, `${level} ${seed} : ${change}`);
      };
      if (a.length !== b.length) differ('(longueur)', `${a.length} → ${b.length} lignes`);
      else a.forEach((x, i) => { if (x !== b[i]) differ(x.trim().split(':')[0], `${x.trim()} → ${b[i].trim()}`); });
      if (changed) levels.set(level, (levels.get(level) ?? 0) + 1);
    }
    const added = here.LEVELS.filter((/** @type {string} */ l) => !main.LEVELS.includes(l)), removed = main.LEVELS.filter((/** @type {string} */ l) => !here.LEVELS.includes(l));
    const differing = [...levels.values()].reduce((s, v) => s + v, 0);
    const count = (/** @type {number} */ k, /** @type {string} */ word, /** @type {string} */ none) => (k ? `${k} ${word}${k > 1 ? 's' : ''}` : none);
    console.log(`\n${GENERATORS[/** @type {keyof GENERATORS} */ (kind)]} : ${n} séries, ${count(differing, 'différente', 'aucune différence')}, ${count(crashes.length, 'plantage', 'aucun plantage')}`);
    if (added.length) console.log(`  nouveaux niveaux : ${added.join(' ')}`);
    if (removed.length) console.log(`  niveaux retirés : ${removed.join(' ')}`);
    if (levels.size) console.log(`  niveaux : ${[...levels].map(([l, k]) => `${l} ×${k}`).join(' ')}`);
    for (const [field, k] of fields) console.log(`  ${field} ×${k}, par exemple ${example.get(field)}`);
    for (const c of crashes) console.log(`  plante : ${c}`);
    crashed ||= crashes.length > 0;
  }
} finally {
  git('worktree', 'remove', '--force', copy);
}
process.exit(crashed ? 1 : 0);
