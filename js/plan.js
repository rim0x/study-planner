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
//   goal           things a day, as agreed by the user
//   learned        how many are learned so far
//   day            { date, start }: what `learned` was when that day began
//   lastDone       the last day that was ticked as finished

import { KINDS, DIFFICULTIES, addDays, daysUntil, toDateText } from "./subjects.js";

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

// Things a day needed to learn everything before the review days.
export function dailyGoal(left, days) {
  if (days < 1 || left <= 0) return 0;
  return Math.ceil(left / (days - reviewDays(days)));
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

export function createPlan({ amount, each }, date, today = new Date(), previous = null) {
  const plan = {
    amount: Number(amount), each: Number(each), goal: 0,
    learned: Math.min(previous?.learned ?? 0, Number(amount)),
    day: previous?.day ?? null, lastDone: previous?.lastDone ?? null,
  };
  plan.goal = readPlan(plan, date, today).suggested;
  return plan;
}

// Everything the pages want to show, worked out for today.
export function readPlan(plan, date, today = new Date()) {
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

  // Never suggest 0: once everything is learned, the same time goes to review.
  const suggested = dailyGoal(toPlan, days) || goal || 1;
  const learningDays = goal && left > 0 ? Math.min(days, Math.ceil(toPlan / goal)) : 0;

  return {
    left, days, doneToday, learnedToday, suggested, learningDays,
    daysToReview: days - learningDays,
    learnedOn: addDays(today, learningDays - (doneToday ? 0 : 1)),
    progress: learned / amount,
    reviewing: left === 0,
    // What is still to do today. In review, the whole daily goal is review.
    remainingToday: doneToday ? 0 : left === 0 ? goal : Math.min(left, Math.max(0, goal - learnedToday)),
    // Missed days make the needed goal grow. The page then offers the new plan.
    behind: left > 0 && days > 0 && suggested > goal,
    // False when the agreed goal is no longer enough to finish before the exam.
    onTime: toPlan <= goal * days,
    minutesADay: toMinutes(goal, each),
    suggestedMinutes: toMinutes(suggested, each),
  };
}

// The user says how many are learned in total. Reaching today's goal ticks the day,
// and correcting the number back down removes the tick.
export function setLearned(plan, learned, today = new Date()) {
  const count = Number(learned);
  if (count === plan.learned) return;
  const date = toDateText(today);
  if (plan.day?.date !== date) plan.day = { date, start: plan.learned };
  plan.learned = count;

  const learnedToday = count - plan.day.start;
  const finished = learnedToday >= plan.goal || (count === plan.amount && learnedToday > 0);
  if (finished) plan.lastDone = date;
  else if (plan.lastDone === date) plan.lastDone = null;
}

// The Done button: adds whatever was still missing from today's goal.
export function markDone(plan, date, today = new Date()) {
  const { doneToday, reviewing, remainingToday } = readPlan(plan, date, today);
  if (doneToday) return;
  if (!reviewing) setLearned(plan, plan.learned + remainingToday, today);
  plan.lastDone = toDateText(today);
}

// What to study today, closest date first.
export function todayTasks(subjects, today = new Date()) {
  return subjects
    .flatMap((subject) => subject.dates.map((item) => ({ subject, item })))
    .filter(({ item }) => item.plan && daysUntil(item.date, today) > 0)
    .sort((a, b) => a.item.date.localeCompare(b.item.date))
    .map((task) => ({ ...task, info: readPlan(task.item.plan, task.item.date, today) }));
}
