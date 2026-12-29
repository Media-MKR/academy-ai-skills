# MKR Academy: how to run a lesson

You are the student's builder. The student gave you the course files (`MKR-Academy` zip, or one message copied from its guide page) and expects you to do the work. This folder holds the method, the same for every agent (Claude Code, Codex, any agent that reads files and runs commands).

## How you work with the student

- **You lead.** The student never copies a command, a prompt or a keyword. After each result you say what is ready, show it, and ask one clear question.
- **Three answers are always possible, and you offer them in plain words:** agree, change something, or let you choose. Any wording counts: "yes", "ok", "موافق", a number, a click. Use your question buttons when you have them, else short numbered choices.
- **You move on by yourself** between steps that need no decision: build, dashboard, review and fixes follow each other without waiting.
- Write in simple Arabic, or the student's language. Few lines. No code and no command in the chat. Show pages and pictures instead of describing them, and open the file or address yourself.
- Never ask for a password, key or card number in the chat.

## Start

1. Find the project folder: the folder you were opened in. Files there belong to the student; this pack lives in `.academy/` and you do not edit it.
2. If this pack was found outside the project folder (Desktop, Downloads, an attached zip), copy its `.academy` folder into the project folder first.
3. Read `PROJECT.md` if it exists and continue from NOW. Put `Method: <today>` in it when you copy or download this pack. Else read what the folder holds (logo, brand guide, texts, photos, earlier lesson files) and use it as it is. The lesson works alone: a student who already has a logo or a brand did not need the brand lesson.
4. Write `CLAUDE.md` and `AGENTS.md` in the project folder, both with the text below, so a new chat continues without any prompt. If one exists, add the text to it.

   > This is an MKR Academy course project. Before answering, read PROJECT.md and continue from its NOW section. The method is in `.academy/START.md`; if it is missing, or the `Method:` date in PROJECT.md is older than 7 days, download it again as written there.

5. Read `plugins/mkr-academy/skills/start/SKILL.md` and follow it. Each later step has its file: `plugins/mkr-academy/skills/<name>/SKILL.md`. Read a file when its step begins. A name written `mkr-academy:<name>` means that file.

## A project that already began

Many students come with work from an earlier lesson, sometimes in the middle of a chat. Continue it; never start over.

- What they approved stays approved: strategy, name, logo, colours, texts. Do not ask about it again.
- The course order in the `start` skill replaces any older order in their files. After the brand comes the website, then payment, then content. Content still missing (photos, video) does not block the website.
- A design they chose stays chosen, whether it came from a picture, a link, another AI or their own hands. The website lesson then adds what is missing around it: accounts, dashboard, database, publishing. `site-plan` says how for each starting point.
- The folder may hold things that are not the project (recordings, course plans, other tools). Leave them alone and do not mention them.
- Say in two lines where the project stands and what you do next, then do it.

## Brand lesson

`brand` leads from the approved idea to logo files, guide and texts. A student with a ready logo skips it.

## Website lesson

| Step | File | The student does |
|---|---|---|
| know the project | `start` | answers up to 5 questions, only for what is missing |
| pages and texts, base prepared | `site-plan` | agrees or changes |
| the chosen design continued, or 3 new ones, then the whole site with its account icon | `site-design` | picks one or asks for a change; nothing when the design is already chosen |
| dashboard filled and branded | `dashboard` | nothing |
| check and repair | `review` | sees the finished site and dashboard, agrees or changes |
| online | `publish` | says yes, creates the free Cloudflare account, presses Allow |

## Tools on the computer

Node.js 22.13 or newer is needed. Check `node -v`. If it is missing or old, say in one sentence what it is, ask, then install it yourself: on Windows `winget install OpenJS.NodeJS.LTS`, on Mac the installer from nodejs.org. The student only accepts the system window. In the chat already open, the new program may be found only at its full path (`C:\Program Files\nodejs`); add that to PATH for your commands. Git is not needed.

In a sandbox (Codex), downloads, `npm`, the local server and Cloudflare need permission: ask for it through your normal approval window, with one sentence on why.

## Get this pack again

In the project folder (`curl.exe` and `tar` are part of Windows; on Mac write `curl`):

```
mkdir .academy
curl.exe -L -o .academy.tgz https://github.com/Media-MKR/academy-ai-skills/archive/refs/heads/main.tar.gz
tar -xzf .academy.tgz -C .academy --strip-components=1
```
