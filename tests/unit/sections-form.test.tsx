import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useReducer, type Dispatch } from "react";
import { describe, expect, it } from "vitest";

// These tests drive the whole form (dozens of fields) with userEvent, which is slow in jsdom.
const SLOW = { timeout: 30_000 };
import { CVForm, type CVFormHandle } from "@/components/cv-form/CVForm";
import { cvReducer, type CVAction } from "@/lib/cv-reducer";
import { MAX_CUSTOM_SECTIONS, createEmptyCV, type CVData, type Language } from "@/lib/cv-schema";
import { allSectionsInOrder, customSectionKey, sectionDomId } from "@/lib/cv-sections";
import { I18nProvider } from "@/lib/i18n";
import { richSampleCV } from "@/lib/sample-cv";

/** Renders CVForm with the real reducer and exposes the latest CV state, dispatch and form handle. */
function renderForm(initial: CVData = createEmptyCV(), lang: Language = "en") {
  const state: { cv: CVData; dispatch: Dispatch<CVAction> } = { cv: initial, dispatch: () => {} };
  const handle = createRef<CVFormHandle>();
  function Harness() {
    const [cv, dispatch] = useReducer(cvReducer, initial);
    state.cv = cv;
    state.dispatch = dispatch;
    return <CVForm ref={handle} cv={cv} dispatch={dispatch} />;
  }
  const utils = render(
    <I18nProvider initialLang={lang}>
      <Harness />
    </I18nProvider>,
  );
  return { ...utils, state, handle };
}

const section = (id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`No section #${id}`);
  return el;
};
const sectionIds = (container: HTMLElement) => Array.from(container.querySelectorAll("section")).map((s) => s.id);
/** The header button that opens and closes a section's panel. */
const toggle = (id: string) => {
  const el = document.getElementById(`${id}-toggle`);
  if (!el) throw new Error(`No toggle for #${id}`);
  return el;
};
const openIds = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("section"))
    .filter((s) => toggle(s.id).getAttribute("aria-expanded") === "true")
    .map((s) => s.id);
/** Opens a section's panel with its header button (if it isn't open yet). */
async function openPanel(user: ReturnType<typeof userEvent.setup>, id: string) {
  if (toggle(id).getAttribute("aria-expanded") !== "true") await user.click(toggle(id));
  expect(toggle(id)).toHaveAttribute("aria-expanded", "true");
  return section(id);
}
const addGroup = (name = "Add a section") => screen.getByRole("group", { name });
/** Adds an optional section with the "Add a section" control. */
async function addSection(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(within(addGroup()).getByRole("button", { name }));
}

describe("CVForm section order", SLOW, () => {
  it.each(["ats-minimal", "modern-professional", "graduate"] as const)(
    "renders personal first, then every section in the %s order, each a labelled panel",
    (template) => {
      const cv = richSampleCV(template);
      const { container } = renderForm(cv);
      const expected = ["personal", ...allSectionsInOrder(cv).map(sectionDomId)];
      expect(sectionIds(container)).toEqual(expected);
      expect(expected).toContain("custom-courses");
      // The old row of section links is gone.
      expect(screen.queryByRole("navigation")).toBeNull();
      for (const id of expected) {
        // Every section is labelled by its own title, and its header button controls its body.
        expect(section(id)).toHaveAttribute("aria-labelledby", `${id}-title`);
        expect(toggle(id).tagName).toBe("BUTTON");
        expect(toggle(id)).toHaveAttribute("aria-controls", `${id}-panel`);
        expect(document.getElementById(`${id}-panel`)).not.toBeNull();
      }
    },
  );

  it("follows a stored order and updates when sections are moved", () => {
    const cv = richSampleCV();
    cv.meta.sectionOrder = ["interests", customSectionKey("courses"), "summary"];
    const { container, state } = renderForm(cv);
    expect(sectionIds(container).slice(0, 4)).toEqual(["personal", "interests", "custom-courses", "summary"]);

    act(() => state.dispatch({ type: "moveSection", key: "summary", direction: -1 }));
    expect(sectionIds(container).slice(0, 4)).toEqual(["personal", "interests", "summary", "custom-courses"]);
  });

  it("marks hidden sections in the header and the panel, and keeps their content editable", async () => {
    const user = userEvent.setup();
    const cv = richSampleCV();
    cv.meta.hiddenSections = ["awards", customSectionKey("courses")];
    renderForm(cv);
    expect(toggle("awards")).toHaveAccessibleName(/^Awards\W+filled\W+hidden from CV$/);
    expect(toggle("custom-courses")).toHaveAccessibleName(/^Courses\W+filled\W+hidden from CV$/);
    expect(toggle("languages")).toHaveAccessibleName(/^Languages\W+filled$/);
    for (const id of ["awards", "custom-courses"]) {
      const panel = await openPanel(user, id);
      expect(within(panel).getByTestId("section-hidden-note")).toHaveTextContent(
        "Hidden from your CV. What you enter here is kept. To show the section again, use the Design tab.",
      );
    }
    expect(within(section("experience")).queryByTestId("section-hidden-note")).toBeNull();
    await openPanel(user, "awards");
    expect(within(section("awards")).getByLabelText("Award")).toHaveValue("Best Internal Dashboard");
  });
});

