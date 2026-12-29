import { SITE } from './site.js';
import { STATUS, HOLDS_STOCK, EARNED, total, profit, toUnits, cleanPhone, phoneKey, csvCell, isDay, addDays, local, validHours, daySlots } from './logic.js';

const BOOKING_DAYS_AHEAD = 60;
const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });
class Bad extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const need = (cond, msg, status) => { if (!cond) throw new Bad(msg, status); };
const q = (env, sql, ...a) => env.DB.prepare(sql).bind(...a);
const all = async (env, sql, ...a) => (await q(env, sql, ...a).all()).results;
const one = (env, sql, ...a) => q(env, sql, ...a).first();
const text = (v, max, label) => { const s = String(v ?? '').trim(); need(s && s.length <= max, `${label}: ناقص أو طويل جدًا`); return s; };
const optional = (v, max) => String(v ?? '').trim().slice(0, max);
const money = (v, label) => { const n = v === '' || v == null ? null : toUnits(v, SITE.decimals); need(n !== null, `${label}: مبلغ غير صحيح`); return n; };
const settings = async (env) => Object.fromEntries((await all(env, 'SELECT key,value FROM settings')).map((r) => [r.key, r.value]));
const number = (id) => `${SITE.prefix}-${1000 + id}`;
const now = () => local(new Date(), SITE.timezone);

// Counts the attempt before checking, so parallel requests cannot slip past the limit.
async function limit(env, key, max, minutes, msg) {
  await q(env, 'DELETE FROM hits WHERE at < ?', Date.now() - 60 * 60_000).run();
  await q(env, 'INSERT INTO hits VALUES (?,?)', key, Date.now()).run();
  const { n } = await one(env, 'SELECT count(*) n FROM hits WHERE key=? AND at > ?', key, Date.now() - minutes * 60_000);
  need(n <= max, msg, 429);
}

async function items(env, isAdmin) {
  const [list, variants, images] = await Promise.all([
    all(env, `SELECT * FROM items ${isAdmin ? '' : 'WHERE hidden=0'} ORDER BY id DESC`),
    all(env, 'SELECT id,item_id,label,stock FROM variants ORDER BY id'),
    all(env, 'SELECT id,item_id,url FROM images ORDER BY id'),
  ]);
  return list.map(({ cost, hidden, ...i }) => ({
    ...i, ...(isAdmin && { cost, hidden }),
    variants: variants.filter((v) => v.item_id === i.id).map(({ item_id, ...v }) => v),
    images: images.filter((x) => x.item_id === i.id).map((x) => (isAdmin ? { id: x.id, src: x.url ?? `/api/img/${x.id}` } : x.url ?? `/api/img/${x.id}`)),
  }));
}

async function freeSlots(env, day, s) {
  need(isDay(day), 'تاريخ غير صحيح');
  const [today, time] = now().split(' ');
  if (day < today || day > addDays(today, BOOKING_DAYS_AHEAD) || s.closed_days.split(/\s+/).includes(day)) return [];
  const taken = (await all(env, "SELECT slot FROM requests WHERE kind='booking' AND status<>'cancelled' AND day=?", day)).map((r) => r.slot);
  return daySlots(s[`hours_${new Date(day).getUTCDay()}`] ?? '', Number(s.slot_minutes))
    .filter((t) => !taken.includes(t) && (day > today || t > time));
}

