// Stops a publish when a page still has a placeholder, a dead link, a missing file or a secret. Run: npm run check
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function problems(name, html, exists = () => true) {
  const out = [], add = (m) => out.push(`${name}: ${m}`);
  const body = html.replace(/<!--[\s\S]*?-->/g, '');
  if (/STARTER PAGE/.test(html)) add('still the starter page');
  if (/\[[^\]\n]*[\u0600-\u06FF][^\]\n]*\]|lorem ipsum/i.test(body.replace(/<script[\s\S]*?<\/script>/g, ''))) add('unfilled placeholder text');
  if (!/<html[^>]*\blang=/.test(body)) add('no lang on <html>');
  if (/<html[^>]*lang="ar/.test(body) && !/<html[^>]*dir="rtl"/.test(body)) add('Arabic page without dir="rtl"');
  if (!/name="viewport"/.test(body)) add('no viewport tag, it will break on phones');
  const trial = /<\w+[^>]*\bdata-trial\b[^>]*>\s*[^<\s]/.test(body) && /name="robots"[^>]*noindex/.test(body); // visible trial line + hidden from Google
  if (!trial && /\/temp-[\w-]+\.(webp|jpe?g|png)/.test(body)) add('a temporary picture (temp-...) is still there');
  if (!/href="\/account\/?"/.test(body) && !/^account/.test(name)) add('no account icon: the header needs a link to /account/');
  if (!/<title>[^<]+<\/title>/.test(body)) add('no title');
  if (!/name="description"/.test(body)) add('no description for Google');
  if ((body.match(/<h1[\s>]/g) ?? []).length !== 1) add('needs exactly one h1');
  if (/href="(#|javascript:[^"]*)?"/.test(body)) add('a link that goes nowhere');
  for (const [tag] of body.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(tag)) add('image without alt');
  for (const [, path] of body.matchAll(/(?:src|href)="(\/[^"#?${}]*)/g)) if (!path.startsWith('/api/') && !exists(path)) add(`missing file ${path}`);
  return out;
}
export const secrets = (name, s) => (/(sk_live|sk-ant-|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|(ADMIN_PASSWORD|CUSTOMER_SECRET)\s*=\s*\S)/.test(s) ? [`${name}: looks like a secret key inside a public file`] : []);

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const exists = (p) => ['', '.html', '/index.html'].some((x) => existsSync(join('public', p.replace(/\/$/, '') + x)) && (x || /\.\w+$/.test(p) || p === '/'));
  const files = readdirSync('public', { recursive: true }).map(String);
  const list = files.flatMap((f) => {
    if (/\.(html|js|css|json|txt)$/.test(f)) {
      const s = readFileSync(join('public', f), 'utf8');
      return [...secrets(f, s), ...(f.endsWith('.html') && !/^admin/.test(f) ? problems(f, s, exists) : [])];
    }
    return /password|\.dev\.vars/.test(f) ? [`${f}: private file inside public/`] : [];
  });
  console.log(list.length ? list.join('\n') : 'Pages OK');
  process.exitCode = list.length ? 1 : 0;
}