describe("accordion", SLOW, () => {
  it("opens one panel at a time with its header button; closed panels keep their fields hidden", async () => {
    const user = userEvent.setup();
    const { container } = renderForm(richSampleCV());
    expect(openIds(container)).toEqual(["personal"]);
    expect(document.getElementById("experience-panel")).toHaveAttribute("hidden");
    expect(screen.queryByRole("button", { name: "Add work experience" })).toBeNull();

    await user.click(toggle("experience"));
    expect(openIds(container)).toEqual(["experience"]);
    expect(document.getElementById("personal-panel")).toHaveAttribute("hidden");
    expect(document.getElementById("experience-panel")).not.toHaveAttribute("hidden");
    expect(screen.getByRole("button", { name: "Add work experience" })).toBeVisible();

    // The keyboard works too, and the open panel closes again.
    toggle("skills").focus();
    await user.keyboard("{Enter}");
    expect(openIds(container)).toEqual(["skills"]);
    await user.keyboard(" ");
    expect(openIds(container)).toEqual([]);
  });

  it("opens on the personal details for an empty CV", () => {
    const { container } = renderForm();
    expect(openIds(container)).toEqual(["personal"]);
  });

  it("opens on the first core section that still needs filling in", () => {
    const cv = richSampleCV();
    cv.summary = "";
    cv.education = [];
    const { container, unmount } = renderForm(cv);
    expect(openIds(container)).toEqual(["summary"]);
    unmount();

    // In the template's own order: the graduate template puts education before experience.
    const grad = richSampleCV("graduate");
    grad.education = [];
    grad.experience = [];
    const second = renderForm(grad);
    expect(openIds(second.container)).toEqual(["education"]);
  });

  it("opens on the personal details when every core section is filled", () => {
    const { container } = renderForm(richSampleCV());
    expect(openIds(container)).toEqual(["personal"]);
  });

  it("ticks sections that have content", async () => {
    const user = userEvent.setup();
    const cv = createEmptyCV();
    renderForm(cv);
    expect(toggle("personal")).toHaveAccessibleName("Personal information");
    expect(within(section("personal")).queryByTestId("section-filled")).toBeNull();
    await user.type(within(section("personal")).getByLabelText("Full name"), "Alex Example");
    // A name alone isn't enough: a way to get in touch is needed too.
    expect(within(section("personal")).queryByTestId("section-filled")).toBeNull();
    await user.type(within(section("personal")).getByLabelText("Email"), "alex@example.com");
    expect(toggle("personal")).toHaveAccessibleName(/^Personal information\W+filled$/);
    expect(within(section("personal")).getByTestId("section-filled")).toBeInTheDocument();
  });
});

