#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { readJson, writeJsonAtomic } from './lib/io.mjs';
import { applyBugUpdate, findBugFile } from './lib/bug-update.mjs';
import { assertOwner, claimFeature, handoffFeature } from './lib/ownership.mjs';
import { lintRepo } from './lib/lint.mjs';
import { assertNewKey, scaffoldFeature } from './lib/scaffold.mjs';
import { validateRepo } from './validate.mjs';
import { buildTracker } from './build-tracker.mjs';
import { buildReport } from './build-report.mjs';
import { buildStatus } from './status.mjs';
import { staleReport, STALE_DAYS } from './stale.mjs';
import { syncRepo } from './qa-sync.mjs';
import { runFlow } from './run-flow.mjs';

const BOOLEAN = new Set(['force', 'list', 'commit', 'push', 'require-all']);
export function parseArgs(argv) {
  const pos = []; const flags = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { pos.push(argv[i]); continue; }
    const name = argv[i].slice(2);
    if (BOOLEAN.has(name)) { flags[name] = true; continue; }
    if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new Error(`--${name} needs a value`);
    flags[name] = argv[++i];
  }
  return { pos, flags };
}
const need = (v, usage) => { if (!v) throw new Error(`usage: ${usage}`); return v; };
const load = file => { const r = readJson(file); if (!r.ok) throw new Error(r.error); return r.value; };
const problems = errors => { for (const e of errors) console.error(e); if (errors.length) console.error(`${errors.length} problem(s)`); return errors.length ? 1 : 0; };
const stateFile = (root, key) => join(root, 'features', key, 'STATE.json');

const commands = {
  validate: ({ root }) => {
    const code = problems([...validateRepo(root), ...lintRepo(root).errors]);
    if (!code) console.log('valid');
    return code;
  },
  lint: ({ root, flags }) => {
    const r = lintRepo(root, { requireAll: flags['require-all'] });
    const code = problems(r.errors);
    if (!code) console.log(`lint ok (${r.skills} skills, ${r.agents} agents)`);
    return code;
  },
  status: ({ root, pos }) => { console.log(buildStatus(root, need(pos[0], 'status <KEY>'))); },
  'new-feature': ({ root, pos }) => {
    const key = need(pos[0], 'new-feature <KEY>');
    assertNewKey(root, key);
    const git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8' });
    if (git('rev-parse', '--verify', 'HEAD').status !== 0) throw new Error('the repo has no commit yet: commit on main first, so the feature branch has a base');
    const co = git('checkout', '-b', `qa/${key}`);
    if (co.status !== 0) throw new Error(`could not create branch qa/${key}: ${co.stderr.trim()}`);
    scaffoldFeature(root, key);
    console.log(`created features/${key} on branch qa/${key}`);
  },
  claim: ({ root, pos, flags }) => {
    const usage = 'claim <KEY> --by <name> [--force]';
    const file = stateFile(root, need(pos[0], usage));
    writeJsonAtomic(file, claimFeature(load(file), need(flags.by, usage), new Date().toISOString(), flags.force));
    buildTracker(root, pos[0]);
    console.log(`${pos[0]} owned by ${flags.by}`);
  },
  handoff: ({ root, pos, flags }) => {
    const usage = 'handoff <KEY> --by <name>';
    const file = stateFile(root, need(pos[0], usage));
    writeJsonAtomic(file, handoffFeature(load(file), need(flags.by, usage), new Date().toISOString()));
    buildTracker(root, pos[0]);
    console.log(`${pos[0]} handed off by ${flags.by}`);
  },
  bug: ({ root, pos, flags }) => {
    const usage = 'bug <BUG-ID> --by <name> [--status <s>] [--version <app version>] [--note <text>] [--feature <KEY>]';
    const { key, file } = findBugFile(root, need(pos[0], usage), flags.feature);
    assertOwner(load(stateFile(root, key)), need(flags.by, usage));
    const next = applyBugUpdate(load(file), flags, new Date().toISOString());
    writeJsonAtomic(file, next);
    buildTracker(root, key);
    console.log(`${pos[0]} ${next.status}`);
  },
  'build-tracker': ({ root, pos }) => { console.log(buildTracker(root, need(pos[0], 'build-tracker <KEY>'))); },
  report: ({ root, pos }) => { console.log(buildReport(root, need(pos[0], 'report <KEY>'))); },
  stale: ({ root, flags }) => {
    const days = flags.days === undefined ? STALE_DAYS : Number(flags.days);
    if (!Number.isInteger(days) || days < 0) throw new Error('--days must be a whole number');
    console.log(staleReport(root, { days, only: flags.only, list: flags.list }));
  },
  sync: ({ root, flags }) => { console.log(syncRepo(root, flags)); },
};

export const COMMANDS = [...Object.keys(commands), 'run-flow'];

export function main(argv) {
  const [cmd, ...rest] = argv;
  try {
    // Everything after run-flow belongs to maestro, so it is not parsed here.
    if (cmd === 'run-flow') return runFlow(process.cwd(), rest[0], rest.slice(1));
    if (!Object.hasOwn(commands, cmd ?? '')) { console.error(`usage: node tools/qa.mjs <${COMMANDS.join('|')}>`); return 2; }
    const { pos, flags } = parseArgs(rest);
    return commands[cmd]({ root: resolve(flags.root ?? process.cwd()), pos, flags }) ?? 0;
  } catch (e) { console.error(e.message); return 1; }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) process.exitCode = main(process.argv.slice(2));
