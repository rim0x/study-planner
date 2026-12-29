# Study planner

A calm study planner that works in English, French and Arabic. It turns "250 things to memorize, exam in 26 days" into "40 minutes a day", recommends a study method, and suggests a new plan when days are missed.
**Try it live:** https://rim0x.github.io/study-planner/

![The welcome page: the name, a Start organizing button and books on a desk](docs/home.png)

![The subjects page, where each subject is a book in a pile](docs/subjects.png)

![A study plan: minutes a day, learning and review days, and the recommended method](docs/plan.png)

![The next days of a plan: short study times on busy days, longer ones on the weekend, and a day off](docs/hours.png)

## What works today

- A study plan for each exam: minutes a day, how to split them into sessions, and days kept for review.
- A recommended method for each type of work: active recall, practice problems, explaining in your own words, or coding from memory.
- A Today page with everything to study, to tick off when it is done.
- A progress page to enter exactly how much was learned. The percentage and what is left for the day follow.
- Free hours for each day of the week. Busy days get less work, free days get more, and 0 hours is a day off.
- After missed days, a new plan is suggested. Nothing changes until it is accepted.

- One page per task, each with its own address.
- Subjects are added by typing a name. Exams, quizzes, assignments and projects are added on each subject's own page.
- Five background colours: light blue, light red, light green, yellow and white.
- English, French and Arabic, with every page mirrored for Arabic.
- Deleting and ticking can be undone.
- Everything is saved in the browser. There is no account and nothing is sent anywhere.

## Next

- [ ] When several exams compete for time: closest, hardest and heaviest first
- [ ] Custom themes
- [ ] Connection with the Lock Back In browser extension

## How the plan is calculated

```
26 days - 5 days kept for review    = 21 days to learn
250 things / 21 = 11.9, rounded up  = 12 things a day
12 x 3 minutes = 36, rounded to 5   = 40 minutes a day
```

- The review days are one fifth of the time left, and at least one day.
- With free hours, 12 things a day is the average. A day with twice the average hours gets 24, and a day with none gets 0.
- The minutes for one thing start as a rough estimate by type of work and difficulty. They are not measured, so the user can change them.
- Tests check every exam from 1 to 60 days away, and more than a thousand random weeks of free hours: someone who follows the plan always finishes in time.

The methods favour testing yourself and spreading study over several days, the two techniques rated most useful in Dunlosky et al. (2013), *Improving Students' Learning With Effective Learning Techniques*.

## Run it

The page uses JavaScript modules, so it needs a small local server instead of a double-click on `index.html`:

```
python3 -m http.server
```

Then open http://localhost:8000. The Live Server extension for VS Code works too.

## Tests

With Node.js 20 or newer, and nothing to install:

```
npm test
```

They check the study plan calculation, the date rules, the page addresses, that data saved by older versions still opens, that the three languages have the same texts, and that text is readable in every theme (WCAG contrast of at least 4.5).

## How it is organised

| File | Job |
| --- | --- |
| `js/app.js` | Starts the site and draws the current page |
| `js/router.js` | Reads the address to know which page to show |
| `js/pages/` | One file per page |
| `js/subjects.js` | Rules about subjects and dates, with no HTML |
| `js/plan.js` | Calculates the study plan, with no HTML |
| `js/week.js` | Rules about free hours, with no HTML |
| `js/storage.js` | Saving and loading in the browser |
| `js/i18n.js` | Every text in three languages, and date formats |
| `css/themes.css` | The colours of each theme |
| `css/style.css` | The layout |

Built with plain HTML, CSS and JavaScript, without a framework.
