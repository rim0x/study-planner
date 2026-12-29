// What to study today, across all subjects. Tick each one when it is finished,
// or open its progress page to enter a different amount.

import { el } from "../dom.js";
import { markDone, toMinutes, todayTasks } from "../plan.js";
import { freeMinutes } from "../week.js";
import { picture } from "./home.js";

export function todayPage(app) {
  const { t } = app;
  const { week } = app.state;
  const planned = todayTasks(app.state.subjects, new Date(), week);
  const tasks = planned.filter(({ info }) => !info.dayOff);
  const dayOff = planned.length > 0 && tasks.length === 0;
  const free = freeMinutes(week);
  const waiting = tasks.filter(({ info }) => !info.doneToday);
  const minutesLeft = ({ item, info }) => toMinutes(info.remainingToday, item.plan.each);
  const minutes = waiting.reduce((sum, task) => sum + minutesLeft(task), 0);
  const allDone = tasks.length > 0 && waiting.length === 0;

  const list = tasks.map((task) => {
    const { subject, item, info } = task;
    const address = `${subject.id}-${item.id}`;
    const time = app.formatMinutes(info.doneToday ? info.minutesToday : minutesLeft(task));
    const method = info.reviewing ? t("reviewAll") : t(`method_${subject.kind}`);
    const partial = !info.doneToday && info.learnedToday > 0;

    return el("li", {
      className: info.doneToday ? "task done" : "task",
      style: { "--cover": `var(--${subject.color})`, "--progress": `${info.progress * 100}%` },
    },
    el("div", { className: "about-task" },
      el("a", { href: `#plan-${address}` },
        el("bdi", { className: "name", textContent: subject.name }),
        el("span", { textContent: `${time}${t("comma")}${method}` }),
        partial ? el("span", { textContent: t("partToday", { count: info.learnedToday, goal: info.goalToday }) }) : null,
        el("span", { textContent: info.behind ? t("newPlanReady") : `${app.dateName(item)} ${app.daysFromNow(item.date)}` })),
      el("a", { className: "update", href: `#progress-${address}`, "aria-label": `${t("updateProgress")}: ${subject.name}`, textContent: t("updateProgress") })),
    info.doneToday
      ? el("strong", { className: "tick", textContent: t("done") })
      : el("button", { type: "button", textContent: t("done"), "aria-label": `${t("done")}: ${subject.name}`, onclick: () => finish(item) }));
  });

  function finish(item) {
    const before = { ...item.plan };
    markDone(item.plan, item.date, new Date(), week);
    app.commit();
    document.querySelector("h1").focus({ preventScroll: true });
    app.toast(t("wellDone"), () => { item.plan = before; app.commit(); });
  }

  return {
    title: t("today"),
    back: ["#subjects", t("mySubjects")],
    content: el("div", { className: "today" },
      el("div", { className: "page" },
        el("h1", { tabIndex: -1, textContent: t(allDone ? "allDone" : dayOff ? "dayOff" : "today") }),
        tasks.length
          ? el("p", { className: "hint", textContent: allDone ? t("allDoneText") : t("timeLeft", { time: app.formatMinutes(minutes) }) })
          : el("p", { className: "hint", textContent: t(dayOff ? "dayOffText" : "noTasks") }),
        free !== null && minutes > free
          ? el("p", { className: "notice", textContent: t("tooFull", { time: app.formatMinutes(free) }) }) : null,
        tasks.length
          ? el("ul", { className: "tasks" }, list)
          : el("a", { className: "button", href: "#subjects", textContent: t("mySubjects") }),
        el("p", { className: "links" }, el("a", { href: "#hours", textContent: t("myHours") }))),
      allDone || dayOff ? picture() : null),
  };
}