async function createRequest(env, b, source, customer) {
  need(SITE.kinds.includes(b.kind), 'نوع الطلب غير مفعّل');
  const s = await settings(env);
  const r = {
    kind: b.kind, source, name: text(b.name, 80, 'الاسم'), phone: cleanPhone(b.phone), email: optional(b.email, 120), message: optional(b.message, 2000),
    region: '', address: '', item_id: null, variant_id: null, item_name: '', qty: 1, price: 0, cost: 0, fee: 0, ship_cost: 0, return_cost: 0, day: null, slot: null,
  };
  need(r.phone, 'رقم الهاتف غير صحيح');
  if (r.email || b.kind === 'digital') need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email), 'البريد الإلكتروني غير صحيح');
  const sells = b.kind === 'order' || b.kind === 'digital';

  if (b.item_id || sells) {
    const item = await one(env, `SELECT * FROM items WHERE id=? ${source === 'site' ? 'AND hidden=0' : ''}`, Number(b.item_id));
    need(item, 'اختر من القائمة', 404);
    // Prices always come from the database, never from the browser.
    Object.assign(r, { item_id: item.id, item_name: item.name, price: item.price ?? 0, cost: item.cost });
    if (sells) {
      need(item.price !== null, 'هذا العرض بلا سعر محدد، اطلب عرض سعر');
      const variants = await all(env, 'SELECT * FROM variants WHERE item_id=?', item.id);
      const v = variants.length === 1 ? variants[0] : variants.find((x) => x.id === Number(b.variant_id));
      need(v, 'اختر المقاس أو اللون');
      r.qty = b.kind === 'digital' ? 1 : Number(b.qty ?? 1);
      need(Number.isInteger(r.qty) && r.qty >= 1 && r.qty <= 20, 'الكمية من 1 إلى 20');
      need(v.stock === null || v.stock >= r.qty, v.stock ? `بقي ${v.stock} فقط` : 'نفد المخزون', 409);
      r.variant_id = v.id;
      if (v.label) r.item_name += ` (${v.label})`;
    }
  }
  if (b.kind === 'order') {
    r.address = text(b.address, 250, 'العنوان');
    r.region = text(b.region, 80, 'المنطقة');
    need(!SITE.regions.length || SITE.regions.includes(r.region), 'اختر المنطقة');
    Object.assign(r, { fee: Number(s.fee), ship_cost: Number(s._ship_cost), return_cost: Number(s._return_cost) });
  }
  if (b.kind === 'booking') {
    need((await freeSlots(env, b.day, s)).includes(b.slot), 'هذا الموعد لم يعد متاحًا، اختر موعدًا آخر', 409);
    Object.assign(r, { day: b.day, slot: b.slot });
  }

  const keys = Object.keys(r);
  let id;
  try {
    id = (await q(env, `INSERT INTO requests (${keys}) VALUES (${keys.map(() => '?')})`, ...Object.values(r)).run()).meta.last_row_id;
  } catch (e) {
    if (/unique/i.test(e.message)) throw new Bad('هذا الموعد لم يعد متاحًا، اختر موعدًا آخر', 409);
    throw e;
  }
  await log(env, id, source === 'site' ? 'وصل من الموقع' : 'أُضيف يدويًا').run();
  const done = { id, number: number(id), total: total(r) };
  if (source !== 'site' || !env.CUSTOMER_SECRET) return done;
  if (customer) await link(env, id, customer.id);
  // Proof that this browser made the request: an account opened afterwards can take it. A phone number alone proves nothing.
  else done.claim = toHex(await sign(env.CUSTOMER_SECRET, 'claim:' + id));
  return done;
}
const log = (env, id, line) => q(env, 'INSERT INTO request_log (request_id,text) VALUES (?,?)', id, line);

async function setStatus(env, r, status) {
  const names = STATUS[r.kind];
  need(Object.hasOwn(names, status), 'حالة غير معروفة');
  if (r.status === status) return;
  const hold = HOLDS_STOCK.includes(status) ? 1 : 0;
  const closed = EARNED.includes(status) || status === 'returned' ? 1 : 0;
  try {
    // One transaction. "stock_taken <> ?" makes the stock move exactly once.
    await env.DB.batch([
      q(env, `UPDATE variants SET stock = stock + (SELECT qty FROM requests WHERE id=?) * ?
        WHERE id = (SELECT variant_id FROM requests WHERE id=? AND stock_taken <> ?)`, r.id, hold ? -1 : 1, r.id, hold),
      q(env, "UPDATE requests SET status=?, stock_taken=?, done_at = CASE WHEN ?=1 THEN coalesce(done_at, datetime('now')) END WHERE id=?", status, hold, closed, r.id),
      log(env, r.id, `${names[r.status]} ← ${names[status]}`),
    ]);
  } catch (e) {
    if (/unique/i.test(e.message)) throw new Bad('الموعد محجوز لشخص آخر', 409);
    if (/constraint/i.test(e.message)) throw new Bad('المخزون لا يكفي', 409);
    throw e;
  }
}

