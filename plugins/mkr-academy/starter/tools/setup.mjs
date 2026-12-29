// First run: creates the dashboard password (never printed) and the local database. Safe to run again.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes, randomInt } from 'node:crypto';
import { execSync } from 'node:child_process';

if (!existsSync('.dev.vars')) {
  const letters = 'abcdefghijkmnpqrstuvwxyz23456789';
  const password = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('')).join('-');
  writeFileSync('.dev.vars', `ADMIN_PASSWORD=${password}\n`);
  writeFileSync('admin-password.txt', `اسم الدخول: admin\nكلمة السر: ${password}\n`);
  console.log('Dashboard password created: the student opens admin-password.txt. Do not print it in the chat.');
}
if (!/^CUSTOMER_SECRET=/m.test(readFileSync('.dev.vars', 'utf8'))) appendFileSync('.dev.vars', `\nCUSTOMER_SECRET=${randomBytes(32).toString('hex')}\n`);
execSync('npx wrangler d1 execute DB --local --file=schema.sql --yes', { stdio: 'inherit' });
