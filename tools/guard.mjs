#!/usr/bin/env node
// PreToolUse hook for shell and search tools. Refuses calls that name a secrets file, or that would change a
// read-only reference repo. It matches text, so it stops mistakes, not someone determined to get around it.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// ".env", ".env.qa", ".env*" as a path, but not "process.env" or ".environment".
const ENV_FILE = /(^|[^\w.])\.env(?![A-Za-z0-9_-])/;
const REFERENCE = /-qa-reference\b/i;
const WRITES = new RegExp([
  '(^|[\\s;&|(])(rm|mv|cp|tee|touch|mkdir|rmdir|del|erase|move|copy|ren|robocopy|xcopy|truncate|chmod|ln)(\\.exe)?\\s',
  '\\bsed\\s+(-\\S+\\s+)*-[a-zA-Z]*i',
  '\\b(Remove|Move|Copy|Rename|New|Set|Clear)-(Item|Content|ItemProperty)\\b|\\b(Add-Content|Out-File)\\b',
  '\\b(writeFile|appendFile|unlink|rename|rmSync|mkdirSync|copyFile)',
  '\\bgit\\b[^;&|]*\\s(add|am|apply|branch|checkout|cherry-pick|clean|commit|fetch|merge|mv|pull|push|rebase|remote\\s+(add|remove|rename|set-url)|reset|restore|revert|rm|stash|switch|tag)\\b',
  '>',
].join('|'), 'i');
const HARMLESS_REDIRECT = /\d?>\s*(&\d|\/dev\/null|\$null)/g;

// Two exact forms are safe and are taken out before matching. Anything else stays and is checked as before.
// 1. diff, grep or tar told to skip secrets files, such as `diff -x '.env*'`. Only the skip option is taken out.
const SKIPS = /(^|[\n;&|(])([ \t]*(?:diff|grep|tar)[ \t][^\n;&|()]*)/g;
const SKIP_OPTION = tool => new RegExp(`([ \\t])(?:--exclude(?:=|[ \\t]+)${tool === 'diff' ? '|-x[ \\t]+' : ''})(["']?)\\.env[\\w.*-]*\\2(?=[ \\t]|$)`, 'g');
const withoutSkips = command => command.replace(SKIPS, (_, start, part) => start + part.replace(SKIP_OPTION(part.trim().split(/[ \t]/)[0]), '$1'));
// 2. `git -C <reference> status` with display options only, ending the statement or piped to `wc`.
const REFERENCE_STATUS = /(^|[\n;&|(])[ \t]*git[ \t]+-C[ \t]+(["']?)[\w:.\/\\~-]*-qa-reference[\/\\]?\2[ \t]+status(?:[ \t]+(?:--short|--branch|--porcelain|-s|-b|-sb))*[ \t]*(?=$|[\n;)]|&&|\|\||\|[ \t]*wc\b)/gi;

/** Returns the reason to refuse, or null. */
export function refuse(tool, input = {}) {
  const text = Object.entries(input).filter(([, v]) => typeof v === 'string').map(([k, v]) => (k === 'command' ? withoutSkips(v) : v)).join('\n');
  if (ENV_FILE.test(text)) return 'This names a secrets file (.env). Never read or change it by any route. If a value is missing, ask the QA to edit the file.';
  const command = typeof input.command === 'string' ? input.command.replace(HARMLESS_REDIRECT, '').replace(REFERENCE_STATUS, '$1') : '';
  if (REFERENCE.test(command) && WRITES.test(command)) return 'This could change the read-only reference repo. Only read from it.';
  return null;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const call = JSON.parse(readFileSync(0, 'utf8'));
    const reason = refuse(call.tool_name, call.tool_input);
    if (reason) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } }));
  } catch (e) {
    console.error(`guard could not check this call: ${e.message}`);
    process.exitCode = 2; // block when unsure
  }
}
