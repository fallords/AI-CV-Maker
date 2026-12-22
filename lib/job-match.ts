/**
 * "Compare with a job ad": picks the keywords out of a pasted job ad and looks for them in
 * the CV. Everything here is plain, deterministic string work. It runs in the browser, uses
 * no AI and makes no network requests.
 *
 * Extraction (extractKeywords):
 * - URLs and email addresses are removed, then the ad is split into word tokens. A token may
 *   hold "+", "#", "." and "-" inside it, so "c++", "c#", "node.js" and "full-stack" survive;
 *   ".net" and two-letter pairs such as "ci/cd", "ui/ux" or "a/b" are special cases.
 * - Two tokens are "adjacent" when only spaces separate them. Any punctuation (comma, full
 *   stop, bracket, slash, bullet, new line) breaks a phrase.
 * - Single words are kept when they have a letter, are at least 3 characters long (or are a
 *   known short tech term such as "ai", "ux", "c#") and are not English or Indonesian
 *   stopwords or generic job-ad words ("experience", "team", "pengalaman", "kandidat"…).
 * - Two- and three-word phrases are kept when they are known terms ("power bi", "machine
 *   learning", "analisis data"…) or part of a skill name on the CV. Two-word phrases of
 *   content words are also kept when they appear at least twice in the ad.
 * - A kept phrase "uses up" the occurrences of its words, so "power bi" doesn't also list
 *   "power" unless the ad uses it on its own elsewhere.
 * - Keywords are ranked by how often they occur (then phrases before single words, then
 *   order of first appearance) and capped at MAX_KEYWORDS.
 *
 * Matching (matchJobAd): case-insensitive on a light stem of each word ("dashboards" and
 * "dashboard", "analyses" and "analyse", "managed" and "manage" match), against the text of
 * every section that is shown on the CV (visibleSectionsInOrder), so hidden sections don't
 * count. Hyphens and slashes count as spaces when matching, so "full-stack" matches
 * "full stack".
 */

import type { CVData } from "./cv-schema";
import { SECTION_LISTS, findCustomSection, isBuiltinSection, visibleSectionsInOrder } from "./cv-sections";

/** Most keywords listed for one ad. */
export const MAX_KEYWORDS = 25;

export interface JobKeyword {
  /** As shown: the ad's own spelling when it uses capitals mid-sentence ("SQL", "Power BI"), else lower case. */
  term: string;
  /** Normalised, stemmed form used for matching and de-duplication ("power bi", "dashboard"). */
  key: string;
  /** Times it occurs in the ad (after phrases have used up their words). */
  count: number;
}

export interface JobMatchResult {
  /** Every keyword taken from the ad, in rank order. */
  keywords: JobKeyword[];
  matched: JobKeyword[];
  missing: JobKeyword[];
  /** matched / keywords, 0 when the ad gave no keywords. */
  ratio: number;
}

/* ------------------------------------------------------------------ word lists */

const STOPWORDS_EN = `a about above across after again against all almost along already also although always am among an
and another any anyone anything are around as at be became because become becomes been before being below between both
but by can cannot could did do does doing done down during each either else etc even ever every few for from further
get gets getting give given go goes going got had has have having he her here hers herself him himself his how however
i if in into is it its itself just least less let like likely made make makes making many may me might more most much
must my myself near need needed needs neither never no nor not now of off often on once one only onto or other others
our ours ourselves out over own per please quite rather really same see seen several shall she should since so some
someone something such than that the their theirs them themselves then there these they this those though through
throughout thus to together too toward towards under until up upon us use used uses using very via want wants was way
we well were what whatever when where whether which while who whom whose why will with within without would yet you
your yours yourself yourselves able across e.g i.e`;

