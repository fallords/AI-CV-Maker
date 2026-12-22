import { describe, expect, it } from "vitest";
import { createEmptyCV, type CVData } from "@/lib/cv-schema";
import { customSectionKey } from "@/lib/cv-sections";
import { MAX_KEYWORDS, cvText, extractKeywords, matchJobAd, matchKey, stem, tokenize } from "@/lib/job-match";
import { sampleCV } from "@/lib/sample-cv";

const terms = (ad: string, skills: string[] = []) => extractKeywords(ad, skills).map((k) => k.term);

const AD = `Data Analyst (Jakarta)
We are looking for a Data Analyst to join our team. You will build dashboards in Power BI and write SQL queries.
Requirements:
- 2+ years of experience with SQL and Python.
- Experience with Tableau, C++ or Node.js is a plus.
- Full-stack knowledge is nice. Apply at jobs@acme.example or https://acme.example/jobs
- Familiar with machine learning and A/B testing.`;

function cvWith(patch: (cv: CVData) => void): CVData {
  const cv = createEmptyCV();
  patch(cv);
  return cv;
}

describe("tokenize", () => {
  it("keeps tech tokens whole and strips sentence punctuation", () => {
    const words = tokenize("Use C++, C#, Node.js, .NET and SQL. Also CI/CD!").map((t) => t.lower);
    expect(words).toEqual(["use", "c++", "c#", "node.js", ".net", "and", "sql", "also", "ci/cd"]);
  });

  it("joins only words separated by spaces", () => {
    const tokens = tokenize("power bi, sql. data analysis");
    expect(tokens.map((t) => t.joined)).toEqual([false, true, false, false, true]);
    expect(tokens.map((t) => t.sentenceStart)).toEqual([true, false, false, true, false]);
  });
});

describe("stem and matchKey", () => {
  it("brings plurals and simple verb forms together", () => {
    expect(stem("dashboards")).toBe(stem("dashboard"));
    expect(stem("queries")).toBe(stem("query"));
    expect(stem("processes")).toBe(stem("process"));
    expect(stem("managed")).toBe(stem("manage"));
    expect(stem("planning")).toBe(stem("plan"));
    expect(stem("analysis")).toBe("analysis");
    expect(stem("APIs")).toBe(stem("API"));
    expect(stem("sql")).toBe("sql");
    expect(stem("node.js")).toBe("node.js");
  });

  it("treats hyphens and slashes as spaces", () => {
    expect(matchKey("Full-stack")).toBe(matchKey("full stack"));
    expect(matchKey("UI/UX")).toBe("ui ux");
  });
});

describe("extractKeywords", () => {
  it("drops stopwords, generic job-ad words, numbers, emails and URLs", () => {
    const list = terms(AD);
    for (const word of [
      "we",
      "are",
      "looking",
      "team",
      "experience",
      "years",
      "requirements",
      "plus",
      "2+",
      "jobs",
      "acme",
    ]) {
      expect(
        list.map((t) => t.toLowerCase()),
        word,
      ).not.toContain(word);
    }
    expect(list.some((t) => t.includes("@") || t.includes("http"))).toBe(false);
  });

  it("drops Indonesian stopwords and generic words", () => {
    const list = terms(
      "Kami mencari kandidat dengan pengalaman minimal 2 tahun di bidang analisis data. Menguasai Excel dan SQL. Mampu membuat laporan.",
    );
    expect(list).toEqual(["analisis data", "Excel", "SQL", "laporan"]);
  });

  it("keeps tech terms and known phrases, with the ad's own capitals", () => {
    const list = terms(AD);
    for (const term of ["SQL", "Power BI", "Python", "Tableau", "C++", "Node.js", "machine learning", "A/B testing"]) {
      expect(list, term).toContain(term);
    }
    // A capital only at the start of a sentence isn't kept.
    expect(list).toContain("full-stack");
    expect(terms("Dashboards are key. We like dashboards.")).toEqual(["dashboards"]);
  });

  it("ranks by frequency, with ties in order of appearance (phrases first)", () => {
    const list = extractKeywords("Kotlin and Swift. Kotlin, Swift, Kotlin, Flutter.");
    expect(list.map((k) => [k.term, k.count])).toEqual([
      ["Kotlin", 3],
      ["Swift", 2],
      ["Flutter", 1],
    ]);
  });

  it("merges plural and singular forms into one keyword", () => {
    const list = extractKeywords("Build dashboards. Maintain a dashboard.");
    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({ key: stem("dashboard"), count: 2 });
  });

  it("keeps a two-word phrase that occurs twice, and lets it use up its words", () => {
    const list = extractKeywords("Cloud security matters. We value cloud security and security audits.");
    const byTerm = Object.fromEntries(list.map((k) => [k.term, k.count]));
    expect(byTerm["cloud security"]).toBe(2);
    expect(byTerm.security).toBe(1);
    expect(byTerm.cloud).toBeUndefined();
  });

  it("keeps a two-word phrase seen once only when it's known or one of the CV's skills", () => {
    expect(terms("Knowledge of brand strategy")).toEqual(["brand", "strategy"]);
    expect(terms("Knowledge of brand strategy", ["Brand strategy"])).toEqual(["brand strategy"]);
    expect(terms("Knowledge of power bi")).toEqual(["power bi"]);
  });

  it("is capped", () => {
    const words = Array.from({ length: 60 }, (_, i) => `word${String.fromCharCode(97 + (i % 26))}${i}`);
    expect(extractKeywords(words.join(", "))).toHaveLength(MAX_KEYWORDS);
  });

  it("is deterministic", () => {
    expect(extractKeywords(AD)).toEqual(extractKeywords(AD));
  });

  it("keeps a name's capital when every occurrence is capitalised, even at sentence starts", () => {
    expect(terms("Senior Engineer. Kubernetes. Kubernetes. Terraform; Terraform.")).toEqual([
      "Kubernetes",
      "Terraform",
      "Engineer",
    ]);
    // Once, at the start of a sentence, a capital still says nothing.
    expect(terms("Kubernetes. We use terraform.")).toEqual(["kubernetes", "terraform"]);
  });

  it("drops generic verbs and adjectives, in English and Indonesian, but keeps the skills", () => {
    expect(
      terms("Senior analyst to run reports, present insights, deliver results, support and manage stakeholders using Excel."),
    ).toEqual(["analyst", "reports", "results", "stakeholders", "Excel"]);
    expect(
      terms("Analis junior untuk menjalankan laporan, menyajikan wawasan, mendukung tim dan mengelola anggaran dengan Excel."),
    ).toEqual(["analis", "laporan", "anggaran", "Excel"]);
  });

  it("returns nothing for empty or filler-only text", () => {
    expect(extractKeywords("")).toEqual([]);
    expect(extractKeywords("We are looking for you!")).toEqual([]);
  });
});

