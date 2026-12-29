// Starts the site. It follows one loop:
//   the address says which page -> we draw that page ->
//   the user changes something -> commit() saves it and draws again.

import { translate, pickLanguage, formatDate, formatDays, formatPercent, formatMinutes, formatDayCount, formatWeekday, LANGUAGES } from "./i18n.js";
import { load, save } from "./storage.js";
import { readAddress } from "./router.js";
import { daysUntil } from "./subjects.js";
import { el } from "./dom.js";
import { homePage } from "./pages/home.js";
import { subjectsPage } from "./pages/subjects.js";
import { subjectPage } from "./pages/subject.js";
import { datePage } from "./pages/date.js";
import { aboutPage } from "./pages/about.js";
import { setupPage } from "./pages/setup.js";
import { planPage } from "./pages/plan.js";
import { progressPage } from "./pages/progress.js";
import { todayPage } from "./pages/today.js";
import { methodsPage } from "./pages/methods.js";
import { hoursPage } from "./pages/hours.js";
import { lookPage, THEMES } from "./pages/look.js";

const PAGES = {
  home: homePage, subjects: subjectsPage, subject: subjectPage,
  date: datePage, about: aboutPage, setup: setupPage, plan: planPage,
  progress: progressPage, today: todayPage, methods: methodsPage, look: lookPage, hours: hoursPage,
};

const saved = load();
const state = {
  lang: pickLanguage(saved.lang, navigator.languages),
  theme: THEMES.includes(saved.theme) ? saved.theme : "blue",
  week: saved.week, // free hours, or null (see week.js)
  subjects: saved.subjects,
};

// Everything a page is allowed to use. Each page receives this object.
const app = {
  state,
  lastPage: "#home", // where pages such as "Colours and language" go back to
  t: (key, values) => translate(state.lang, key, values),
  formatDate: (date) => formatDate(state.lang, date),
  daysFromNow: (date) => formatDays(state.lang, daysUntil(date)),
  formatDayCount: (days) => formatDayCount(state.lang, days),
  formatMinutes: (minutes) => formatMinutes(state.lang, minutes),
  formatWeekday: (day) => formatWeekday(state.lang, day),
  formatPercent: (number) => formatPercent(state.lang, number),

  // "Exam", "Exam (chapters 1 to 4)", or just the note when the type is "other".
  dateName({ type, note }) {
    if (!note) return app.t(`type_${type}`);
    return type === "other" ? note : `${app.t(`type_${type}`)} (${note})`;
  },

  // Save, then go to another page or draw this one again.
  commit(address = location.hash) {
    const worked = save(state);
    if (address === location.hash) draw();
    else location.hash = address;
    if (!worked) showToast(app.t("saveFailed"));
  },

  toast: showToast,

  removeWithUndo(list, item, name, address) {
    const index = list.indexOf(item);
    list.splice(index, 1);
    app.commit(address);
    showToast(app.t("deleted", { name }), () => {
      list.splice(index, 0, item);
      app.commit();
    });
  },
};

// ---------- Drawing ----------

function draw() {
  const { page, subjectId, dateId } = readAddress(location.hash);
  const subject = state.subjects.find((item) => item.id === subjectId);
  const item = subject?.dates.find((date) => date.id === dateId);

  // The address points to something that was deleted: go somewhere that exists.
  if (subjectId && !subject) return location.replace("#subjects");
  if (dateId && !item) return location.replace(`#subject-${subjectId}`);

  if (["plan", "progress"].includes(page) && !item.plan) return location.replace(`#setup-${subjectId}-${dateId}`);
  if (!["look", "methods", "progress", "hours"].includes(page)) app.lastPage = location.hash || "#home";

  const { title, back, cover, heading, content } = PAGES[page](app, { subject, item });

  const root = document.documentElement;
  root.lang = state.lang;
  root.dir = LANGUAGES[state.lang].dir;
  root.dataset.theme = state.theme;
  document.title = title ? `${title} | ${app.t("siteName")}` : app.t("siteName");

  const bar = el("header", { className: "bar" },
    back
      ? el("a", { className: "back", href: back[0] }, el("bdi", { textContent: back[1] }))
      : page === "home" ? el("span") : el("a", { className: "back", href: "#home", textContent: app.t("siteName") }),
    page === "look" ? null : el("a", { href: "#look", className: "look", textContent: app.t("look") }));

  const top = el("div", { className: cover ? "top cover" : "top" }, bar, heading);
  if (cover) top.style.setProperty("--cover", `var(--${cover})`);

  document.getElementById("site").replaceChildren(top, el("main", {}, content));
}

window.addEventListener("hashchange", () => {
  draw();
  scrollTo(0, 0);
  document.querySelector("h1")?.focus(); // screen readers announce the new page
});

// ---------- Short messages at the bottom ----------

// A message about the last page should not follow the user to the next one.
document.addEventListener("click", (event) => {
  if (event.target.closest("a")) document.getElementById("toast").hidden = true;
});

let toastTimer;
function showToast(message, onUndo) {
  const toast = document.getElementById("toast");
  const hide = () => { toast.hidden = true; };
  toast.replaceChildren(el("span", { textContent: message }));
  if (onUndo) {
    toast.append(el("button", {
      type: "button", textContent: app.t("undo"), onclick: () => { hide(); onUndo(); },
    }));
  }
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide, 8000);
}

draw();
