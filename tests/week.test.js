import { test } from "node:test";
import assert from "node:assert/strict";
import { createPlan, dayGoal, followWeek, markDone, readPlan, setLearned, todayTasks } from "../js/plan.js";
import { addDays } from "../js/subjects.js";
import { checkWeek, dayShare, isDayOff } from "../js/week.js";

const start = new Date(2026, 11, 18); // a Friday
const later = (days) => new Date(2026, 11, 18 + days);
const exam = addDays(start, 26);
//            Sun Mon Tue Wed Thu Fri Sat
const BUSY = [4, 1, 1, 0, 1, 2, 5];

test("a week needs seven days, hours that make sense, and some free time", () => {
  assert.equal(checkWeek(BUSY), null);
  assert.equal(checkWeek(["4", "1.5", "0", "0", "0", "0", "0"]), null);
  assert.equal(checkWeek([0, 0, 0, 0, 0, 0, 0]), "errorNoHours");
  for (const bad of ["", null, -1, 17, 1.2, "two"]) assert.equal(checkWeek([bad, 1, 1, 1, 1, 1, 1]), "errorHours", bad);
  for (const bad of [undefined, null, [1, 2], "1234567"]) assert.equal(checkWeek(bad), "errorHours");
});

test("a day with twice the hours gets twice the work, and 0 hours is a day off", () => {
  const sunday = later(2), friday = later(0), wednesday = later(5);
  assert.equal(dayShare(BUSY, sunday), dayShare(BUSY, friday) * 2);
  assert.equal(dayShare(BUSY, wednesday), 0);
  assert.equal(dayShare(null, wednesday), 1);
  assert.equal(isDayOff(BUSY, wednesday), true);
  assert.equal(isDayOff(null, wednesday), false);
  assert.equal(dayGoal(12, 0), 0);
});

test("the same hours every day give exactly the plan without hours", () => {
  const same = [3, 3, 3, 3, 3, 3, 3];
  for (let days = 1; days <= 60; days += 1) {
    const date = addDays(start, days);
    const plan = createPlan({ amount: 250, each: 3 }, date, start);
    assert.deepEqual(createPlan({ amount: 250, each: 3 }, date, start, null, same), plan);
    assert.deepEqual(readPlan(plan, date, start, same), readPlan(plan, date, start));
  }
});

test("the next days show the free days, the busy ones and the day off", () => {
  const plan = createPlan({ amount: 250, each: 3 }, exam, start, null, BUSY);
  const { nextDays } = readPlan(plan, exam, start, BUSY);
  const [fri, sat, sun, mon, tue, wed] = nextDays.map((day) => day.count);
  assert.equal(nextDays[0].date, "2026-12-18");
  assert.equal(wed, 0);
  assert.equal(mon, tue);
  assert.ok(sat > sun && sun > fri && fri > mon && mon > 0);
});

// Small random numbers that are the same at every run, so a failure can be repeated.
function randomFrom(seed) {
  return (max) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return Math.floor((seed / 2147483648) * max);
  };
}

test("with any week, whoever follows the plan finishes on time and is never called late", () => {
  const random = randomFrom(7);
  for (let i = 0; i < 1500; i += 1) {
    const week = Array.from({ length: 7 }, () => (random(3) === 0 ? 0 : random(17) / 2));
    if (checkWeek(week)) continue;
    const days = 1 + random(45);
    const amount = 1 + random(400);
    const first = random(7); // start on any day of the week
    const day0 = later(first);
    const date = addDays(day0, days);
    const plan = createPlan({ amount, each: 3 }, date, day0, null, week);
    const story = `${amount} in ${days} days from day ${first}, week ${week}`;

    for (let day = 0; day < days; day += 1) {
      const today = later(first + day);
      const info = readPlan(plan, date, today, week);
      assert.equal(info.behind, false, `${story}, day ${day}`);
      assert.equal(info.onTime, true, `${story}, day ${day}`);
      if (info.dayOff) {
        assert.ok(isDayOff(week, today), story);
        continue;
      }
      markDone(plan, date, today, week);
      assert.equal(readPlan(plan, date, today, week).behind, false, `${story}, after day ${day}`);
    }
    assert.equal(plan.learned, amount, story);
  }
});

test("if every day before the exam is a day off, there is still a plan", () => {
  const date = addDays(start, 2); // Friday and Saturday only
  const week = [0, 5, 5, 5, 5, 0, 0];
  const plan = createPlan({ amount: 10, each: 3 }, date, start, null, week);
  const info = readPlan(plan, date, start, week);
  assert.equal(info.dayOff, false);
  assert.equal(info.onTime, true);
  assert.equal(info.remainingToday, 10); // Saturday is for review
});

test("a day is ticked at the goal of that day, not of an average day", () => {
  const plan = createPlan({ amount: 250, each: 3 }, exam, start, null, BUSY);
  const monday = later(3);
  const { goalToday } = readPlan(plan, exam, monday, BUSY);
  assert.ok(goalToday < plan.goal);
  setLearned(plan, goalToday, exam, monday, BUSY);
  assert.equal(readPlan(plan, exam, monday, BUSY).doneToday, true);
  setLearned(plan, goalToday - 1, exam, monday, BUSY);
  assert.equal(readPlan(plan, exam, monday, BUSY).doneToday, false);
});

test("new hours change every plan at once and keep what is learned", () => {
  const plan = createPlan({ amount: 250, each: 3 }, exam, start);
  setLearned(plan, 5, exam, start);
  const subjects = [{ dates: [{ date: exam, plan }] }];
  followWeek(subjects, BUSY, start);
  assert.equal(plan.learned, 5);
  const [{ info }] = todayTasks(subjects, start, BUSY);
  assert.equal(info.behind, false);
  assert.equal(info.onTime, true);
  assert.ok(info.doneToday || info.remainingToday > 0);
});
