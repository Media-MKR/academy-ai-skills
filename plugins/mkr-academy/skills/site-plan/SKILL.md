---
name: site-plan
description: Use when a course project reaches the website stage and has no approved page plan yet, or when the student asks what pages, texts or customer journey their site needs ("نبدأ الموقع", "خطة الموقع", "شنوة الصفحات", website plan, sitemap).
---

# Plan the site before drawing it

Read `PROJECT.md` and the brand and text files first. Without `PROJECT.md`, use the `start` skill.

## 1. Prepare the base

The same tested base serves every student: Cloudflare Worker + D1 database + dashboard. It lives in `../../starter` next to this skill's folder.

1. `node -v` must be 22.13 or newer. If not, the student installs the LTS version from nodejs.org and reopens the app.
2. Copy `starter` to `site/` in the project. If `site/` already exists, keep it and continue from it.
3. In `site/`: `npm install`, set `name` in `package.json` and `wrangler.jsonc` to a short Latin name, edit `src/site.js` (kinds, currency, decimals, timezone, prefix, regions), then `npm run setup` and `npm test`.

Read `../../starter/README.md` for what the base already does. Do not rewrite it, replace it with a framework, or add another database.

## 2. Write the plan

Write `site-plan.md`, one screen long, with these parts in this order:

1. **Goal**: the one action a visitor takes, and the button text.
2. **Journey**: from the ad or the search to the finished request, in 4 to 6 steps.
3. **Pages**: a table with page, what it answers for the customer, sections in order.
4. **Texts**: headline (a result for the customer, in their words), subheadline, the answers to the 3 biggest doubts, FAQ from real questions.
5. **Items**: the products, services or treatments to enter, with price or "on request".
6. **Missing**: photos and facts the student must give.

| Kind | Pages | Sections that decide |
|---|---|---|
| order | home, product, delivery and returns, about, privacy | real photos, price with delivery, short form: name, phone, region, address |
| digital | sales page, privacy | what is inside, for whom, sample, what happens after payment |
| booking | home, services, booking, about, privacy | who receives you, what happens at the first visit, free times, map |
| quote | home, services or catalogue, past work, request, privacy | capacity or method, steps, time to answer |
| contact | home, services, about, contact, privacy | problem, method, who is behind it; no promise of profit |

Every section must carry information no other section has. Remove a section that has nothing real to say.

## 3. Approval

Show the plan as a short summary and ask what to change. After «موافق» update `PROJECT.md`: next skill `mkr-academy:site-design`.
