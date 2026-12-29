// One subject: how long until the next date, and the list of its dates.

import { el } from "../dom.js";
import { daysUntil, nextDate, sortByDate } from "../subjects.js";
import { toMinutes } from "../plan.js";

export function subjectPage(app, { subject }) {
  const { t } = app;
  const next = nextDate(subject);

  const rows = sortByDate(subject.dates).map((item) => {
    const details = item.weight === null
      ? app.formatDate(item.date)
      : t("dateAndShare", { date: app.formatDate(item.date), share: app.formatPercent(item.weight) });
    return el("li", {}, el("a", { className: "row", href: `#date-${subject.id}-${item.id}` },
      el("span", { className: "what" },
        el("bdi", { textContent: app.dateName(item) }),
        el("small", { textContent: details })),
      el("span", { className: "when", textContent: app.daysFromNow(item.date) })),
    daysUntil(item.date) > 0 ? planLink(item) : null);
  });

  function planLink(item) {
    const address = `${subject.id}-${item.id}`;
    return item.plan
      ? el("a", { className: "plan-link", href: `#plan-${address}` },
        el("span", { textContent: t("studyPlan") }),
        el("strong", { textContent: t(app.state.week ? "aboutTimeADay" : "timeADay", { time: app.formatMinutes(toMinutes(item.plan.goal, item.plan.each)) }) }))
      : el("a", { className: "plan-link new", href: `#setup-${address}`, textContent: t("makePlan") });
  }

  const about = [subject.kind && t(`kind_${subject.kind}`), subject.difficulty && t(`difficulty_${subject.difficulty}`)]
    .filter(Boolean);

  return {
    title: subject.name,
    back: ["#subjects", t("mySubjects")],
    cover: subject.color,
    heading: el("div", { className: "opened" },
      el("h1", { tabIndex: -1, dir: "auto", textContent: subject.name }),
      next ? el("p", { textContent: `${app.dateName(next)} ${app.daysFromNow(next.date)}` }) : null),
    content: el("div", { className: "page" },
      el("h2", { textContent: t(rows.length ? "dates" : "whenIsExam", { name: subject.name }) }),
      rows.length ? el("ul", { className: "rows" }, rows) : null,
      el("a", { className: rows.length ? "button second" : "button", href: `#date-${subject.id}`, textContent: t("addDate") }),
      el("a", { className: "row about", href: `#about-${subject.id}` },
        el("span", { className: "what" },
          el("span", { textContent: t("aboutSubject") }),
          el("small", { textContent: about.length ? about.join(t("comma")) : t("aboutEmpty") })))),
  };
}
