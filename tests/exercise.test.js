import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/model.js';
import { formatChem } from '../src/chem.js';
import { renderDoc } from '../src/render.js';
import { LEVELS, series } from '../src/naming/generate.js';
import { answerDrawing, answerName, solution, startDoc } from '../src/naming/exercise.js';

const item = series('alkanes', 1).items[4]; // 3-méthylhexane

test('a typed name: right, right with a remark, or wrong with the rule it breaks', () => {
  assert.equal(item.name, '3-méthylhexane');
  assert.equal(answerName(item, '3-méthylhexane').verdict, 'right');
  const accents = answerName(item, '3-methylhexane');
  assert.equal(accents.verdict, 'right');
  assert.ok(accents.lines.some((l) => /accents/.test(l)));
  const wrong = answerName(item, '4-méthylhexane');
  assert.equal(wrong.verdict, 'wrong');
  assert.ok(wrong.lines.some((l) => /plus petits indices/.test(l)));
  assert.equal(answerName(item, '  ').verdict, 'empty');
});

test('a drawing: the same molecule wherever it is drawn, or the name of what was drawn', () => {
  const moved = structuredClone(item.doc);
  M.moveObjects(moved, new Set(moved.atoms.map((a) => a.id)), 120, -80);
  assert.equal(answerDrawing(item, moved).verdict, 'right');
  // The name after a colon, never after an article that would need its gender and elision (la butanone, l’éthanol).
  const butanone = series('ketones', 12).items[1];
  assert.ok(answerDrawing(butanone, butanone.doc).lines[0].endsWith(': butanone.'));
  const other = series('alkanes', 1).items[7].doc; // 2-méthyloctane
  const wrong = answerDrawing(item, other);
  assert.equal(wrong.verdict, 'wrong');
  assert.ok(wrong.lines.some((l) => l.includes('2-méthyloctane')));
  assert.equal(answerDrawing(item, M.emptyDoc()).verdict, 'empty');
});

test('an alkene: the solution names its parent with its double bond, a wrong drawing hears about its double bonds', () => {
  const alkene = series('alkenes', 1).items[1];
  assert.equal(alkene.name, '4-méthylhept-1-ène');
  assert.ok(solution(alkene).steps[0].includes('hept-1-ène'));
  const saturated = structuredClone(alkene.doc);
  for (const b of saturated.bonds) b.order = 1;
  assert.ok(answerDrawing(alkene, saturated).lines.some((l) => /liaisons doubles/.test(l)));
});

test('a toluène: o-, m-, p- count, its systematic name counts with a remark, the solution says why toluène', () => {
  const toluene = series('aromatics', 1).items.find((i) => /^\d-\D+toluène$/.test(i.name));
  assert.ok(toluene);
  const k = Number(toluene.name[0]);
  const sub = toluene.name.slice(2, -'toluène'.length);
  assert.equal(answerName(toluene, `${{ 2: 'o', 3: 'm', 4: 'p' }[k]}-${sub}toluène`).verdict, 'right');
  const systematic = toluene.naming.also.find((a) => a.remark)?.name ?? '';
  const a = answerName(toluene, systematic);
  assert.equal(a.verdict, 'right');
  assert.ok(a.lines.some((l) => /nom familier/.test(l)));
  assert.ok(solution(toluene).steps[0].includes('toluène'));
});

test('an alcohol: the solution chooses the chain by its OH and says where the -ol goes', () => {
  const alcohol = series('alcohols', 5).items.find((i) => i.name === '2,2,3-triméthyloct-7-yn-3-ol');
  assert.ok(alcohol);
  const { steps } = solution(alcohol);
  assert.ok(steps[0].includes("l’OH"));
  assert.ok(steps.some((s) => s.includes('-ol en 3')));
});

test('an aldehyde: the solution chooses the chain by its CHO and says that its locant 1 is left out (2.5.9)', () => {
  const aldehyde = series('aldehydes', 1).items.find((i) => i.naming.suffix.end === 'al' && !i.naming.ring);
  assert.ok(aldehyde);
  const { steps } = solution(aldehyde);
  assert.ok(steps[0].includes('le CHO'));
  assert.ok(steps.some((s) => s.includes('-al')));
});

test('a ketone: the solution chooses the chain by its C=O, says where the -one goes and why propanone has no locant (2.5.10)', () => {
  const ketone = series('ketones', 1).items.find((i) => i.name === 'propanone');
  assert.ok(ketone);
  const { steps } = solution(ketone);
  assert.ok(steps[0].includes('le C=O'));
  assert.ok(steps.some((s) => s.includes('-one en 2') && s.includes('ne s’écrit pas')));
  const written = series('ketones', 1).items.find((i) => i.name === 'but-3-yn-2-one');
  assert.ok(written && !solution(written).steps.some((s) => s.includes('ne s’écrit pas')));
});

test('a name to draw starts written in the middle of the canvas, an ordinary text that counts for nothing (SPEC, Disposition)', () => {
  const draw = series('alkanes', 15).items[1]; // 3-méthylnonane, the item of the trial
  const start = startDoc(draw);
  assert.deepEqual(start.texts.map((t) => [t.text, t.x, t.y, t.size]), [['3-méthylnonane', 0, 0, 22]]);
  assert.deepEqual([start.atoms.length, start.bonds.length], [0, 0]);
  assert.equal(answerDrawing(draw, start).verdict, 'empty');
  // The molecule drawn over its name is right; the name stays.
  const drawn = structuredClone(start);
  M.paste(drawn, draw.doc, 0, -60);
  assert.equal(answerDrawing(draw, drawn).verdict, 'right');
  // A molecule to name starts as itself, a copy.
  const name = series('alkanes', 15).items[0];
  assert.deepEqual(startDoc(name), name.doc);
  assert.notEqual(startDoc(name), name.doc);
  // Each name of every level is written as it is: no digit lowered, no dash raised as a charge.
  for (const level of LEVELS) for (const it of series(level, 1).items) {
    assert.deepEqual(formatChem(it.name), [{ text: it.name, mode: 'normal' }], it.name);
  }
});

test('the solution numbers the parent chain on the drawing and says how the name is built', () => {
  const s = solution(item);
  // Its parent highlighted and numbered, the marks a student makes (SPEC, Annotations).
  assert.deepEqual([...renderDoc(s.doc).markup.matchAll(/<text class="num"[^>]*>(\d+)</g)].map((m) => m[1]), ['1', '2', '3', '4', '5', '6']);
  assert.equal(s.doc.bonds.filter((b) => b.highlight).length, 5);
  assert.equal(s.doc.atoms.length, item.doc.atoms.length);
  assert.ok(s.steps[s.steps.length - 1].includes('3-méthylhexane'));
});
