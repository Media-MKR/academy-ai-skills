export const STATUS = {
  order: { new: 'جديد', confirmed: 'مؤكد', shipped: 'في التوصيل', delivered: 'تم التسليم', returned: 'مرتجع', cancelled: 'ملغى' },
  digital: { new: 'جديد', paid: 'مدفوع', sent: 'تم الإرسال', cancelled: 'ملغى' },
  booking: { new: 'جديد', confirmed: 'مؤكد', done: 'تم الموعد', no_show: 'لم يحضر', cancelled: 'ملغى' },
  quote: { new: 'جديد', contacted: 'تم الاتصال', offer_sent: 'أُرسل العرض', won: 'مقبول', lost: 'مرفوض' },
  contact: { new: 'جديد', contacted: 'تم الاتصال', closed: 'مغلق' },
};
export const HOLDS_STOCK = ['confirmed', 'shipped', 'delivered', 'paid', 'sent'];
export const EARNED = ['delivered', 'paid', 'sent', 'done', 'won'];
export const total = (r) => r.price * r.qty + r.fee;
export const profit = (r) =>
  EARNED.includes(r.status) ? total(r) - r.cost * r.qty - r.ship_cost : r.status === 'returned' ? -r.return_cost : 0;

export const toUnits = (v, decimals) => {
  const n = Math.round(Number(v) * 10 ** decimals);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
};
export const cleanPhone = (v) => {
  const p = String(v ?? '').replace(/[\s.()-]/g, '').replace(/^00/, '+');
  return /^\+?\d{8,15}$/.test(p) ? p : null;
};
// One key per customer, however the number was typed: +216 20..., 0021620..., 20...
export const phoneKey = (v, dial) => {
  const p = cleanPhone(v);
  if (!p) return null;
  const d = p.replace('+', '');
  return (d.startsWith(dial) && (p[0] === '+' || d.length > 10) ? d.slice(dial.length) : d).replace(/^0/, '');
};
export const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // Excel would run it as a formula
  return `"${s.replaceAll('"', '""')}"`;
};

export const isDay = (d) => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
export const addDays = (day, n) => new Date(Date.parse(day) + n * 86400_000).toISOString().slice(0, 10);
// "YYYY-MM-DD HH:MM" in the business's own timezone
export const local = (date, timeZone) => date.toLocaleString('sv-SE', { timeZone }).slice(0, 16);

const minutes = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const validHours = (s) => s.trim() === '' || s.split(',').every((r) => {
  const m = /^\s*([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)\s*$/.exec(r);
  return m && minutes(`${m[1]}:${m[2]}`) < minutes(`${m[3]}:${m[4]}`);
});
// hours: "09:00-12:00, 14:00-18:00"
export function daySlots(hours, step) {
  const out = [];
  for (const range of hours.split(',').map((r) => r.trim()).filter(Boolean)) {
    const [from, to] = range.split('-').map(minutes);
    for (let t = from; t + step <= to; t += step) out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
  }
  return out;
}