const STOPWORDS_ID = `ada adalah adanya agar akan aku anda antara apa apabila atas atau bagai bagaimana bagi bahkan bahwa
banyak baru beberapa begitu belum berbagai berikut bersama beserta bila bisa boleh bukan cara dalam dan dapat dari
daripada demikian dengan di dia dimana disini dll dsb dst harus hal hanya hingga ia ingin ini itu jadi jika juga kalau
kami kamu kan karena kata ke kebanyakan kecuali kemudian kepada ketika kita lagi lain lainnya lalu lebih maka masih
melalui memang mereka misalnya mulai nanti oleh pada para per perlu pula saat saja salah sama sambil sangat satu saya
sebagai sebagainya sebelum sedang sehingga sekali sekitar selain selama seluruh semua sementara seperti serta sesuatu
setelah setiap sudah supaya tak tanpa tapi telah tentang terhadap termasuk tersebut tetapi tidak untuk yaitu yakni yang`;

/** Words every job ad uses that say nothing about the role itself. */
const GENERIC_JOB_WORDS = `ability abilities apply applicant applicants application applications background benefit benefits
bonus candidate candidates career careers company companies competitive culture date day days deadline description
desired detail details duties duty eager environment equal excellent exciting experience experienced experiences
familiar familiarity field full good great happy help hire hiring ideal ideally include includes including individual
job jobs join key knowledge level location looking minimum month months motivated new offer offers opportunity
opportunities passionate person plus position positions preferred preferably proactive proficiency proficient
qualification qualifications related relevant require required requirement requirements requires responsibilities
responsibility responsible role roles salary seeking self-motivated skill skilled skills solid strong successful
team teams time understanding week weeks willing work worked working works year years yrs com www http https
fast-paced dynamic ensure ensuring various type nice write build create provide perform assist handle resume cover
letter send submit interested
run runs running present presents presenting insight insights senior junior mid-level entry-level deliver delivers
delivering delivered drive drives driving support supports supporting supported manage manages managing managed
collaborate collaborating closely cross-functional day-to-day hands-on ongoing regular regularly
bekerja berpengalaman bersedia calon diutamakan gaji hari jawab kandidat kemampuan kerja kesempatan kriteria kualifikasi
lamar lamaran lowongan mampu memiliki menguasai minimal pelamar pengalaman perusahaan persyaratan posisi pria wanita
syarat tahun tanggung tim tugas usia maksimal baik sesuai mencari dicari dibutuhkan diharapkan bidang membuat membantu
melakukan menjadi memberikan mengikuti terbuka segera menarik kirim kirimkan berminat
menjalankan menyajikan mendukung mengelola melaksanakan memastikan menangani mendorong menghasilkan menggunakan
bekerjasama berkoordinasi wawasan junior senior`;

const toSet = (...lists: string[]) => new Set(lists.join(" ").split(/\s+/).filter(Boolean));

const STOPWORDS = toSet(STOPWORDS_EN, STOPWORDS_ID, GENERIC_JOB_WORDS);

/** Short terms that are kept although they have fewer than 3 characters. */
const SHORT_TERMS = new Set([
  "ai",
  "ml",
  "ui",
  "ux",
  "qa",
  "bi",
  "hr",
  "ci",
  "cd",
  "c#",
  "c++",
  "3d",
  "2d",
  "ui/ux",
  "ci/cd",
]);

/** Multi-word terms kept even when they occur once. Written in match form (see matchKey). */
const KNOWN_PHRASES_RAW = [
  "a/b testing",
  "amazon web services",
  "adobe illustrator",
  "adobe photoshop",
  "adobe premiere",
  "after effects",
  "business analysis",
  "business intelligence",
  "computer vision",
  "content marketing",
  "customer service",
  "customer success",
  "data analysis",
  "data analytics",
  "data engineering",
  "data entry",
  "data science",
  "data visualisation",
  "data visualization",
  "data warehouse",
  "deep learning",
  "digital marketing",
  "email marketing",
  "financial analysis",
  "financial modelling",
  "financial modeling",
  "google ads",
  "google analytics",
  "google cloud",
  "google sheets",
  "graphic design",
  "machine learning",
  "microsoft excel",
  "microsoft office",
  "microsoft azure",
  "ms excel",
  "ms office",
  "natural language processing",
  "power bi",
  "problem solving",
  "product management",
  "project management",
  "public speaking",
  "quality assurance",
  "react native",
  "rest api",
  "social media",
  "spring boot",
  "sql server",
  "stakeholder management",
  "supply chain",
  "time management",
  "unit testing",
  "user experience",
  "user interface",
  "user research",
  "version control",
  "visual studio",
  "web development",
  // Indonesian
  "analisis data",
  "layanan pelanggan",
  "manajemen proyek",
  "media sosial",
  "pemasaran digital",
];

