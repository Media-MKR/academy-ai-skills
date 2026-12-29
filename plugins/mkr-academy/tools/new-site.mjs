// node new-site.mjs <project folder> <latin-name>
// Copies the tested base to <project>/site, names it, installs, creates the local database, runs the tests.
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [project, name] = process.argv.slice(2);
const stop = (m) => { console.error(m); process.exit(1); };
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) stop('Node.js 22.13 or newer is needed: the student installs the LTS version from nodejs.org, then reopens the app.');
if (!project || !/^[a-z][a-z0-9-]{1,40}$/.test(name ?? '')) stop('Usage: node new-site.mjs <project folder> <latin-name>, for example: node new-site.mjs . zoghba');
const site = join(resolve(project), 'site');
if (existsSync(join(site, 'package.json'))) stop(`${site} already has a site. Continue from it.`);
if (existsSync(site)) stop(`${site} is an older site, not this base. Rename it to old-site, then run this again.`);

cpSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'starter'), site, { recursive: true, filter: (f) => !/[\\/](node_modules|\.wrangler)([\\/]|$)/.test(f.slice(f.lastIndexOf('starter'))) });
for (const f of ['package.json', 'wrangler.jsonc', 'package-lock.json']) writeFileSync(join(site, f), readFileSync(join(site, f), 'utf8').replaceAll('"name": "my-site"', `"name": "${name}"`));
for (const cmd of ['npm install --no-audit --no-fund', 'npm run setup', 'npm test']) execSync(cmd, { cwd: site, stdio: 'inherit' });
console.log(`READY: ${site}`);
