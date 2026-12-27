const CRED = /\b(password|passwd|pwd|otp|token|secret|api[_-]?key)\b["']?\s*[:=]\s*["']?([^\s"',;)]+)/i;
const REFERENCE = /^(`?\$|\{\{|<|TODO\b|\*+)/; // ${VAR}, $VAR, {{var}}, <placeholder>, TODO, ***
const KNOWN_TOKEN = /\b(gh[pousr]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|xox[abp]-[A-Za-z0-9-]{10,})/;
const PHONE = /(?<![\d.])(?:\+\d{10,14}|01[3-9]\d{8})(?!\d)/;
const EMAIL = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}/g;
const SAFE_EMAIL = /@(?:[a-z0-9-]+\.)*(?:example\.(?:com|org|net)|[a-z0-9-]+\.test)$/i;

/** One `L<line>: <rule>` entry per suspicious line. The value itself is never returned. */
export function scanSecrets(text) {
  const out = [];
  let passwordField = false; // a Maestro step that types a literal right after tapping a password field
  text.split(/\r?\n/).forEach((line, i) => {
    const n = `L${i + 1}`;
    const c = CRED.exec(line);
    const typed = /^\s*-\s*inputText:\s*["']?([^"'\s].*)$/.exec(line);
    if (c && !REFERENCE.test(c[2])) out.push(`${n}: credential value after "${c[1]}"`);
    else if (KNOWN_TOKEN.test(line)) out.push(`${n}: access token`);
    else if (typed && passwordField && !REFERENCE.test(typed[1])) out.push(`${n}: literal text typed into a password field`);
    else if (PHONE.test(line)) out.push(`${n}: phone number`);
    else if ((line.match(EMAIL) ?? []).some(m => !SAFE_EMAIL.test(m))) out.push(`${n}: e-mail address`);
    if (/^\s*-\s*tapOn:/.test(line)) passwordField = /password/i.test(line);
    else if (typed) passwordField = false;
  });
  return out;
}
