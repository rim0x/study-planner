import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEXT, translate, pickLanguage, formatDays, formatMinutes, formatPercent } from "../js/i18n.js";
import { COLORS } from "../js/subjects.js";
import { THEMES } from "../js/pages/look.js";
import { METHODS } from "../js/pages/methods.js";

test("every language has exactly the same keys and placeholders", () => {
  const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
  for (const lang of ["fr", "ar"]) {
    assert.deepEqual(Object.keys(TEXT[lang]).sort(), Object.keys(TEXT.en).sort());
    for (const key of Object.keys(TEXT.en)) {
      assert.deepEqual(placeholders(TEXT[lang][key]), placeholders(TEXT.en[key]), `${lang}.${key}`);
    }
  }
});

test("every study method has a name, a reason and at least three steps", () => {
  for (const lang of Object.keys(TEXT)) {
    for (const method of METHODS) {
      for (const part of ["method", "for", "why"]) assert.ok(TEXT[lang][`${part}_${method}`], `${lang} ${part}_${method}`);
      assert.ok(TEXT[lang][`steps_${method}`].split("\n").length >= 3, `${lang} steps_${method}`);
    }
  }
});

test("words are filled in, and a name cannot break the sentence", () => {
  assert.equal(translate("fr", "deleted", { name: "Biologie" }), "Supprimé\u00a0: Biologie");
  assert.equal(translate("en", "deleted", { name: "$& {name}" }), "“$& {name}” deleted");
});

test("the saved language wins, then the browser's, then English", () => {
  assert.equal(pickLanguage("ar", ["fr-CA"]), "ar");
  assert.equal(pickLanguage(undefined, ["de-DE", "fr-CA"]), "fr");
  assert.equal(pickLanguage("xx", ["de-DE"]), "en");
});

test("days and percentages follow each language", () => {
  assert.equal(formatDays("en", 1), "tomorrow");
  assert.equal(formatDays("fr", 3), "dans 3 jours");
  assert.match(formatDays("ar", 3), /3/); // 0-9 digits, as used in Morocco
  assert.equal(formatPercent("en", 40), "40%");
  assert.equal(formatMinutes("en", 40), "40 minutes");
  assert.equal(formatMinutes("en", 60), "1 hour");
  assert.equal(formatMinutes("en", 85), "1 hour 25 minutes");
});

// Contrast ratio from the WCAG accessibility rules. 4.5 is the minimum for normal text.
function contrast(a, b) {
  const light = (hex) => {
    const [r, g, blue] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const css = readFileSync(new URL("../css/themes.css", import.meta.url), "utf8");

test("text is readable in every theme", () => {
  for (const theme of THEMES) {
    const block = css.match(new RegExp(`\\[data-theme="${theme}"\\] \\{([^}]+)\\}`))[1];
    const c = Object.fromEntries([...block.matchAll(/--(\w+): (#\w{6})/g)].map((m) => [m[1], m[2]]));
    for (const [text, back] of [["ink", "back"], ["ink", "paper"], ["muted", "back"], ["muted", "paper"], ["ink", "glow"], ["ink", "desk"]]) {
      assert.ok(contrast(c[text], c[back]) >= 4.5, `${theme}: ${text} on ${back}`);
    }
    assert.ok(contrast("#ffffff", c.button) >= 4.5, `${theme}: button`);
  }
});

test("white text is readable on every book", () => {
  for (const color of COLORS) {
    const hex = css.match(new RegExp(`--${color}: (#\\w{6})`))[1];
    assert.ok(contrast("#ffffff", hex) >= 4.5, color);
  }
});
