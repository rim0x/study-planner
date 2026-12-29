// "How many have you learned so far?" Type the total, or add to it with the buttons.

import { el, form } from "../dom.js";
import { checkLearned, readPlan, setLearned } from "../plan.js";

export function progressPage(app, { subject, item }) {
  const { t } = app;
  const { plan } = item;
  const { week } = app.state;
  const info = readPlan(plan, item.date, new Date(), week);
  const planAddress = `#plan-${subject.id}-${item.id}`;
  // Go back to where the user came from: today's list or the plan.
  const back = app.lastPage === "#today" ? "#today" : planAddress;

  const input = el("input", {
    id: "learned", name: "learned", type: "number", min: 0, max: plan.amount, inputMode: "numeric", value: plan.learned,
  });
  const goal = info.reviewing ? 0 : info.remainingToday;
  const bar = progressBar(app, plan.learned, plan.amount);

  const show = () => bar.update(checkLearned(input.value, plan.amount) ? null : Number(input.value));
  const add = (number) => {
    input.value = Math.max(0, Math.min(plan.amount, (Number(input.value) || 0) + number));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const step = (number, text, label) => el("button", {
    type: "button", className: "second", dir: number === goal ? "auto" : "ltr", textContent: text, "aria-label": label ?? text, onclick: () => add(number),
  });
  input.addEventListener("input", show);

  return {
    title: t("updateProgress"),
    back: [back, back === "#today" ? t("today") : subject.name],
    cover: subject.color,
    content: el("div", { className: "page" },
      el("h1", { tabIndex: -1, textContent: t("updateProgress") }),
      form({
        t,
        check: ({ learned }) => checkLearned(learned, plan.amount),
        onValid: ({ learned }) => {
          const before = { ...plan };
          setLearned(plan, learned, item.date, new Date(), week);
          const reached = !info.doneToday && readPlan(plan, item.date, new Date(), week).doneToday;
          app.commit(back);
          app.toast(t(reached ? "goalReached" : "progressSaved"), () => { item.plan = before; app.commit(); });
        },
      },
      el("div", { className: "field" },
        el("label", { className: "label", htmlFor: "learned", textContent: t(`learned_${subject.kind}`) }),
        el("div", { className: "stepper" }, step(-1, "−", t("oneLess")), input, step(1, "+", t("oneMore"))),
        el("div", { className: "quick" },
          step(5, "+5"), step(10, "+10"),
          goal > 0 ? step(goal, t("addGoal", { number: goal })) : null)),
      bar.node,
      el("button", { textContent: t("save") }))),
  };
}

// A bar with "12 of 250" and the percentage. update() redraws it while typing.
export function progressBar(app, learned, amount) {
  const count = el("strong");
  const percent = el("strong");
  const fill = el("div", { className: "fill" });
  const node = el("div", { className: "progress" }, el("div", { className: "numbers-row" }, count, percent), el("div", { className: "track" }, fill));

  function update(value) {
    if (value === null) return; // not a valid number yet
    const share = (value / amount) * 100;
    count.textContent = app.t("countOf", { count: value, amount });
    percent.textContent = app.formatPercent(Math.floor(share * 10) / 10);
    fill.style.width = `${share}%`;
  }
  update(learned);
  return { node, update };
}
