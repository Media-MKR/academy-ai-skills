// Runs the real server code on an in-memory SQLite that stands in for D1.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/worker.js';
import { SITE } from '../src/site.js';
import { profit, cleanPhone, csvCell, daySlots, validHours, addDays, local } from '../src/logic.js';
import { problems, secrets } from '../tools/check.mjs';

Object.assign(SITE, { kinds: ['order', 'digital', 'booking', 'quote', 'contact'], decimals: 3, timezone: 'Africa/Tunis', regions: [] });
const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
// Own hours, so the student's real ones never break the tests.
db.exec("UPDATE settings SET value='09:00-12:00, 14:00-18:00' WHERE key='hours_1'; UPDATE settings SET value='' WHERE key='hours_0'; UPDATE settings SET value='30' WHERE key='slot_minutes'; UPDATE settings SET value='' WHERE key='closed_days'");
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  first: async () => db.prepare(sql).get(...args) ?? null,
  all: async () => ({ results: db.prepare(sql).all(...args) }),
  run: async () => ({ meta: { last_row_id: Number(db.prepare(sql).run(...args).lastInsertRowid) } }),
});
const env = { ADMIN_PASSWORD: 'only-for-this-test', DB: { prepare: stmt, batch: async (list) => {
  db.exec('BEGIN');
  try { for (const s of list) await s.run(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
} } };
let cookie = '', ip = 0;
async function api(path, method = 'GET', body, headers = {}) {
  const res = await worker.fetch(new Request('http://localhost/api/' + path, { method, headers: { cookie, 'cf-connecting-ip': String(ip++), ...headers }, body: body && JSON.stringify(body) }), env);
  const set = res.headers.get('set-cookie');
  if (set) cookie = set.split(';')[0];
  return { status: res.status, data: res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text() };
}
const who = { name: 'تجربة', phone: '+216 20 000 000' };
const patch = (id, body) => api(`admin/requests/${id}`, 'PATCH', body);
const stock = async (id, label) => (await api('admin/items')).data.find((i) => i.id === id).variants.find((v) => v.label === label).stock;

test('helpers', () => {
  const r = { price: 89000, qty: 2, fee: 8000, cost: 40000, ship_cost: 7000, return_cost: 4000 };
  assert.equal(profit({ ...r, status: 'delivered' }), 99000);
  assert.equal(profit({ ...r, status: 'returned' }), -4000);
  assert.equal(profit({ ...r, status: 'confirmed' }), 0);
  assert.equal(cleanPhone('00216 98-123-456'), '+21698123456');
  assert.equal(cleanPhone('abc'), null);
  assert.equal(csvCell('=1+1'), `"'=1+1"`);
  assert.deepEqual(daySlots('09:00-10:00, 14:00-14:45', 30), ['09:00', '09:30', '14:00']);
  assert.ok(validHours('') && !validHours('9-12') && !validHours('12:00-09:00'));
});

test('dashboard is closed without the password', async () => {
  for (const p of ['requests', 'settings', 'dashboard', 'requests.csv']) assert.equal((await api('admin/' + p)).status, 401);
  assert.equal((await api('login', 'POST', { password: 'wrong' })).status, 401);
  assert.equal((await api('login', 'POST', { password: env.ADMIN_PASSWORD })).status, 200);
  assert.equal((await api('admin/settings', 'PATCH', { phone: '1' }, { origin: 'https://evil.example' })).status, 403);
  const good = cookie;
  cookie = good.slice(0, -1) + (good.endsWith('0') ? '1' : '0');
  assert.equal((await api('admin/settings')).status, 401);
  cookie = good;
  for (let i = 0; i < 5; i++) await api('login', 'POST', { password: 'no' }, { 'cf-connecting-ip': 'x' });
  assert.equal((await api('login', 'POST', { password: env.ADMIN_PASSWORD }, { 'cf-connecting-ip': 'x' })).status, 429);
});

test('order: server price, stock moves once, return, profit', async () => {
  await api('admin/settings', 'PATCH', { fee: '8', _ship_cost: '7', _return_cost: '4' });
  const { id } = (await api('admin/items', 'POST', { name: 'قميص', price: '89', cost: '40', variants: [{ label: 'M', stock: 8 }, { label: 'L', stock: 1 }] })).data;
  const shown = (await api('site')).data;
  assert.ok(!('cost' in shown.items[0]) && !('_ship_cost' in shown.settings), 'visitors never see costs');
  const [m, l] = shown.items[0].variants;
  const buy = { ...who, kind: 'order', item_id: id, region: 'تونس', address: 'نهج 1' };
  const o = await api('requests', 'POST', { ...buy, variant_id: m.id, qty: 2, price: 1 });
  assert.equal(o.data.total, 186000);
  assert.equal((await api('requests', 'POST', { ...buy, qty: 1 })).status, 400, 'size is required');
  assert.equal(await stock(id, 'M'), 8);
  await patch(o.data.id, { status: 'confirmed' }); await patch(o.data.id, { status: 'confirmed' }); await patch(o.data.id, { status: 'delivered' });
  assert.equal(await stock(id, 'M'), 6);
  assert.equal((await api('admin/dashboard')).data.profit, 99000);
  await patch(o.data.id, { status: 'returned' });
  assert.equal(await stock(id, 'M'), 8);
  await api('admin/expenses', 'POST', { day: '2026-01-01', kind: 'إعلانات', amount: '10' });
  assert.equal((await api('admin/dashboard')).data.profit, -14000);
  const a = (await api('requests', 'POST', { ...buy, variant_id: l.id, qty: 1 })).data, b = (await api('requests', 'POST', { ...buy, variant_id: l.id, qty: 1 })).data;
  assert.equal((await patch(a.id, { status: 'confirmed' })).status, 200);
  assert.equal((await patch(b.id, { status: 'confirmed' })).status, 409, 'last piece is sold once');
  assert.equal(await stock(id, 'L'), 0);
  assert.equal((await api(`admin/items/${id}`, 'DELETE')).status, 409);
});

test('photos: a file from public/ or an upload', async () => {
  const { id } = (await api('admin/items', 'POST', { name: 'صورة', price: '1', variants: [{ label: '', stock: null }] })).data;
  db.exec(`INSERT INTO images (item_id,url) VALUES (${id},'/img/a.webp')`);
  const webp = new TextEncoder().encode('RIFF0000WEBP');
  const up = await worker.fetch(new Request(`http://localhost/api/admin/items/${id}/images`, { method: 'POST', headers: { cookie }, body: webp }), env);
  assert.equal(up.status, 201);
  const [file, upload] = (await api('site')).data.items.find((i) => i.id === id).images;
  assert.equal(file, '/img/a.webp');
  assert.equal((await api(upload.replace('/api/', ''))).data, 'RIFF0000WEBP');
  assert.equal((await api('admin/items')).data.find((i) => i.id === id).images[0].src, '/img/a.webp');
});

test('booking: only real free slots, never twice', async () => {
  const today = local(new Date(), SITE.timezone).slice(0, 10);
  let day = addDays(today, 1);
  while (new Date(day).getUTCDay() !== 1) day = addDays(day, 1);
  const free = (await api('slots?day=' + day)).data;
  assert.equal(free[0], '09:00');
  assert.deepEqual((await api('slots?day=' + addDays(day, 6))).data, [], 'closed on Sunday');
  assert.deepEqual((await api('slots?day=' + addDays(today, -1))).data, []);
  const book = (slot) => api('requests', 'POST', { ...who, kind: 'booking', day, slot });
  const first = await book('09:00');
  assert.equal(first.status, 201);
  assert.equal((await book('09:00')).status, 409);
  assert.equal((await book('09:10')).status, 409);
  await patch(first.data.id, { status: 'cancelled' });
  assert.equal((await book('09:00')).status, 201);
  assert.equal((await patch(first.data.id, { status: 'confirmed' })).status, 409, 'the slot now belongs to someone else');
  assert.equal((await api('admin/settings', 'PATCH', { hours_1: 'صباحًا' })).status, 400);
});

test('digital, quote, contact', async () => {
  const { id } = (await api('admin/items', 'POST', { name: 'كتاب', price: '20', variants: [{ label: '', stock: null }] })).data;
  assert.equal((await api('requests', 'POST', { ...who, kind: 'digital', item_id: id })).status, 400, 'email is required');
  assert.equal((await api('requests', 'POST', { ...who, kind: 'digital', item_id: id, email: 'a@b.co' })).data.total, 20000);
  const quote = (await api('requests', 'POST', { ...who, kind: 'quote', message: '500 قطعة' })).data;
  const before = (await api('admin/dashboard')).data.revenue;
  assert.equal((await patch(quote.id, { ...who, price: '1500', status: 'won' })).status, 200);
  assert.equal((await api('admin/dashboard')).data.revenue - before, 1500000);
  assert.equal((await api('requests', 'POST', { ...who, kind: 'contact', message: 'x' })).status, 201);
  assert.equal((await api('requests', 'POST', { ...who, kind: 'other' })).status, 400);
  for (let i = 0; i < 8; i++) await api('requests', 'POST', { ...who, kind: 'contact' }, { 'cf-connecting-ip': 'spam' });
  assert.equal((await api('requests', 'POST', { ...who, kind: 'contact' }, { 'cf-connecting-ip': 'spam' })).status, 429);
});

test('page check finds what beginners forget', () => {
  const good = '<html lang="ar" dir="rtl"><head><meta name="viewport" content="x"><meta name="description" content="x"><title>x</title></head><h1>x</h1><a href="/">x</a><img src="/a.webp" alt=""></html>';
  assert.deepEqual(problems('p', good), []);
  assert.equal(problems('p', good.replace('<h1>x', '<h1>[اسم المشروع]')).length, 1);
  assert.equal(problems('p', good.replace('href="/"', 'href="#"')).length, 1);
  assert.equal(problems('p', good, (p) => p !== '/a.webp').length, 1);
  const temp = good.replace('/a.webp', '/img/temp-shirt.webp');
  assert.equal(problems('p', temp).length, 1);
  assert.equal(problems('p', temp + '<p data-trial></p><meta name="robots" content="noindex">').length, 1);
  assert.equal(problems('p', temp + '<p data-trial>نسخة تجريبية</p><meta name="robots" content="noindex">').length, 0);
  assert.equal(secrets('p', 'const k="sk_live_123"').length, 1);
});
