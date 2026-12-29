// "Which subjects are you studying?" Type a name, and it joins the pile of books.

import { el, form } from "../dom.js";
import { addDays, checkName, createDate, createSubject, nextDate } from "../subjects.js";
import { createPlan, todayTasks } from "../plan.js";

function nextText(app, subject) {
  const next = nextDate(subject);
  if (!next) return app.t(subject.dates.length ? "noMoreDates" : "addItsDates");
  return `${app.dateName(next)} ${app.daysFromNow(next.date)}`;
}

export function subjectsPage(app) {
  const { t, state } = app;

  const input = el("input", {
    id: "subject-name", name: "name", maxLength: 60, autocomplete: "off",
    dir: "auto", placeholder: t("subjectExample"), "aria-label": t("subjectName"),
  });

  const addForm = form({
    t,
    check: ({ name }) => checkName(name),
    onValid: ({ name }) => {
      state.subjects.push(createSubject(name, state.subjects));
      app.commit();
      document.getElementById("subject-name").focus(); // ready for the next one
    },
  }, el("div", { className: "add-row" }, input, el("button", { textContent: t("add") })), null);

  const pile = el("ul", { className: "pile" }, state.subjects.map((subject) => el("li", {},
    el("a", { href: `#subject-${subject.id}`, className: "book", style: { "--cover": `var(--${subject.color})` } },
      el("bdi", { className: "name", textContent: subject.name }),
      el("span", { textContent: nextText(app, subject) })))));

  const isEmpty = state.subjects.length === 0;
  const hasPlan = todayTasks(state.subjects, new Date(), state.week).length > 0;
  return {
    title: t("mySubjects"),
    content: el("div", { className: "page" },
      el("h1", { tabIndex: -1, textContent: t("whichSubjects") }),
      addForm,
      isEmpty
        ? el("button", { type: "button", className: "plain", textContent: t("tryExamples"), onclick: () => addExamples(app) })
        : el("p", { className: "hint", textContent: t("tapSubject") }),
      pile,
      hasPlan ? el("a", { className: "button", href: "#today", textContent: t("seeToday") }) : null,
      el("p", { className: "links" }, 
        el("a", { href: "#methods", textContent: t("allMethods") }),
        el("a", { href: "#hours", textContent: t("myHours") }))),
  };
}

function addExamples(app) {
  const examples = [
    ["biology", "memorize", "medium", [["quiz", 5, 10], ["exam", 26, 45, { amount: 250, each: 3 }]]],
    ["statistics", "calculate", "hard", [["exam", 12, 50, { amount: 30, each: 15 }]]],
    ["literature", "write", "easy", [["assignment", 8, 25]]],
  ];
  for (const [name, kind, difficulty, dates] of examples) {
    const subject = createSubject(app.t(`example_${name}`), app.state.subjects);
    subject.kind = kind;
    subject.difficulty = difficulty;
    subject.dates = dates.map(([type, days, weight, numbers]) => {
      const date = createDate({ type, date: addDays(new Date(), days), weight });
      return { ...date, plan: numbers ? createPlan(numbers, date.date, new Date(), null, app.state.week) : null };
    });
    app.state.subjects.push(subject);
  }
  app.commit();
}
