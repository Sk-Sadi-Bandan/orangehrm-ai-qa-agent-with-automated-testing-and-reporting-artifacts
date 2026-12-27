import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyBugUpdate, findBugFile } from '../lib/bug-update.mjs';
import { repo, put, qa, read, bug, NOW } from './helpers.mjs';

const owner = r => JSON.parse(read(r, 'features/LOGIN/STATE.json')).owner;
test('claim: a free feature is taken, another owner is refused, --force takes over', () => {
  const r = repo({ st: { owner: null } });
  assert.equal(qa(r, 'claim', 'LOGIN', '--by', 'asha').status, 0);
  const no = qa(r, 'claim', 'LOGIN', '--by', 'rana');
  assert.equal(no.status, 1); assert.match(no.err, /owned by asha/); assert.equal(owner(r), 'asha');
  assert.equal(qa(r, 'claim', 'LOGIN', '--by', 'rana', '--force').status, 0); assert.equal(owner(r), 'rana');
  assert.equal(qa(r, 'claim', 'LOGIN').status, 1);
});
test('handoff: only the owner can release the feature', () => {
  const r = repo();
  assert.equal(qa(r, 'handoff', 'LOGIN', '--by', 'rana').status, 1); assert.equal(owner(r), 'asha');
  assert.equal(qa(r, 'handoff', 'LOGIN', '--by', 'asha').status, 0); assert.equal(owner(r), null);
});
test('bug: only the owner updates it; the tracker is rebuilt; a bad move changes nothing', () => {
  const r = repo({ bg: {} });
  assert.match(qa(r, 'bug', 'BUG-001', '--by', 'rana', '--status', 'wont-fix').err, /owned by asha/);
  assert.match(qa(r, 'bug', 'BUG-001', '--by', 'asha', '--status', 'verified-fixed').err, /invalid transition/);
  assert.equal(JSON.parse(read(r, 'features/LOGIN/bugs/BUG-001.json')).status, 'open');
  assert.equal(qa(r, 'bug', 'BUG-001', '--by', 'asha', '--status', 'ready-for-retest', '--version', '5.9.2').status, 0);
  assert.match(read(r, 'features/LOGIN/tracker.html'), /5\.9\.2/);
});
test('applyBugUpdate: retest needs a version, history grows, the input is not changed', () => {
  const b = bug();
  assert.throws(() => applyBugUpdate(b, { by: 'a', status: 'ready-for-retest' }, NOW), /--version is required/);
  assert.throws(() => applyBugUpdate(b, { by: 'a' }, NOW), /nothing to update/);
  const n = applyBugUpdate(b, { by: 'a', note: 'seen again' }, NOW);
  assert.equal(n.history.length, 1); assert.equal(n.status, 'open'); assert.equal(b.history.length, 0);
});
test('findBugFile asks for --feature when two features share an id', () => {
  const r = repo({ bg: {} }); put(r, 'features/PIM/bugs/BUG-001.json', bug());
  assert.throws(() => findBugFile(r, 'BUG-001'), /pass --feature/);
  assert.equal(findBugFile(r, 'BUG-001', 'PIM').key, 'PIM');
  assert.throws(() => findBugFile(r, 'BUG-404'), /not found/);
});
