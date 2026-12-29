// "How many hours are you free each day?" Busy days then get less, and free days more.

import { el, field, form } from "../dom.js";
import { followWeek } from "../plan.js";
import { DAYS, checkWeek } from "../week.js";

const FIRST_GUESS = 2;

export function hoursPage(app) {
  const { t, state } = app;

  // The form names its fields day0 to day6. A week is a plain list.
  const toWeek = (values) => [0, 1, 2, 3, 4, 5, 6].map((day) => values[`day${day}`]);

  function use(week) {
    state.week = week;
    followWeek(state.subjects, week);
    app.commit(app.lastPage);
    app.toast(t("hoursSaved"));
  }

  return {
    title: t("myHours"),
    back: [app.lastPage, t("back")],
    content: el("div", { className: "page" },
      el("h1", { tabIndex: -1, textContent: t("hoursQuestion") }),
      el("p", { className: "hint", textContent: t("hoursHint") }),
      form({
        t,
        check: (values) => checkWeek(toWeek(values)),
        onValid: (values) => use(toWeek(values).map(Number)),
      },
      el("div", { className: "week" }, DAYS.map((day) => field(app.formatWeekday(day), el("input", {
        name: `day${day}`, type: "number", min: 0, max: 16, step: 0.5, inputMode: "decimal",
        value: state.week?.[day] ?? FIRST_GUESS,
      })))),
      el("button", { textContent: t("save") })),
      state.week
        ? el("button", { type: "button", className: "plain", textContent: t("sameEveryDay"), onclick: () => use(null) })
        : null),
  };
}
