import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { lintSkill, lintRepo, REQUIRED_SKILLS } from '../lib/lint.mjs';
import { parseFrontmatter } from '../lib/frontmatter.mjs';
import { COMMANDS } from '../qa.mjs';

const root = join(import.meta.dirname, '..', '..');
const read = p => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');
const skillPath = n => `.claude/skills/${n}/SKILL.md`;
const DOCS = ['CLAUDE.md', '.claude/agents/qa-orangehrm.md', ...REQUIRED_SKILLS.map(skillPath)];

for (const n of REQUIRED_SKILLS) {
  test(`${n}: name, "Use when" description, and the headings Steps, Output, Stop and ask when`, () => {
    assert.deepEqual(lintSkill(join(root, '.claude', 'skills', n)), []);
    const { body } = parseFrontmatter(read(skillPath(n)));
    const at = ['## Steps', '## Output', '## Stop and ask when'].map(h => body.indexOf(`\n${h}\n`));
    assert.deepEqual(at, [...at].sort((a, b) => a - b), 'headings are in order');
    const parts = body.split(/\n## .+\n/).slice(1);
    assert.ok(parts.length === 3 && parts.every(p => p.trim()), 'three sections, none empty');
  });
}
test('the repo has exactly the 13 skills and the agent, and lints clean with --require-all', () => {
  assert.deepEqual(readdirSync(join(root, '.claude', 'skills')).sort(), [...REQUIRED_SKILLS].sort());
  assert.deepEqual(lintRepo(root, { requireAll: true }), { errors: [], skills: 13, agents: 1 });
});
test('every command, skill, schema value and top-level folder the instructions name exists', () => {
  for (const doc of DOCS) {
    const text = read(doc);
    for (const [, cmd] of text.matchAll(/tools\/qa\.mjs ([a-z][a-z-]*)/g)) assert.ok(COMMANDS.includes(cmd), `${doc}: command ${cmd}`);
    for (const [, name] of text.matchAll(/`(qa-[a-z-]+)`/g)) assert.ok(REQUIRED_SKILLS.includes(name) || name === 'qa-orangehrm', `${doc}: skill ${name}`);
    for (const [, dir] of text.matchAll(/`((?:baseline|maestro|web|templates|schemas)\/(?:[a-z-]+\/)?)`/g)) assert.ok(existsSync(join(root, dir)), `${doc}: folder ${dir}`);
  }
});
test('CLAUDE.md has its seven sections, the key rules, and stays short', () => {
  const t = read('CLAUDE.md');
  for (const h of ['Identity and stance', 'Hard rules', 'Learn as you test', 'Session start', 'Session stop', 'Token rules', 'Where things live']) assert.ok(t.includes(`\n## ${h}\n`), h);
  for (const p of ['Never pass a scenario without evidence', 'Never set QA PASSED', 'outbox/', '.env.qa', '`QA_`']) assert.ok(t.includes(p), p);
  assert.ok(t.split('\n').length < 100);
});
test('the agent loads only qa-resume at the start', () => {
  assert.equal(parseFrontmatter(read('.claude/agents/qa-orangehrm.md')).data.skills, 'qa-resume');
});
test('both execution skills keep the safety steps', () => {
  for (const n of ['qa-exec-web', 'qa-exec-android']) {
    const t = read(skillPath(n));
    for (const p of ['Never type a password yourself', 'fresh `QA_` data', '`blocked`', 'Run the audit', 'check that the record is ours', 'Mask everyone else']) assert.ok(t.includes(p), `${n}: ${p}`);
  }
});
