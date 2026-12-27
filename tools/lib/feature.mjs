import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readJson } from './io.mjs';
import { OPEN_BUG_STATUSES } from './schema.mjs';

const names = (dir, ext) => (existsSync(dir) ? readdirSync(dir).filter(n => n.endsWith(ext)).sort() : []);
const text = f => (existsSync(f) ? readFileSync(f, 'utf8').replace(/\r\n/g, '\n') : '');

/** Reads one feature folder. Unreadable files are listed in `problems`; an unreadable STATE.json throws. */
export function loadFeature(root, key) {
  const dir = join(root, 'features', key);
  if (!existsSync(dir)) throw new Error(`feature ${key} not found under features/`);
  const st = readJson(join(dir, 'STATE.json'));
  if (!st.ok) throw new Error(st.error);
  const problems = [];
  const all = sub => names(join(dir, sub), '.json').flatMap(f => {
    const r = readJson(join(dir, sub, f));
    if (!r.ok) problems.push(`${sub}/${f}`);
    return r.ok ? [r.value] : [];
  });
  const learned = text(join(dir, 'learned.jsonl')).split('\n').filter(l => l.trim()).flatMap((l, i) => {
    try { return [JSON.parse(l)]; } catch { problems.push(`learned.jsonl line ${i + 1}`); return []; }
  });
  return { key, dir, state: st.value, scenarios: all('scenarios'), bugs: all('bugs'), learned, questions: text(join(dir, 'questions.md')), problems };
}

export const hasRun = f => f.scenarios.some(s => s.status !== 'not-run');
export const isOpen = b => OPEN_BUG_STATUSES.includes(b.status);

export function countScenarios(list) {
  const n = st => list.filter(s => s.status === st).length;
  return { total: list.length, pass: n('pass'), fail: n('fail'), blocked: n('blocked'), notRun: n('not-run') };
}

/** A recommendation only. A human signs off. */
export function readiness(f) {
  const open = f.bugs.filter(isOpen);
  if (open.some(b => b.severity === 'S1' || b.severity === 'S2')) return 'blocked';
  if (f.scenarios.some(s => s.status === 'fail' || (s.priority === 'P0' && s.status === 'blocked'))) return 'blocked';
  const c = countScenarios(f.scenarios);
  return c.total > 0 && c.pass === c.total && open.length === 0 && !f.problems.length ? 'ready' : 'at-risk';
}

/** Findings are learned lines that need attention and are not already filed as a bug. */
export const findingsOf = f => f.learned.filter(l => ['suspected-bug', 'changed-behavior'].includes(l.type) && !l.bug);

/** Hash of everything the report shows from test results, so staleness does not depend on file times. */
export function inputHash(root, key) {
  const dir = join(root, 'features', key);
  const h = createHash('sha256');
  for (const sub of ['scenarios', 'bugs']) for (const n of names(join(dir, sub), '.json')) h.update(`${sub}/${n}\n${text(join(dir, sub, n))}\n`);
  h.update(text(join(dir, 'learned.jsonl')));
  return h.digest('hex');
}
