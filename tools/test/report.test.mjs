import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { staleReports } from '../build-report.mjs';
import { loadFeature, readiness } from '../lib/feature.mjs';
import { repo, put, qa, read, git, gitInit, scenario, bug, learned } from './helpers.mjs';

const rel = 'features/LOGIN/report.html';
const part = (html, id) => new RegExp(`<section id="${id}">[\\s\\S]*?</section>`).exec(html)?.[0] ?? '';

test('report: one section per layer, each with its own totals, scenarios, bugs and findings', () => {
  const r = repo({ bg: { title: 'Web bug' }, lines: [learned({ type: 'suspected-bug', text: 'Phone finding', scenario: 'SC-002' })] });
  put(r, 'features/LOGIN/scenarios/SC-002.json', scenario({ id: 'SC-002', layer: 'android', title: 'Phone login', status: 'blocked', notes: 'changed by others' }));
  put(r, 'features/LOGIN/bugs/BUG-002.json', bug({ id: 'BUG-002', layer: 'unknown', title: 'Both layers' }));
  assert.equal(qa(r, 'report', 'LOGIN').status, 0);
  const html = read(r, rel); const web = part(html, 'web'); const phone = part(html, 'android');
  assert.ok(web.includes('Login works') && web.includes('Web bug') && !web.includes('Phone'));
  assert.ok(phone.includes('Phone login') && phone.includes('Phone finding') && phone.includes('<b>1</b>blocked'));
  assert.ok(part(html, 'shared').includes('Both layers'));
});
test('report and tracker escape text and load nothing from outside', () => {
  const r = repo({ sc: { title: '<script>alert(1)</script>' } });
  qa(r, 'report', 'LOGIN'); qa(r, 'build-tracker', 'LOGIN');
  for (const f of [rel, 'features/LOGIN/tracker.html']) { const h = read(r, f); assert.ok(!h.includes('<script>')); assert.ok(!/(src|href)="http/.test(h)); }
});
test('report shows the audit table', () => {
  const r = repo({ key: 'LEAVE', sc: { audit: [{ item: 'Balance left', expected: '9', actual: '9' }] } });
  qa(r, 'report', 'LEAVE');
  assert.match(read(r, 'features/LEAVE/report.html'), /Balance left/);
});
test('staleReports: nothing before a run, then missing, current, and stale after a change', () => {
  assert.deepEqual(staleReports(repo({ sc: { status: 'not-run' } })), []);
  const r = repo();
  assert.match(staleReports(r)[0], /no report yet/);
  qa(r, 'report', 'LOGIN'); assert.deepEqual(staleReports(r), []);
  qa(r, 'claim', 'LOGIN', '--by', 'asha'); assert.deepEqual(staleReports(r), []);
  put(r, 'features/LOGIN/scenarios/SC-001.json', scenario({ title: 'changed' }));
  assert.match(staleReports(r)[0], /changed after the last report/);
});
test('Stop hook: blocks once on the feature branch only', () => {
  const r = gitInit(repo(), 'qa/LOGIN');
  const hook = input => spawnSync(process.execPath, [join(import.meta.dirname, '..', 'check-report.mjs')], { cwd: r, input: JSON.stringify(input), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: r } });
  const res = hook({});
  assert.equal(res.status, 0, res.stderr); assert.equal(JSON.parse(res.stdout).decision, 'block');
  assert.equal(hook({ stop_hook_active: true }).stdout, '');
  git(r, 'checkout', '-q', 'main'); assert.equal(hook({}).stdout, '');
  git(r, 'checkout', '-q', 'qa/LOGIN'); qa(r, 'report', 'LOGIN'); assert.equal(hook({}).stdout, '');
});
test('readiness: S2 or a failure blocks, S4 is at risk, all passed is ready, empty is at risk', () => {
  const of = o => readiness(loadFeature(repo(o), 'LOGIN'));
  assert.equal(of({}), 'ready');
  assert.equal(of({ bg: { severity: 'S2' } }), 'blocked');
  assert.equal(of({ bg: { severity: 'S4' } }), 'at-risk');
  assert.equal(of({ bg: { severity: 'S2', status: 'verified-fixed' } }), 'ready');
  assert.equal(of({ sc: { status: 'fail' } }), 'blocked');
  assert.equal(of({ sc: null }), 'at-risk');
});
