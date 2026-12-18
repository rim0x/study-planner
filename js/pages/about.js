// Details of one subject: name, type of work, difficulty, colour. Also where it is deleted.

import { el, choices, field, form } from "../dom.js";
import { KINDS, DIFFICULTIES, COLORS, checkName } from "../subjects.js";

export function aboutPage(app, { subject }) {
  const { t } = app;
  const home = `#subject-${subject.id}`;

  return {
    title: t("aboutSubject"),
    back: [home, subject.name],
    cover: subject.color,
    content: el("div", { className: "page" },
      el("h1", { tabIndex: -1, textContent: t("aboutSubject") }),
      form({
        t,
        check: ({ name }) => checkName(name),
        onValid: ({ name, kind = null, difficulty = null, color }) => {
          Object.assign(subject, { name: name.trim(), kind, difficulty, color });
          app.commit(home);
        },
      },
      field(t("subjectName"), el("input", {
        id: "about-name", name: "name", maxLength: 60, autocomplete: "off", dir: "auto", value: subject.name,
      })),
      choices({
        name: "kind", legend: t("kindQuestion"), options: KINDS, value: subject.kind,
        label: (kind) => t(`kind_${kind}`),
      }),
      choices({
        name: "difficulty", legend: t("difficultyQuestion"), options: DIFFICULTIES, value: subject.difficulty,
        label: (level) => t(`difficulty_${level}`),
      }),
      choices({
        name: "color", legend: t("bookColor"), options: COLORS, value: subject.color, className: "covers",
        label: (color) => t(`color_${color}`),
        face: (color) => el("span", { title: t(`color_${color}`), style: { "--cover": `var(--${color})` } }),
      }),
      el("button", { textContent: t("save") })),
      el("button", {
        type: "button", className: "plain", textContent: t("deleteSubject"),
        onclick: () => app.removeWithUndo(app.state.subjects, subject, subject.name, "#subjects"),
      })),
  };
}
