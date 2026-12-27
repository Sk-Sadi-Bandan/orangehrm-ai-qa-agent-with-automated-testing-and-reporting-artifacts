import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateRepo } from '../validate.mjs';
import { repo, put, qa, scenario, bug, learned } from './helpers.mjs';

const has = (r, text) => { const e = validateRepo(r); assert.ok(e.some(x => x.includes(text)), `${text} not in: ${e.join(' | ')}`); };

test('a clean repo is valid and exits 0; a broken one exits 1', () => {
  assert.deepEqual(validateRepo(repo()), []);
  assert.equal(qa(repo(), 'validate').status, 0);
  assert.equal(qa(repo({ sc: { layer: 'x' } }), 'validate').status, 1);
});
test('evidence gate: the file must exist, have content and sit inside runs/', () => {
  has(repo({ log: null }), 'evidence file not found');
  has(repo({ log: '' }), 'evidence file is empty');
  has(repo({ sc: { evidence: ['runs/../STATE.json'] } }), 'inside runs/');
  has(repo({ sc: { evidence: [] } }), 'evidence');
});
test('audit rule: a passed leave or attendance scenario needs a matching table', () => {
  const ok = [{ item: 'balance', expected: '9', actual: '9' }];
  has(repo({ key: 'LEAVE' }), 'needs an audit table');
  has(repo({ key: 'ATT-2' }), 'needs an audit table');
  assert.deepEqual(validateRepo(repo({ key: 'LEAVE', sc: { audit: ok } })), []);
  has(repo({ key: 'LEAVE', sc: { audit: [{ ...ok[0], actual: '10' }] } }), 'audit differs');
  has(repo({ sc: { audit: [{ ...ok[0], actual: '10' }] } }), 'audit differs');
});
test('links between scenarios, bugs and learned lines must resolve', () => {
  has(repo({ sc: { status: 'fail', bug: 'BUG-009' } }), 'BUG-009 not found');
  has(repo({ bg: { scenario: 'SC-009' } }), 'SC-009 not found');
  has(repo({ sc: { learned: ['L-009'] } }), 'L-009 not found');
  has(repo({ st: { currentScenario: 'SC-009' } }), 'SC-009 not found');
  assert.deepEqual(validateRepo(repo({ sc: { status: 'fail', bug: 'BUG-001', learned: ['L-001'] }, bg: {}, lines: [learned()] })), []);
});
test('ids match file names, learned ids are unique, bad JSON is named and the rest is still checked', () => {
  const r = repo({ lines: [learned(), learned()] });
  put(r, 'features/LOGIN/scenarios/SC-002.json', scenario());
  put(r, 'features/LOGIN/bugs/BUG-002.json', '{');
  has(r, 'must equal the file name'); has(r, 'duplicate id'); has(r, 'BUG-002.json: invalid JSON');
});
test('an uncovered criterion is an error from execution on, not at intake', () => {
  const at = phase => { const r = repo({ st: { phase } }); put(r, 'features/LOGIN/intake.md', '- AC-1: a\n- AC-2: b'); return r; };
  assert.deepEqual(validateRepo(at('intake')), []);
  has(at('execution'), 'AC-2 has no scenario');
});
test('baseline facts are checked, including retracted facts without a reason', () => {
  const r = repo();
  put(r, 'baseline/rules.md', '- [retracted] x (src: SC-001 @ 1 2026-12-01; retracted: 2026-12-02 by asha)');
  put(r, 'baseline/screens/a.md', '- [observed] x (src: SC-001 @ 1 2026-12-01)');
  put(r, 'baseline/decisions.md', '- a plain bullet is fine here');
  has(r, 'rules.md: line 1: reason is required'); has(r, 'screens/a.md: id is required');
  assert.ok(!validateRepo(r).some(e => e.includes('decisions.md')));
});
test('secrets scan covers the whole repo but never opens .env files', () => {
  const r = repo();
  const text = ['tok', 'en: abc123'].join('');
  put(r, 'notes/x.md', text); put(r, 'outbox/draft.md', text); put(r, '.env.qa', text);
  const hits = validateRepo(r).filter(e => e.includes('possible secret'));
  assert.deepEqual(hits.map(h => h.split(':')[0]).sort(), ['notes/x.md', 'outbox/draft.md']);
});
