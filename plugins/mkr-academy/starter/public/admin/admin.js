import { api, esc, price } from '/lib.js';
const $ = (s, root = document) => root.querySelector(s), $$ = (s, root = document) => [...root.querySelectorAll(s)];
const view = $('#view'), dialog = $('#modal');
let site; // SITE from src/site.js plus the status names
const KIND = { order: 'طلب شراء', digital: 'منتج رقمي', booking: 'موعد', quote: 'طلب سعر', contact: 'طلب اتصال' };
const cash = (n) => price(n, site), num = (r) => `${site.prefix}-${1000 + r.id}`, total = (r) => r.price * r.qty + r.fee;
const has = (...kinds) => kinds.some((k) => site.kinds.includes(k));
const when = (s) => new Date(s.replace(' ', 'T') + 'Z').toLocaleString('fr', { dateStyle: 'short', timeStyle: 'short', timeZone: site.timezone });
const options = (map, selected) => Object.entries(map).map(([v, l]) => `<option value="${esc(v)}" ${v === String(selected) ? 'selected' : ''}>${esc(l)}</option>`).join('');
const table = (head, rows, empty) => `<div class="box scroll">${rows.length ? `<table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.join('')}</table>` : `<div class="empty">${empty}</div>`}</div>`;
const field = (name, label, value = '', type = 'text', extra = '') => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const cashField = (name, label, units, extra = '') => field(name, `${label} (${site.currency})`, units == null ? '' : units / 10 ** site.decimals, 'number', `min="0" step="${1 / 10 ** site.decimals}" ${extra}`);
const area = (name, label, value = '', rows = 3) => `<label>${label}<textarea name="${name}" rows="${rows}">${esc(value)}</textarea></label>`;
const lines = (list) => list.map(([l, v, cls = '']) => `<div class="line ${cls}"><span>${l}</span><span>${v}</span></div>`).join('');
const head = (title, extra = '') => `<div class="head"><h1>${title}</h1>${extra}</div>`;
const formData = (form) => Object.fromEntries(new FormData(form));
const digits = (p) => p.replace(/\D/g, '');

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => (t.className = ''), 3500); }
function showLogin() { $('#app').hidden = true; if (dialog.open) dialog.close(); $('#login').hidden = false; }
async function call(path, options) {
  try { return await api('admin/' + path, options); }
  catch (e) { if (e.status === 401) showLogin(); else toast(e.message); throw e; }
}
function modal(html) {
  dialog.innerHTML = `<button class="x" type="button" aria-label="إغلاق">×</button>${html}`;
  $('.x', dialog).onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
}
const onSubmit = (form, fn) => (form.onsubmit = async (e) => {
  e.preventDefault();
  if (e.submitter) e.submitter.disabled = true;
  try { await fn(formData(form)); } finally { if (e.submitter) e.submitter.disabled = false; }
});

