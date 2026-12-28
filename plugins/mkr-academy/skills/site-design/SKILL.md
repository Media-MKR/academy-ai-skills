---
name: site-design
description: Use when the page plan of a course project is approved and the site needs its look, when the student gives a site link or picture they like, has no design idea, or says the site looks ordinary, cheap or AI-made ("التصميم", "ما عجبنيش", "عندي موقع عاجبني", design, redesign).
---

# Give the site its own look

Read `PROJECT.md`, the brand guide and `site-plan.md`. The brand's colours, fonts and logo are decisions already made: the design serves them.

## 1. Find the direction

Ask one question: "عندك موقع أو صورة عاجبتك؟ ابعث الرابط أو الصورة. وإلا نقترح عليك 3 اتجاهات."

- **Link**: open it on desktop and phone width. **Picture**: look at it. Write down its structure, spacing, type scale, image treatment and motion. Take those ideas; write your own code, texts and images. Never take its logo, photos or text.
- **Nothing**: look at 2 or 3 good current sites of the same trade if a browser or web search is available, then make 3 directions.

Three directions means three small real pages: `site/designs/1.html`, `2.html`, `3.html`. Each shows the first screen plus one section, with the student's real name, headline and colours. They differ in layout, type and image treatment, not only in colour. Give each a two-word name and one sentence on who it suits, recommend one, and open them for the student. They choose with a number.

## 2. Write the design rules

Before building, write `design.md` (about 20 lines), then follow it on every page:

- colours as CSS variables with their job (ground, text, accent, line), text contrast at least 4.5:1
- one font family, two at most, that covers Arabic when the site is Arabic; five or six text sizes
- one spacing scale, one corner radius (inner radius = outer − gap), one easing curve
- image treatment: ratio, background, light
- the one memorable element of this brand

## 3. Build

Replace `public/index.html` and add the other pages as plain HTML, CSS and JS in `site/public/`. Data and forms go through `/lib.js` and the API in `../../starter/README.md`. Prices, texts and photos that the student will change come from the database, so the dashboard controls them.

- Build and check at 375 px first, then desktop. Touch targets 44 px. No sideways scrolling.
- Arabic: `lang="ar" dir="rtl"`, logical CSS (`margin-inline`, `inset-inline`), no letter-spacing, never split a word into letters. Phone numbers and prices stay readable left to right.
- Images: WebP, with width and height, lazy below the first screen. Use the student's photos. Without photos, use typography, colour, shape and icons drawn as SVG, and add the photos to Missing. A generated image is labelled as an illustration.
- Motion: a few short CSS transitions that explain something, off under `prefers-reduced-motion`.
- Every form has visible labels, an error message in place, a disabled button while sending, a clear thank-you with the request number, and the hidden trap field `<input name="website" tabindex="-1" autocomplete="off" hidden>`.
- Page title and `meta name="description"` on every page. One h1.

## 4. What makes a site look generic

Look at your own screenshots and fix each one you see: glowing blobs or purple gradients; three identical cards with icons as the whole page; emojis as icons; centred text everywhere; the same sentence in two sections; a big number with no source; a fake review; every block fading in; a chat box or button that does nothing.

## 5. Show it

`npm run dev`, open the site for the student on desktop and phone width, and list in 3 lines what they see. Apply their changes one at a time and show each. Delete `site/designs/` after the choice. After «موافق» update `PROJECT.md`: next skill `mkr-academy:dashboard`.
