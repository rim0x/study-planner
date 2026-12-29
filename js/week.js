// The free hours of each day of the week. No HTML in here.
//
// A week is a list of 7 numbers, in the order JavaScript uses: Sunday first.
//   [4, 1, 1, 0, 1, 2, 4]  -> 4 hours on Sunday, none on Wednesday
// null means the user has not filled it in, so every day counts the same.

import { daysUntil } from "./subjects.js";

// The pages show Monday first.
export const DAYS = [1, 2, 3, 4, 5, 6, 0];
const MAX_HOURS = 16;

const isHours = (value) =>
  value !== "" && value !== null && Number(value) >= 0 && Number(value) <= MAX_HOURS && Number.isInteger(Number(value) * 2);

export function checkWeek(hours) {
  if (!Array.isArray(hours) || hours.length !== 7 || !hours.every(isHours)) return "errorHours";
  return hours.some((value) => Number(value) > 0) ? null : "errorNoHours";
}

// How big a day is next to an average one: 1 is average, 2 is double, 0 is a day off.
export function dayShare(week, date) {
  if (!week) return 1;
  const total = week.reduce((sum, hours) => sum + hours, 0);
  return (week[date.getDay()] * 7) / total;
}

// The share of each day from today (or tomorrow, if today is finished) until the day before the exam.
export function sharesUntil(week, date, today, skipToday = false) {
  const shares = [];
  for (let i = skipToday ? 1 : 0; i < daysUntil(date, today); i += 1) {
    shares.push(dayShare(week, new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)));
  }
  return shares;
}

export const freeMinutes = (week, today = new Date()) => (week ? week[today.getDay()] * 60 : null);

export const isDayOff = (week, today = new Date()) => freeMinutes(week, today) === 0;

