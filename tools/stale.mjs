import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseFact } from './lib/schema.mjs';

export const STALE_DAYS = 14;
function* mdFiles(dir) {
  for (const n of existsSync(dir) ? readdirSync(dir) : []) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* mdFiles(p);
    else if (n.endsWith('.md') && n !== 'contradictions.md') yield p;
  }
}
/** The newest date in the source, confirmation or verification parts. Dates in the fact text do not count. */
export function lastConfirmed(fact) {
  const dates = [fact.src, fact.verified, ...(fact.confirmed ?? [])].join(' ').match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? [];
  return dates.sort().at(-1) ?? null;
}
export function staleFacts(root, { days = STALE_DAYS, only = '', today = new Date() } = {}) {
  const cutoff = new Date(today.getTime() - days * 864e5).toISOString().slice(0, 10);
  const hits = [];
  for (const file of mdFiles(join(root, 'baseline'))) {
    const rel = relative(root, file).replaceAll('\\', '/');
    if (only && !rel.includes(only)) continue;
    readFileSync(file, 'utf8').split(/\r?\n/).forEach((line, i) => {
      const f = parseFact(line);
      if (!f || f.tag === 'retracted') return;
      const at = lastConfirmed(f);
      if (!at || at < cutoff) hits.push({ file: rel, line: i + 1, tag: f.tag, at: at ?? 'never', text: f.fact.slice(0, 100) });
    });
  }
  return hits;
}
export function staleReport(root, opts = {}) {
  const hits = staleFacts(root, opts);
  return [`${hits.length} baseline fact(s) not confirmed in the last ${opts.days ?? STALE_DAYS} days${opts.only ? ` (filter: ${opts.only})` : ''}`,
    ...(opts.list ? hits.map(h => `  ${h.file}:${h.line} [${h.tag}] last ${h.at}: ${h.text}`) : [])].join('\n');
}
