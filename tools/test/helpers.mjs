import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { after } from 'node:test';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { main } from '../qa.mjs';

export const NOW = '2026-12-27T00:00:00.000Z';
export const scenario = (o = {}) => ({ id: 'SC-001', title: 'Login works', layer: 'web', priority: 'P1', ac: ['AC-1'], steps: ['Open the site'], expected: 'Dashboard shown', status: 'pass', evidence: ['runs/a.log'], bug: null, learned: 'none', ...o });
export const bug = (o = {}) => ({ id: 'BUG-001', title: 'Wrong status', type: 'functional', layer: 'web', attribution: 'inferred', severity: 'S3', priority: 'P1', steps: ['Open the list'], expected: 'Approved', actual: 'Pending', reproduced: 'twice with fresh QA_ data', build: '5.9.1', env: 'demo', evidence: ['runs/a.log'], scenario: 'SC-001', fix: null, status: 'open', history: [], ...o });
export const state = (o = {}) => ({ feature: 'LOGIN', phase: 'intake', owner: 'asha', currentScenario: null, lastCompletedStep: '', nextAction: 'start', build: '5.9.1', env: 'demo', openQuestions: [], blockers: [], lastActor: 'asha', updatedAt: NOW, ...o });
export const learned = (o = {}) => ({ id: 'L-001', at: NOW, type: 'new-screen', text: 'Settings screen', where: 'settings', scenario: 'SC-001', appVersion: '5.9.1', ...o });

const made = [];
after(() => { for (const d of made) rmSync(d, { recursive: true, force: true, maxRetries: 3 }); });
export function tmpRoot() { const d = mkdtempSync(join(tmpdir(), 'qa-test-')); made.push(d); return d; }
export function put(root, rel, content) {
  const p = join(root, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, typeof content === 'string' ? content : JSON.stringify(content));
  return p;
}
export const read = (root, rel) => readFileSync(join(root, rel), 'utf8');

/** A repo folder with one valid feature. Pass null to leave a file out. */
export function repo({ key = 'LOGIN', st = {}, sc = {}, bg = null, lines = [], log = 'ok' } = {}) {
  const r = tmpRoot();
  const f = `features/${key}`;
  put(r, `${f}/STATE.json`, state({ feature: key, ...st }));
  if (sc) put(r, `${f}/scenarios/SC-001.json`, scenario(sc));
  if (bg) put(r, `${f}/bugs/BUG-001.json`, bug(bg));
  put(r, `${f}/learned.jsonl`, lines.map(l => JSON.stringify(l) + '\n').join(''));
  if (log !== null) put(r, `${f}/runs/a.log`, log);
  return r;
}
/** Runs a qa command in this process and captures what it prints. */
export function qa(root, ...args) {
  const out = []; const err = [];
  const { log, error } = console;
  console.log = (...a) => out.push(a.join(' ')); console.error = (...a) => err.push(a.join(' '));
  try { return { status: main([...args, '--root', root]), out: out.join('\n'), err: err.join('\n') }; }
  finally { console.log = log; console.error = error; }
}
export const git = (cwd, ...a) => { const r = spawnSync('git', a, { cwd, encoding: 'utf8' }); return r.stdout.trim(); };
export function gitInit(root, branch = 'main') {
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'config', 'user.name', 't'); git(root, 'config', 'user.email', 't@example.com');
  put(root, '.gitignore', '.env.qa\noutbox/\n');
  git(root, 'add', '-A'); git(root, 'commit', '-qm', 'init');
  if (branch !== 'main') git(root, 'checkout', '-qb', branch);
  return root;
}