const enc = new TextEncoder();
const hmacKey = (secret) => crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sign = async (secret, msg) => crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(msg));
const fromHex = (hex) => Uint8Array.from(hex.match(/../g), (h) => parseInt(h, 16));
const signed = async (secret, mac, msg) => /^[0-9a-f]{64}$/.test(mac) && crypto.subtle.verify('HMAC', await hmacKey(secret), fromHex(mac), enc.encode(msg));
const cookie = (name, value, seconds, url) => `${name}=${value}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${seconds}${url.protocol === 'https:' ? '; Secure' : ''}`;
// One person at a time in a browser: entering as a customer leaves the dashboard, and the reverse.
function signIn(data, newCookie, other, url, status = 200) {
  const res = json(data, status);
  res.headers.append('set-cookie', newCookie);
  res.headers.append('set-cookie', cookie(other, '', 0, url));
  return res;
}
async function loggedIn(env, req) {
  const [, exp, mac] = /(?:^|; )sid=(\d+)\.([0-9a-f]{64})/.exec(req.headers.get('cookie') ?? '') ?? [];
  return Boolean(exp) && Number(exp) > Date.now() && signed(env.ADMIN_PASSWORD, mac, 'session:' + exp);
}

// Customer accounts. The hash is keyed with CUSTOMER_SECRET, so a copy of the database alone is not enough to guess passwords;
// that is why the rounds can stay low enough for the free plan's processor time.
async function hash(env, password, salt) {
  const key = await crypto.subtle.importKey('raw', await sign(env.CUSTOMER_SECRET, 'pw:' + password), 'PBKDF2', false, ['deriveBits']);
  return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: 20_000 }, key, 256));
}
async function newPass(env, password) {
  need(typeof password === 'string' && password.length >= 8 && password.length <= 100, 'كلمة السر: 8 أحرف على الأقل');
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return `${salt}:${await hash(env, password, salt)}`;
}
async function samePass(env, password, stored) {
  const [salt, want] = stored.split(':');
  const got = await hash(env, String(password ?? ''), salt);
  return signed(env.CUSTOMER_SECRET, toHex(await sign(env.CUSTOMER_SECRET, got)), want); // constant-time compare
}
// The session contains part of the password hash: a new password closes every old session.
const session = (c, exp) => `customer:${c.id}:${exp}:${c.pass.slice(-16)}`;
async function customerOf(env, req) {
  const [, id, exp, mac] = /(?:^|; )cid=(\d+)\.(\d+)\.([0-9a-f]{64})/.exec(req.headers.get('cookie') ?? '') ?? [];
  if (!id || !env.CUSTOMER_SECRET || Number(exp) < Date.now()) return null;
  const c = await one(env, 'SELECT * FROM customers WHERE id=?', Number(id));
  return c && (await signed(env.CUSTOMER_SECRET, mac, session(c, exp))) ? c : null;
}
async function customerCookie(env, c, url) {
  const exp = Date.now() + 30 * 86400_000;
  return cookie('cid', `${c.id}.${exp}.${toHex(await sign(env.CUSTOMER_SECRET, session(c, exp)))}`, 30 * 86400, url);
}
const link = (env, request, customer) => q(env, 'INSERT OR IGNORE INTO customer_requests VALUES (?,?)', request, customer).run();
async function takeClaims(env, customer, claims) {
  for (const x of Array.isArray(claims) ? claims.slice(0, 5) : []) {
    if (Number.isInteger(x?.id) && (await signed(env.CUSTOMER_SECRET, String(x.claim), 'claim:' + x.id))) await link(env, x.id, customer);
  }
}

