import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tmpRoot, put, qa, git, gitInit } from './helpers.mjs';

const count = r => git(r, 'rev-list', '--count', 'HEAD');
test('sync alone only lists files', () => {
  const r = gitInit(tmpRoot(), 'qa/LOGIN'); put(r, 'a.md', 'x');
  const res = qa(r, 'sync');
  assert.equal(res.status, 0); assert.match(res.out, /1 unsaved[^]*a\.md[^]*Nothing was committed/); assert.equal(count(r), '1');
});
test('sync --commit commits on the feature branch and leaves .env.qa out; --push shares it', () => {
  const r = gitInit(tmpRoot(), 'qa/LOGIN'); const bare = tmpRoot(); git(bare, 'init', '-q', '--bare');
  git(r, 'remote', 'add', 'origin', bare);
  put(r, 'features/LOGIN/HANDOFF.md', 'x'); put(r, '.env.qa', 'A=1');
  const res = qa(r, 'sync', '--commit');
  assert.equal(res.status, 0, res.err); assert.equal(count(r), '2');
  assert.ok(!git(r, 'ls-files').includes('.env.qa')); assert.equal(git(bare, 'branch', '--list'), '');
  assert.equal(qa(r, 'sync', '--push').status, 0); assert.match(git(bare, 'branch', '--list'), /qa\/LOGIN/);
});
test('sync refuses main, another feature\'s files, secrets and an unignored .env file', () => {
  const m = gitInit(tmpRoot()); put(m, 'a.md', 'x');
  assert.match(qa(m, 'sync', '--commit').err, /refusing to commit or push on main/);
  const r = gitInit(tmpRoot(), 'qa/LOGIN');
  put(r, 'maestro/features/PIM/a.yaml', 'x'); assert.match(qa(r, 'sync', '--commit').err, /files of PIM/);
  const s = gitInit(tmpRoot(), 'qa/LOGIN');
  put(s, 'a.md', ['tok', 'en: abc123'].join('')); assert.match(qa(s, 'sync', '--commit').err, /possible secret/);
  const e = gitInit(tmpRoot(), 'qa/LOGIN');
  put(e, '.env.local', 'A=1'); assert.match(qa(e, 'sync', '--commit').err, /\.env\.local/);
  for (const x of [m, r, s, e]) assert.equal(count(x), '1');
});
