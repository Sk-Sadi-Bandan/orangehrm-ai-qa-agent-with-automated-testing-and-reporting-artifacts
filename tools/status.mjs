import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadFeature, countScenarios, findingsOf, isOpen, readiness } from './lib/feature.mjs';
import { LAYERS } from './lib/schema.mjs';
import { staleFacts, STALE_DAYS } from './stale.mjs';
import { staleReports } from './build-report.mjs';

/** One-screen briefing from the repo alone. */
export function buildStatus(root, key) {
  const f = loadFeature(root, key);
  const st = f.state;
  const branch = (spawnSync('git', ['symbolic-ref', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout ?? '').trim();
  const out = [`# ${key} briefing`,
    `branch ${branch || 'unknown'}${branch === `qa/${key}` ? '' : ` (expected qa/${key})`}`,
    `owner ${st.owner ?? 'none'}, phase ${st.phase}, app version ${st.build || 'not recorded'}, recommendation ${readiness(f)}`,
    `last step: ${st.lastCompletedStep || '-'}`, `NEXT ACTION: ${st.nextAction || '-'}`];
  if (f.problems.length) out.push(`UNREADABLE: ${f.problems.join(', ')}`);
  if (st.blockers.length) out.push(`blockers: ${st.blockers.join('; ')}`);
  if (st.openQuestions.length) out.push(`open questions: ${st.openQuestions.join('; ')}`);
  out.push('', '## Scenarios');
  for (const layer of LAYERS) {
    const list = f.scenarios.filter(s => s.layer === layer);
    const c = countScenarios(list);
    out.push(`${layer}: ${c.total} total, ${c.pass} pass, ${c.fail} fail, ${c.blocked} blocked, ${c.notRun} not run`);
    for (const s of list) out.push(`  ${s.id} ${s.status} ${s.priority} ${s.title}${s.notes ? ` | ${s.notes}` : ''}`);
  }
  const open = f.bugs.filter(isOpen);
  out.push('', `## Open bugs (${open.length})`, ...open.map(b => `  ${b.id} ${b.severity} ${b.layer} ${b.status} ${b.title}`));
  const finds = findingsOf(f);
  out.push(`## Findings not filed (${finds.length})`, ...finds.map(l => `  ${l.id} ${l.where}: ${l.text.slice(0, 110)}`));
  const runs = join(f.dir, 'runs');
  const logs = existsSync(runs) ? readdirSync(runs).filter(n => /\.(log|txt|md)$/.test(n)).sort().slice(-5) : [];
  out.push(`run logs: ${logs.join(', ') || 'none'}`);
  out.push('', `stale baseline facts (${STALE_DAYS} days): ${staleFacts(root).length}`);
  out.push(`report: ${staleReports(root, key)[0] ?? 'current, or nothing has run yet'}`);
  out.push(`.env.qa on this machine: ${existsSync(join(root, '.env.qa')) ? 'present' : 'missing'}`);
  return out.join('\n');
}