async function account(env, req, url, path) {
  const ip = req.headers.get('cf-connecting-ip') ?? 'local';
  if (req.method === 'POST' && path === 'register') {
    const b = await req.json();
    await limit(env, 'reg:' + ip, 5, 60, 'محاولات كثيرة، أعد المحاولة بعد ساعة');
    const phone = phoneKey(b.phone, SITE.dial), name = text(b.name, 80, 'الاسم');
    need(phone, 'رقم الهاتف غير صحيح');
    const pass = await newPass(env, b.password);
    need(!(await one(env, 'SELECT 1 x FROM customers WHERE phone=?', phone)), 'لهذا الرقم حساب. ادخل بكلمة السر، أو اتصل بنا إن نسيتها', 409);
    const c = { pass, id: (await q(env, 'INSERT INTO customers (phone,name,pass) VALUES (?,?,?)', phone, name, pass).run()).meta.last_row_id };
    await takeClaims(env, c.id, b.claims);
    return signIn({ ok: true }, await customerCookie(env, c, url), 'sid', url, 201);
  }
  if (req.method === 'GET' && path === '' && (await loggedIn(env, req))) return json({ admin: true });
  const c = await customerOf(env, req);
  need(c, 'ادخل إلى حسابك', 401);
  if (req.method === 'GET' && path === '') {
    const list = await all(env, 'SELECT r.* FROM requests r JOIN customer_requests x ON x.request_id=r.id WHERE x.customer_id=? ORDER BY r.id DESC', c.id);
    return json({
      name: c.name, phone: c.phone, email: c.email, region: c.region, address: c.address,
      // Only what the customer may see: no cost, notes or internal fields.
      requests: list.map((r) => ({ number: number(r.id), kind: r.kind, status: STATUS[r.kind][r.status], date: r.created_at, item: r.item_name, qty: r.qty, total: total(r), day: r.day, slot: r.slot, tracking: r.tracking })),
    });
  }
  if (req.method === 'PATCH' && path === '') {
    const b = await req.json();
    let pass = c.pass;
    if (b.password) {
      await limit(env, 'pass:' + c.id, 5, 15, 'محاولات كثيرة، أعد المحاولة بعد ربع ساعة');
      need(await samePass(env, b.current, c.pass), 'كلمة السر الحالية غير صحيحة', 403);
      pass = await newPass(env, b.password);
    }
    await q(env, 'UPDATE customers SET name=?,email=?,region=?,address=?,pass=? WHERE id=?', text(b.name, 80, 'الاسم'), optional(b.email, 120), optional(b.region, 80), optional(b.address, 250), pass, c.id).run();
    return json({ ok: true }, 200, { 'set-cookie': await customerCookie(env, { ...c, pass }, url) });
  }
  throw new Bad('غير موجود', 404);
}
async function login(env, req, url) {
  const ip = req.headers.get('cf-connecting-ip') ?? 'local', tooMany = 'محاولات كثيرة، أعد المحاولة بعد ربع ساعة';
  const { phone, password, claims } = await req.json();
  // One login form for everyone: the owner writes "admin" where a customer writes a phone number.
  if (phone !== undefined && String(phone).trim().toLowerCase() !== 'admin') {
    // Its own counter, never cleared: otherwise a login to one's own account would give fresh guesses on another one or on the dashboard.
    await limit(env, 'customer:' + ip, 10, 15, tooMany);
    const c = await one(env, 'SELECT * FROM customers WHERE phone=?', phoneKey(phone, SITE.dial) ?? '');
    const right = await samePass(env, password, c?.pass ?? `${'0'.repeat(32)}:${'0'.repeat(64)}`);
    need(c && right, 'الرقم أو كلمة السر غير صحيحة', 401);
    await takeClaims(env, c.id, claims);
    return signIn({ ok: true }, await customerCookie(env, c, url), 'sid', url);
  }
  const key = 'login:' + ip;
  await limit(env, key, 5, 15, tooMany);
  const ok = await crypto.subtle.verify('HMAC', await hmacKey(String(password || '-')), await sign(env.ADMIN_PASSWORD, 'pw'), enc.encode('pw'));
  need(ok, 'كلمة السر غير صحيحة', 401);
  await q(env, 'DELETE FROM hits WHERE key=?', key).run();
  const exp = Date.now() + 12 * 3600_000;
  const sid = `${exp}.${toHex(await sign(env.ADMIN_PASSWORD, 'session:' + exp))}`;
  return signIn({ ok: true, admin: true }, cookie('sid', sid, 43200, url), 'cid', url);
}

