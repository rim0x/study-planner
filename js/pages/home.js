// The welcome page: the name, one button, and a picture.

import { el } from "../dom.js";
import { todayTasks } from "../plan.js";

// The picture is drawn in code (SVG), so it stays sharp and has no file to load.
// Each book: left edge, width, height, colour name.
const BOOKS = [
  [530, 44, 178, "navy"], [577, 34, 146, "rose"], [614, 54, 200, "teal"], [671, 38, 160, "ochre"],
];
const PILE = [[300, 170, 34, "plum"], [316, 146, 28, "moss"], [308, 128, 36, "brick"]];

export function picture() {
  const bands = (x, y, w, h) => `
    <rect x="${x}" y="${y + 14}" width="${w}" height="3" fill="#fff" opacity=".5"/>
    <rect x="${x}" y="${y + h - 17}" width="${w}" height="3" fill="#fff" opacity=".5"/>`;
  const books = BOOKS.map(([x, w, h, color], i) => `
    <g class="drop" style="animation-delay:${i * 90}ms">
      <rect x="${x}" y="${290 - h}" width="${w}" height="${h}" rx="4" fill="var(--${color})"/>${bands(x, 290 - h, w, h)}
    </g>`).join("");

  let top = 290;
  const pile = PILE.map(([x, w, h, color]) => {
    top -= h;
    return `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="4" fill="var(--${color})"/>
      <rect x="${x + 14}" y="${top}" width="3" height="${h}" fill="#fff" opacity=".5"/>
      <rect x="${x + w - 17}" y="${top}" width="3" height="${h}" fill="#fff" opacity=".5"/>`;
  }).join("");

  const leaf = (angle, length) => `<path transform="rotate(${angle} 1030 232)"
    d="M1030 232c-17-${length * 0.4}-13-${length * 0.8} 0-${length}c13 ${length * 0.2} 17 ${length * 0.6} 0 ${length}z"/>`;

  const art = el("div", { className: "picture", "aria-hidden": "true" });
  art.innerHTML = `<svg viewBox="0 0 1400 330" preserveAspectRatio="xMidYMax slice">
    <circle cx="700" cy="215" r="190" fill="var(--glow)"/>
    <g>${pile}</g>
    <g class="apple"><path d="M384 192c-7-9-29-7-29 13 0 18 14 27 22 27 4 0 5-2 7-2s3 2 7 2c8 0 22-9 22-27 0-20-22-22-29-13z"
      transform="translate(0 -40)" fill="var(--rose)"/><path d="M384 152c0-8 4-13 9-16" fill="none" stroke="var(--moss)" stroke-width="4" stroke-linecap="round"/></g>
    ${books}
    <g class="drop" style="animation-delay:380ms"><g transform="rotate(-9 733 290)">
      <rect x="733" y="126" width="38" height="164" rx="4" fill="var(--plum)"/>${bands(733, 126, 38, 164)}</g></g>
    <g fill="none" stroke="var(--line)" stroke-width="4" stroke-linecap="round">
      <path d="M822 222c-8-10 8-16 0-28"/><path d="M842 222c-8-10 8-16 0-28"/></g>
    <path d="M858 248h8a13 13 0 0 1 0 26h-8" fill="none" stroke="var(--brick)" stroke-width="7"/>
    <path d="M804 236h56v42a12 12 0 0 1-12 12h-32a12 12 0 0 1-12-12z" fill="var(--brick)"/>
    <g fill="var(--moss)">${leaf(-52, 80)}${leaf(52, 80)}${leaf(-26, 112)}${leaf(26, 112)}${leaf(0, 130)}</g>
    <path d="M990 228h80l-9 54a10 10 0 0 1-10 8h-42a10 10 0 0 1-10-8z" fill="var(--ochre)"/>
    <rect x="0" y="290" width="1400" height="40" fill="var(--desk)"/>
  </svg>`;
  return art;
}

export function homePage({ t, state }) {
  const hasPlan = todayTasks(state.subjects, new Date(), state.week).length > 0;
  return {
    title: null,
    content: el("div", { className: "home" },
      el("div", { className: "welcome" },
        el("h1", { tabIndex: -1, textContent: t("siteName") }),
        el("a", { className: "button big", href: "#subjects", textContent: t("start") }),
        hasPlan ? el("a", { className: "second", href: "#today", textContent: t("seeToday") }) : null),
      picture()),
  };
}
