import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/naming/generate.js';
import { choiceCard, choiceOf, detail, example, levelOf, sheet } from '../src/naming/chooser.js';

// Phase 49: the catalogue a nomenclature series is chosen in (SPEC, Exercices de nomenclature, Choisir la série), in
// place of the Niveau menu.

test('a card for each level, in the order of the course, the Mélange last and two columns wide', () => {
  const html = sheet('alkanes', false);
  assert.deepEqual([...html.matchAll(/name="rx" value="([a-z]+)"/g)].map((m) => m[1]), LEVELS);
  assert.equal(LEVELS.at(-1), 'mix');
  assert.match(html, /class="tile nm mix"><input type="radio" name="rx" value="mix"/);
  // Each card its section and its family; the series under way chosen, and said in words.
  assert.match(html, /<span class="sec">2\.5\.10<\/span><span class="t">Cétones<\/span>/);
  assert.match(html, /<span class="sec">Plusieurs familles à la fois · figure 2\.21<\/span><span class="t">Mélange<\/span>/);
  assert.match(html, /value="alkanes" checked aria-current="true"/);
  assert.equal((html.match(/>En cours</g) ?? []).length, 1);
  // No search and no family chips: eleven cards fit on a screen.
  assert.doesNotMatch(html, /chooser-search|fchip/);
});

test('each card shows a simple molecule of its series, drawn at one scale', () => {
  const carbons = (/** @type {any} */ doc) => doc.atoms.filter((/** @type {any} */ a) => a.element === 'C').length;
  for (const level of LEVELS) {
    const ex = example(level);
    // From 5 to 8 carbons and a locant in its name: the family's rule at work, readable in a card. The Mélange's has
    // two families, an unsaturation and a suffix.
    if (level === 'mix') assert.ok(ex.naming.suffix.end && ex.naming.doubles.length + ex.naming.triples.length > 0, ex.name);
    else assert.ok(carbons(ex.doc) >= 5 && carbons(ex.doc) <= 8 && /\d/.test(ex.name), `${level}: ${ex.name}`);
    // One scale for all: the drawing's size is its viewBox's, times 0.6.
    const [, , , w, h, width, height] = /viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)" width="([\d.]+)" height="([\d.]+)"/.exec(ex.svg) ?? [];
    assert.ok(Math.abs(+width - +w * 0.6) < 0.1 && Math.abs(+height - +h * 0.6) < 0.1, level);
    assert.ok(sheet('alkanes', false).includes(`<span class="c">${ex.name}</span>`), level);
  }
});

test('the choice card: the section, the family, Changer; Revenir while the series left is kept', () => {
  const card = choiceCard('alcohols');
  assert.match(card, /Nomenclature · 2\.5\.8/);
  assert.match(card, /<div class="name">Alcools<\/div>/);
  assert.match(card, /data-ex="choose">Changer</);
  assert.doesNotMatch(card, /data-ex="back"/);
  assert.match(choiceCard('mix'), /Nomenclature · figure 2\.21/);
  assert.match(choiceCard('alcohols', 'Alcanes (2.5.1)'), /data-ex="back"><span aria-hidden="true">‹ <\/span>Revenir à : Alcanes \(2\.5\.1\)</);
});

test('the details: Continuer on the series under way, which only closes; Commencer on another', () => {
  assert.match(detail('alkanes', '', 'alkanes', false), /data-go="alkanes">Continuer la série</);
  assert.match(detail('ketones', '', 'alkanes', false), /<h3>Cétones<\/h3>[\s\S]*data-go="ketones">Commencer la série</);
  // A level is its own choice, nothing else to pick yet.
  assert.deepEqual(choiceOf('ethers'), ['ethers', '']);
  assert.equal(levelOf('ethers', ''), 'ethers');
});
