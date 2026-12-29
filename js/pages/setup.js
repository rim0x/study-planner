// The questions behind a study plan: what kind of work, how hard, how much.

import { el, choices, field, form } from "../dom.js";
import { KINDS, DIFFICULTIES } from "../subjects.js";
import { checkPlan, createPlan, guessMinutesEach } from "../plan.js";

export function setupPage(app, { subject, item }) {
  const { t } = app;
  const plan = item.plan;

  const amount = el("input", {
    id: "plan-amount", name: "amount", type: "number", min: 1, max: 5000, inputMode: "numeric", value: plan?.amount ?? "",
  });
  const each = el("input", {
    id: "plan-each", name: "each", type: "number", min: 1, max: 120, inputMode: "numeric", value: plan?.each ?? "",
  });
  const amountField = field("", amount, " ");
  const eachField = field("", each, t("eachHint"));
  const numbers = el("div", { className: "numbers" }, amountField, eachField);

  const page = form({
    t,
    check: checkPlan,
    onValid: (values) => {
      subject.kind = values.kind;
      subject.difficulty = values.difficulty;
      item.plan = createPlan(values, item.date, new Date(), plan, app.state.week);
      app.commit(`#plan-${subject.id}-${item.id}`);
    },
  },
  choices({
    name: "kind", legend: t("kindQuestion"), options: KINDS, value: subject.kind, label: (kind) => t(`kind_${kind}`),
  }),
  choices({
    name: "difficulty", legend: t("difficultyQuestion"), options: DIFFICULTIES, value: subject.difficulty ?? "medium",
    label: (level) => t(`difficulty_${level}`),
  }),
  numbers,
  el("button", { textContent: t("makePlan") }));

  // The questions about numbers depend on the kind of work, so they wait for it.
  let guessing = !plan;
  function followKind() {
    const { kind, difficulty } = Object.fromEntries(new FormData(page));
    numbers.hidden = !kind;
    if (!kind) return;
    amountField.querySelector("span").textContent = t(`amount_${kind}`);
    amountField.querySelector("small").textContent = t(`amountHint_${kind}`);
    eachField.querySelector("span").textContent = t(`each_${kind}`);
    if (guessing) each.value = guessMinutesEach(kind, difficulty);
  }
  each.addEventListener("input", () => { guessing = false; });
  page.addEventListener("change", (event) => {
    if (event.target.type !== "radio") return;
    if (event.target.name === "kind" && plan) guessing = true; // an exercise is not a page
    followKind();
  });
  followKind();

  return {
    title: t("studyPlan"),
    back: [`#subject-${subject.id}`, subject.name],
    cover: subject.color,
    content: el("div", { className: "page" },
      el("h1", { tabIndex: -1, textContent: t("setupTitle") }),
      el("p", { className: "hint", textContent: `${app.dateName(item)} ${app.daysFromNow(item.date)}` }),
      page),
  };
}
