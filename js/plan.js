// The study plan: turns "how much is there to learn" and "how many days are left"
// into a goal for each day. No HTML in here, so tests/ can check the sums.
//
// Example: 250 things to memorize, 3 minutes each, exam in 26 days.
//   26 days, but the last fifth (5 days) is kept for review, so 21 days to learn
//   250 / 21 = 11.9, rounded up = 12 things a day
//   12 x 3 = 36 minutes, shown rounded up to the next 5 = 40 minutes a day
//
// A saved plan holds:
//   amount, each   how many things in total, and the minutes for one
//   goal           things on an average day, as agreed by the user
//   learned        how many are learned so far
//   day            { date, start }: what `learned` was when that day began
//   lastDone       the last day that was ticked as finished
//
// If the user filled in their free hours (`week`, see week.js), a day with twice
// the hours gets twice the things, and a day with no hours is a day off.

import { KINDS, DIFFICULTIES, addDays, daysUntil, toDateText } from "./subjects.js";
import { sharesUntil } from "./week.js";

// A first guess, in minutes, for one thing / exercise / page. The user can change it.
const MINUTES_EACH = { memorize: 3, calculate: 10, write: 10, code: 20 };
const EFFORT = { easy: 0.75, medium: 1, hard: 1.5 };
const SESSION = 25; // the Pomodoro method: short sessions with breaks

export const HEAVY_DAY = 180;

export function guessMinutesEach(kind, difficulty) {
  return Math.round(MINUTES_EACH[kind] * (EFFORT[difficulty] ?? 1));
}

const isWhole = (value, min, max) =>
  value !== "" && Number.isInteger(Number(value)) && Number(value) >= min && Number(value) <= max;

export function checkPlan({ kind, difficulty, amount, each }) {
  if (!KINDS.includes(kind)) return "errorKind";
  if (!DIFFICULTIES.includes(difficulty)) return "errorDifficulty";
  if (!isWhole(amount, 1, 5000)) return "errorAmount";
  if (!isWhole(each, 1, 120)) return "errorEach";
  return null;
}

export function checkLearned(learned, amount) {
  return isWhole(learned, 0, amount) ? null : "errorLearned";
}

// Days kept at the end to review: one fifth, and at least one if there is time.
export function reviewDays(days) {
  return days >= 2 ? Math.max(1, Math.floor(days / 5)) : 0;
}

// How many things to do on one day. `share` is 1 for an average day (see week.js).
// The tiny number hides rounding noise: 2.0000000001 must stay 2, not become 3.
export function dayGoal(goal, share) {
  return Math.max(0, Math.ceil(goal * share - 1e-9));
}

// Things an average day needed to learn everything before the review days.
// With equal days this is simply left / days, rounded up.
export function dailyGoal(left, shares) {
  if (shares.length < 1 || left <= 0) return 0;
  // If the learning days are all days off, learn until the first free day after them.
  let end = shares.length - reviewDays(shares.length);
  while (end < shares.length && !shares.slice(0, end).some((share) => share > 0)) end += 1;
  const learning = shares.slice(0, end);
  const total = learning.reduce((sum, share) => sum + share, 0);
  if (total === 0) return 0;

  // Each day is rounded up, so the answer can be a little under left / total.
  let goal = Math.max(1, Math.floor((left - learning.length) / total));
  while (learning.reduce((sum, share) => sum + dayGoal(goal, share), 0) < left) goal += 1;
  return goal;
}

// Day by day: what to learn, then what to review. A day off has a count of 0.
function schedule(left, goal, shares) {
  return shares.map((share) => {
    const count = dayGoal(goal, share);
    const learn = Math.min(count, left);
    left -= learn;
    return { count: learn || count, learning: learn > 0 };
  });
}

// Rounded up to the next 5, because "36 minutes" looks more exact than it is.
export function toMinutes(count, each) {
  return Math.ceil((count * each) / 5) * 5;
}

// Cuts a day into sessions of 25 minutes or less.
export function splitIntoSessions(minutes) {
  const count = Math.max(1, Math.ceil(minutes / SESSION));
  return { count, length: Math.round(minutes / count) };
}

export function createPlan({ amount, each }, date, today = new Date(), previous = null, week = null) {
  const plan = {
    amount: Number(amount), each: Number(each), goal: 0,
    learned: Math.min(previous?.learned ?? 0, Number(amount)),
    day: previous?.day ?? null, lastDone: previous?.lastDone ?? null,
  };
  plan.goal = readPlan(plan, date, today, week).suggested;
  return plan;
}

