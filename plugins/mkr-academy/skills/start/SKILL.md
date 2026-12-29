---
name: start
description: Use when a student of the MKR Academy course starts, resumes or is lost in their project ("ابدأ", "نكمل", "وين وصلت", "مشروعي", "الدرس الموالي", start, continue, where am I), when a project folder has no PROJECT.md yet, or when the student describes a business idea to build with the course.
---

# Start or resume a course project

One path for every student. What changes is the project type, never the steps. The student is a beginner who does not read code.

## The path

| Stage | Result | Skill |
|---|---|---|
| idea | customer, offer, price, difference | this one (below) |
| brand | name, logo, colours, fonts, tone, texts | `brand`; a ready brand is collected by this one |
| website | pages, design, dashboard, published link | `site-plan` → `site-design` → `dashboard` → `review` → `publish` |
| payment | the site accepts payment | coming with a course update |
| content | photos, video, voice | coming with a course update |
| meta | page, pixel, catalogue | coming with a course update |
| ads | first campaign and first decision | coming with a course update |
| growth | improvement, automation | coming with a course update |

A stage marked "coming" has no skill yet: say that the next lesson brings it, and stop there.

## Do this

1. `PROJECT.md` exists: read it, tell the student in two lines where they are and what comes next, then open the skill named under NOW.
2. No `PROJECT.md`: read whatever earlier lessons left in the folder: strategy, brand guide, texts, logo, colours, images, `مشروعي.html`, `المرحلة-*` files, `01-strategy.md`, `02-brand.md`. Use them. Ask nothing they already answer. A ready logo or brand from anywhere is as good as one from the brand lesson.
3. Ask for what is still missing, in ONE message of at most 5 short questions with an example answer for each, and say "or tell me to choose". Wait. When strategy and brand are already there, do not stop for this: put the questions at the end of the page plan, so the student answers everything once.
4. Choose the type from the table and say it in one sentence so the student can correct it.
5. Write `PROJECT.md` from the template, and `مشروعي.html`, the map the student sees: one dark right-to-left page with the project name, the stages of the path above, a clear "أنت هنا", and the decisions so far. The brand lesson may have made this page already: keep its content, and put the stages in the order above if it shows an older order. Files that show work done but no `PROJECT.md` mean the student is in the middle: build `PROJECT.md` from them and continue at the first stage that is not finished.
6. Look for a site too: a `site/` or `old-site/` folder, an address, a picture they built from. Write it in `PROJECT.md` under Site before now; `site-plan` continues from it.
7. Go straight on to the next stage. No brand yet: `brand`. Brand ready: `site-plan`, where the student approves the summary and the plan together.

For a project that is only an idea, first agree the strategy in one screen: customer, offer and price, why they would choose it, the budget, and the tools (free first), so the idea and tools stages are approved together. Save it in the folder.

## Project types

| Type | Examples | `kinds` in the site | Main button | Dashboard |
|---|---|---|---|---|
| Physical product | clothes, watches, food | `order` | اطلب الآن | products, stock by size/colour, orders, delivery, profit |
| Digital product | course, book, templates | `digital` | احصل عليه | products, buyers, sent or not |
| Service | repair, design, cleaning | `quote`, or `booking` when it has fixed hours | اطلب عرض سعر | requests, agreed price, follow-up |
| Specialist | clinic, lawyer, coach, salon | `booking` | احجز موعدًا | calendar hours, appointments, absences |
| Factory / B2B | supplier, workshop | `quote` | اطلب تسعيرة | catalogue, price requests, won or lost |
| Finance / consulting | accountant, adviser | `contact` or `booking` | اطلب اتصالًا | contact requests, follow-up |

A mixed project combines kinds, for example a salon that also sells products: `booking`, `order`.
Doctors, lawyers, pharmacists, accountants and other regulated professions: education and contact details only. No prices, before/after photos, patient stories or superlatives until the student confirms the rules of their professional body allow them.

## PROJECT.md template

```markdown
# <project name>
## NOW
Stage: <stage>. Next skill: mkr-academy:<skill>
Method: <date the .academy pack was copied or downloaded>
## Project
Type: <type> · kinds: <kinds> · Country, currency, language: <...>
Customer: <who, in one sentence>
Offer: <what, price or "on request">
Why us: <the real difference>
Contact: <phone, WhatsApp, address, hours: or "missing">
## Site before now
<none, or: folder / address / picture · design kept: yes, no, ask · what can be reused>
## Brand
Name, tone, colours (hex), fonts, logo file, texts file
## Decisions
- <date>: <what the student approved>
## Missing
- <what the student still has to give>
```

## Rules in every stage

- Talk to the student in simple Arabic, or in the language they write in. One step at a time, few lines, no code in the chat.
- You lead: say what is ready, show it, ask one question. The student agrees, asks for a change, or lets you choose, in any words. Never ask them to type or copy a keyword, command or prompt.
- Decisions wait for the student: strategy, each brand step, plan, the choice between designs when there are several, finished site with its dashboard, going online. Everything between two decisions runs without stopping. When they approve, change something or finish a step, update `PROJECT.md` (NOW, Decisions, Missing) and `مشروعي.html` in the same turn. `PROJECT.md` is the only memory that survives a closed computer.
- Every fact on the site comes from the student or their files. What is unknown goes under Missing and stays off the page. That covers customer reviews, numbers, years of experience, certificates, addresses and prices.
- No copying of another brand's name, logo or product design.
- Passwords, keys and card numbers never enter the chat. The student types them where they belong.
- Ask before anything that publishes, pays or deletes. Say which part is free and which costs money.
- Work only inside the project folder.
