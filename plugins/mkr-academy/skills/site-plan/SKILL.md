---
name: site-plan
description: Use when a course project reaches the website stage and has no approved page plan yet, or when the student asks what pages, texts or customer journey their site needs ("نبدأ الموقع", "خطة الموقع", "شنوة الصفحات", website plan, sitemap).
---

# Plan the site before drawing it

Read `PROJECT.md` and the brand and text files first. Without `PROJECT.md`, use the `start` skill.

## 1. Prepare the base

The same tested base serves every student: Cloudflare Worker + D1 database + dashboard. It lives in `../../starter` next to this skill's folder.

1. Run one command, with the full path of `../../tools/new-site.mjs` and a short Latin name for the project: `node <path>/new-site.mjs . zoghba`. Tell the student in one sentence that you are preparing the site on their computer and that nothing is public. It copies, installs, creates the local database and the dashboard password, and runs the tests. It refuses to touch an existing `site/`.
   A `site/` made before this method (no `package.json` in it) is not the base: rename it to `old-site/`, tell the student in one sentence that it is kept and that the new site gets a real dashboard and database, and reuse its approved texts and usable pictures. Old notes about Supabase no longer apply.
2. Edit `site/src/site.js`: kinds, currency, decimals, timezone, prefix, regions.

The base is ready before the plan is shown. If the command is refused or fails, solve that first: nothing after this step works without it.

Read `../../starter/README.md` for what the base already does. Do not rewrite it, replace it with a framework, or add another database.

## 2. Write the plan

Write `site-plan.md`, one screen long, with these parts in this order:

1. **Goal**: the one action a visitor takes, and the button text.
2. **Journey**: from the ad or the search to the finished request, in 4 to 6 steps.
3. **Pages**: a table with page, what it answers for the customer, sections in order.
4. **Texts**: headline (a result for the customer, in their words), subheadline, the answers to the 3 biggest doubts, FAQ from real questions.
5. **Items**: the products, services or treatments to enter, with price or "on request". The student has no list yet: write 4 to 6 example items inside the price range they gave, named by what they look like, say so in the plan, and keep "real items" under Missing. The site is then a trial version (see `site-design`, Pictures).
6. **Missing**: facts the student must give, and the list of photos needed with what each one shows.

| Kind | Pages | Sections that decide |
|---|---|---|
| order | home, product, delivery and returns, about, privacy | real photos, price with delivery, short form: name, phone, region, address |
| digital | sales page, privacy | what is inside, for whom, sample, what happens after payment |
| booking | home, services, booking, about, privacy | who receives you, what happens at the first visit, free times, map |
| quote | home, services or catalogue, past work, request, privacy | capacity or method, steps, time to answer |
| contact | home, services, about, contact, privacy | problem, method, who is behind it; no promise of profit |

Every section must carry information no other section has. Remove a section that has nothing real to say.

## 3. Approval

Show the project and the plan as one short summary: customer, main button, pages, what is missing, as at most 5 short questions with "or choose for me". A fee, a guarantee or a phone number is never chosen for them: it stays off the page until they give it. Ask: does this fit, or what do we change? Once they agree, update `PROJECT.md`: next skill `mkr-academy:site-design`, and begin it at once.