const pages = {
  home: { label: 'الرئيسية', async show() {
    const d = await call('dashboard'), max = Math.max(1, ...d.chart.map((c) => c.n));
    const kpis = [['طلبات اليوم', d.today], ['تنتظر الرد', d.waiting]];
    if (!has('contact') || site.kinds.length > 1) kpis.push(['المداخيل', cash(d.revenue)], ['الربح', cash(d.profit)]);
    if (has('order')) kpis.push(['نسبة الإرجاع', d.returnRate + '%']);
    view.innerHTML = head('الرئيسية') + `<div class="kpis">${kpis.map(([l, v]) => `<div class="box">${l}<b>${v}</b></div>`).join('')}</div>
      <div class="box"><h2>الطلبات في آخر 30 يومًا</h2><div class="chart" role="img" aria-label="المجموع ${d.chart.reduce((s, c) => s + c.n, 0)} طلبًا">${d.chart.map((c) => `<i style="height:${(c.n / max) * 100}%" title="${c.day}: ${c.n}"></i>`).join('')}</div></div>
      <div class="two">${has('booking') ? `<div class="box"><h2>المواعيد القادمة</h2>${lines(d.upcoming.map((r) => [`${r.day} ${r.slot}`, esc(r.name)])) || 'لا مواعيد بعد'}</div>` : ''}
      <div class="box"><h2>الأكثر طلبًا</h2>${lines(d.top.map(([n, c]) => [esc(n), c])) || 'لا بيانات بعد'}</div>
      ${has('order') ? `<div class="box"><h2>مخزون قليل</h2>${lines(d.lowStock.map((v) => [esc(v.name + (v.label ? ` (${v.label})` : '')), v.stock || '<span class="tag bad">نفد</span>'])) || 'كل شيء متوفر'}</div>` : ''}</div>`;
  } },

  requests: { label: 'الطلبات', async show() {
    const list = await call('requests');
    const names = Object.assign({}, ...site.kinds.map((k) => site.status[k]));
    view.innerHTML = head('الطلبات', '<button class="btn" id="add">إضافة طلب</button><a class="small" href="/api/admin/requests.csv">تصدير Excel</a>') + `<div class="tools"><input id="q" type="search" placeholder="اسم، هاتف أو رقم" aria-label="بحث">
      <select id="st" aria-label="الحالة"><option value="">كل الحالات</option>${options(names)}</select>${site.kinds.length > 1 ? `<select id="kd" aria-label="النوع"><option value="">كل الأنواع</option>${options(Object.fromEntries(site.kinds.map((k) => [k, KIND[k]])))}</select>` : ''}</div><div id="list"></div>`;
    const draw = () => {
      const q = $('#q').value.trim(), st = $('#st').value, kd = $('#kd')?.value;
      $('#list').innerHTML = table(['الرقم', 'الحالة', 'الزبون', 'التفاصيل', 'المبلغ', ''], list
        .filter((r) => (!st || r.status === st) && (!kd || r.kind === kd) && (!q || `${num(r)} ${r.name} ${r.phone}`.includes(q)))
        .map((r) => `<tr><td>${num(r)}<br><small>${when(r.created_at)}</small></td>
          <td><select data-status="${r.id}" aria-label="حالة ${num(r)}">${options(site.status[r.kind], r.status)}</select></td>
          <td>${esc(r.name)}<br><small dir="ltr">${esc(r.phone)}</small> ${r.bad ? '<span class="tag bad">إرجاع أو غياب سابق</span>' : r.others ? '<span class="tag">زبون سابق</span>' : ''}</td>
          <td>${r.day ? `${r.day} ${r.slot}<br>` : ''}${esc(r.item_name || KIND[r.kind])}${r.qty > 1 ? ` ×${r.qty}` : ''}${r.region ? `<br><small>${esc(r.region)}</small>` : ''}</td>
          <td>${total(r) ? cash(total(r)) : '—'}</td><td><button class="small" data-open="${r.id}">تفاصيل</button></td></tr>`), list.length ? 'لا نتائج لهذا البحث' : 'لا طلبات بعد. جرّب إرسال طلب من موقعك.');
      for (const s of $$('[data-status]', view)) s.onchange = async () => {
        try { await call(`requests/${s.dataset.status}`, { method: 'PATCH', json: { status: s.value } }); toast('تم تغيير الحالة'); } finally { route(); }
      };
      for (const b of $$('[data-open]', view)) b.onclick = () => details(list.find((r) => r.id === Number(b.dataset.open)));
    };
    $('#q').oninput = draw; $('#st').onchange = draw; if ($('#kd')) $('#kd').onchange = draw; $('#add').onclick = addRequest;
    draw();
  } },

  items: { label: 'العروض', async show() {
    const list = await call('items');
    view.innerHTML = head(pages.items.label, '<button class="btn" id="add">إضافة</button>') + table(['', 'الاسم', 'القسم', 'السعر', ...(has('order') ? ['المخزون'] : []), ''], list.map((i) =>
      `<tr><td>${i.images[0] ? `<img src="${esc(i.images[0].src)}" alt="">` : ''}</td><td>${esc(i.name)} ${i.hidden ? '<span class="tag">مخفي</span>' : ''}</td><td>${esc(i.section)}</td><td>${i.price == null ? 'حسب الطلب' : cash(i.price)}</td>
      ${has('order') ? `<td>${i.variants.map((v) => `${esc(v.label)} ${v.stock === null ? 'غير محدود' : v.stock || '<span class="tag bad">نفد</span>'}`).join('، ')}</td>` : ''}<td><button class="small" data-open="${i.id}">تعديل</button></td></tr>`), 'أضف أول عرض ليظهر في موقعك.');
    $('#add').onclick = () => itemForm();
    for (const b of $$('[data-open]', view)) b.onclick = () => itemForm(list.find((i) => i.id === Number(b.dataset.open)));
  } },

  customers: { label: 'الزبائن', async show() {
    const by = {};
    for (const r of await call('requests')) (by[r.phone] ??= []).push(r);
    const accounts = await call('accounts');
    view.innerHTML = head('الزبائن') + table(['الاسم', 'الهاتف', 'الطلبات', 'آخر طلب'], Object.entries(by).map(([phone, rs]) =>
      `<tr><td>${esc(rs[0].name)}</td><td dir="ltr"><a href="tel:${esc(phone)}">${esc(phone)}</a></td><td>${rs.length} ${rs.some((r) => ['returned', 'no_show'].includes(r.status)) ? '<span class="tag bad">إرجاع أو غياب</span>' : ''}</td><td>${when(rs[0].created_at)}</td></tr>`), 'لا زبائن بعد.')
      + '<h2>حسابات الموقع</h2>' + table(['الاسم', 'الهاتف', 'الطلبات', ''], accounts.map((a) =>
        `<tr><td>${esc(a.name)}</td><td dir="ltr">${esc(a.phone)}</td><td>${a.requests}</td><td><button class="small" data-reset="${a.id}">كلمة سر جديدة</button></td></tr>`), 'لم يفتح أي زبون حسابًا بعد.');
    for (const b of $$('[data-reset]', view)) b.onclick = async () => {
      const a = accounts.find((x) => x.id === Number(b.dataset.reset));
      if (!confirm(`كلمة سر جديدة لحساب ${a.name}؟ القديمة تتوقف. تأكد أولًا أن المتصل هو صاحب الرقم ${a.phone}.`)) return;
      const { password } = await call(`accounts/${a.id}/password`, { method: 'POST' });
      modal(`<h2>كلمة السر الجديدة</h2><p>أرسلها إلى ${esc(a.name)}، ويغيّرها من حسابه. لن تظهر مرة ثانية.</p><p dir="ltr"><b>${esc(password)}</b></p>`);
    };
  } },

  money: { label: 'الأرباح والمصاريف', async show(month = '') {
    const d = await call('dashboard?month=' + month);
    view.innerHTML = head('الأرباح والمصاريف', `<label>الشهر<input type="month" id="month" value="${month}"></label>`) + `
      <div class="box">${lines([['المداخيل', cash(d.revenue)], ['تكلفة الشراء', '− ' + cash(d.buying)], ...(has('order') ? [['تكلفة التوصيل', '− ' + cash(d.shipping)], ['تكلفة الإرجاع', '− ' + cash(d.returns)]] : []), ['المصاريف', '− ' + cash(d.spent)], ['الربح', cash(d.profit), 'sum']])}</div>
      <form class="box"><h2>مصروف جديد</h2><div class="row">${field('day', 'التاريخ', new Date().toISOString().slice(0, 10), 'date', 'required')}<label>النوع<select name="kind">${options({ إعلانات: 'إعلانات', تغليف: 'تغليف', أدوات: 'أدوات واشتراكات', أخرى: 'أخرى' })}</select></label>${cashField('amount', 'المبلغ', null, 'required')}${field('note', 'ملاحظة')}<button class="btn">أضف</button></div></form>
      ${table(['التاريخ', 'النوع', 'المبلغ', 'ملاحظة', ''], d.expenses.map((e) => `<tr><td>${e.day}</td><td>${esc(e.kind)}</td><td>${cash(e.amount)}</td><td>${esc(e.note)}</td><td><button class="small danger" data-del="${e.id}">حذف</button></td></tr>`), 'لا مصاريف مسجلة.')}`;
    $('#month').onchange = (e) => pages.money.show(e.target.value);
    onSubmit($('form', view), async (b) => { await call('expenses', { json: b }); toast('تم الحفظ'); await pages.money.show(month); });
    for (const b of $$('[data-del]', view)) b.onclick = async () => { if (confirm('حذف المصروف؟')) { await call(`expenses/${b.dataset.del}`, { method: 'DELETE' }); pages.money.show(month); } };
  } },

  settings: { label: 'الإعدادات', async show() {
    const s = await call('settings');
    const groups = { 'المشروع': { name: 'الاسم', phone: 'الهاتف', whatsapp: 'واتساب مع رمز البلد', email: 'البريد', address: 'العنوان' },
      'نصوص الموقع': { headline: 'العنوان الرئيسي', subheadline: 'تحت العنوان', about: 'من نحن', delivery_text: 'التوصيل', returns_text: 'الإرجاع والضمان', privacy: 'الخصوصية' } };
    if (has('booking')) groups['المواعيد'] = { ...Object.fromEntries(['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].map((d, i) => [`hours_${i}`, `${d} (فارغ = مغلق)`])), slot_minutes: 'مدة الموعد بالدقائق', closed_days: 'أيام العطل (2027-01-31، يوم في كل سطر)' };
    const known = new Set(Object.values(groups).flatMap(Object.keys));
    const extra = Object.keys(s).filter((k) => !known.has(k) && !/^(hours_|slot_|closed_|fee$|_ship|_return)/.test(k));
    if (extra.length) groups['أخرى'] = Object.fromEntries(extra.map((k) => [k, k]));
    view.innerHTML = head('الإعدادات') + `<form>${Object.entries(groups).map(([g, f]) => `<div class="box"><h2>${g}</h2>${g === 'المواعيد' ? '<p>مثال: 09:00-12:00, 14:00-18:00</p>' : ''}<div class="row">${Object.entries(f).map(([k, l]) =>
      /text|about|privacy|closed_days/.test(k) ? area(k, l, s[k]) : field(k, l, s[k])).join('')}</div></div>`).join('')}
      ${has('order') ? `<div class="box"><h2>التوصيل</h2><div class="row">${cashField('fee', 'ما يدفعه الزبون', +s.fee)}${cashField('_ship_cost', 'ما تدفعه أنت', +s._ship_cost)}${cashField('_return_cost', 'تكلفة الإرجاع عليك', +s._return_cost)}</div></div>` : ''}<button class="btn">حفظ</button></form>`;
    onSubmit($('form', view), async (b) => { await call('settings', { method: 'PATCH', json: b }); toast('تم الحفظ'); });
  } },
};

async function details(r) {
  const log = await call(`requests/${r.id}/log`), sale = r.kind === 'order', priced = ['quote', 'booking'].includes(r.kind);
  const wa = `https://wa.me/${digits(r.phone)}?text=${encodeURIComponent(`مرحبًا ${r.name}، بخصوص ${KIND[r.kind]} رقم ${num(r)}${r.item_name ? `: ${r.item_name}` : ''}${r.day ? ` يوم ${r.day} على ${r.slot}` : ''}`)}`;
  modal(`<h1>${num(r)}</h1><p>${KIND[r.kind]} · ${site.status[r.kind][r.status]}${r.item_name ? ` · ${esc(r.item_name)} ×${r.qty}` : ''}${r.day ? ` · ${r.day} ${r.slot}` : ''}${total(r) ? ` · ${cash(total(r))}` : ''}</p>
    ${r.message ? `<div class="box">${esc(r.message)}</div>` : ''}<div class="tools"><a class="small" href="tel:${esc(r.phone)}">اتصال</a><a class="small" href="${wa}" target="_blank" rel="noopener">واتساب</a>${sale ? '<button class="small" type="button" id="slip">طباعة ورقة التوصيل</button>' : ''}</div>
    <form><div class="row">${field('name', 'الاسم', r.name, 'text', 'required')}${field('phone', 'الهاتف', r.phone, 'tel', 'required dir="ltr"')}${field('email', 'البريد', r.email, 'email')}
    ${sale ? field('region', 'المنطقة', r.region) + field('address', 'العنوان', r.address) + field('tracking', 'رقم التتبع', r.tracking) : ''}${priced ? cashField('price', 'المبلغ المتفق عليه', r.price) : ''}</div>
    ${area('notes', 'ملاحظات لك فقط', r.notes)}<p><button class="btn">حفظ</button></p></form><h2>السجل</h2>${lines(log.map((l) => [esc(l.text), when(l.at)]))}`);
  onSubmit($('form', dialog), async (b) => { await call(`requests/${r.id}`, { method: 'PATCH', json: b }); dialog.close(); toast('تم الحفظ'); route(); });
  if (sale) $('#slip').onclick = async () => {
    const s = await call('settings');
    $('#print').innerHTML = `<h2>${esc(s.name)} · ${num(r)}</h2><p>المرسل: ${esc(s.phone)}</p><p><b>${esc(r.name)}</b><br>${esc(r.phone)}<br>${esc(r.region)}، ${esc(r.address)}</p><p>${esc(r.item_name)} ×${r.qty}</p><h3>المبلغ عند الاستلام: ${cash(total(r))}</h3>${r.tracking ? `<p>التتبع: ${esc(r.tracking)}</p>` : ''}`;
    print();
  };
}

async function addRequest() {
  const items = await call('items');
  const draw = (kind) => {
    const sells = ['order', 'digital'].includes(kind);
    modal(`<h1>إضافة طلب</h1><p>وصلك بالهاتف أو في رسالة</p><form><div class="row">${site.kinds.length > 1 ? `<label>النوع<select name="kind">${options(Object.fromEntries(site.kinds.map((k) => [k, KIND[k]])), kind)}</select></label>` : `<input type="hidden" name="kind" value="${kind}">`}
      ${field('name', 'الاسم', '', 'text', 'required')}${field('phone', 'الهاتف', '', 'tel', 'required dir="ltr"')}${field('email', 'البريد', '', 'email', kind === 'digital' ? 'required' : '')}
      ${items.length ? `<label>العرض<select name="item_id" ${sells ? 'required' : ''}>${sells ? '' : '<option value="">بدون</option>'}${items.map((i) => `<option value="${i.id}">${esc(i.name)}</option>`).join('')}</select></label>` : ''}
      ${kind === 'order' ? `<label>المقاس أو اللون<select name="variant_id"></select></label>${field('qty', 'الكمية', 1, 'number', 'min="1" max="20"')}${site.regions.length ? `<label>المنطقة<select name="region">${site.regions.map((x) => `<option>${esc(x)}</option>`).join('')}</select></label>` : field('region', 'المنطقة', '', 'text', 'required')}${field('address', 'العنوان', '', 'text', 'required')}` : ''}
      ${kind === 'booking' ? `${field('day', 'اليوم', '', 'date', 'required')}<label>الساعة<select name="slot" required></select></label>` : ''}</div>${area('message', 'الرسالة')}<p><button class="btn">إضافة</button></p></form>`);
    const f = $('form', dialog);
    if (site.kinds.length > 1) f.kind.onchange = () => draw(f.kind.value);
    if (f.variant_id) (f.item_id.onchange = () => { f.variant_id.innerHTML = items.find((i) => i.id === Number(f.item_id.value)).variants.map((v) => `<option value="${v.id}">${esc(v.label || '—')}${v.stock === null ? '' : ` (${v.stock})`}</option>`).join(''); })();
    if (f.day) f.day.onchange = async () => { const free = await api('slots?day=' + f.day.value).catch(() => []); f.slot.innerHTML = free.map((t) => `<option>${t}</option>`).join('') || '<option value="">لا مواعيد متاحة</option>'; };
    onSubmit(f, async (b) => { await call('requests', { json: b }); dialog.close(); toast('تمت الإضافة'); route(); });
  };
  if (has('order', 'digital') && !items.length) return toast('أضف عرضًا أولًا');
  draw(site.kinds[0]);
}

// Shrinks a photo in the browser to a WebP under 400 KB.
async function toWebp(file) {
  const img = await createImageBitmap(file), canvas = document.createElement('canvas');
  for (let side = 1600; side >= 400; side -= 200) {
    const k = Math.min(1, side / Math.max(img.width, img.height));
    canvas.width = Math.round(img.width * k); canvas.height = Math.round(img.height * k);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.82));
    if (blob?.type !== 'image/webp') throw new Error('استعمل متصفح Chrome لإضافة الصور');
    if (blob.size <= 400_000) return blob;
  }
  throw new Error('الصورة كبيرة جدًا');
}

function itemForm(i = { variants: [{ label: '', stock: has('order') ? 0 : null }], images: [] }) {
  const stocked = has('order');
  const variantRow = (v = { label: '', stock: 0 }) => `<div class="variant"><input data-label aria-label="المقاس أو اللون" placeholder="مثال: M أو أسود (فارغ إن لم يوجد)" value="${esc(v.label)}"><input data-stock type="number" min="0" aria-label="الكمية" placeholder="∞" value="${v.stock ?? ''}"><button type="button" class="small danger" aria-label="حذف السطر">×</button></div>`;
  modal(`<h1>${i.id ? 'تعديل' : 'إضافة'}</h1><form><div class="row">${field('name', 'الاسم', i.name, 'text', 'required')}${field('section', 'القسم', i.section)}${cashField('price', 'السعر، فارغ = حسب الطلب', i.price)}${cashField('cost', 'تكلفته عليك', i.cost)}</div>${area('description', 'الوصف', i.description)}
    ${stocked ? `<h2>المخزون حسب المقاس أو اللون</h2><div id="variants">${i.variants.map(variantRow).join('')}</div><button type="button" class="small" id="more">سطر آخر</button>` : ''}
    <label class="check"><input type="checkbox" name="hidden" ${i.hidden ? 'checked' : ''}> مخفي عن الموقع</label><label>صور<input type="file" id="files" accept="image/*" multiple></label>
    <div class="thumbs">${i.images.map((x) => `<button type="button" data-img="${x.id}" aria-label="حذف الصورة"><img src="${esc(x.src)}" alt=""></button>`).join('')}</div>
    <p><button class="btn">حفظ</button> ${i.id ? '<button type="button" class="small danger" id="del">حذف</button>' : ''}</p></form>`);
  if (stocked) {
    $('#more').onclick = () => $('#variants').insertAdjacentHTML('beforeend', variantRow());
    $('#variants').onclick = (e) => { if (e.target.matches('button') && $$('.variant', dialog).length > 1) e.target.parentElement.remove(); };
  }
  onSubmit($('form', dialog), async (b) => {
    const files = [...$('#files').files];
    b.variants = stocked ? $$('.variant', dialog).map((r) => ({ label: $('[data-label]', r).value, stock: $('[data-stock]', r).value })) : i.variants;
    const { id } = await call(i.id ? `items/${i.id}` : 'items', { method: i.id ? 'PATCH' : 'POST', json: b });
    i.id = id; // saving again after a photo error must not create a second item
    for (const f of files) {
      const body = await toWebp(f).catch((e) => { toast(e.message); throw e; });
      await call(`items/${id}/images`, { method: 'POST', body, headers: { 'content-type': 'image/webp' } });
    }
    dialog.close(); toast('تم الحفظ'); route();
  });
  for (const b of $$('[data-img]', dialog)) b.onclick = async () => { if (confirm('حذف الصورة؟')) { await call(`images/${b.dataset.img}`, { method: 'DELETE' }); b.remove(); route(); } };
  if (i.id) $('#del').onclick = async () => { if (confirm('حذف نهائي؟')) { await call(`items/${i.id}`, { method: 'DELETE' }); dialog.close(); route(); } };
}

async function route() {
  if (!site) {
    site = await call('config');
    pages.items.label = has('order', 'digital') ? 'المنتجات' : 'الخدمات';
    if (site.kinds.every((k) => k === 'booking')) pages.requests.label = 'المواعيد';
    if (site.kinds.every((k) => k === 'contact')) delete pages.money;
    $('aside nav').innerHTML = Object.entries(pages).map(([k, p]) => `<a href="#${k}">${p.label}</a>`).join('');
    $('#brand').textContent = (await call('settings')).name;
  }
  const name = Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  for (const a of $$('aside nav a')) a.hash === '#' + name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  await pages[name].show();
  $('#app').hidden = false; $('#login').hidden = true;
}
addEventListener('hashchange', route);
$('#logout').onclick = async () => { await api('logout', { json: {} }); showLogin(); };
onSubmit($('#login'), async () => {
  try { await api('login', { json: { password: $('#pw').value } }); $('#pw').value = ''; $('#login .error').textContent = ''; await route(); }
  catch (e) { $('#login .error').textContent = e.message; }
});
route().catch((e) => { if (e.status !== 401) console.error(e); });
