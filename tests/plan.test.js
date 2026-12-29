import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkLearned, checkPlan, createPlan, dailyGoal, guessMinutesEach, markDone, readPlan, reviewDays,
  setLearned, splitIntoSessions, todayTasks,
} from "../js/plan.js";
import { addDays } from "../js/subjects.js";
import { cleanSubjects } from "../js/storage.js";

const start = new Date(2026, 11, 18);
const later = (days) => new Date(2026, 11, 18 + days);
const exam = addDays(start, 26);
const biology = () => createPlan({ amount: "250", each: "3" }, exam, start);

test("250 things at 3 minutes each, 26 days before the exam, is 12 a day in 40 minutes", () => {
  const plan = biology();
  const info = readPlan(plan, exam, start);
  assert.equal(plan.goal, 12);
  assert.equal(info.minutesADay, 40);
  assert.equal(info.learningDays, 21);
  assert.equal(info.daysToReview, 5);
  assert.equal(info.learnedOn, "2027-01-07");
});

test("a fifth of the days is kept for review, at least one when there is time", () => {
  assert.deepEqual([1, 2, 5, 9, 10, 26].map(reviewDays), [0, 1, 1, 1, 2, 5]);
});

test("the day before the exam everything left has to fit in one day", () => {
  assert.equal(dailyGoal(50, [1]), 50);
  assert.equal(dailyGoal(50, []), 0);
});

test("whoever studies every day always finishes before the exam and is never called late", () => {
  for (let days = 1; days <= 60; days += 1) {
    for (const amount of [1, 7, 40, 250, 999]) {
      const date = addDays(start, days);
      const plan = createPlan({ amount, each: 3 }, date, start);
      for (let day = 0; day < days; day += 1) {
        assert.equal(readPlan(plan, date, later(day)).behind, false, `${amount} in ${days} days, day ${day}`);
        markDone(plan, date, later(day));
        assert.equal(readPlan(plan, date, later(day)).behind, false, `${amount} in ${days} days, after day ${day}`);
      }
      assert.equal(plan.learned, amount);
    }
  }
});

test("entering part of the day moves the percentage and leaves the rest for later", () => {
  const plan = biology();
  setLearned(plan, "5", exam, start);
  const info = readPlan(plan, exam, start);
  assert.equal(info.progress, 0.02);
  assert.equal(info.learnedToday, 5);
  assert.equal(info.remainingToday, 7);
  assert.equal(info.doneToday, false);
  assert.equal(info.behind, false);
});

test("Done after entering a part only adds the missing part", () => {
  const plan = biology();
  setLearned(plan, 5, exam, start);
  markDone(plan, exam, start);
  assert.equal(plan.learned, 12);
  markDone(plan, exam, start);
  assert.equal(plan.learned, 12);
});

test("reaching the goal ticks the day, and correcting it removes the tick", () => {
  const plan = biology();
  setLearned(plan, 12, exam, start);
  assert.equal(readPlan(plan, exam, start).doneToday, true);
  setLearned(plan, 4, exam, start);
  assert.equal(readPlan(plan, exam, start).doneToday, false);
  assert.equal(readPlan(plan, exam, start).remainingToday, 8);
});

test("learning more than the goal counts, and the next day starts fresh", () => {
  const plan = biology();
  setLearned(plan, 30, exam, start);
  const tomorrow = readPlan(plan, exam, later(1));
  assert.equal(tomorrow.learnedToday, 0);
  assert.equal(tomorrow.remainingToday, 12);
  assert.ok(tomorrow.suggested <= 12);
});

test("lowering a wrong total from another day never gives a negative day", () => {
  const plan = { ...biology(), learned: 50 };
  setLearned(plan, 20, exam, start);
  assert.equal(readPlan(plan, exam, start).learnedToday, 0);
});

