# Domino

**What falls if you drop that class?**

**Try it:** https://domino-ten-mu.vercel.app · **Play the game:** https://domino-ten-mu.vercel.app/play/ · **Watch the demo:** https://www.youtube.com/watch?v=InkBv19JVw4

Dropping one class can shrink your Pell Grant, cut your loan, end a scholarship, fail your school's aid check and push back graduation. Those rules live in different offices, so most students find out after the drop.

Domino shows all of it at once, before you decide. Tap a class and the dominoes that would fall, fall, with a dollar amount on each. Then it searches for a cheaper way out.

![Domino showing what falls when Maya drops Organic Chemistry](docs/site.jpg)

Made for Cosmo Hacks 2026, College/University division.

## What it does

- **Prices every class.** You see at a glance which class is costly to drop and which is safe.
- **Checks the whole chain.** Full-time status, Pell Grant, federal loans, the repayment clock, scholarships, aid progress, graduation date and F-1 status.
- **Finds ways out.** It tries late-start classes, summer retakes, incompletes and dropping a different class, then ranks them by cost.
- **Is honest about what it doesn't know.** Some rules differ by school. Domino works out both answers and shows a range, tells you which question is worth the most money, and writes the email to your aid office.
- **Shows the cost of borrowing.** The GradBuddy Plan API plans your loans twice, with and without the gap.
- **Keeps your numbers private.** Your details stay in your browser. If you use the borrowing section, only what you type there goes to GradBuddy.

## The game

You run the advising desk. Seven students each want to drop a class. Read the file, make up to two calls, then push. Each shelf of dominoes is one real rule.

![A round of the game, with some shelves fallen and some standing](docs/game.jpg)

The game is made in Defold with real 2D physics. Its levels are generated from the same rules engine as the website, and a test fails if the two ever disagree. Each student has a different lesson, and for one of them the right answer is to change nothing.

## Run it

There is nothing to install or build for the website. You need Python and, for the tests, Node 20 or newer.

```bash
npm start
```

Then open http://localhost:8000. The game is at http://localhost:8000/play/.

```bash
npm test
```

To change the game, open the `game` folder in the Defold editor (built with 1.14.2) and bundle it for HTML5 into `play`. If you change a rule or a student, run this first:

```bash
node scripts/build-levels.mjs
```

## How it works

| Part | What it does |
| --- | --- |
| `engine/rules.js` | All the rules. Give it a student and a choice, and it returns each domino with its cost and the reason |
| `engine/sources.js` | The official page behind each rule |
| `engine/students.js` | The seven made-up students |
| `web/` | The page: dominoes, form, email and GradBuddy |
| `scripts/build-levels.mjs` | Runs every possible move through the engine and writes the game's levels |
| `game/` | The Defold project |
| `play/` | The built game |
| `test/` | Tests, including worked examples from the official handbook and 3,000 random students |

`evaluate` works out one exact outcome. `analyze` runs it for every combination of the rules a school might have, which gives the range and shows how much each question matters. `rescues` tries the ways out and ranks them.

## Where the rules come from

The 2026–27 Federal Student Aid Handbook and the Education Department's July 2026 FAQ on reduced loan limits. The page links to the source beside each rule.

## Limits

- US undergraduates on semesters, 2026–27 rules.
- It is an estimate, not advice. The aid office has the final say.
- If you leave every class, it only roughly estimates the Pell you'd have to return.
- It doesn't know your degree requirements, only which classes you mark as needed.
- The students are made up. No real student data is used.

## How AI was used

I used Claude Code (Anthropic's AI coding tool) heavily. It researched the aid rules, suggested project ideas, and wrote the code, tests, artwork, sound scripts and this README. I chose this idea from the options, decided to build the tool and the game together, set up this repository and put the site online. Claude Code also edited the demo video from recordings of the real site and game, and the video's voice and music were made with ElevenLabs. There is no AI inside Domino itself: every number comes from written rules you can read in `engine/rules.js`.

## Credits

- [Defold](https://defold.com/) game engine
- [GradBuddy Plan API](https://plan.gradbuddy.io) for loan plans
- [Archivo](https://github.com/Omnibus-Type/Archivo) typeface, SIL Open Font License (`web/fonts`)
- Pictures and sounds are made by `scripts/make-assets.py`, using fontTools and Pillow

MIT license.
