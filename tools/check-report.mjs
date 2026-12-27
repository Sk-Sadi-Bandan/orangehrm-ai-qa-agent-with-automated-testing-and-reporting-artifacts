#!/usr/bin/env node
// Stop hook: blocks the end of a turn only when scenarios have run on this feature branch and the local report is missing or stale.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { staleReports } from './build-report.mjs';

let input = {};
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { /* no input */ }
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const branch = (spawnSync('git', ['symbolic-ref', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout ?? '').trim();
if (!input.stop_hook_active && branch.startsWith('qa/')) {
  const key = branch.slice(3);
  let stale;
  try { stale = staleReports(root, key); } catch (e) { stale = [`${key}: ${e.message}`]; }
  if (stale.length) console.log(JSON.stringify({ decision: 'block', reason: `The local test report is not current (${stale.join('; ')}). Run: node tools/qa.mjs report ${key}` }));
}