test("after missed days a longer plan is suggested, but the old one stays until accepted", () => {
  const plan = biology();
  const info = readPlan(plan, exam, later(10));
  assert.equal(info.behind, true);
  assert.equal(info.onTime, false);
  assert.equal(info.suggested, 20); // 250 in 13 days
  assert.equal(info.suggestedMinutes, 60);
  assert.equal(plan.goal, 12);
});

test("when everything is learned, the same time goes to review", () => {
  const plan = { amount: 10, each: 3, goal: 4, learned: 10, day: null, lastDone: null };
  const info = readPlan(plan, exam, start);
  assert.equal(info.reviewing, true);
  assert.equal(info.behind, false);
  assert.equal(info.learningDays, 0);
  assert.equal(info.remainingToday, 4);
  markDone(plan, exam, start);
  assert.equal(plan.learned, 10);
  assert.equal(readPlan(plan, exam, start).doneToday, true);
});

test("changing the numbers keeps what is already learned", () => {
  const plan = createPlan({ amount: 100, each: 3 }, exam, start, { learned: 37 });
  assert.equal(plan.learned, 37);
  assert.equal(plan.goal, 3); // 63 left in 21 days
  assert.equal(createPlan({ amount: 20, each: 3 }, exam, start, { learned: 37 }).learned, 20);
});

test("sessions are 25 minutes or less", () => {
  assert.deepEqual(splitIntoSessions(20), { count: 1, length: 20 });
  assert.deepEqual(splitIntoSessions(40), { count: 2, length: 20 });
  assert.deepEqual(splitIntoSessions(75), { count: 3, length: 25 });
});

test("harder subjects get a longer first estimate", () => {
  assert.ok(guessMinutesEach("memorize", "hard") > guessMinutesEach("memorize", "easy"));
  assert.equal(guessMinutesEach("memorize", null), 3);
});

test("only whole numbers that make sense are accepted", () => {
  const good = { kind: "memorize", difficulty: "easy", amount: "20", each: "3" };
  assert.equal(checkPlan(good), null);
  assert.equal(checkPlan({ ...good, kind: undefined }), "errorKind");
  for (const amount of ["", "0", "-3", "2.5", "9999"]) {
    assert.equal(checkPlan({ ...good, amount }), "errorAmount");
  }
  assert.equal(checkPlan({ ...good, each: "" }), "errorEach");
  for (const learned of ["0", "20"]) assert.equal(checkLearned(learned, 20), null);
  for (const learned of ["", "-1", "21", "1.5"]) assert.equal(checkLearned(learned, 20), "errorLearned");
});

test("today lists plans for future dates only, closest first", () => {
  const item = (days) => {
    const date = addDays(start, days);
    return { date, plan: createPlan({ amount: 10, each: 3 }, date, start) };
  };
  const subjects = [{ dates: [item(9), item(0), { date: addDays(start, 3), plan: null }] }, { dates: [item(2)] }];
  assert.deepEqual(todayTasks(subjects, start).map((task) => task.item.date), ["2026-12-20", "2026-12-27"]);
});

const reopen = (plan, kind = "memorize") => cleanSubjects([{
  id: "a", name: "Biology", color: "navy", kind, difficulty: "easy",
  dates: [{ id: "b", type: "exam", date: "2027-01-13", plan }],
}])[0].dates[0].plan;

test("a saved plan survives a reload, and a damaged one is dropped", () => {
  const plan = { amount: 250, each: 3, goal: 12, learned: 24, day: { date: "2026-12-18", start: 12 }, lastDone: "2026-12-18" };
  assert.deepEqual(reopen(plan), plan);
  assert.equal(reopen({ amount: "lots" }), null);
  assert.equal(reopen({ ...plan, learned: -4 }), null);
  assert.equal(reopen(plan, "dancing"), null);
});

test("progress saved in minutes by the last version is converted", () => {
  const plan = reopen({ amount: 250, each: 3, perDay: 40, done: 120, lastDone: null });
  assert.equal(plan.learned, 40);
  assert.ok(plan.goal > 0);
});
