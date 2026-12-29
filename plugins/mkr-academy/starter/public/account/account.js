import { api, esc, price } from '/lib.js';
const $ = (s) => document.querySelector(s);
const claims = () => JSON.parse(sessionStorage.claims ?? '[]');

async function show() {
  let me;
  try { me = await api('account'); } catch (e) {
    $('#guest').hidden = e.status !== 401; $('#member').hidden = true;
    if (e.status !== 401) $('h1').insertAdjacentHTML('afterend', `<p class="error" role="alert">${esc(e.message)}</p>`);
    return;
  }
  if (me.admin) return location.replace('/admin/');
  sessionStorage.removeItem('claims');
  const site = await api('site');
  $('#guest').hidden = true; $('#member').hidden = false;
  $('#hello').textContent = `مرحبًا ${me.name}`;
  $('#mine').innerHTML = me.requests.map((r) => `<article><b>${esc(r.item || r.number)}${r.qty > 1 ? ` ×${r.qty}` : ''}</b><span class="state">${esc(r.status)}</span>
    <small>${esc(r.number)} · ${esc(r.day ? `${r.day} ${r.slot}` : r.date.slice(0, 10))}${r.tracking ? ` · التتبع: ${esc(r.tracking)}` : ''}</small><span>${r.total ? esc(price(r.total, site)) : ''}</span></article>`).join('')
    || '<p>لا طلبات في حسابك بعد. كل طلب ترسله وأنت داخل حسابك يظهر هنا.</p>';
  for (const k of ['name', 'email', 'region', 'address']) $('#me').elements[k].value = me[k];
}
function submit(form, send) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = form.querySelector('[type=submit]'), note = form.querySelector('.error');
    button.disabled = true; note.textContent = ''; note.classList.remove('ok');
    try { await send(Object.fromEntries(new FormData(form)), note); } catch (err) { note.textContent = err.message; } finally { button.disabled = false; }
  });
}
submit($('#enter'), async (b) => { await api('login', { json: { ...b, claims: claims() } }); $('#enter').reset(); await show(); });
submit($('#join'), async (b) => { await api('account/register', { json: { ...b, claims: claims() } }); $('#join').reset(); await show(); });
submit($('#me'), async (b, note) => {
  await api('account', { method: 'PATCH', json: b });
  $('#me').elements.current.value = $('#me').elements.password.value = '';
  $('#hello').textContent = `مرحبًا ${b.name}`;
  note.classList.add('ok'); note.textContent = 'تم الحفظ';
});
$('#leave').onclick = async () => { await api('logout', { method: 'POST' }); await show(); };
show();