async function dashboard(env, month) {
  need(!month || /^\d{4}-\d\d$/.test(month), 'شهر غير صحيح');
  // shortcut: reads every request on each view, fine up to some thousands; move the sums to SQL beyond that
  const list = await all(env, 'SELECT * FROM requests ORDER BY id DESC');
  const dayOf = (utc) => local(new Date(utc.replace(' ', 'T') + 'Z'), SITE.timezone).slice(0, 10);
  const today = now().slice(0, 10);
  const inMonth = (day) => !month || day.startsWith(month);
  const sum = (rows, f) => rows.reduce((s, x) => s + f(x), 0);
  const closed = list.filter((r) => r.done_at && inMonth(dayOf(r.done_at)));
  const earned = closed.filter((r) => EARNED.includes(r.status)), returned = closed.filter((r) => r.status === 'returned');
  const expenses = (await all(env, 'SELECT * FROM expenses ORDER BY day DESC, id DESC')).filter((e) => inMonth(e.day));
  const top = {};
  for (const r of list) if (r.item_name && r.status !== 'cancelled') top[r.item_name] = (top[r.item_name] ?? 0) + r.qty;
  return {
    today: list.filter((r) => dayOf(r.created_at) === today).length,
    waiting: list.filter((r) => r.status === 'new').length,
    revenue: sum(earned, total), buying: sum(earned, (r) => r.cost * r.qty), shipping: sum(earned, (r) => r.ship_cost), returns: sum(returned, (r) => r.return_cost),
    spent: sum(expenses, (e) => e.amount), profit: sum(closed, profit) - sum(expenses, (e) => e.amount),
    returnRate: closed.length ? Math.round((returned.length / closed.length) * 100) : 0,
    chart: Array.from({ length: 30 }, (_, i) => addDays(today, i - 29)).map((day) => ({ day, n: list.filter((r) => dayOf(r.created_at) === day).length })),
    top: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5),
    lowStock: await all(env, 'SELECT i.name, v.label, v.stock FROM variants v JOIN items i ON i.id=v.item_id WHERE i.hidden=0 AND v.stock<=2 ORDER BY v.stock'),
    upcoming: list.filter((r) => r.kind === 'booking' && ['new', 'confirmed'].includes(r.status) && r.day >= today)
      .sort((a, b) => (a.day + a.slot).localeCompare(b.day + b.slot)).slice(0, 8),
    expenses,
  };
}

