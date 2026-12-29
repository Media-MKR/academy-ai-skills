---
name: dashboard
description: Use when the look of a course site is approved and the student needs the control panel, or wants to add products, prices, hours, stock, orders, appointments or profit ("لوحة التحكم", "الداشبورد", "كيفاش نزيد منتوج", "نبدل السعر", admin, dashboard).
---

# The dashboard

The base already has a working `/admin/`: requests with status and history, items with photos and stock per size or colour, customers and their accounts, profit and expenses, appointment hours, settings, Excel export. The student's `kinds` in `src/site.js` decide which screens and statuses appear. Your work is to fit it, fill it and teach it.

## Do this

1. **Brand**: set only the first lines of `public/admin/admin.css` (`--brand`, `--on-brand`, `--font`). Keep contrast at 4.5:1.
2. **Fill**: write the student's real items, stock, delivery prices, hours, texts and photo files in `content.sql`, then `npm run content`. Unknown price: `NULL`, it shows "حسب الطلب". `schema.sql` keeps only structure.
3. **Fit**: compare the screens with how this student works. Add a field or screen only when the student names a daily task the base cannot do. Then change `schema.sql`, `src/worker.js` and `public/admin/admin.js` together and add a test.
4. **Try the full round yourself**: open a customer account from the icon, send a request, see it in the account, leave, enter as `admin` from the same icon, find it in the dashboard, move it to the last status, and look at stock and profit or the calendar. Then delete nothing: mark the test request cancelled. The customer's account shows each new status.

The student opens the dashboard from the account icon of the site, like a customer: login name `admin`, password in `site/admin-password.txt`. `/admin/` also works directly. Do not read that file, print it or put it in a prompt. For your own check, start the local server with a temporary password of yours: `npx wrangler dev --var ADMIN_PASSWORD:<at least 12 characters>`.

## What each kind must prove in the test

| Kind | Proof |
|---|---|
| order | stock goes down once at "مؤكد", returns at "مرتجع"; profit = received − cost − delivery − ads |
| digital | an email is required; statuses paid and sent. Automatic delivery comes with the payment lesson |
| booking | a taken hour disappears from the site; a closed day shows nothing |
| quote | the agreed amount appears in income only at "مقبول" |
| contact | the request arrives and can be followed to "مغلق" |

Limits to tell the student: one customer per appointment time, one delivery price for all regions, orders with one product each, one password for the whole team, no automatic message to the customer, so a customer who forgot their password contacts the student, who checks who is calling and gives a new one from the customers screen. Each is a possible later improvement, not a fault.

Then update `PROJECT.md`: next skill `mkr-academy:review`, and begin it at once. The student sees the dashboard together with the reviewed site.
