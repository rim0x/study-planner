// The finished plan for one exam: minutes a day, progress, and the method to use.

import { el } from "../dom.js";
import { HEAVY_DAY, readPlan, splitIntoSessions } from "../plan.js";
import { methodSteps } from "./methods.js";
import { progressBar } from "./progress.js";

export function planPage(app, { subject, item }) {
  const { t } = app;
  const { plan } = item;
  const address = `${subject.id}-${item.id}`;
  const { week } = app.state;
  const info = readPlan(plan, item.date, new Date(), week);
  // With free hours filled in, days differ, so only today can be split into sessions.
  const { count, length } = splitIntoSessions(week ? info.minutesToday : info.minutesADay);
  const fact = (label, value) => el("div", {}, el("dt", { textContent: label }), el("dd", { textContent: value }));
  const stage = (days, className, label) => (days > 0
    ? el("div", { className, style: { "flex-grow": days } }, el("strong", { textContent: app.formatDayCount(days) }), label)
    : null);

  return {
    title: t("studyPlan"),
    back: [`#subject-${subject.id}`, subject.name],
    cover: subject.color,
    heading: el("div", { className: "opened" },
      el("h1", { tabIndex: -1, textContent: t(week ? "aboutTimeADay" : "timeADay", { time: app.formatMinutes(info.minutesADay) }) }),
      el("p", { textContent: `${app.dateName(item)} ${app.daysFromNow(item.date)}` })),
    content: el("div", { className: "page" },
      info.behind ? el("div", { className: "notice" },
        el("p", { textContent: t("behind", { time: app.formatMinutes(info.suggestedMinutes), old: app.formatMinutes(info.minutesADay) }) }),
        el("button", {
          type: "button", textContent: t("useNewPlan"),
          onclick: () => { plan.goal = info.suggested; app.commit(); },
        })) : null,
      info.longestDay > HEAVY_DAY ? el("p", { className: "notice", textContent: t("heavy") }) : null,

      el("section", { className: "so-far" },
        el("h2", { textContent: t("progress") }),
        progressBar(app, plan.learned, plan.amount).node,
        el("a", { className: "button", href: `#progress-${address}`, textContent: t("updateProgress") })),

      el("section", { className: "so-far" },
        el("h2", { textContent: t("untilThen") }),
        info.days > 0 ? el("div", { className: "stages" },
          stage(info.learningDays, "learn", t("learn")),
          stage(info.daysToReview, "review", t("review"))) : null,
        el("dl", { className: "facts" },
          info.reviewing || week ? null : fact(t(`count_${subject.kind}`), String(plan.goal)),
          week && info.dayOff ? null : fact(t(week ? "sessionsToday" : "sessions"), count === 1
            ? t("oneSession", { time: app.formatMinutes(length) })
            : t("manySessions", { count, time: app.formatMinutes(length) })),
          info.learningDays > 0 && info.onTime ? fact(t("learnedOn"), app.formatDate(info.learnedOn)) : null),
        el("a", { className: "button second", href: "#today", textContent: t("seeToday") })),

      week && info.nextDays.length > 0 ? el("section", { className: "so-far" },
        el("h2", { textContent: t("nextDays") }),
        nextDays(app, info.nextDays)) : null,

      el("section", { className: "method" },
        el("h2", { textContent: t("recommended", { method: t(`method_${subject.kind}`) }) }),
        methodSteps(app, subject.kind)),
      el("p", { className: "links" },
        el("a", { href: "#methods", textContent: t("allMethods") }),
        el("a", { href: "#hours", textContent: t("myHours") }),
        el("a", { href: `#setup-${address}`, textContent: t("changeNumbers") }))),
  };
}

// One line per day, with a bar as long as the study time of that day.
function nextDays(app, days) {
  const longest = Math.max(1, ...days.map((day) => day.minutes));
  return el("ul", { className: "next-days" }, days.map((day) => {
    const weekday = new Date(`${day.date}T12:00`).getDay();
    const text = day.count === 0
      ? app.t("dayOff")
      : `${app.formatMinutes(day.minutes)}${day.learning ? "" : `${app.t("comma")}${app.t("review")}`}`;
    return el("li", {},
      el("span", { className: "day", textContent: app.formatWeekday(weekday) }),
      el("div", { className: "day-track" }, el("div", {
        className: day.learning ? "fill" : "fill review", style: { width: `${(day.minutes / longest) * 100}%` },
      })),
      el("span", { textContent: text }));
  }));
}