async function saveItem(env, b, id) {
  const v = [text(b.name, 120, 'الاسم'), optional(b.section, 60), optional(b.description, 3000),
    b.price === '' || b.price == null ? null : money(b.price, 'السعر'), b.cost ? money(b.cost, 'التكلفة') : 0, b.hidden ? 1 : 0];
  need(Array.isArray(b.variants) && b.variants.length >= 1 && b.variants.length <= 60, 'أضف سطرًا واحدًا على الأقل للمخزون');
  const variants = b.variants.map((x) => {
    const stock = x.stock === '' || x.stock == null ? null : Number(x.stock);
    need(stock === null || (Number.isInteger(stock) && stock >= 0), 'المخزون غير صحيح');
    return { label: optional(x.label, 40), stock };
  });
  need(new Set(variants.map((x) => x.label)).size === variants.length, 'نفس المقاس أو اللون مكرر');
  if (id) {
    need(await one(env, 'SELECT 1 x FROM items WHERE id=?', id), 'غير موجود', 404);
    await q(env, 'UPDATE items SET name=?,section=?,description=?,price=?,cost=?,hidden=? WHERE id=?', ...v, id).run();
  } else id = (await q(env, 'INSERT INTO items (name,section,description,price,cost,hidden) VALUES (?,?,?,?,?,?)', ...v).run()).meta.last_row_id;
  // Matched by label so old requests keep pointing at the same variant.
  await env.DB.batch([
    q(env, `DELETE FROM variants WHERE item_id=? AND label NOT IN (${variants.map(() => '?')})`, id, ...variants.map((x) => x.label)),
    ...variants.map((x) => q(env, 'INSERT INTO variants (item_id,label,stock) VALUES (?,?,?) ON CONFLICT (item_id,label) DO UPDATE SET stock=excluded.stock', id, x.label, x.stock)),
  ]);
  return id;
}

function checkSetting(key, value) {
  const v = String(value ?? '').trim().slice(0, 5000);
  if (['fee', '_ship_cost', '_return_cost'].includes(key)) return String(money(v || 0, 'التوصيل'));
  if (/^hours_\d$/.test(key)) need(validHours(v), 'أوقات العمل بهذا الشكل: 09:00-12:00, 14:00-18:00');
  if (key === 'slot_minutes') need(/^\d+$/.test(v) && v >= 5 && v <= 480, 'مدة الموعد بين 5 و480 دقيقة');
  return v;
}

