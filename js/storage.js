// Saves everything in this browser with localStorage. Nothing is sent anywhere.

import { KINDS, DIFFICULTIES, COLORS, checkName, checkDate, createDate, isRealDate, makeId } from "./subjects.js";
import { checkPlan, createPlan } from "./plan.js";
import { checkWeek } from "./week.js";

const KEY = "study-planner";
const oneOf = (list, value) => (list.includes(value) ? value : null);

// Version 1 of the site called subjects "courses" and dates "deadlines" with a title.
function upgradeDate(item) {
  return "title" in item ? { ...item, type: "other", note: String(item.title) } : item;
}

function cleanPlan(plan, date, week) {
  // The kind and difficulty belong to the subject, so any valid ones do for this check.
  if (!plan || checkPlan({ ...plan, kind: KINDS[0], difficulty: DIFFICULTIES[0] }) !== null) return null;
  // Version 3 of the site counted minutes (`done`) instead of things (`learned`).
  const learned = plan.learned ?? Math.round((plan.done ?? 0) / plan.each);
  if (!Number.isInteger(learned) || learned < 0) return null;
  const day = isRealDate(plan.day?.date) && Number.isInteger(plan.day.start) ? plan.day : null;
  const lastDone = isRealDate(plan.lastDone) ? plan.lastDone : null;
  const fresh = createPlan(plan, date, new Date(), { learned, day, lastDone }, week);
  return { ...fresh, goal: Number.isInteger(plan.goal) && plan.goal > 0 ? plan.goal : fresh.goal };
}

// Keeps only what still makes sense, so one damaged entry cannot stop the site from opening.
export function cleanSubjects(list, week = null) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && checkName(item.name) === null)
    .map((item) => ({
      id: /^\w+$/.test(item.id) ? item.id : makeId(),
      name: item.name,
      color: oneOf(COLORS, item.color) ?? COLORS[0],
      kind: oneOf(KINDS, item.kind),
      difficulty: oneOf(DIFFICULTIES, item.difficulty),
      dates: [item.dates ?? item.deadlines ?? []].flat()
        .filter((date) => date && typeof date === "object")
        .map(upgradeDate)
        .filter((date) => checkDate(date) === null)
        .map((date) => ({
          ...createDate({ ...date, note: String(date.note ?? "") }),
          id: /^\w+$/.test(date.id) ? date.id : makeId(),
          plan: oneOf(KINDS, item.kind) ? cleanPlan(date.plan, date.date, week) : null,
        })),
    }));
}

export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
    const week = checkWeek(saved.week) === null ? saved.week.map(Number) : null;
    return { lang: saved.lang, theme: saved.theme, week, subjects: cleanSubjects(saved.subjects ?? saved.courses, week) };
  } catch {
    return { week: null, subjects: [] };
  }
}

// Returns false when the browser refuses to save (private mode, storage full).
export function save({ lang, theme, week, subjects }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 2, lang, theme, week, subjects }));
    return true;
  } catch {
    return false;
  }
}