describe("progress", SLOW, () => {
  it("counts the filled core sections in plain text", async () => {
    const user = userEvent.setup();
    renderForm();
    const progress = screen.getByTestId("form-progress");
    expect(progress).toHaveTextContent("0 of 5 sections filled");
    await user.type(within(section("personal")).getByLabelText("Full name"), "Alex Example");
    await user.type(within(section("personal")).getByLabelText("Phone number"), "+62 812 0000 0000");
    expect(progress).toHaveTextContent("1 of 5 sections filled");
    const summary = await openPanel(user, "summary");
    await user.type(within(summary).getByLabelText(/summary/i), "Analyst with five years in logistics.");
    expect(progress).toHaveTextContent("2 of 5 sections filled");
  });

  it("leaves optional sections out of the count", () => {
    const cv = createEmptyCV();
    cv.languages = [{ id: "l1", name: "English", level: "" }];
    renderForm(cv);
    expect(screen.getByTestId("form-progress")).toHaveTextContent("0 of 5 sections filled");
    expect(renderForm(richSampleCV()).getAllByTestId("form-progress")[1]).toHaveTextContent("5 of 5 sections filled");
  });

  it("speaks Indonesian", () => {
    renderForm(richSampleCV(), "id");
    expect(screen.getByTestId("form-progress")).toHaveTextContent("5 dari 5 bagian sudah diisi");
  });
});

describe("core and optional sections", SLOW, () => {
  it("lists only the core sections for a new CV and offers the rest under “Add a section”", () => {
    const { container } = renderForm();
    expect(sectionIds(container)).toEqual(["personal", "summary", "experience", "education", "skills"]);
    expect(
      within(addGroup())
        .getAllByRole("button")
        .map((b) => b.textContent?.trim()),
    ).toEqual([
      "Projects",
      "Certifications",
      "Organisations & volunteering",
      "Awards",
      "Languages",
      "References",
      "Interests",
      "Custom section",
    ]);
  });

  it("lists an optional section once it holds an entry, even an empty one", () => {
    const cv = createEmptyCV();
    cv.awards = [{ id: "a1", title: "", issuer: "", date: "", description: "" }];
    const { container } = renderForm(cv);
    expect(sectionIds(container)).toContain("awards");
    expect(within(addGroup()).queryByRole("button", { name: "Awards" })).toBeNull();
  });

  it("adds a section with an empty entry, opens it and focuses the entry; it stays when emptied", async () => {
    const user = userEvent.setup();
    const { container, state } = renderForm();
    await addSection(user, "Projects");
    expect(state.cv.projects).toHaveLength(1);
    expect(sectionIds(container)).toContain("projects");
    // In the template's order (ATS Minimal: projects after education).
    expect(sectionIds(container).indexOf("projects")).toBe(sectionIds(container).indexOf("education") + 1);
    expect(openIds(container)).toEqual(["projects"]);
    const projects = section("projects");
    expect(within(projects).getByLabelText("Project name")).toHaveFocus();
    expect(within(addGroup()).queryByRole("button", { name: "Projects" })).toBeNull();

    await user.click(within(projects).getByRole("button", { name: "Remove: Untitled" }));
    expect(state.cv.projects).toEqual([]);
    expect(sectionIds(container)).toContain("projects");
    expect(within(projects).getByRole("button", { name: "Add project" })).toHaveFocus();
  });

  it("lists a section that gains an entry from elsewhere", () => {
    const { container, state } = renderForm();
    act(() => state.dispatch({ type: "addItem", section: "interests", id: "i1" }));
    expect(sectionIds(container)).toContain("interests");
  });
});

describe("opening a section from another view", SLOW, () => {
  it("opens built-in, optional and custom sections by their element id", () => {
    const { container, handle } = renderForm(richSampleCV());
    act(() => void handle.current!.openSection("custom-courses"));
    expect(openIds(container)).toEqual(["custom-courses"]);
    act(() => void handle.current!.openSection("experience"));
    expect(openIds(container)).toEqual(["experience"]);
    act(() => void handle.current!.openSection("personal"));
    expect(openIds(container)).toEqual(["personal"]);
    expect(handle.current!.openSection("nope")).toBe(false);
  });

  it("lists an optional section that isn't shown yet", () => {
    const { container, handle } = renderForm();
    expect(sectionIds(container)).not.toContain("languages");
    let result = false;
    act(() => {
      result = handle.current!.openSection("languages");
    });
    expect(result).toBe(true);
    expect(openIds(container)).toEqual(["languages"]);
    expect(within(section("languages")).getByRole("button", { name: "Add language" })).toBeVisible();
  });
});

