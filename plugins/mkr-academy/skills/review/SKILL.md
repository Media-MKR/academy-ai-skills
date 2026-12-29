---
name: review
description: Use before a course site is published or shown to customers, after any big change to it, or when the student asks whether it is ready, professional or has mistakes ("هل هو جاهز", "راجع الموقع", "فيه أخطاء", check, review, test the site).
---

# Is it ready for a real customer?

Check it, do not guess. Every line below is a thing you did, with what you saw.

1. In `site/`: `npm test`, then `npm run check`. Fix the cause of each failure. Never edit the test or the checker to get past it.
2. Open every page at 375 px and at desktop width (`node tools/shot.mjs <address> <name>`) and look at the pictures: overflow, cut Arabic text, broken images, empty sections, unreadable contrast. Then put the phone picture next to the desktop one and go through it section by section: every price, hour, address and button on the desktop is readable on the phone too.
3. Click every link and button. Send one request of each kind with correct data, one with a wrong phone number, and find the correct one in the dashboard, then set your test requests to cancelled.
4. Account icon on every page, desktop and phone. New customer account: sees only its own request; wrong password refused; the customer cannot open the dashboard. Leave, then `admin` from the same icon opens the dashboard.
5. Read every sentence as the customer: is it true, does it come from the student, is it said once?
6. Site language: no sentence in another language left by mistake.
7. Legal minimum: contact details, delivery and returns for a shop, and a privacy text that says which data is taken and why, accounts included. Tell the student that the exact legal rules of their country need checking.

Report to the student in Arabic with three short lists: جاهز, أصلحته, ينقص منك. A site with anything under "ينقص منك" that a customer would notice is not ready for real customers: say so. While real items, photos, phone or fees are missing, it can go online as a trial version (`site-design`, Pictures).

This check runs by itself after the dashboard and after every change; the student never has to ask for it.

Then open the site and the dashboard for the student, say in three lines what each one does, and ask: put it online now, or change something first? A yes to that question is the permission to publish this version. Update `PROJECT.md`: next skill `mkr-academy:publish`.
