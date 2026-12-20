import { describe, expect, it } from "vitest";
import { MAX_LINE_CHARS, startsWithActionVerb } from "@/lib/cv-checks";
import { LANGUAGES } from "@/lib/cv-schema";
import {
  PHRASES,
  PHRASE_GROUPS,
  findBlanks,
  firstBlankRange,
  hasBlank,
  insertPhrase,
  phrasesFor,
} from "@/lib/phrases";

const all = LANGUAGES.flatMap((lang) =>
  PHRASE_GROUPS.flatMap((group) => PHRASES[lang][group].map((phrase) => ({ lang, group, phrase }))),
);

describe("phrase library", () => {
  it("has 8 to 12 starters per field, the same number in English and Indonesian", () => {
    for (const group of PHRASE_GROUPS) {
      const en = PHRASES.en[group].length;
      expect(en, group).toBeGreaterThanOrEqual(8);
      expect(en, group).toBeLessThanOrEqual(12);
      expect(PHRASES.id[group].length, group).toBe(en);
    }
  });

  it("gives every starter at least one [blank] and no figures of its own", () => {
    for (const { lang, group, phrase } of all) {
      const where = `${lang}/${group}: ${phrase}`;
      expect(findBlanks(phrase).length, where).toBeGreaterThan(0);
      // Every bracket pair is a blank; nothing is half-open.
      expect(phrase.match(/\[/g)?.length, where).toBe(findBlanks(phrase).length);
      expect(phrase.match(/\]/g)?.length, where).toBe(findBlanks(phrase).length);
      // Numbers only ever come from the person: no digits outside the blanks.
      expect(phrase.replace(/\[[^\]]*\]/g, ""), where).not.toMatch(/\d/);
    }
  });

  it("has no duplicates within a field", () => {
    for (const lang of LANGUAGES) {
      for (const group of PHRASE_GROUPS) expect(new Set(PHRASES[lang][group]).size).toBe(PHRASES[lang][group].length);
    }
  });

  it("starts work, project and organisation starters with an action verb, and keeps them short", () => {
    for (const { lang, group, phrase } of all) {
      const where = `${lang}/${group}: ${phrase}`;
      expect(phrase.length, where).toBeLessThanOrEqual(MAX_LINE_CHARS);
      if (group !== "summary") expect(startsWithActionVerb(phrase), where).toBe(true);
    }
  });

  it("writes summary starters as sentences and description starters as points", () => {
    for (const { group, phrase } of all) {
      if (group === "summary") expect(phrase).toMatch(/\.$/);
      else expect(phrase).not.toMatch(/[.;]$/);
      expect(phrase).not.toMatch(/—|!/);
    }
  });

  it("uses British spelling in English", () => {
    const text = Object.values(PHRASES.en).flat().join(" ");
    expect(text).not.toMatch(/\b(organiz|analyz|optimiz|program\b|color|center)/i);
  });

  it("picks the starters by the CV's language", () => {
    expect(phrasesFor("experience", "en")).toBe(PHRASES.en.experience);
    expect(phrasesFor("summary", "id")).toBe(PHRASES.id.summary);
  });
});

describe("blanks", () => {
  it("finds the next [blank] from a position, brackets included", () => {
    const text = "Reduced [process] time by [number]%";
    expect(firstBlankRange(text)).toEqual({ start: 8, end: 17 });
    expect(text.slice(8, 17)).toBe("[process]");
    expect(firstBlankRange(text, 9)).toEqual({ start: 26, end: 34 });
    expect(firstBlankRange(text, 34)).toBeNull();
    expect(firstBlankRange("No blanks here")).toBeNull();
  });

  it("doesn't count reference numbers, links or multi-line brackets as blanks", () => {
    expect(hasBlank("Cited in report [1]")).toBe(false);
    expect(hasBlank("See [the site](https://example.com)")).toBe(false);
    expect(hasBlank("[open\nclose]")).toBe(false);
    expect(hasBlank("[]")).toBe(false);
    expect(hasBlank("Led [number] people")).toBe(true);
    expect(hasBlank("Mengelola [anggaran]")).toBe(true);
  });
});

describe("insertPhrase", () => {
  it("adds a description starter as a new bullet line", () => {
    expect(insertPhrase("", "Led [x]", "experience")).toEqual({ text: "- Led [x]", from: 2 });
    expect(insertPhrase("- Ran payroll", "Led [x]", "projects")).toEqual({
      text: "- Ran payroll\n- Led [x]",
      from: 16,
    });
    // Trailing blank lines and spaces don't pile up.
    expect(insertPhrase("- Ran payroll\n\n  ", "Led [x]", "organizations").text).toBe("- Ran payroll\n- Led [x]");
  });

  it("adds a summary starter as the next sentence", () => {
    expect(insertPhrase("", "Holds [x].", "summary")).toEqual({ text: "Holds [x].", from: 0 });
    expect(insertPhrase("Analyst for six years. ", "Holds [x].", "summary")).toEqual({
      text: "Analyst for six years. Holds [x].",
      from: 23,
    });
  });

  it("puts the starter's first blank right after `from`", () => {
    const { text, from } = insertPhrase("- Ran [old] payroll", PHRASES.en.experience[0], "experience");
    const range = firstBlankRange(text, from)!;
    expect(text.slice(range.start, range.end)).toBe("[process]");
  });
});
