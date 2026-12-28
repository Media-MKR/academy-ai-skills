// The only way to publish: tests, page check, backup, deploy, database, password, live check. Stops at the first failure.
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const run = (cmd) => { console.log('> ' + cmd); execSync(cmd, { stdio: 'inherit' }); };
const read = (cmd) => execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const published = () => /"database_id"\s*:\s*"[^"]+"/.test(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));

run('npm test');
run('npm run check');
if (published()) {
  mkdirSync('backups', { recursive: true });
  run(`npx wrangler d1 export DB --remote --output=backups/${new Date().toISOString().replace(/[:.]/g, '-')}.sql`);
}
const out = read('npx wrangler deploy');
console.log(out);
run('npx wrangler d1 execute DB --remote --file=schema.sql --yes');
run('npx wrangler secret bulk .dev.vars');

const url = /https:\/\/[^\s]+\.workers\.dev/.exec(out)?.[0];
if (!url) console.log('Published on a custom domain: open the site and /admin/ to check them.');
else {
  let ok = false;
  for (let i = 0; i < 12 && !ok; i++) { // a new address needs up to a minute
    await new Promise((r) => setTimeout(r, 5000));
    ok = await fetch(url + '/api/site').then((r) => r.ok).catch(() => false);
  }
  if (!ok) { console.error('Deployed, but the site does not answer yet: ' + url); process.exit(1); }
  console.log(`LIVE: ${url}\nDASHBOARD: ${url}/admin/`);
}
