import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REQUIRED_SKILLS } from '../lib/lint.mjs';
import { tmpRoot, put, qa } from './helpers.mjs';

const text = ({ name = 'qa-demo', desc = 'Use when a demo skill is needed.', drop = '', extra = '' } = {}) =>
  `---\nname: ${name}\ndescription: ${desc}\n---\n${['## Steps', '## Output', '## Stop and ask when'].filter(h => h !== drop).join('\n\nx\n\n')}\n${extra}`;
const lint = (skill, ...args) => { const r = tmpRoot(); put(r, '.claude/skills/qa-demo/SKILL.md', skill); return qa(r, 'lint', ...args); };

test('a valid skill passes, also with CRLF', () => {
  assert.equal(lint(text()).status, 0);
  assert.equal(lint(text().replaceAll('\n', '\r\n')).status, 0);
});
for (const h of ['## Steps', '## Output', '## Stop and ask when']) {
  test(`a skill without "${h}" fails`, () => { const r = lint(text({ drop: h })); assert.equal(r.status, 1); assert.ok(r.err.includes(h)); });
}
test('wrong name, wrong description and a missing template are reported', () => {
  assert.match(lint(text({ name: 'other' })).err, /must equal the directory name/);
  assert.match(lint(text({ desc: 'Runs a demo for the QA today.' })).err, /Use when/);
  assert.match(lint(text({ extra: 'see templates/none.md' })).err, /templates\/none\.md/);
});
test('--require-all names every missing skill and the missing agent', () => {
  const r = lint(text(), '--require-all');
  assert.equal(REQUIRED_SKILLS.length, 13);
  for (const s of REQUIRED_SKILLS) assert.ok(r.err.includes(`required skill ${s} is missing`), s);
  assert.match(r.err, /no agent definition/);
});
test('an agent must be named like its file and point at existing skills', () => {
  const r = tmpRoot(); put(r, '.claude/agents/qa-a.md', '---\nname: qa-b\ndescription: d\nskills:\n  - qa-none\n---\n');
  const { err } = qa(r, 'lint');
  assert.match(err, /must equal the file name/); assert.match(err, /qa-none/);
});
