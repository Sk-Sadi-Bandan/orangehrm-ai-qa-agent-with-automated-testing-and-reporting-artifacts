import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadFeature, readiness, isOpen } from './lib/feature.mjs';
import { esc, table, badge, page } from './lib/html.mjs';

/** tracker.html: every scenario and bug of the feature in two flat lists, plus questions and blockers. */
export function buildTracker(root, key) {
  const f = loadFeature(root, key);
  const st = f.state;
  const list = a => (a.length ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="mut">None</p>');
  const out = join(f.dir, 'tracker.html');
  writeFileSync(out, page(`${key} QA tracker`, `<h1>${esc(key)} QA tracker</h1>
<p class="mut">Phase ${esc(st.phase)} · owner ${esc(st.owner ?? 'none')} · app version ${esc(st.build || 'not recorded')} · updated ${esc(st.updatedAt)}</p>
<p>Recommendation: ${badge(readiness(f))} <span class="mut">(a human signs off)</span></p>
${f.problems.length ? `<p class="warn">Could not read: ${esc(f.problems.join(', '))}. Run validate.</p>` : ''}
<h2>Scenarios (${f.scenarios.length})</h2>
${table(['ID', 'Layer', 'Priority', 'Title', 'Criteria', 'Status', 'Bug'], f.scenarios.map(s => [esc(s.id), esc(s.layer), esc(s.priority), esc(s.title), esc((s.ac ?? []).join(', ')), badge(s.status), esc(s.bug)]))}
<h2>Bugs (${f.bugs.filter(isOpen).length} open of ${f.bugs.length})</h2>
${table(['ID', 'Layer', 'Severity', 'Title', 'Status', 'Retest version', 'Scenario'], f.bugs.map(b => [esc(b.id), esc(`${b.layer} (${b.attribution})`), esc(b.severity), esc(b.title), badge(b.status), esc(b.fix?.version), esc(b.scenario)]))}
<h2>Open questions</h2>${list(st.openQuestions ?? [])}
<h2>Blockers</h2>${list(st.blockers ?? [])}
<p>Next action: ${esc(st.nextAction)}</p>`));
  return out;
}
