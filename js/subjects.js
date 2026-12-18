// Rules about subjects and their dates. No HTML and no saving in here,
// so tests/ can check these rules without a browser.

export const KINDS = ["memorize", "calculate", "write", "code"];
export const DIFFICULTIES = ["easy", "medium", "hard"];
export const COLORS = ["navy", "rose", "teal", "ochre", "plum", "moss", "brick", "slate"];
export const DATE_TYPES = ["exam", "quiz", "assignment", "project", "other"];

export const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// A new subject only needs a name. The rest can be filled in later, on its own page.
export function createSubject(name, existing = []) {
  const used = existing.map((subject) => subject.color);
  const color = COLORS.find((option) => !used.includes(option)) ?? COLORS[existing.length % COLORS.length];
  return { id: makeId(), name: name.trim(), color, kind: null, difficulty: null, dates: [] };
}

// The weight (share of the grade) is optional: null means "not known yet".
export function createDate({ type, note = "", date, weight = "" }) {
  return { id: makeId(), type, note: note.trim(), date, weight: weight === "" || weight === null ? null : Number(weight) };
}

// A check returns the name of the first problem, or null if all is well.
// The names match keys in i18n.js, so the message appears in the user's language.
export function checkName(name) {
  return typeof name === "string" && name.trim() ? null : "errorName";
}

export function checkDate({ type, date, weight = "" }) {
  if (!DATE_TYPES.includes(type)) return "errorType";
  if (!isRealDate(date)) return "errorDate";
  if (weight === "" || weight === null) return null;
  return Number(weight) >= 0 && Number(weight) <= 100 ? null : "errorWeight";
}

// Dates are stored as "YYYY-MM-DD". JavaScript reads that text as midnight in London,
// which can be the day before in Canada, so we split it into numbers ourselves.
export function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text ?? "")) return false;
  const [year, month, day] = text.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function daysUntil(dateText, today = new Date()) {
  const [year, month, day] = dateText.split("-").map(Number);
  const target = Date.UTC(year, month - 1, day);
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return (target - start) / 86400000;
}

export function toDateText(date) {
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(date, days) {
  return toDateText(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

export function sortByDate(dates) {
  return [...dates].sort((a, b) => a.date.localeCompare(b.date));
}

// The closest date that has not passed, or undefined.
export function nextDate(subject, today = new Date()) {
  return sortByDate(subject.dates).find((item) => daysUntil(item.date, today) >= 0);
}
