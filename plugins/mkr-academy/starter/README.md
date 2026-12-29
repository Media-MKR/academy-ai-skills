# The base of every course site

Cloudflare Worker (`src/worker.js`) + D1 database (`schema.sql`) + plain pages (`public/`) + dashboard (`public/admin/`). No framework.

`src/site.js` says which kinds of requests the site takes. Everything else follows it.

## Commands
`npm run setup` password file and local database · `npm run content` the student's content · `npm run dev` see it locally · `npm test` · `npm run check` page mistakes · `npm run publish-site` go online

`node tools/shot.mjs <address or file> [name]` pictures of a page on phone and desktop · `node tools/photo.mjs <photo> <name> [width]` light WebP in `public/img/`

## API for the pages
Helpers in `/lib.js`: `api(path, options)`, `sendForm(form, { done, failed })`, `price(units, site)`, `esc(text)`. Put `esc()` around every value from the API that goes into HTML.

| Call | Gives |
|---|---|
| `GET /api/site` | `settings` (name, headline, about, phone, whatsapp, fee...), `kinds`, `currency`, `decimals`, `regions`, `items[]` |
| `GET /api/slots?day=2027-01-31` | free hours, `["09:00", ...]` |
| `POST /api/requests` | `{ id, number, total }` (plus `claim`, kept by `sendForm` for a later account), or `{ error }` in Arabic |
| `POST /api/login` `{ phone, password }` | customer or owner (`phone: "admin"`): `{ ok, admin }` |
| `GET /api/account` | the customer's details and own `requests[]`, `{ admin: true }` for the owner, or 401 |

An item: `{ id, name, section, description, price, variants: [{ id, label, stock }], images: ["/api/img/1"] }`. `price` null = on request, `stock` null = unlimited. Amounts are whole numbers of the smallest unit: show them with `price()`.

`/account/` is ready: login, new account, own requests, own details. Every page links to it with the account icon (`npm run check` refuses a page without it). A request belongs to an account when it was sent while logged in, or from the same tab just before; a phone number alone never opens someone's requests. A new password for a customer: dashboard, customers. Set `dial` in `src/site.js` to the country code.

Request fields: always `kind`, `name`, `phone`; optional `email`, `message`, `item_id`.
`order` adds `item_id`, `variant_id` (when there are several), `qty`, `region`, `address`. `digital` adds `item_id`, `email`. `booking` adds `day`, `slot`.

```html
<form id="buy"><input type="hidden" name="kind" value="order"><!-- labelled fields --><p role="alert"></p><button type="submit">اطلب الآن</button></form>
<script type="module">
  import { sendForm } from '/lib.js';
  const form = document.querySelector('#buy');
  sendForm(form, { done: (r) => { form.textContent = `وصلنا طلبك رقم ${r.number}`; }, failed: (m) => { form.querySelector('[role=alert]').textContent = m; } });
</script>
```

The student's texts, hours, items and photos go in `content.sql`; `npm run content` applies them here and the first publish puts them online. A new kind of text: add its key to the `settings` insert in `schema.sql`, run `npm run setup`, and it appears in the dashboard. Keys starting with `_` stay private.

Already handled: customer accounts, prices computed on the server, stock moves once, no double booking, login limit, spam limit, private costs, Excel export.
