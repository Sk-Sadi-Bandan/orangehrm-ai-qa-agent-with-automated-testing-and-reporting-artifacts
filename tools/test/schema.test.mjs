import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateScenario, validateBug, validateState, validateLearnedLine, validateKnowledgeLines, validateScreenDoc, parseFact, findUncoveredAcs, BUG_TRANSITIONS, BUG_STATUSES } from '../lib/schema.mjs';
import { parseFrontmatter } from '../lib/frontmatter.mjs';
import { readJson, writeJsonAtomic } from '../lib/io.mjs';
import { scenario, bug, state, learned, tmpRoot } from './helpers.mjs';

const has = (errs, text) => assert.ok(errs.some(e => e.includes(text)), `${text} not in: ${errs.join(' | ')}`);

test('valid objects pass', () => {
  assert.deepEqual([validateScenario(scenario()), validateBug(bug()), validateState(state()), validateLearnedLine(learned())], [[], [], [], []]);
});
test('scenario: evidence, learned, bug and blocked reason are enforced by status', () => {
  has(validateScenario(scenario({ evidence: [] })), 'evidence');
  has(validateScenario(scenario({ learned: undefined })), 'learned is required');
  has(validateScenario(scenario({ learned: ['x'] })), 'learned');
  has(validateScenario(scenario({ status: 'fail' })), 'bug');
  has(validateScenario(scenario({ status: 'blocked' })), 'notes is required');
  assert.deepEqual(validateScenario(scenario({ status: 'not-run', evidence: [], learned: undefined })), []);
});
test('scenario: only the two layers, at least one criterion, evidence under runs/', () => {
  has(validateScenario(scenario({ layer: 'api' })), 'layer');
  has(validateScenario(scenario({ ac: [] })), 'ac');
  has(validateScenario(scenario({ evidence: ['C:/x.log'] })), 'evidence');
});
test('bug: severity S1-S4, evidence, attribution and reproduction are required', () => {
  has(validateBug(bug({ severity: 'major' })), 'severity');
  has(validateBug(bug({ evidence: [] })), 'evidence');
  has(validateBug(bug({ attribution: undefined })), 'attribution');
  has(validateBug(bug({ reproduced: ' ' })), 'reproduced');
  assert.deepEqual(validateBug(bug({ layer: 'server' })), []);
});
test('state: only the demo environment, and done needs a human sign-off', () => {
  has(validateState(state({ env: 'production' })), 'env');
  has(validateState(state({ phase: 'done' })), 'signOff is required');
  assert.deepEqual(validateState(state({ phase: 'done', signOff: { by: 'asha', at: '2026-12-27T00:00:00Z' } })), []);
});
test('learned: bad type and bad date are rejected', () => {
  has(validateLearnedLine(learned({ type: 'gossip' })), 'type');
  has(validateLearnedLine(learned({ at: 'yesterday' })), 'at');
});
test('knowledge lines: tag, source and observed format', () => {
  assert.deepEqual(validateKnowledgeLines('text\n- [observed] Menu has Leave (src: LOGIN SC-001 @ 5.9.1 2026-12-27; confirmed: 2026-12-28 @ 5.9.1)'), []);
  assert.deepEqual(validateKnowledgeLines('- [observed] Menu has Leave (src: crawl @ 5.9.1 2026-12-27)'), []);
  has(validateKnowledgeLines('- Menu has Leave'), 'confidence tag');
  has(validateKnowledgeLines('- [observed] Menu has Leave'), 'src is required');
  has(validateKnowledgeLines('- [observed] Menu has Leave (src: SC-001)'), 'src');
  has(validateKnowledgeLines('- [guess] x (src: y)'), 'tag');
  assert.deepEqual(validateKnowledgeLines('- plain bullet', { strict: false }), []);
});
test('retracted facts need a date, a name and a reason; verified facts need a name', () => {
  const src = 'src: SC-001 @ 5.9.1 2026-12-01';
  has(validateKnowledgeLines(`- [retracted] x (${src}; retracted: 2026-12-27 by asha)`), 'reason is required');
  has(validateKnowledgeLines(`- [retracted] x (${src}; retracted: 2026-12-27, reason: wrong)`), 'retracted');
  has(validateKnowledgeLines(`- [retracted] x (${src})`), 'retracted is required');
  assert.deepEqual(validateKnowledgeLines(`- [retracted] x (${src}; retracted: 2026-12-27 by asha, reason: wrong; page changed)`), []);
  assert.equal(parseFact(`- [retracted] x (${src}; retracted: 2026-12-27 by asha, reason: wrong; page changed)`).reason, 'wrong; page changed');
  has(validateKnowledgeLines(`- [verified] x (${src})`), 'verified is required');
  assert.deepEqual(validateKnowledgeLines(`- [verified] x (${src}; verified: 2026-12-27 by asha)`), []);
});
test('screen files need all frontmatter keys', () => {
  assert.equal(validateScreenDoc({}).length, 6);
  has(validateScreenDoc({ id: 'a', title: 'b', confidence: 'sure', source: 'c', appVersion: '1', lastSeen: 'd' }), 'confidence');
});
test('uncovered criteria are found and comments are ignored', () => {
  assert.deepEqual(findUncoveredAcs('- AC-1: a\n- AC-2: b <!-- AC-9 -->', [scenario()]), ['AC-2']);
});
test('every bug status has a transition list with known statuses', () => {
  assert.deepEqual(Object.keys(BUG_TRANSITIONS).sort(), [...BUG_STATUSES].sort());
  for (const to of Object.values(BUG_TRANSITIONS).flat()) assert.ok(BUG_STATUSES.includes(to), to);
});
test('scenario and bug templates are valid', () => {
  const t = n => JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'templates', n), 'utf8'));
  assert.deepEqual([validateScenario(t('scenario.json')), validateBug(t('bug.json'))], [[], []]);
});
test('frontmatter handles CRLF, lists and missing fences', () => {
  assert.deepEqual(parseFrontmatter('---\r\nname: a\r\nskills:\r\n  - x\r\n  - y\r\n---\r\nbody'), { data: { name: 'a', skills: 'x, y' }, body: 'body' });
  assert.deepEqual(parseFrontmatter('plain').data, {});
});
test('JSON files: atomic write round trip, and a bad path is reported, not thrown', () => {
  const f = join(tmpRoot(), 'a.json');
  writeJsonAtomic(f, { a: 1 });
  assert.deepEqual(readJson(f).value, { a: 1 });
  assert.ok(readJson(f + 'x').error.startsWith(f));
});
