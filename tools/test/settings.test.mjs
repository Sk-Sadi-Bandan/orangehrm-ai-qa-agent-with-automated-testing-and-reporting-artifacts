import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { refuse } from '../guard.mjs';
import { COMMANDS } from '../qa.mjs';

const root = join(import.meta.dirname, '..', '..');
const read = p => readFileSync(join(root, p), 'utf8');
const sh = command => refuse('Bash', { command });

test('guard refuses every way of naming a secrets file', () => {
  for (const c of ['cat .env.qa', 'type .\\.env.qa', 'Get-Content D:/x/.env.qa', 'cat .env*', 'cp .env.qa a.txt', 'node -e "readFileSync(\'.env.qa\')"', 'source .env', 'grep x < .env.local']) assert.ok(sh(c), c);
  assert.ok(refuse('Grep', { pattern: 'x', path: '.env.qa' }));
  assert.ok(refuse('Glob', { pattern: '**/.env*' }));
});
test('guard allows normal commands', () => {
  for (const c of ['node tools/qa.mjs run-flow maestro/common/a.yaml', 'node -e "console.log(process.env.PATH)"', 'git status', 'npm test', 'cat environment.md']) assert.equal(sh(c), null, c);
});
test('guard lets the reference repo be read but not changed', () => {
  const r = 'D:/QA-Agent/x-qa-reference';
  for (const c of [`cat ${r}/README.md`, `git -C ${r} status --short`, `git -C ${r} log`, `grep -r a ${r} 2>/dev/null`, `ls ${r} 2>&1`]) assert.equal(sh(c), null, c);
  for (const c of [`rm -rf ${r}`, `echo x > ${r}/a`, `sed -i s/a/b/ ${r}/a`, `git -C ${r} checkout main`, `git -C ${r} remote remove origin`, `Remove-Item ${r}/a`, `Set-Content ${r}/a x`, `cd ${r} && touch a`]) assert.ok(sh(c), c);
});
test('guard allows skipping secrets files, but still refuses to read them in the same command', () => {
  for (const c of ["diff -rq a b -x .git -x '.env*' -x node_modules", 'rm -rf a; diff -rq a b -x ".env.qa" && echo same', "grep -r x . --exclude='.env*'", 'tar --exclude .env.qa -cf a.tar .']) assert.equal(sh(c), null, c);
  for (const c of ["diff -x '.env*' .env.qa b", "diff -rq a b -x '.env*'; cat .env.qa", 'bash -x .env.qa', "grep -x '.env' .env.qa", 'cat --exclude=.env.qa', 'grep -r x --include=.env.qa .', 'diff -x .env.qa/../.env.qa b', 'diff a b -x $(cat .env.qa)', "grep x . --exclude='.env*' .env.qa", 'echo diff -x .env']) assert.ok(sh(c), c);
});
test('guard allows a plain reference status next to other work, and nothing more', () => {
  const r = '../x-qa-reference';
  for (const c of [`rm -rf copy && git -C ${r} status --short`, `rm -rf copy; echo "changes: $(git -C ${r} status --porcelain | wc -l)"`, `git -C "${r}" status -sb; touch a`]) assert.equal(sh(c), null, c);
  for (const c of [`git -C ${r} status; rm -rf ${r}`, `cd ${r}; git -C ${r} status; rm a`, `git -C ${r} status --short | xargs rm `, `git -C ${r} status > ${r}/a`, `R=${r}; git -C ${r} status; rm -rf $R`, `git -C ${r} ls-files | xargs rm `, `git -C ${r} status && git -C ${r} clean -fd`, `git -C ${r} status & rm -rf ${r}`]) assert.ok(sh(c), c);
});
test('guard as a hook: denies with a reason, stays silent when allowed, blocks when the input is unreadable', () => {
  const run = input => spawnSync(process.execPath, [join(root, 'tools', 'guard.mjs')], { input, encoding: 'utf8' });
  const call = command => JSON.stringify({ tool_name: 'Bash', tool_input: { command } });
  const out = JSON.parse(run(call('cat .env.qa')).stdout).hookSpecificOutput;
  assert.equal(out.permissionDecision, 'deny'); assert.equal(out.hookEventName, 'PreToolUse'); assert.ok(out.permissionDecisionReason);
  const ok = run(call('git status')); assert.equal(ok.status, 0); assert.equal(ok.stdout, '');
  assert.equal(run('not json').status, 2);
});
test('settings: secrets and reference denied, commits asked, both hooks point at existing scripts, nothing commits by itself', () => {
  const s = JSON.parse(read('.claude/settings.json'));
  for (const d of ['Edit(//d/QA-Agent/*-qa-reference/**)', 'Edit(repos/**)', 'Read(.env.qa)', 'Edit(.env.qa)']) assert.ok(s.permissions.deny.includes(d), d);
  for (const t of ['Bash', 'PowerShell']) {
    for (const c of ['git commit *', 'git push *', 'node tools/qa.mjs sync --*']) assert.ok(s.permissions.ask.includes(`${t}(${c})`), `${t} ${c}`);
    assert.ok(s.permissions.deny.includes(`${t}(git push --force*)`));
    assert.ok(s.hooks.PreToolUse[0].matcher.split('|').includes(t));
  }
  const cmds = Object.values(s.hooks).flat().flatMap(h => h.hooks.map(x => [x.command, ...x.args].join(' ')));
  const scripts = cmds.map(c => /tools\/[\w-]+\.mjs/.exec(c)?.[0]);
  assert.deepEqual(scripts, ['tools/guard.mjs', 'tools/check-report.mjs']);
  for (const f of scripts) assert.ok(existsSync(join(root, f)), f);
  assert.ok(!cmds.some(c => /sync|commit|push/.test(c)));
});
test('.mcp.json has only the Maestro server and no secrets', () => {
  const m = JSON.parse(read('.mcp.json')).mcpServers;
  assert.deepEqual(Object.keys(m), ['maestro']);
  assert.equal(m.maestro.env, undefined);
});
test('.gitignore covers secrets, drafts and packages', () => {
  const lines = read('.gitignore').split(/\r?\n/);
  for (const l of ['.env.*', 'outbox/', 'node_modules/']) assert.ok(lines.includes(l), l);
});
test('README explains every command and only commands that exist', () => {
  const t = read('README.md');
  for (const c of COMMANDS) assert.ok(new RegExp(`\\| \`${c}[ \`]`).test(t), c);
  for (const [, c] of t.matchAll(/tools\/qa\.mjs ([a-z][a-z-]*)/g)) assert.ok(COMMANDS.includes(c), c);
});
