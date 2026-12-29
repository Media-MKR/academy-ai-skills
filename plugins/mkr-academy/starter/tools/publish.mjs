// The only way to publish: tests, page check, backup, deploy, database, password, live check. Stops at the first failure.
import { execSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const run = (cmd) => { console.log('> ' + cmd); execSync(cmd, { stdio: 'inherit' }); };
const read = (cmd) => execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
// Ask Cloudflare, not wrangler.jsonc: Wrangler writes the database id there only in an interactive terminal.
const published = () => {
  const r = spawnSync('npx wrangler deployments list --json', { shell: true, encoding: 'utf8' });
  if (r.status === 0) return true;
  if (/code: 10007/.test(r.stdout + r.stderr)) return false; // no site with this name yet
  console.error(r.stdout + r.stderr);
  process.exit(1);
};

run('npm test');
run('npm run check');
if (published()) {
  mkdirSync('backups', { recursive: true });
  run(`npx wrangler d1 export DB --remote --output=backups/${new Date().toISOString().replace(/[:.]/g, '-')}.sql`);
}
const out = read('npx wrangler deploy');
console.log(out);
run('npx wrangler d1 execute DB --remote --file=schema.sql --yes');
// Content goes online only while the online site is still empty, so it can never overwrite the dashboard.
const [{ n }] = JSON.parse(read('npx wrangler d1 execute DB --remote --json --command "SELECT (SELECT count(*) FROM items) + (SELECT count(*) FROM requests) AS n"'))[0].results;
if (n === 0 && /^\s*(INSERT|UPDATE)/im.test(readFileSync('content.sql', 'utf8'))) run('npx wrangler d1 execute DB --remote --file=content.sql --yes');
run('npx wrangler secret bulk .dev.vars');

const url = /https:\/\/[^\s]+\.workers\.dev/.exec(out)?.[0];
if (!url) console.log('Published on a custom domain: open the site and /admin/ to check them.');
else {
  // A new address and a new password both need time to reach every Cloudflare server. 401 = the password is there and the dashboard is closed.
  const status = (path) => fetch(url + path).then((r) => r.status).catch(() => 0);
  let good = 0;
  for (let i = 0; i < 40 && good < 3; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    good = await status('/api/site') === 200 && await status('/api/admin/requests') === 401 ? good + 1 : 0;
  }
  if (good < 3) { console.error('Deployed, but the site or its dashboard does not answer yet: ' + url); process.exit(1); }
  console.log(`LIVE: ${url}\nDASHBOARD: ${url}/admin/`);
}