// Everything the pages want to show, worked out for today.
export function readPlan(plan, date, today = new Date(), week = null) {
  const { amount, each, goal, learned, day, lastDone } = plan;
  const todayText = toDateText(today);
  const doneToday = lastDone === todayText;
  const start = day?.date === todayText ? Math.min(day.start, learned) : learned;
  const learnedToday = learned - start;
  const left = amount - learned;

  // Today counts as a study day until it is ticked. The exam day never does.
  // While today is unfinished, sums start from this morning, so a half-finished
  // day cannot look like a missed one.
  const days = Math.max(0, daysUntil(date, today) - (doneToday ? 1 : 0));
  const toPlan = doneToday ? left : amount - start;

  // With no free day left before the exam, days off cannot stay days off.
  const isFree = (share) => share > 0;
  const allDays = sharesUntil(week, date, today);
  const usable = toPlan === 0 || allDays.slice(doneToday ? 1 : 0).some(isFree) ? week : null;
  const shares = sharesUntil(usable, date, today, doneToday);
  const goalToday = dayGoal(goal, (usable === week ? allDays : shares)[0] ?? 1);

  // Never suggest 0: once everything is learned, the same time goes to review.
  const suggested = dailyGoal(toPlan, shares) || goal || 1;
  const plannedDays = schedule(toPlan, goal, shares);
  const learningDays = plannedDays.findLastIndex((day) => day.learning) + 1;
  const planned = plannedDays.reduce((sum, day) => sum + (day.learning ? day.count : 0), 0);

  return {
    left, days, doneToday, learnedToday, suggested, learningDays,
    daysToReview: days - learningDays,
    learnedOn: addDays(today, learningDays - (doneToday ? 0 : 1)),
    progress: learned / amount,
    reviewing: left === 0,
    // What is still to do today. In review, the whole daily goal is review.
    remainingToday: doneToday ? 0 : left === 0 ? goalToday : Math.min(left, Math.max(0, goalToday - learnedToday)),
    goalToday,
    dayOff: !doneToday && goalToday === 0,
    // Missed days make the needed goal grow. The page then offers the new plan.
    behind: left > 0 && days > 0 && suggested > goal,
    // False when the agreed goal is no longer enough to finish before the exam.
    onTime: planned >= toPlan,
    minutesADay: toMinutes(goal, each),
    minutesToday: toMinutes(goalToday, each),
    longestDay: Math.max(0, ...plannedDays.map((day) => toMinutes(day.count, each))),
    nextDays: plannedDays.slice(0, 7).map((day, i) => ({
      ...day, date: addDays(today, i + (doneToday ? 1 : 0)), minutes: toMinutes(day.count, each),
    })),
    suggestedMinutes: toMinutes(suggested, each),
  };
}

// The user says how many are learned in total. Reaching today's goal ticks the day,
// and correcting the number back down removes the tick.
export function setLearned(plan, learned, examDate, today = new Date(), week = null) {
  const count = Number(learned);
  if (count === plan.learned) return;
  const date = toDateText(today);
  if (plan.day?.date !== date) plan.day = { date, start: plan.learned };
  plan.learned = count;

  if (plan.lastDone === date) plan.lastDone = null;
  const learnedToday = count - plan.day.start;
  const { goalToday } = readPlan(plan, examDate, today, week);
  if (learnedToday > 0 && (learnedToday >= goalToday || count === plan.amount)) plan.lastDone = date;
}

// The Done button: adds whatever was still missing from today's goal.
export function markDone(plan, date, today = new Date(), week = null) {
  const { doneToday, reviewing, remainingToday } = readPlan(plan, date, today, week);
  if (doneToday) return;
  if (!reviewing) setLearned(plan, plan.learned + remainingToday, date, today, week);
  plan.lastDone = toDateText(today);
}

// New free hours: every plan is worked out again. What is already learned stays.
export function followWeek(subjects, week, today = new Date()) {
  for (const { item, info } of todayTasks(subjects, today, week)) {
    const { plan } = item;
    if (info.left === 0) continue;
    plan.goal = info.suggested;
    // What was learned this morning can already be enough for a smaller day.
    const { goalToday, learnedToday } = readPlan(plan, item.date, today, week);
    if (goalToday > 0 && learnedToday >= goalToday) plan.lastDone = toDateText(today);
  }
}

// What to study today, closest date first.
export function todayTasks(subjects, today = new Date(), week = null) {
  return subjects
    .flatMap((subject) => subject.dates.map((item) => ({ subject, item })))
    .filter(({ item }) => item.plan && daysUntil(item.date, today) > 0)
    .sort((a, b) => a.item.date.localeCompare(b.item.date))
    .map((task) => ({ ...task, info: readPlan(task.item.plan, task.item.date, today, week) }));
}
