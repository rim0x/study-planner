// Add or change one date: what it is, when it is, how much it counts.

import { el, choices, field, form } from "../dom.js";
import { DATE_TYPES, checkDate, createDate } from "../subjects.js";
import { createPlan } from "../plan.js";

export function datePage(app, { subject, item }) {
  const { t } = app;
  const home = `#subject-${subject.id}`;

  return {
    title: t(item ? "changeDate" : "addDate"),
    back: [home, subject.name],
    cover: subject.color,
    content: el("div", { className: "page" },
      el("h1", { tabIndex: -1, textContent: t(item ? "changeDate" : "addDate") }),
      form({
        t,
        check: checkDate,
        onValid: (values) => {
          const date = createDate(values);
          if (item) {
            const moved = item.date !== date.date;
            Object.assign(item, date, { id: item.id });
            if (moved && item.plan) item.plan = createPlan(item.plan, item.date, new Date(), item.plan, app.state.week);
          } else {
            subject.dates.push({ ...date, plan: null });
          }
          app.commit(home);
        },
      },
      choices({
        name: "type", legend: t("whatIsIt"), options: DATE_TYPES, value: item?.type ?? "exam",
        label: (type) => t(`type_${type}`),
      }),
      field(t("whenIsIt"), el("input", { id: "date-day", name: "date", type: "date", value: item?.date ?? "" })),
      field(t("note"), el("input", {
        id: "date-note", name: "note", maxLength: 80, autocomplete: "off", dir: "auto", value: item?.note ?? "",
        placeholder: t("noteExample"),
      })),
      field(t("share"), el("input", {
        id: "date-share", name: "weight", type: "number", min: 0, max: 100, step: "any",
        inputMode: "decimal", value: item?.weight ?? "",
      }), t("shareHint")),
      el("button", { textContent: t("save") })),
      item ? el("button", {
        type: "button", className: "plain", textContent: t("deleteDate"),
        onclick: () => app.removeWithUndo(subject.dates, item, app.dateName(item), home),
      }) : null),
  };
}
