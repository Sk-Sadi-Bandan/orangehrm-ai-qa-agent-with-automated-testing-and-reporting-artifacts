import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname, basename } from 'node:path';
import { readJson } from './lib/io.mjs';
import { parseFrontmatter } from './lib/frontmatter.mjs';
import { scanSecrets } from './lib/secrets.mjs';
import { validateScenario, validateBug, validateState, validateLearnedLine, validateScreenDoc, validateKnowledgeLines, findUncoveredAcs } from './lib/schema.mjs';

const SKIP_DIRS = new Set(['.git', 'node_modules', 'repos']);
const TEXT = new Set(['.md', '.json', '.jsonl', '.yaml', '.yml', '.txt', '.log', '.html', '.mjs', '.js', '.csv', '.xml', '']);
const LATE = new Set(['execution', 'retest', 'signoff', 'done']);
/** Leave balance and attendance time: a pass needs the expected-against-actual table. */
export const AUDITED = /^(LEAVE|ATT)(-\d+)?$/;
const list = dir => (existsSync(dir) ? readdirSync(dir) : []);

function* walk(dir) {
  for (const name of list(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (!SKIP_DIRS.has(name)) yield* walk(p); } else yield p;
  }
}

function validateFeature(root, key, add) {
  const dir = join(root, 'features', key);
  const load = file => { const r = readJson(file); if (!r.ok) add(file, 'invalid JSON'); return r.ok ? r.value : null; };
  const readAll = (sub, check) => list(join(dir, sub)).filter(n => n.endsWith('.json')).flatMap(n => {
    const file = join(dir, sub, n);
    const v = load(file);
    if (!v) return [];
    for (const m of check(v)) add(file, m);
    if (v.id !== basename(n, '.json')) add(file, `id ${v.id} must equal the file name`);
    return [{ file, v }];
  });
  const evidence = ({ file, v }) => {
    for (const e of Array.isArray(v.evidence) ? v.evidence : []) {
      if (typeof e !== 'string' || !e.startsWith('runs/') || e.split(/[\\/]/).includes('..')) add(file, `evidence must be inside runs/: ${e}`);
      else if (!existsSync(join(dir, e))) add(file, `evidence file not found: ${e}`);
      else if (statSync(join(dir, e)).size === 0) add(file, `evidence file is empty: ${e}`);
    }
  };

  const learned = new Set();
  const learnedFile = join(dir, 'learned.jsonl');
  if (existsSync(learnedFile)) readFileSync(learnedFile, 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    let v;
    try { v = JSON.parse(line); } catch { add(learnedFile, `line ${i + 1}: invalid JSON`); return; }
    for (const m of validateLearnedLine(v)) add(learnedFile, `line ${i + 1}: ${m}`);
    if (learned.has(v?.id)) add(learnedFile, `line ${i + 1}: duplicate id ${v.id}`);
    learned.add(v?.id);
  });

  const scenarios = readAll('scenarios', validateScenario);
  const bugs = readAll('bugs', validateBug);
  const scIds = new Set(scenarios.map(x => x.v.id));
  const bugIds = new Set(bugs.map(x => x.v.id));
  for (const s of scenarios) {
    evidence(s);
    const { file, v } = s;
    if (v.bug && !bugIds.has(v.bug)) add(file, `bug ${v.bug} not found in bugs/`);
    if (Array.isArray(v.learned)) for (const id of v.learned) if (!learned.has(id)) add(file, `learned id ${id} not found in learned.jsonl`);
    if (v.status === 'pass') {
      const audit = Array.isArray(v.audit) ? v.audit : [];
      if (AUDITED.test(key) && !audit.length) add(file, 'a passed leave or attendance scenario needs an audit table (item, expected, actual)');
      for (const a of audit) if (a?.expected !== a?.actual) add(file, `passed, but the audit differs for "${a?.item}": expected ${a?.expected}, actual ${a?.actual}`);
    }
  }
  for (const b of bugs) {
    evidence(b);
    if (b.v.scenario && !scIds.has(b.v.scenario)) add(b.file, `scenario ${b.v.scenario} not found in scenarios/`);
  }

  const stateFile = join(dir, 'STATE.json');
  if (!existsSync(stateFile)) { add(stateFile, 'STATE.json is missing'); return; }
  const st = load(stateFile);
  if (!st) return;
  for (const m of validateState(st)) add(stateFile, m);
  if (st.feature !== key) add(stateFile, `feature ${st.feature} must equal the folder name`);
  if (st.currentScenario && !scIds.has(st.currentScenario)) add(stateFile, `currentScenario ${st.currentScenario} not found in scenarios/`);
  const intake = join(dir, 'intake.md');
  if (LATE.has(st.phase) && existsSync(intake)) {
    for (const ac of findUncoveredAcs(readFileSync(intake, 'utf8'), scenarios.map(x => x.v))) add(intake, `${ac} has no scenario`);
  }
}

export function validateRepo(root) {
  const errors = [];
  const add = (file, msg) => errors.push(`${relative(root, file).replaceAll('\\', '/')}: ${msg}`);
  for (const key of list(join(root, 'features'))) if (statSync(join(root, 'features', key)).isDirectory()) validateFeature(root, key, add);

  const base = join(root, 'baseline');
  for (const file of walk(base)) {
    if (extname(file) !== '.md') continue;
    const text = readFileSync(file, 'utf8');
    const screen = relative(base, file).startsWith('screens');
    if (screen) for (const m of validateScreenDoc(parseFrontmatter(text).data)) add(file, m);
    const strict = screen || ['rules.md', 'roles.md', 'glossary.md'].includes(relative(base, file));
    for (const m of validateKnowledgeLines(text, { strict })) add(file, m);
  }

  // .env files hold real secrets by design: they are never opened here.
  for (const file of walk(root)) {
    if (basename(file).startsWith('.env') || !TEXT.has(extname(file)) || statSync(file).size > 2_000_000) continue;
    for (const hit of scanSecrets(readFileSync(file, 'utf8'))) add(file, `possible secret: ${hit}`);
  }
  return errors;
}