/* ------------------------------------------------------------------ tokens */

interface Token {
  /** The token as written in the text. */
  raw: string;
  /** Lower case. */
  lower: string;
  /** Only spaces separate it from the previous token (so they can form a phrase). */
  joined: boolean;
  /** First word of a sentence or line, where a capital letter says nothing. */
  sentenceStart: boolean;
}

const TOKEN_RE =
  /(?<![\p{L}\p{N}])\.net(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])[\p{L}\p{N}]{1,2}\/[\p{L}\p{N}]{1,2}(?![\p{L}\p{N}/])|[\p{L}\p{N}][\p{L}\p{N}+#.'’-]*/giu;
// No part may contain "@" or space, and an address starts only after a space, "@" or the start of the
// text, so long runs ("a@a@a@…", "aaaa…") are matched in linear time instead of polynomial.
const URL_EMAIL_RE = /\bhttps?:\/\/\S+|\bwww\.\S+|(?<![^\s@])[^\s@]+@[^\s@]+\.[^\s@]+/gi;

/** Removes trailing sentence punctuation and possessives from a token. */
function trimToken(raw: string): string {
  let t = raw.replace(/['’]s$/i, "").replace(/['’]+$/, "");
  t = t.replace(/[.\-]+$/, "");
  return t;
}

export function tokenize(text: string): Token[] {
  const clean = text.normalize("NFKC").replace(URL_EMAIL_RE, " | ");
  const tokens: Token[] = [];
  let last = 0;
  for (const m of clean.matchAll(TOKEN_RE)) {
    const start = m.index ?? 0;
    const raw = trimToken(m[0]);
    // What the trim removed ("SQL." → "SQL") counts as a separator before the next token.
    const between = clean.slice(last, start);
    last = start + raw.length;
    if (!raw) continue;
    const first = tokens.length === 0;
    tokens.push({
      raw,
      lower: raw.toLowerCase(),
      joined: !first && /^[ \t]*$/.test(between),
      sentenceStart: first || /[.!?:•*\-–—]\s*$/.test(between) || between.includes("\n"),
    });
  }
  return tokens;
}

/* ------------------------------------------------------------------ stems and keys */

/** A light English stem: drops plurals and -ing/-ed/-e so close forms meet. Non-alphabetic words are left alone. */
export function stem(word: string): string {
  let w = word.toLowerCase();
  if (!/^\p{L}+$/u.test(w) || w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) w = `${w.slice(0, -3)}y`;
  else if (w.endsWith("sses")) w = w.slice(0, -2);
  // "analysis" and "status" keep their s; short plurals such as "apis" and "kpis" lose it.
  else if (w.endsWith("s") && !/(ss|us)$/.test(w) && !(w.endsWith("is") && w.length > 4)) w = w.slice(0, -1);
  if (w.endsWith("ing") && w.length - 3 >= 4) w = w.slice(0, -3);
  else if (w.endsWith("ed") && w.length - 2 >= 4) w = w.slice(0, -2);
  if (w.endsWith("e") && w.length > 4) w = w.slice(0, -1);
  if (/([b-df-hj-np-tv-z])\1$/.test(w) && w.length > 4) w = w.slice(0, -1);
  return w;
}

/** Match form of a token or phrase: lower case, hyphens and slashes as spaces, each word stemmed. */
export function matchKey(text: string): string {
  return text
    .toLowerCase()
    .split(/[\s\-/–]+/)
    .filter(Boolean)
    .map(stem)
    .join(" ");
}

const KNOWN_PHRASES = new Set(KNOWN_PHRASES_RAW.map(matchKey));

function hasLetter(s: string): boolean {
  return /\p{L}/u.test(s);
}

function isContentWord(lower: string): boolean {
  if (!hasLetter(lower)) return false;
  if (STOPWORDS.has(lower)) return false;
  if (SHORT_TERMS.has(lower)) return true;
  if (lower.length < 3) return false;
  // Contractions ("we’re", "don’t") are filler.
  if (/['’]/.test(lower)) return false;
  // Every part of a hyphenated word is filler ("well-to-do" style) → skip.
  const parts = lower.split(/[-/]/).filter(Boolean);
  if (parts.length > 1 && parts.every((p) => STOPWORDS.has(p) || p.length < 3)) return false;
  return true;
}

/* ------------------------------------------------------------------ extraction */

interface Candidate {
  key: string;
  words: number;
  count: number;
  first: number;
  /** Display forms: mid-sentence first, then any. */
  midSentence?: string;
  anyForm: string;
  /** Every occurrence starts with a capital letter. */
  allCapital: boolean;
}

function displayTerm(c: Candidate): string {
  if (c.midSentence !== undefined) return c.midSentence;
  // Only sentence-initial occurrences: a capital first letter alone says nothing.
  if (/\p{Lu}/u.test(c.anyForm.slice(1))) return c.anyForm;
  // …but a word capitalised every time it occurs, more than once, is a name ("Kubernetes. Kubernetes.").
  if (c.allCapital && c.count >= 2) return c.anyForm;
  return c.anyForm.toLowerCase();
}

/**
 * The ad's keywords, ranked, at most MAX_KEYWORDS. `skillNames` are the CV's skills: a
 * phrase from the ad that appears in one of them is kept even if it occurs once.
 */
export function extractKeywords(adText: string, skillNames: readonly string[] = []): JobKeyword[] {
  const tokens = tokenize(adText);
  if (tokens.length === 0) return [];

  // Phrases inside the CV's skill names, in match form ("power bi" from "Power BI").
  const skillPhrases = new Set<string>();
  for (const name of skillNames) {
    const words = tokenize(name).map((t) => t.lower);
    for (let n = 2; n <= 3; n++) {
      for (let i = 0; i + n <= words.length; i++) skillPhrases.add(matchKey(words.slice(i, i + n).join(" ")));
    }
  }

  const candidates = new Map<string, Candidate>();
  const note = (key: string, words: number, form: string, midSentence: boolean, index: number, by = 1) => {
    let c = candidates.get(key);
    if (!c) {
      c = { key, words, count: 0, first: index, anyForm: form, allCapital: true };
      candidates.set(key, c);
    }
    c.count += by;
    if (!/^\p{Lu}/u.test(form)) c.allCapital = false;
    if (midSentence && c.midSentence === undefined) c.midSentence = form;
  };

  // Phrases first (longest first), so their words can be used up.
  const phraseHits = new Map<string, { start: number; len: number }[]>();
  for (let n = 3; n >= 2; n--) {
    for (let i = 0; i + n <= tokens.length; i++) {
      const span = tokens.slice(i, i + n);
      if (span.slice(1).some((t) => !t.joined)) continue;
      const key = matchKey(span.map((t) => t.lower).join(" "));
      const forced = KNOWN_PHRASES.has(key) || skillPhrases.has(key);
      const plain = n === 2 && span.every((t) => isContentWord(t.lower));
      if (!forced && !plain) continue;
      const hits = phraseHits.get(key) ?? [];
      hits.push({ start: i, len: n });
      phraseHits.set(key, hits);
    }
  }
  const used = new Array<boolean>(tokens.length).fill(false);
  const keptPhrases = [...phraseHits.entries()]
    .filter(([key, hits]) => KNOWN_PHRASES.has(key) || skillPhrases.has(key) || hits.length >= 2)
    .sort((a, b) => b[1][0].len - a[1][0].len || a[1][0].start - b[1][0].start);
  for (const [key, hits] of keptPhrases) {
    for (const { start, len } of hits) {
      const span = tokens.slice(start, start + len);
      if (span.some((_, j) => used[start + j])) continue;
      span.forEach((_, j) => (used[start + j] = true));
      // A capital inside the phrase ("Power BI") is meaningful even at the start of a sentence.
      const meaningfulCase = !span[0].sentenceStart || span.slice(1).some((t) => /\p{Lu}/u.test(t.raw));
      note(key, key.split(" ").length, span.map((t) => t.raw).join(" "), meaningfulCase, start);
    }
  }

  tokens.forEach((t, i) => {
    if (used[i] || !isContentWord(t.lower)) return;
    const key = matchKey(t.lower);
    if (!key) return;
    note(key, key.split(" ").length, t.raw, !t.sentenceStart, i);
  });

  return [...candidates.values()]
    .sort((a, b) => b.count - a.count || b.words - a.words || a.first - b.first)
    .slice(0, MAX_KEYWORDS)
    .map((c) => ({ term: displayTerm(c), key: c.key, count: c.count }));
}

/* ------------------------------------------------------------------ CV text */

/** The CV's skill names, from visible skill sections only. */
function visibleSkillNames(cv: CVData): string[] {
  if (!visibleSectionsInOrder(cv).includes("skills")) return [];
  return [...cv.technicalSkills, ...cv.softSkills].map((s) => s.name);
}

/**
 * The text the rendered CV shows, one field per line: the professional title and place, then
 * every visible section in order. Hidden sections are left out.
 */
export function cvText(cv: CVData): string {
  const parts: string[] = [cv.personal.title, cv.personal.city, cv.personal.country];
  for (const key of visibleSectionsInOrder(cv)) {
    if (key === "summary") {
      parts.push(cv.summary);
      continue;
    }
    if (isBuiltinSection(key)) {
      for (const list of SECTION_LISTS[key]) {
        for (const item of cv[list]) {
          for (const [field, value] of Object.entries(item)) {
            // Ids and levels aren't text on the CV; contact details aren't keywords.
            if (field === "id" || field === "level" || field === "url" || field === "email" || field === "phone")
              continue;
            if (field === "credential" || /date$/i.test(field)) continue;
            if (typeof value === "string") parts.push(value);
          }
        }
      }
      continue;
    }
    const section = findCustomSection(cv, key);
    if (!section) continue;
    parts.push(section.title);
    for (const item of section.items) parts.push(item.title, item.subtitle, item.description);
  }
  return parts.filter((p) => p.trim()).join("\n");
}

/** Every run of adjacent words in the text, in match form, as " a b c " strings joined by "|". */
function searchableText(text: string): string {
  const phrases: string[] = [];
  let current: string[] = [];
  for (const t of tokenize(text)) {
    if (!t.joined && current.length) {
      phrases.push(current.join(" "));
      current = [];
    }
    const key = matchKey(t.lower);
    if (key) current.push(key);
  }
  if (current.length) phrases.push(current.join(" "));
  return phrases.map((p) => ` ${p} `).join("|");
}

/* ------------------------------------------------------------------ match */

export function matchJobAd(cv: CVData, adText: string): JobMatchResult {
  const keywords = extractKeywords(adText, visibleSkillNames(cv));
  if (keywords.length === 0) return { keywords, matched: [], missing: [], ratio: 0 };
  const haystack = searchableText(cvText(cv));
  const matched: JobKeyword[] = [];
  const missing: JobKeyword[] = [];
  for (const k of keywords) (haystack.includes(` ${k.key} `) ? matched : missing).push(k);
  return { keywords, matched, missing, ratio: matched.length / keywords.length };
}
