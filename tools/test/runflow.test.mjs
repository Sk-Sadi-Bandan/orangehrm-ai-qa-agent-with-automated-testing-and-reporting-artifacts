import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync } from 'node:fs';
import { join, delimiter } from 'node:path';
import { parseEnvFile, quoteWin } from '../run-flow.mjs';
import { tmpRoot, put, read } from './helpers.mjs';

const cli = join(import.meta.dirname, '..', 'qa.mjs');
/** A stand-in for maestro that records its arguments and prints the secret it received. */
function setup(env, flow = 'appId: com.orangehrm.opensource\n---\n- launchApp\n') {
  const r = tmpRoot();
  const js = put(r, 'bin/stub.mjs', `import {writeFileSync} from 'node:fs'; writeFileSync('call.json', JSON.stringify({args: process.argv.slice(2), v: process.env.MAESTRO_QA_X})); console.log('typed ' + process.env.MAESTRO_QA_X); process.exit(3);`);
  put(r, 'bin/maestro.cmd', `@echo off\r\n"${process.execPath}" "${js}" %*\r\n`);
  chmodSync(put(r, 'bin/maestro', `#!/bin/sh\nexec "${process.execPath}" "${js}" "$@"\n`), 0o755);
  put(r, '.env.qa', env); put(r, 'my flows/a.yaml', flow);
  return r;
}
function run(r, extra = {}, flow = 'my flows/a.yaml') {
  const env = { ...process.env, QA_ENV: '', MAESTRO_QA_X: '', ...extra };
  const pathKey = Object.keys(env).find(k => k.toLowerCase() === 'path');
  env[pathKey] = join(r, 'bin') + delimiter + env[pathKey];
  return spawnSync(process.execPath, [cli, 'run-flow', flow, '--format', 'junit'], { cwd: r, encoding: 'utf8', env });
}
test('run-flow passes .env.qa values and arguments on, hides the values, and returns the exit code', () => {
  const r = setup('QA_ENV=demo\nMAESTRO_QA_X="s3cr3t-value"\n');
  const res = run(r);
  assert.equal(res.status, 3, res.stderr);
  const call = JSON.parse(read(r, 'call.json'));
  assert.equal(call.v, 's3cr3t-value');
  assert.deepEqual(call.args, ['test', join(r, 'my flows', 'a.yaml'), '--format', 'junit']);
  assert.ok(res.stdout.includes('typed ***') && !(res.stdout + res.stderr).includes('s3cr3t'));
});
test('run-flow refuses any environment but demo', () => {
  const r = setup('MAESTRO_QA_X=x\n');
  for (const QA_ENV of ['', 'prod']) { const res = run(r, { QA_ENV }); assert.equal(res.status, 1); assert.match(res.stderr, /QA_ENV must be demo/); }
  assert.ok(!existsSync(join(r, 'call.json')));
});
test('run-flow refuses a missing flow and a flow for another app', () => {
  const r = setup('QA_ENV=demo\n', 'appId: com.other.app\n---\n- launchApp\n');
  assert.match(run(r).stderr, /expected com\.orangehrm/);
  assert.match(run(r, {}, 'none.yaml').stderr, /flow file not found/);
  assert.ok(!existsSync(join(r, 'call.json')));
});
test('env parsing and Windows quoting', () => {
  assert.deepEqual(parseEnvFile('# c\r\nA=1\r\nexport B = "x y" \n\nbad'), { A: '1', B: 'x y' });
  assert.equal(quoteWin('C:\\a b\\f.yaml'), '"C:\\a b\\f.yaml"');
  assert.equal(quoteWin('a&b'), '"a&b"');
  assert.throws(() => quoteWin('%PATH%'), /unsupported/);
});