async function admin(env, req, url, path) {
  const m = req.method;
  let id;
  const route = (method, re) => { const hit = m === method && re.exec(path); if (hit) id = Number(hit[1]); return Boolean(hit); };

  if (route('GET', /^config$/)) return json({ ...SITE, status: STATUS });
  if (route('GET', /^dashboard$/)) return json(await dashboard(env, url.searchParams.get('month')));

  if (route('GET', /^requests$/)) {
    return json(await all(env, `SELECT r.*, (SELECT count(*) FROM requests x WHERE x.phone=r.phone AND x.id<>r.id) others,
      (SELECT count(*) FROM requests x WHERE x.phone=r.phone AND x.id<>r.id AND x.status IN ('returned','no_show')) bad FROM requests r ORDER BY r.id DESC`));
  }
  if (route('GET', /^requests\.csv$/)) {
    const rows = await all(env, 'SELECT * FROM requests ORDER BY id DESC');
    const head = ['الرقم', 'التاريخ', 'الحالة', 'الاسم', 'الهاتف', 'البريد', 'المنطقة', 'العنوان', 'العرض', 'الكمية', 'المجموع', 'الموعد', 'التتبع', 'الرسالة', 'ملاحظات'];
    const lines = rows.map((r) => [number(r.id), r.created_at, STATUS[r.kind][r.status], r.name, r.phone, r.email, r.region, r.address, r.item_name, r.qty,
      (total(r) / 10 ** SITE.decimals).toFixed(SITE.decimals), r.day ? `${r.day} ${r.slot}` : '', r.tracking, r.message, r.notes]);
    return new Response('\uFEFF' + [head, ...lines].map((l) => l.map(csvCell).join(',')).join('\r\n'),
      { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="requests.csv"', 'cache-control': 'no-store' } });
  }
  if (route('POST', /^requests$/)) return json(await createRequest(env, await req.json(), 'manual'), 201);
  if (route('GET', /^requests\/(\d+)\/log$/)) return json(await all(env, 'SELECT at,text FROM request_log WHERE request_id=? ORDER BY id', id));
  if (route('PATCH', /^requests\/(\d+)$/)) {
    const b = await req.json();
    const r = await one(env, 'SELECT * FROM requests WHERE id=?', id);
    need(r, 'غير موجود', 404);
    if (b.name !== undefined) {
      const phone = cleanPhone(b.phone);
      need(phone, 'رقم الهاتف غير صحيح');
      // Quotes and appointments get their final price from the owner; a sale keeps the price the customer accepted.
      const price = ['quote', 'booking'].includes(r.kind) && b.price ? money(b.price, 'المبلغ') : r.price;
      await env.DB.batch([
        q(env, 'UPDATE requests SET name=?,phone=?,email=?,region=?,address=?,tracking=?,notes=?,price=? WHERE id=?', text(b.name, 80, 'الاسم'), phone,
          optional(b.email ?? r.email, 120), optional(b.region ?? r.region, 80), optional(b.address ?? r.address, 250), optional(b.tracking ?? r.tracking, 80), optional(b.notes ?? r.notes, 2000), price, id),
        log(env, id, 'تعديل التفاصيل'),
      ]);
    }
    if (b.status !== undefined) await setStatus(env, r, b.status);
    return json({ ok: true });
  }

  if (route('GET', /^items$/)) return json(await items(env, true));
  if (route('POST', /^items$/)) return json({ id: await saveItem(env, await req.json()) }, 201);
  if (route('PATCH', /^items\/(\d+)$/)) return json({ id: await saveItem(env, await req.json(), id) });
  if (route('DELETE', /^items\/(\d+)$/)) {
    need(!(await one(env, 'SELECT 1 x FROM requests WHERE item_id=?', id)), 'عليه طلبات سابقة: أخفِه بدل حذفه', 409);
    await env.DB.batch(['images', 'variants'].map((t) => q(env, `DELETE FROM ${t} WHERE item_id=?`, id)).concat(q(env, 'DELETE FROM items WHERE id=?', id)));
    return json({ ok: true });
  }
  if (route('POST', /^items\/(\d+)\/images$/)) {
    const data = new Uint8Array(await req.arrayBuffer());
    need(data.length <= 400_000, 'الصورة أكبر من 400 ك.ب');
    need(String.fromCharCode(...data.slice(0, 4), ...data.slice(8, 12)) === 'RIFFWEBP', 'الصورة يجب أن تكون WebP');
    need(await one(env, 'SELECT 1 x FROM items WHERE id=?', id), 'غير موجود', 404);
    await q(env, 'INSERT INTO images (item_id,data) VALUES (?,?)', id, data).run();
    return json({ ok: true }, 201);
  }
  if (route('DELETE', /^images\/(\d+)$/)) { await q(env, 'DELETE FROM images WHERE id=?', id).run(); return json({ ok: true }); }

  if (route('GET', /^accounts$/)) return json(await all(env, 'SELECT id,name,phone,created_at,(SELECT count(*) FROM customer_requests WHERE customer_id=customers.id) requests FROM customers ORDER BY id DESC'));
  if (route('POST', /^accounts\/(\d+)\/password$/)) {
    need(await one(env, 'SELECT 1 x FROM customers WHERE id=?', id), 'غير موجود', 404);
    const password = toHex(crypto.getRandomValues(new Uint8Array(5)));
    await q(env, 'UPDATE customers SET pass=? WHERE id=?', await newPass(env, password), id).run();
    return json({ password });
  }

  if (route('POST', /^expenses$/)) {
    const b = await req.json();
    need(isDay(b.day), 'التاريخ غير صحيح');
    await q(env, 'INSERT INTO expenses (day,kind,amount,note) VALUES (?,?,?,?)', b.day, text(b.kind, 40, 'النوع'), money(b.amount, 'المبلغ'), optional(b.note, 200)).run();
    return json({ ok: true }, 201);
  }
  if (route('DELETE', /^expenses\/(\d+)$/)) { await q(env, 'DELETE FROM expenses WHERE id=?', id).run(); return json({ ok: true }); }

  if (route('GET', /^settings$/)) return json(await settings(env));
  if (route('PATCH', /^settings$/)) {
    const known = await settings(env);
    const changed = Object.entries(await req.json()).filter(([k]) => Object.hasOwn(known, k)).map(([k, v]) => q(env, 'UPDATE settings SET value=? WHERE key=?', checkSetting(k, v), k));
    if (changed.length) await env.DB.batch(changed);
    return json({ ok: true });
  }
  throw new Bad('غير موجود', 404);
}

async function handle(req, env) {
  const url = new URL(req.url);
  if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
  const path = url.pathname.slice(5);
  const origin = req.headers.get('origin');
  need(req.method === 'GET' || !origin || origin === url.origin, 'طلب مرفوض', 403);

  if (req.method === 'GET' && path === 'site') {
    const s = Object.fromEntries(Object.entries(await settings(env)).filter(([k]) => !k.startsWith('_')));
    return json({ settings: s, kinds: SITE.kinds, currency: SITE.currency, decimals: SITE.decimals, regions: SITE.regions, items: await items(env, false) });
  }
  if (req.method === 'GET' && path === 'slots') {
    need(SITE.kinds.includes('booking'), 'غير موجود', 404);
    return json(await freeSlots(env, url.searchParams.get('day') ?? '', await settings(env)));
  }
  const img = req.method === 'GET' && /^img\/(\d+)$/.exec(path);
  if (img) {
    const row = await one(env, 'SELECT data FROM images WHERE id=? AND data IS NOT NULL', Number(img[1]));
    need(row, 'غير موجود', 404);
    // Image ids are never reused (AUTOINCREMENT), so a long cache is safe.
    return new Response(new Uint8Array(row.data), { headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=31536000, immutable' } });
  }
  if (req.method === 'POST' && path === 'requests') {
    const b = await req.json();
    if (b.website) return json({ ok: true }, 201); // hidden field that only bots fill in
    await limit(env, 'req:' + (req.headers.get('cf-connecting-ip') ?? 'local'), 8, 60, 'وصلتنا طلباتك، سنتصل بك قريبًا');
    return json(await createRequest(env, b, 'site', await customerOf(env, req)), 201);
  }

  need((env.ADMIN_PASSWORD ?? '').length >= 12, 'كلمة سر اللوحة غير مضبوطة: شغّل npm run setup', 500);
  need((env.CUSTOMER_SECRET ?? '').length >= 32, 'حسابات الزبائن غير مضبوطة: شغّل npm run setup', 500);
  if (req.method === 'POST' && path === 'login') return login(env, req, url);
  if (path === 'account' || path.startsWith('account/')) return account(env, req, url, path.slice(8));
  if (req.method === 'POST' && path === 'logout') {
    const res = json({ ok: true });
    for (const name of ['sid', 'cid']) res.headers.append('set-cookie', cookie(name, '', 0, url));
    return res;
  }
  if (path.startsWith('admin/')) {
    need(await loggedIn(env, req), 'سجّل الدخول', 401);
    return admin(env, req, url, path.slice(6));
  }
  throw new Bad('غير موجود', 404);
}

export default {
  async fetch(req, env) {
    try {
      return await handle(req, env);
    } catch (e) {
      if (e instanceof Bad) return json({ error: e.message }, e.status);
      if (e instanceof SyntaxError) return json({ error: 'طلب غير صحيح' }, 400);
      console.error(e);
      return json({ error: 'حدث خطأ، أعد المحاولة' }, 500);
    }
  },
};