describe("single-column fields", SLOW, () => {
  it("stacks the personal details and entry fields; only date pairs sit side by side", async () => {
    const user = userEvent.setup();
    renderForm(richSampleCV());
    expect(section("personal").querySelector('[class*="sm:grid-cols-2"]')).toBeNull();
    const experience = await openPanel(user, "experience");
    const pairs = Array.from(experience.querySelectorAll<HTMLElement>('[class*="sm:grid-cols-2"]'));
    expect(pairs.length).toBe(richSampleCV().experience.length);
    for (const pair of pairs) {
      expect(Array.from(pair.children).map((el) => el.querySelector("legend")?.textContent)).toEqual([
        "Start date",
        "End date",
      ]);
    }
  });
});

describe("new section editors", SLOW, () => {
  it("edits languages with a name and a proficiency level", async () => {
    const user = userEvent.setup();
    const { state } = renderForm();
    await addSection(user, "Languages");
    const languages = section("languages");
    expect(within(languages).getByRole("heading", { level: 2, name: "Languages" })).toBeInTheDocument();
    const name = within(languages).getByLabelText("Language");
    expect(name).toHaveFocus();
    await user.type(name, "English");
    await user.selectOptions(within(languages).getByLabelText("Proficiency (optional)"), "Fluent");

    expect(state.cv.languages).toEqual([expect.objectContaining({ name: "English", level: "fluent" })]);
    expect(within(languages).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "No label",
      "Basic",
      "Conversational",
      "Professional",
      "Fluent",
      "Native",
    ]);
  });

  it("edits organizations, including the still-active toggle and date checks", async () => {
    const user = userEvent.setup();
    const { state } = renderForm();
    await addSection(user, "Organisations & volunteering");
    const orgs = section("organizations");
    await user.type(within(orgs).getByLabelText("Role"), "Treasurer");
    await user.type(within(orgs).getByLabelText("Organisation"), "Student Union");
    expect(within(orgs).getByRole("heading", { level: 3 })).toHaveTextContent("Treasurer, Student Union");

    await user.selectOptions(within(orgs).getByLabelText("Start date: Year"), "2022");
    await user.selectOptions(within(orgs).getByLabelText("End date: Year"), "2020");
    expect(within(orgs).getByRole("alert")).toHaveTextContent("The end date is before the start date.");

    await user.click(within(orgs).getByLabelText("I’m still active here"));
    expect(state.cv.organizations[0]).toMatchObject({
      role: "Treasurer",
      organization: "Student Union",
      startDate: "2022",
      endDate: "",
      current: true,
    });
    expect(within(orgs).getByLabelText("End date: Year")).toBeDisabled();
    expect(within(orgs).queryByRole("alert")).toBeNull();
  });

  it("edits awards", async () => {
    const user = userEvent.setup();
    const { state } = renderForm();
    await addSection(user, "Awards");
    const awards = section("awards");
    await user.type(within(awards).getByLabelText("Award"), "Best Final Project");
    await user.type(within(awards).getByLabelText("Awarded by"), "Example University");
    await user.selectOptions(within(awards).getByLabelText("Date: Month"), "06");
    await user.selectOptions(within(awards).getByLabelText("Date: Year"), "2024");
    await user.type(within(awards).getByLabelText("Description"), "Top score in the cohort.");
    expect(state.cv.awards[0]).toMatchObject({
      title: "Best Final Project",
      issuer: "Example University",
      date: "2024-06",
      description: "Top score in the cohort.",
    });
  });

  it("edits references and checks the email address", async () => {
    const user = userEvent.setup();
    const { state } = renderForm();
    await addSection(user, "References");
    const refs = section("references");
    expect(within(refs).getByText(/Ask people before you list them/)).toBeInTheDocument();
    await user.type(within(refs).getByLabelText("Name"), "Sam Placeholder");
    await user.type(within(refs).getByLabelText("Position"), "Head of Operations");
    await user.type(within(refs).getByLabelText("Organisation"), "Example Co.");
    await user.type(within(refs).getByLabelText("Relationship"), "Line manager");
    await user.type(within(refs).getByLabelText("Phone number"), "+62 812 0000 0000");
    const email = within(refs).getByLabelText("Email");
    expect(email).toHaveAttribute("autocomplete", "off");
    await user.type(email, "sam@");
    expect(email).toHaveAttribute("aria-invalid", "true");
    await user.type(email, "example.com");
    expect(email).not.toHaveAttribute("aria-invalid");
    expect(state.cv.references[0]).toMatchObject({
      name: "Sam Placeholder",
      position: "Head of Operations",
      organization: "Example Co.",
      email: "sam@example.com",
      phone: "+62 812 0000 0000",
      relationship: "Line manager",
    });
  });

  it("edits interests as a compact list with reorder and remove", async () => {
    const user = userEvent.setup();
    const { state } = renderForm();
    await addSection(user, "Interests");
    const interests = section("interests");
    const add = within(interests).getByRole("button", { name: "Add interest" });
    await user.type(within(interests).getAllByLabelText("Interest")[0], "Chess");
    await user.click(add);
    const second = within(interests).getAllByLabelText("Interest")[1];
    expect(second).toHaveFocus();
    await user.type(second, "Hiking");
    expect(within(interests).queryByRole("heading", { level: 3 })).toBeNull();

    await user.click(within(interests).getByRole("button", { name: "Move up: Hiking" }));
    expect(state.cv.interests.map((i) => i.name)).toEqual(["Hiking", "Chess"]);

    // Filled entries ask first; focus then moves to the neighbouring entry.
    await user.click(within(interests).getByRole("button", { name: "Remove: Hiking" }));
    await user.click(within(screen.getByRole("dialog", { name: "Remove this entry?" })).getByRole("button", { name: "Remove" }));
    expect(state.cv.interests.map((i) => i.name)).toEqual(["Chess"]);
    expect(within(interests).getByLabelText("Interest")).toHaveFocus();

    // Empty entries go straight away; with none left, focus returns to the add button.
    await user.clear(within(interests).getByLabelText("Interest"));
    await user.click(within(interests).getByRole("button", { name: "Remove: Untitled" }));
    expect(state.cv.interests).toEqual([]);
    expect(within(interests).getByRole("button", { name: "Add interest" })).toHaveFocus();
  });
});

