import { test } from 'node:test';
import assert from 'node:assert/strict';
import { staleFacts } from '../stale.mjs';
import { tmpRoot, put, qa } from './helpers.mjs';

const today = new Date('2026-12-27T12:00:00Z');
const fact = (tag, rest, text = 'x') => `- [${tag}] ${text} (src: SC-001 @ 1 ${rest})\n`;
test('a fact is stale after 14 days unless confirmed again; retracted facts are skipped', () => {
  const r = tmpRoot();
  put(r, 'baseline/rules.md', fact('observed', '2026-12-12') + fact('observed', '2026-12-13') + fact('observed', '2026-01-01; confirmed: 2026-12-20 @ 1') + fact('retracted', '2026-01-01; retracted: 2026-01-02 by a, reason: b') + '- [inferred] undated (src: help page)\n');
  assert.deepEqual(staleFacts(r, { today }).map(h => h.line), [1, 5]);
});
test('a date in the fact text does not count as a confirmation', () => {
  const r = tmpRoot(); put(r, 'baseline/rules.md', fact('observed', '2026-01-01', 'valid until 2026-12-26'));
  assert.equal(staleFacts(r, { today })[0].at, '2026-01-01');
});
test('stale command: filter, list, custom days, and a bad number is refused', () => {
  const r = tmpRoot(); put(r, 'baseline/rules.md', fact('observed', '2020-01-01')); put(r, 'baseline/screens/leave.md', fact('observed', '2020-01-01'));
  assert.match(qa(r, 'stale').out, /^2 baseline/);
  assert.match(qa(r, 'stale', '--only', 'leave', '--list').out, /^1 baseline[^]*screens\/leave\.md:1/);
  assert.match(qa(r, 'stale', '--days', '99999').out, /^0 baseline/);
  assert.equal(qa(r, 'stale', '--days', 'x').status, 1);
});
