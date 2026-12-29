// Decides which page to show from the end of the address.
//   #subjects        -> { page: "subjects" }
//   #subject-a1      -> { page: "subject", subjectId: "a1" }
//   #plan-a1-b2      -> { page: "plan", subjectId: "a1", dateId: "b2" }
// Because each page has its own address, the Back button and bookmarks work.

const PAGES = ["subjects", "subject", "about", "date", "setup", "plan", "progress", "today", "methods", "look", "hours"];
const NEEDS_SUBJECT = ["subject", "about", "date", "setup", "plan", "progress"];
const NEEDS_DATE = ["setup", "plan", "progress"];

export function readAddress(hash) {
  const [page, subjectId, dateId] = hash.replace(/^#/, "").split("-");
  if (!PAGES.includes(page)) return { page: "home" };
  if (NEEDS_SUBJECT.includes(page) && !subjectId) return { page: "subjects" };
  if (NEEDS_DATE.includes(page) && !dateId) return { page: "subject", subjectId };
  return { page, subjectId, dateId };
}
