import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadFeature, countScenarios, readiness, findingsOf, inputHash, isOpen, hasRun } from './lib/feature.mjs';
import { esc, table, badge, page } from './lib/html.mjs';

const TITLES = { web: 'Web', android: 'Android' };
const cards = c => `<div class="cards">${[['total', c.total], ['passed', c.pass], ['failed', c.fail], ['blocked', c.blocked], ['not run', c.notRun]].map(([l, n]) => `<div class="card"><b>${n}</b>${l}</div>`).join('')}</div>`;
const links = ev => (ev ?? []).map(e => `<a href="${esc(encodeURI(e))}">${esc(e.replace(/^runs\//, ''))}</a>`).join('<br>');
const bugTable = list => table(['ID', 'Severity', 'Title', 'Expected', 'Actual', 'Attribution', 'Status', 'Evidence'], list.map(b => [esc(b.id), esc(b.severity), esc(b.title), esc(b.expected), esc(b.actual), esc(b.attribution), badge(b.status), links(b.evidence)]), 'No bugs');

/** report.html: a local report with one section per layer. */
export function buildReport(root, key) {
  const f = loadFeature(root, key);
  const layerOf = Object.fromEntries(f.scenarios.map(s => [s.id, s.layer]));
  const findings = findingsOf(f);
  const section = layer => {
    const sc = f.scenarios.filter(s => s.layer === layer);
    const audits = sc.flatMap(s => (s.audit ?? []).map(a => [esc(s.id), esc(a.item), esc(a.expected), esc(a.actual), badge(a.expected === a.actual ? 'pass' : 'fail')]));
    return `<section id="${layer}"><h2>${TITLES[layer]}</h2>${cards(countScenarios(sc))}
<h3>Scenarios</h3>${table(['ID', 'Priority', 'Title', 'Status', 'Bug', 'Evidence', 'Notes'], sc.map(s => [esc(s.id), esc(s.priority), esc(s.title), badge(s.status), esc(s.bug), links(s.evidence), esc(s.notes)]), 'No scenarios')}
${audits.length ? `<h3>Expected against actual</h3>${table(['Scenario', 'Item', 'Expected', 'Actual', 'Match'], audits)}` : ''}
<h3>Bugs</h3>${bugTable(f.bugs.filter(b => b.layer === layer))}
<h3>Findings not filed as bugs</h3>${table(['ID', 'Type', 'Where', 'Finding'], findings.filter(l => layerOf[l.scenario] === layer).map(l => [esc(l.id), esc(l.type), esc(l.where), esc(l.text)]), 'No findings')}</section>`;
  };
  const shared = f.bugs.filter(b => !TITLES[b.layer]);
  const orphans = findings.filter(l => !layerOf[l.scenario]);
  const out = join(f.dir, 'report.html');
  writeFileSync(out, page(`${key} test report`, `<h1>${esc(key)} test report</h1>
<p class="mut">App version ${esc(f.state.build || 'not recorded')} · shared public demo · generated ${esc(new Date().toISOString().slice(0, 16).replace('T', ' '))} UTC</p>
<p>Recommendation: ${badge(readiness(f))}. ${f.bugs.filter(isOpen).length} open bug(s), ${findings.length} finding(s). <span class="mut">A human gives the final sign-off.</span></p>
${f.problems.length ? `<p class="warn">Incomplete report, could not read: ${esc(f.problems.join(', '))}</p>` : ''}
<h3>All layers</h3>${cards(countScenarios(f.scenarios))}
${Object.keys(TITLES).map(section).join('\n')}
${shared.length ? `<section id="shared"><h2>Server or unknown layer</h2>${bugTable(shared)}</section>` : ''}
${orphans.length ? `<section id="unplaced"><h2>Findings without a scenario</h2>${table(['ID', 'Where', 'Finding'], orphans.map(l => [esc(l.id), esc(l.where), esc(l.text)]))}</section>` : ''}`,
  `<meta name="qa-input" content="${inputHash(root, key)}">`));
  return out;
}

/** Features whose scenarios have run but whose report is missing or older than the results. */
export function staleReports(root, only) {
  const base = join(root, 'features');
  const out = [];
  for (const key of existsSync(base) ? readdirSync(base) : []) {
    if ((only && key !== only) || !existsSync(join(base, key, 'STATE.json'))) continue;
    if (!hasRun(loadFeature(root, key))) continue;
    const file = join(base, key, 'report.html');
    if (!existsSync(file)) out.push(`${key}: no report yet`);
    else if (!readFileSync(file, 'utf8').includes(`content="${inputHash(root, key)}"`)) out.push(`${key}: results changed after the last report`);
  }
  return out;
}
