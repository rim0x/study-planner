// Choose the background colour and the language. Both change as soon as you tap.

import { el, choices } from "../dom.js";
import { LANGUAGES } from "../i18n.js";

export const THEMES = ["blue", "red", "green", "yellow", "white"];

export function lookPage(app) {
  const { t, state } = app;

  const content = el("div", { className: "page" },
    el("h1", { tabIndex: -1, textContent: t("look") }),
    choices({
      name: "theme", legend: t("backgroundColor"), options: THEMES, value: state.theme, className: "themes",
      label: (theme) => t(`theme_${theme}`),
      face: (theme) => el("span", { "data-theme": theme }, t(`theme_${theme}`)),
    }),
    choices({
      name: "lang", legend: t("language"), options: Object.keys(LANGUAGES), value: state.lang,
      label: (lang) => LANGUAGES[lang].name,
    }));

  content.addEventListener("change", (event) => {
    const { name, value } = event.target;
    state[name] = value;
    app.commit();
    document.querySelector(`input[name="${name}"][value="${value}"]`).focus();
  });

  return { title: t("look"), back: [app.lastPage, t("back")], content };
}
