import { test } from "node:test";
import assert from "node:assert/strict";
import {
  COLORS, checkDate, checkName, createDate, createSubject, daysUntil, isRealDate, nextDate,
} from "../js/subjects.js";
import { cleanSubjects } from "../js/storage.js";
import { readAddress } from "../js/router.js";

const exam = { type: "exam", date: "2026-12-20", weight: "40" };

test("a subject needs a name that is not just spaces", () => {
  assert.equal(checkName("Biology"), null);
  assert.equal(checkName("   "), "errorName");
  assert.equal(checkName(undefined), "errorName");
});

test("each new subject gets a colour that is not used yet", () => {
  const subjects = [];
  for (const name of COLORS) subjects.push(createSubject(name, subjects));
  assert.equal(new Set(subjects.map((subject) => subject.color)).size, COLORS.length);
  assert.ok(COLORS.includes(createSubject("One more", subjects).color));
});

test("a date needs a type and a real day, and the percentage is optional", () => {
  assert.equal(checkDate(exam), null);
  assert.equal(checkDate({ ...exam, weight: "" }), null);
  assert.equal(checkDate({ ...exam, weight: "0" }), null);
  assert.equal(checkDate({ ...exam, type: "party" }), "errorType");
  assert.equal(checkDate({ ...exam, date: "" }), "errorDate");
  for (const weight of ["-1", "101", "abc"]) {
    assert.equal(checkDate({ ...exam, weight }), "errorWeight");
  }
  assert.equal(createDate({ ...exam, weight: "" }).weight, null);
  assert.equal(createDate({ ...exam, weight: "0" }).weight, 0);
});

test("impossible dates are refused, leap days are allowed", () => {
  assert.equal(isRealDate("2026-02-30"), false);
  assert.equal(isRealDate("2026-02-29"), false);
  assert.equal(isRealDate("2028-02-29"), true);
});

test("days are counted by calendar day, even late at night", () => {
  const lateEvening = new Date(2026, 11, 17, 23, 59);
  assert.equal(daysUntil("2026-12-17", lateEvening), 0);
  assert.equal(daysUntil("2026-12-18", lateEvening), 1);
  assert.equal(daysUntil("2026-12-16", lateEvening), -1);
  assert.equal(daysUntil("2027-01-01", lateEvening), 15);
});

test("the clock change in March does not shift the count", () => {
  assert.equal(daysUntil("2027-03-15", new Date(2027, 2, 13, 12)), 2);
});

test("the next date is the closest one that has not passed", () => {
  const dates = ["2026-12-30", "2026-12-01", "2026-12-17"].map((date) => ({ date }));
  assert.equal(nextDate({ dates }, new Date(2026, 11, 17)).date, "2026-12-17");
  assert.equal(nextDate({ dates }, new Date(2026, 11, 18)).date, "2026-12-30");
  assert.equal(nextDate({ dates }, new Date(2027, 0, 1)), undefined);
});

test("damaged saved data is dropped and the rest is kept", () => {
  const good = { ...createSubject("Biology"), dates: [createDate(exam), { type: 5 }, null] };
  const result = cleanSubjects([good, null, { name: 3 }, "text"]);
  assert.equal(result.length, 1);
  assert.equal(result[0].dates.length, 1);
  assert.deepEqual(cleanSubjects("nonsense"), []);
});

test("subjects saved by the first version of the site still open", () => {
  const old = {
    id: "a1", name: "Biology", kind: "memorize", difficulty: "hard", color: "moss",
    deadlines: [{ id: "b2", title: "Final exam", date: "2026-12-20", weight: 40 }],
  };
  assert.deepEqual(cleanSubjects([old]), [{
    id: "a1", name: "Biology", kind: "memorize", difficulty: "hard", color: "moss",
    dates: [{ id: "b2", type: "other", note: "Final exam", date: "2026-12-20", weight: 40, plan: null }],
  }]);
});

test("the address decides the page, and a strange address opens the home page", () => {
  assert.equal(readAddress("").page, "home");
  assert.equal(readAddress("#home").page, "home");
  assert.equal(readAddress("#nothing").page, "home");
  assert.equal(readAddress("#subjects").page, "subjects");
  assert.equal(readAddress("#subject").page, "subjects");
  assert.deepEqual(readAddress("#plan-a1"), { page: "subject", subjectId: "a1" });
  assert.deepEqual(readAddress("#date-a1-b2"), { page: "date", subjectId: "a1", dateId: "b2" });
});