describe("custom sections", SLOW, () => {
  async function addCustomSection(user: ReturnType<typeof userEvent.setup>, title: string) {
    await addSection(user, "Custom section");
    const dialog = screen.getByRole("dialog", { name: "Add a custom section" });
    if (title) await user.type(within(dialog).getByLabelText("Section title"), title);
    await user.click(within(dialog).getByRole("button", { name: "Add section" }));
  }

  it("asks for a title, then adds the section with a first entry, opens it and focuses it", async () => {
    const user = userEvent.setup();
    const { container, state } = renderForm();

    await addCustomSection(user, "");
    const dialog = screen.getByRole("dialog", { name: "Add a custom section" });
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Enter a title for the section.");
    expect(state.cv.customSections).toEqual([]);

    await user.type(within(dialog).getByLabelText("Section title"), "  Courses ");
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog")).toBeNull();

    expect(state.cv.customSections).toHaveLength(1);
    const created = state.cv.customSections[0];
    expect(created.title).toBe("Courses");
    expect(created.items).toHaveLength(1);

    const domId = `custom-${created.id}`;
    expect(sectionIds(container).at(-1)).toBe(domId);
    expect(openIds(container)).toEqual([domId]);
    const card = section(domId);
    expect(within(card).getByRole("heading", { level: 2, name: "Courses" })).toBeInTheDocument();
    expect(within(card).getByLabelText("Title")).toHaveFocus();

    // The dialog starts empty the next time.
    await addSection(user, "Custom section");
    expect(within(screen.getByRole("dialog", { name: "Add a custom section" })).getByLabelText("Section title")).toHaveValue(
      "",
    );
  });

  it("hints when the title repeats an existing section", async () => {
    const user = userEvent.setup();
    renderForm(richSampleCV());
    await addSection(user, "Custom section");
    const dialog = screen.getByRole("dialog", { name: "Add a custom section" });
    const input = within(dialog).getByLabelText("Section title");
    await user.type(input, "languages");
    expect(within(dialog).getByText("You already have a section called “languages”.")).toBeInTheDocument();
    await user.clear(input);
    await user.type(input, "Courses");
    expect(within(dialog).getByText("You already have a section called “Courses”.")).toBeInTheDocument();
    await user.clear(input);
    await user.type(input, "Publications");
    expect(within(dialog).queryByText(/You already have a section/)).toBeNull();

    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("edits, reorders and removes entries of a custom section", async () => {
    const user = userEvent.setup();
    const { state } = renderForm(richSampleCV());
    const card = await openPanel(user, "custom-courses");
    // Entry headings read "<n>. <title>, <subtitle>"; the number is for screen readers only.
    const headings = within(card).getAllByRole("heading", { level: 3 });
    expect(headings).toHaveLength(2);
    expect(headings[0]).toHaveAccessibleName(/^1\.\s?Introduction to Machine Learning, Sample Online Academy$/);
    expect(headings[1]).toHaveAccessibleName(/^2\.\s?Data Visualisation Basics, Example Learning Platform$/);

    await user.click(within(card).getByRole("button", { name: "Add entry" }));
    const titles = within(card).getAllByLabelText("Title");
    expect(titles[2]).toHaveFocus();
    await user.type(titles[2], "SQL for Analysts");
    await user.type(within(card).getAllByLabelText("Subtitle")[2], "Example Academy");
    await user.selectOptions(within(card).getAllByLabelText("Start date: Year")[2], "2024");
    await user.selectOptions(within(card).getAllByLabelText("End date: Year")[2], "2023");
    expect(within(card).getByRole("alert")).toHaveTextContent("The end date is before the start date.");
    await user.type(within(card).getAllByLabelText("Description")[2], "- Window functions");

    await user.click(within(card).getByRole("button", { name: "Move up: SQL for Analysts, Example Academy" }));
    const items = () => state.cv.customSections[0].items.map((i) => i.title);
    expect(items()).toEqual(["Introduction to Machine Learning", "SQL for Analysts", "Data Visualisation Basics"]);
    expect(state.cv.customSections[0].items[1]).toMatchObject({
      subtitle: "Example Academy",
      startDate: "2024",
      endDate: "2023",
      description: "- Window functions",
    });

    await user.click(within(card).getByRole("button", { name: "Remove: Data Visualisation Basics, Example Learning Platform" }));
    await user.click(within(screen.getByRole("dialog", { name: "Remove this entry?" })).getByRole("button", { name: "Remove" }));
    expect(items()).toEqual(["Introduction to Machine Learning", "SQL for Analysts"]);
  });

  it("renames a custom section and flags an empty title", async () => {
    const user = userEvent.setup();
    const { state } = renderForm(richSampleCV());
    const card = await openPanel(user, "custom-courses");
    const title = within(card).getByLabelText("Section title");
    await user.clear(title);
    expect(toggle("custom-courses")).toHaveAccessibleName(/^Untitled section\W+filled$/);
    expect(document.getElementById("custom-courses-title")).toHaveTextContent("Untitled section");
    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(within(card).getByRole("alert")).toHaveTextContent("Enter a title");

    await user.type(title, "Training");
    expect(state.cv.customSections[0].title).toBe("Training");
    expect(section("custom-courses")).toHaveAccessibleName("Training");
    expect(toggle("custom-courses")).toHaveAccessibleName(/^Training\W+filled$/);
    expect(title).not.toHaveAttribute("aria-invalid");
  });

  it("deletes a custom section only after confirmation, from its header", async () => {
    const user = userEvent.setup();
    const cv = richSampleCV();
    cv.meta.sectionOrder = allSectionsInOrder(cv);
    cv.meta.hiddenSections = [customSectionKey("courses")];
    const { state } = renderForm(cv);

    // The delete control works while the panel is closed.
    expect(toggle("custom-courses")).toHaveAttribute("aria-expanded", "false");
    const del = within(section("custom-courses")).getByRole("button", { name: "Delete section: Courses" });
    await user.click(del);
    let dialog = screen.getByRole("dialog", { name: "Delete this section?" });
    expect(dialog).toHaveTextContent("The “Courses” section and everything in it will be removed from your CV.");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(state.cv.customSections).toHaveLength(1);

    await user.click(del);
    dialog = screen.getByRole("dialog", { name: "Delete this section?" });
    await user.click(within(dialog).getByRole("button", { name: "Delete section" }));
    expect(state.cv.customSections).toEqual([]);
    expect(state.cv.meta.sectionOrder).not.toContain(customSectionKey("courses"));
    expect(state.cv.meta.hiddenSections).toEqual([]);
    expect(document.getElementById("custom-courses")).toBeNull();
    expect(within(addGroup()).getByRole("button", { name: "Custom section" })).toHaveFocus();
  });

  it("stops offering new sections at the limit", () => {
    const cv = createEmptyCV();
    cv.customSections = Array.from({ length: MAX_CUSTOM_SECTIONS }, (_, i) => ({
      id: `s${i}`,
      title: `Section ${i + 1}`,
      items: [],
    }));
    const { container } = renderForm(cv);
    // Custom sections are always listed, even without entries.
    expect(sectionIds(container)).toContain("custom-s0");
    expect(within(addGroup()).getByRole("button", { name: "Custom section" })).toBeDisabled();
    expect(screen.getByText(`You’ve added ${MAX_CUSTOM_SECTIONS} custom sections, which is the maximum.`)).toBeInTheDocument();
  });
});

describe("Indonesian UI", SLOW, () => {
  it("labels the new sections and controls in Indonesian", async () => {
    const user = userEvent.setup();
    const cv = richSampleCV();
    cv.meta.hiddenSections = ["interests"];
    renderForm(cv, "id");
    for (const [id, name] of [
      ["languages", "Bahasa"],
      ["organizations", "Pengalaman organisasi"],
      ["awards", "Penghargaan"],
      ["references", "Referensi"],
      ["custom-courses", "Courses"],
    ]) {
      expect(toggle(id)).toHaveAccessibleName(new RegExp(`^${name}\\W+sudah diisi$`));
    }
    expect(toggle("interests")).toHaveAccessibleName(/^Minat\W+sudah diisi\W+disembunyikan dari CV$/);
    await openPanel(user, "interests");
    expect(within(section("interests")).getByTestId("section-hidden-note")).toHaveTextContent("Disembunyikan dari CV.");
    await openPanel(user, "languages");
    expect(within(section("languages")).getAllByLabelText("Tingkat kemahiran (opsional)")[0]).toHaveDisplayValue(
      "Penutur asli",
    );
    await openPanel(user, "organizations");
    expect(within(section("organizations")).getByLabelText("Saya masih aktif di sini")).toBeChecked();

    await user.click(within(section("custom-courses")).getByRole("button", { name: "Hapus bagian: Courses" }));
    expect(screen.getByRole("dialog", { name: "Hapus bagian ini?" })).toHaveTextContent(
      "Bagian “Courses” beserta seluruh isinya akan dihapus dari CV Anda.",
    );
    await user.click(screen.getByRole("button", { name: "Batal" }));

    await user.click(within(addGroup("Tambah bagian")).getByRole("button", { name: "Bagian sendiri" }));
    expect(screen.getByRole("dialog", { name: "Tambah bagian sendiri" })).toBeInTheDocument();
  });
});
