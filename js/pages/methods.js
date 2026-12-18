// The help corner: every study method, opened one at a time.

import { el } from "../dom.js";
import { KINDS } from "../subjects.js";

export const METHODS = [...KINDS, "spacing", "pomodoro"];

// Why it works, then what to do. Steps are numbered because their order matters.
export function methodSteps({ t }, method) {
  return el("div", { className: "steps" },
    el("p", { textContent: t(`why_${method}`) }),
    el("ol", {}, t(`steps_${method}`).split("\n").map((step) => el("li", { textContent: step }))));
}

export function methodsPage(app) {
  const { t } = app;
  return {
    title: t("allMethods"),
    back: [app.lastPage, t("back")],
    content: el("div", { className: "page" },
      el("h1", { tabIndex: -1, textContent: t("allMethods") }),
      el("div", { className: "methods" }, METHODS.map((method) => el("details", { name: "method" },
        el("summary", {}, el("strong", { textContent: t(`method_${method}`) }), el("small", { textContent: t(`for_${method}`) })),
        methodSteps(app, method))))),
  };
}
