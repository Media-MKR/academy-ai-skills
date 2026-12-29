---
name: publish
description: Use when a reviewed course site should go online or be updated online, or when Cloudflare, wrangler, login, domain or a failed deploy comes up ("انشر", "حط الموقع على الانترنت", "كلاودفلير", "الدومين", publish, deploy, go live).
---

# Put the site online

Publish only after the `review` skill passed on the last change and the student said yes, in any words, to your question "put this version online?". A yes to a design or a plan is not a yes to publishing. For a trial version, say in the question that visitors will see the trial line, and that no advertising starts before the real items are in.

Explain first, in these words or simpler: "موقعك الآن ملفات في حاسوبك لا يراها غيرك. Cloudflare شركة عندها حواسيب في كل العالم. نرسل لها الملفات، فتعطيك رابطًا يفتحه أي شخص، وتحفظ طلبات زبائنك في قاعدة بيانات. الخطة المجانية تكفي للبداية."

## First time: three things only the student does

Open each page in their browser for them and say what to press.

1. Creates a free account at dash.cloudflare.com and confirms the email. No bank card is needed for this base.
2. Opens Compute → Workers & Pages once and accepts or picks the free `workers.dev` name.
3. You run `npx wrangler login` in `site/`; the browser opens and the student presses Allow. Then `npx wrangler whoami` must show their account. If it shows another account, stop and ask.

## Publish

Run `npm run publish-site` in `site/`. It is the only way to publish: tests, page check, database backup, deploy, tables, content (first time only), dashboard password, live check. It stops at the first failure.

Then open the live link yourself: every page, one test request, the dashboard login page. The student enters from the account icon with `admin` and the password in `admin-password.txt`, and marks the test request cancelled. From now on the live dashboard is where the student changes prices, stock and texts. Changes made in the local dashboard stay on the computer, and a live database with real requests is never overwritten.

Give the student: the site link, the dashboard link, and the sentence "أي تغيير جديد: اطلبه مني بكلامك، نوريهولك على حاسوبك، وكي توافق نحطّو على الإنترنت".

## When it fails

| Message | Cause | Do |
|---|---|---|
| not authenticated | login expired | `npx wrangler login` again |
| workers.dev subdomain | step 2 was skipped | student opens Workers & Pages once |
| works locally, 500 online | tables or password missing | read the output of `npm run publish-site`, run it again, then `npx wrangler tail` |
| new version is broken | | `npx wrangler rollback`, then fix locally. The database does not roll back |

Same failure twice: stop repeating, read the full error and find the cause.

## Domain

Optional and paid, from any registrar. The student buys it themself. With the domain on Cloudflare, add it under the Worker's Settings → Domains & Routes. Changing nameservers of a domain that already has a site or email can break them: check first and ask.

After publishing, update `PROJECT.md` with both links, the date and NOW: website done, next stage payment, which comes with the next lesson.
