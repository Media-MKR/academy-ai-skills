// Shared by the site and the dashboard. Site pages: import { api, esc, price, sendForm } from '/lib.js'
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const price = (units, site) => `${(units / 10 ** site.decimals).toLocaleString('en-US', { maximumFractionDigits: site.decimals })} ${site.currency}`;
export async function api(path, { json, ...options } = {}) {
  if (json) { options.body = JSON.stringify(json); options.headers = { 'content-type': 'application/json' }; options.method ??= 'POST'; }
  const res = await fetch('/api/' + path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'حدث خطأ، أعد المحاولة'), { status: res.status });
  return data;
}
// Sends any request form. Field names: kind, name, phone, email, message, item_id, variant_id, qty, region, address, day, slot.
export function sendForm(form, { done, failed }) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    try { done(await api('requests', { json: Object.fromEntries(new FormData(form)) })); }
    catch (err) { failed(err.message); }
    finally { button.disabled = false; }
  });
}