describe("cvText", () => {
  it("leaves out hidden sections and non-text fields", () => {
    const cv = sampleCV();
    expect(cvText(cv)).toContain("Power BI");
    cv.meta.hiddenSections = ["skills"];
    expect(cvText(cv)).not.toContain("Power BI");
    expect(cvText(cv)).not.toContain(cv.personal.email);
  });

  it("includes custom sections", () => {
    const cv = cvWith((c) => {
      c.customSections = [
        {
          id: "c1",
          title: "Publications",
          items: [{ id: "i1", title: "Kubernetes guide", subtitle: "", startDate: "", endDate: "", description: "" }],
        },
      ];
    });
    expect(cvText(cv)).toContain("Kubernetes guide");
    cv.meta.hiddenSections = [customSectionKey("c1")];
    expect(cvText(cv)).not.toContain("Kubernetes");
  });
});

describe("matchJobAd", () => {
  it("splits the ad's keywords into matched and missing, with a ratio", () => {
    const cv = cvWith((c) => {
      c.personal.title = "Data Analyst";
      c.summary = "Analyst who builds dashboards in Power BI.";
      c.technicalSkills = [
        { id: "s1", name: "SQL", level: "" },
        { id: "s2", name: "Python (pandas)", level: "" },
      ];
    });
    const result = matchJobAd(cv, "Skills: SQL, Python, Power BI, Tableau, dashboard design.");
    expect(result.matched.map((k) => k.term)).toEqual(["Power BI", "SQL", "Python", "dashboard"]);
    expect(result.missing.map((k) => k.term)).toEqual(["Tableau", "design"]);
    expect(result.ratio).toBeCloseTo(4 / 6);
  });

  it("matches case-insensitively, across plural forms and hyphens", () => {
    const cv = cvWith((c) => {
      c.summary = "full stack developer building REST APIs and dashboards";
    });
    const result = matchJobAd(cv, "Full-stack engineer. Experience with REST API and a Dashboard.");
    expect(result.matched.map((k) => k.term)).toEqual(expect.arrayContaining(["full-stack", "REST API", "Dashboard"]));
    expect(result.missing.map((k) => k.term)).toEqual(["engineer"]);
  });

  it("matches a phrase only when its words are next to each other on the CV", () => {
    const cv = cvWith((c) => {
      c.summary = "Machine operator. Learning new tools.";
    });
    expect(matchJobAd(cv, "machine learning").missing.map((k) => k.term)).toEqual(["machine learning"]);
  });

  it("doesn't count hidden sections", () => {
    const cv = cvWith((c) => {
      c.technicalSkills = [{ id: "s1", name: "Tableau", level: "" }];
    });
    expect(matchJobAd(cv, "Tableau").ratio).toBe(1);
    cv.meta.hiddenSections = ["skills"];
    expect(matchJobAd(cv, "Tableau").ratio).toBe(0);
  });

  it("strips email addresses and stays fast on long runs of @ (no catastrophic backtracking)", () => {
    expect(tokenize("Apply: jobs@acme.example today").map((t) => t.lower)).toEqual(["apply", "today"]);
    const run = "a@".repeat(10000);
    const cv = cvWith((c) => {
      c.summary = run;
    });
    for (const text of [run, "a".repeat(20000), `${"a".repeat(10000)}@${"b".repeat(9999)}`]) {
      const start = performance.now();
      tokenize(text);
      matchJobAd(cv, text);
      expect(performance.now() - start).toBeLessThan(100);
    }
  });

  it("gives a zero ratio when the ad has no keywords", () => {
    expect(matchJobAd(sampleCV(), "   ")).toEqual({ keywords: [], matched: [], missing: [], ratio: 0 });
  });
});
