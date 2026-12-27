import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scanSecrets } from '../lib/secrets.mjs';

// Values are joined at run time so this file does not trip the scanner itself.
const j = (...a) => a.join('');
test('finds credentials, tokens, phone numbers and e-mail addresses', () => {
  for (const bad of [j('pass', 'word = hunter2'), j('"pass', 'word": "hunter2"'), j('ot', 'p: 482913'), j('gh', 'p_', 'a'.repeat(36)), j('call 017', '12345678'), j('+88017', '12345678'), j('mail person@', 'company.com')]) {
    assert.equal(scanSecrets(bad).length, 1, bad);
  }
});
test('finds a literal typed into a password field of a flow', () => {
  assert.equal(scanSecrets('- tapOn: "Password"\n- inputText: "hello123"').length, 1);
  assert.deepEqual(scanSecrets('- tapOn: "Password"\n- inputText: ${MAESTRO_QA_PASS}'), []);
  assert.deepEqual(scanSecrets('- tapOn: "Password"\n- tapOn: "Username"\n- inputText: "Admin"'), []);
});
test('allows references, empty values, prose and example addresses', () => {
  assert.deepEqual(scanSecrets(j('pass', 'word: ${MAESTRO_QA_PASS}\ntok', 'en:\nThe phone field accepts 11 digits\nqa@example.com')), []);
});
test('reports the line number and never the value', () => {
  const [hit] = scanSecrets(j('ok\nsec', 'ret: abc987'));
  assert.ok(hit.startsWith('L2:') && !hit.includes('abc987'));
});
