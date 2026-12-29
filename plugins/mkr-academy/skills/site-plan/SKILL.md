---
name: site-plan
description: Use when a course project reaches the website stage and has no approved page plan yet, or when the student asks what pages, texts or customer journey their site needs ("نبدأ الموقع", "خطة الموقع", "شنوة الصفحات", website plan, sitemap).
---

# Plan the site before drawing it

Read `PROJECT.md` and the brand and text files first. Without `PROJECT.md`, use the `start` skill.

## 0. What exists already?

Look before asking: the project folder, the addresses in its files, the pictures the student gave. Then follow the line that fits, and note it in `PROJECT.md` under Site before now.

| Starting point | What you do |
|---|---|
| A site in the folder, made by an AI or by hand | Open it and look at it. Its latest version (`index.html`, not `-v1`, `-v2`) is the chosen design unless the files say it was refused. Reuse its look, approved texts, items and usable pictures |
| A site already online: WordPress, a shop platform, an old backend | Read every page in the browser. Items, prices and customers come from an export file (CSV, database copy) that the student downloads from their own account. The old site stays untouched and online until the student approves the new one and says when to switch |
| Only a picture or a link they chose | That is the design: `site-design` builds it once, with their brand |
| Only information: a price list, a page, a document | Use it as texts and items, then new designs |
| Nothing | Everything new |

In every line the result is the same: one site on the base below, with accounts, dashboard, database and publishing. An old dashboard or old database code is not repaired; its data is moved. Files with customer names or phones stay out of `public/`.

When a design exists, one of the questions of the plan is: "نكمل على تصميمك الحالي (أنصح به)، أو تريد أن ترى تصاميم جديدة؟" Skip the question when the student already said it in the chat.

## 1. Prepare the base

The same tested base serves every student: Cloudflare Worker + D1 database + dashboard. It lives in `../../starter` next to this skill's folder.

1. Run one command, with the full path of `../../tools/new-site.mjs` and a short Latin name for the project: `node <path>/new-site.mjs . zoghba`. Tell the student in one sentence that you are preparing the site on their computer and that nothing is public. It copies, installs, creates the local database and the dashboard password, and runs the tests. It refuses to touch an existing `site/`.
   A `site/` made before this method (no `package.json` in it) is not the base: rename it to `old-site/` and tell the student in one sentence that their design is kept and now gets accounts, a real dashboard and a database. Old notes about Supabase no longer apply.
2. Edit `site/src/site.js`: kinds, currency, decimals, timezone, dial (country code), prefix, regions.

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

Every site also has the account page (`/account/`), reached from one icon at the top of every page: the customer sees their requests and details, the owner enters the dashboard. It is in the base; list it in the plan.

Every section must carry information no other section has. Remove a section that has nothing real to say.

## 3. Approval

Show the project and the plan as one short summary: customer, main button, pages, what is missing, as at most 5 short questions with "or choose for me". A fee, a guarantee or a phone number is never chosen for them: it stays off the page until they give it. While the delivery fee is unknown, write next to the total, on the order form, that delivery is added and confirmed by phone. Ask: does this fit, or what do we change? Once they agree, update `PROJECT.md`: next skill `mkr-academy:site-design`, and begin it at once.
