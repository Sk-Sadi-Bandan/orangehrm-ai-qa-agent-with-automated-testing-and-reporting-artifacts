import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateRepo } from '../validate.mjs';
import { tmpRoot, qa, git, gitInit, read, put, repo } from './helpers.mjs';

test('new-feature: creates a valid folder on its own branch, and refuses a second run', () => {
  const r = gitInit(tmpRoot());
  const res = qa(r, 'new-feature', 'LEAVE');
  assert.equal(res.status, 0, res.err);
  assert.equal(git(r, 'symbolic-ref', '--short', 'HEAD'), 'qa/LEAVE');
  assert.deepEqual(validateRepo(r), []);
  assert.match(read(r, 'features/LEAVE/HANDOFF.md'), /LEAVE handoff/);
  assert.match(qa(r, 'new-feature', 'LEAVE').err, /already exists/);
});
test('new-feature: a bad key or a repo without commits leaves nothing behind', () => {
  const r = tmpRoot(); git(r, 'init', '-q', '-b', 'main');
  for (const k of ['leave', '../X', 'A']) assert.match(qa(r, 'new-feature', k).err, /key must look like/);
  assert.match(qa(r, 'new-feature', 'LEAVE').err, /no commit yet/);
  assert.equal(git(r, 'symbolic-ref', '--short', 'HEAD'), 'main');
  assert.equal(git(r, 'status', '--porcelain'), '');
});
test('usage: unknown command exits 2; a missing key or flag value exits 1', () => {
  assert.equal(qa(tmpRoot(), 'toString').status, 2);
  assert.equal(qa(tmpRoot(), 'status').status, 1);
  assert.match(qa(repo(), 'claim', 'LOGIN', '--by').err, /--by needs a value|owned by/);
});
test('status: shows the next action, both layers, open bugs, findings and the stale count', () => {
  const r = repo({ st: { nextAction: 'run SC-002' }, bg: { title: 'Wrong total' }, lines: [{ id: 'L-001', type: 'suspected-bug', where: 'list', text: 'odd date', scenario: 'SC-001' }] });
  put(r, 'baseline/rules.md', '- [observed] old (src: SC-001 @ 1 2020-01-01)');
  const { out } = qa(r, 'status', 'LOGIN');
  for (const s of ['NEXT ACTION: run SC-002', 'web: 1 total, 1 pass', 'android: 0 total', 'Open bugs (1)', 'Wrong total', 'odd date', 'stale baseline facts (14 days): 1', 'no report yet', '.env.qa on this machine: missing']) assert.ok(out.includes(s), s);
});
