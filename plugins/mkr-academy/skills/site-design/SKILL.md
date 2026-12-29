---
name: site-design
description: Use when the page plan of a course project is approved and the site needs its look, when an earlier site or a chosen design has to continue, when the student gives a site link or picture they like, has no design idea, or says the site looks ordinary, cheap or AI-made ("التصميم", "ما عجبنيش", "عندي موقع عاجبني", design, redesign).
---

# Give the site its own look

Read `PROJECT.md`, the brand guide and `site-plan.md`. The brand's colours, fonts and logo are decisions already made: the design serves them.

## 1. Find the direction

### The design is already chosen

This is the case when `PROJECT.md` says the design is kept: an earlier site, or a picture or link they chose. Make no other directions.

1. Take desktop and phone pictures of the old site (`node tools/shot.mjs ../old-site/index.html before`), or open the picture they chose. This is the target.
2. Move it into `public/`: same order of sections, same composition, colours, fonts, image treatment. Keep its HTML and CSS where they are good; take prices, items and texts from the database instead of the page.
3. Correct only what is wrong: empty or broken parts, phone layout, contrast, other brands' names or logos in the pictures, icons and buttons that lead nowhere. Name each correction to the student in the summary.
4. Give the other pages of the plan the same look, then go to part 2. Use the finish line below for quality (nothing empty, cut, tiny or unreadable); where its sizes differ from the chosen composition, the chosen design wins. Compare your picture with `before` side by side: the student must recognise their design at once.

A chosen picture of another shop gives structure and mood; its logo, photos and texts are never taken.

### No design yet

Do not ask for a reference. Make the 3 directions yourself, then show them; the student picks one, mixes them, asks for a change, or lets you choose. Mention once, with the 3 pages, that a link or picture of a site they like is also welcome.

- **Link**: open it on desktop and phone width. **Picture**: look at it. Write down its structure, spacing, type scale, image treatment and motion. Take those ideas; write your own code, texts and images. Never take its logo, photos or text.
- **No reference (the normal case)**: look at 2 or 3 good current sites of the same trade if a browser or web search is available, then make 3 directions.

Three directions means three real home pages: `site/designs/1.html`, `2.html`, `3.html`. Each has the header, the full first screen, the offer section and one trust section, with the student's real name, headline, prices and colours. They differ in composition, type and image treatment, not only in colour. Bring each to the finish line below before the student sees it, then give each a two-word name and one sentence on who it suits, and recommend one. Open the 3 pages for the student.

### Pictures

A site is judged by its pictures first. Look for the student's photos. When there are none, solve it yourself now, not at the end:

1. You have an image tool (Codex and ChatGPT do): make 3 or 4 mood pictures: the place, the material, the hands at work, with the brand's light and colours and the ratio needed. Save them in `photos/`.
2. You have none: draw a large illustration. It is a real drawing for this trade in SVG or CSS: layered shapes, folds, seams, texture, shadow, two or three tones for each colour. A flat symbol the size of an icon does not carry a first screen.
3. Pictures of the product itself must be the student's real photos. A stand-in is saved as `temp-<name>` with `tools/photo.mjs`; the page check refuses to publish it, except in a trial version.
4. **Trial version.** The content lesson comes after this one, so many students have no real photos or items yet. They can still finish and go online: every page then carries a visible line `<p data-trial>نسخة تجريبية: المنتجات والصور للتوضيح، والطلبات لا تُنفَّذ بعد</p>` (words adapted to the project) and `<meta name="robots" content="noindex">`. When real items and photos arrive, remove both and check again.
5. Look closely at every stock or generated picture: no readable name or logo of another brand, on a dial, a label or a screen.

### Finish line for every page you show

Take pictures with `node tools/shot.mjs <file or address> <name>` in `site/`, open both PNG files and compare with this list. Fix and take them again until every line is true. Expect two or three rounds.

- The first screen is full at 1280 × 800: the visual covers at least 40% of it, and the headline, button and one proof are visible without scrolling. Nothing floats in an empty page.
- Clear steps in size: headline 48 to 88 px on desktop and 34 to 44 px on phone, body 17 to 19 px, small text 14 px or more.
- Sections have different compositions and backgrounds, with generous and equal spacing between them. The content uses the width: no narrow strip in the middle of a wide screen.
- One detail could only belong to this brand, used in three places: a stitch line, a cut corner, a pattern from the logo.
- Hover, focus and pressed states exist. Links and form fields never show the browser's default look.
- Phone: one column, the main button within reach, nothing cut or overflowing.

## 2. Write the design rules

Before building, write `design.md` (about 20 lines), then follow it on every page:

- colours as CSS variables with their job (ground, text, accent, line), text contrast at least 4.5:1
- one font family, two at most, that covers Arabic when the site is Arabic; five or six text sizes
- one spacing scale, one corner radius (inner radius = outer − gap), one easing curve
- image treatment: ratio, background, light
- the one memorable element of this brand

## 3. Build

Replace `public/index.html` and add the other pages as plain HTML, CSS and JS in `site/public/`. Data and forms go through `/lib.js` and the API in `../../starter/README.md`. Prices, texts and photos that the student will change come from the database, so the dashboard controls them: write them in `content.sql` and run `npm run content`.

- Build and check at 375 px first, then desktop. Touch targets 44 px. No sideways scrolling.
- Arabic: `lang="ar" dir="rtl"`, logical CSS (`margin-inline`, `inset-inline`), no letter-spacing, never split a word into letters. Phone numbers, prices and request numbers (`A-1001`) stay readable left to right: wrap them in `<bdi>`.
- Images: WebP, with width and height, lazy below the first screen. Use the student's photos. A generated picture never pretends to be the student's product, place, team or customer.
- Motion: a few short CSS transitions that explain something, off under `prefers-reduced-motion`.
- **Account icon**: every page has it at the top, at every width and never hidden in the phone menu: next to the bag icon when there is one, alone otherwise. One link for everybody, a person drawn as SVG, 44 px:
  `<a class="account" href="/account/" aria-label="حسابي"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg></a>`
  The base does the rest: a customer enters with phone and password, the owner with `admin`. Give `public/account/index.html` the site's header, footer, fonts and colours; keep its ids and `account.js`. Do not write "admin" or "dashboard" anywhere on the public pages.
- After a request is sent, the thank-you offers a link to `/account/`: a customer who opens an account there finds that request in it.
- A bag icon stays only when it leads somewhere: the order form of the product chosen last, else the products page. The base takes one product per order.
- Every form has visible labels, an error message in place, a disabled button while sending, a clear thank-you with the request number, and the hidden trap field `<input name="website" tabindex="-1" autocomplete="off" hidden>`.
- Page title and `meta name="description"` on every page. One h1.

## 4. What makes a site look generic

Look at your own screenshots and fix each one you see: glowing blobs or purple gradients; three identical cards with icons as the whole page; emojis as icons; centred text everywhere; the same sentence in two sections; a big number with no source; a fake review; every block fading in; a chat box or button that does nothing.

## 5. Show it

Bring every page to the finish line first. Then `npm run dev` (check that the address it prints shows this project before you send anything to it), open the site for the student on desktop and phone width, and list in 3 lines what they see. Do not wait: the student agrees or asks for changes when the site and dashboard are finished. Apply any change they mention and show it. Delete `site/designs/` after the choice. Then update `PROJECT.md`: next skill `mkr-academy:dashboard`, and begin it at once.
