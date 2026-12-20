import { render, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useReducer } from "react";
import { describe, expect, it } from "vitest";
import { CVForm } from "@/components/cv-form/CVForm";
import { cvReducer } from "@/lib/cv-reducer";
import type { CVData, Language } from "@/lib/cv-schema";
import { I18nProvider } from "@/lib/i18n";
import { PHRASES } from "@/lib/phrases";
import { sampleCV } from "@/lib/sample-cv";

const SLOW = { timeout: 30_000 };

function renderForm(initial: CVData, lang: Language = "en") {
  const state = { cv: initial };
  function Harness() {
    const [cv, dispatch] = useReducer(cvReducer, initial);
    state.cv = cv;
    return <CVForm cv={cv} dispatch={dispatch} />;
  }
  render(
    <I18nProvider initialLang={lang}>
      <Harness />
    </I18nProvider>,
  );
  return state;
}

async function openPanel(user: ReturnType<typeof userEvent.setup>, id: string) {
  const toggle = document.getElementById(`${id}-toggle`)!;
  if (toggle.getAttribute("aria-expanded") !== "true") await user.click(toggle);
  return document.getElementById(id)!;
}

const selected = (el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd);

describe("Add an example line", SLOW, () => {
  it("adds a starter as a new bullet line and selects its first blank", async () => {
    const user = userEvent.setup();
    const cv = sampleCV();
    const before = cv.experience[0].description;
    const state = renderForm(cv);
    const section = await openPanel(user, "experience");
    const entry = within(section.querySelector<HTMLElement>(`[data-item-id="${cv.experience[0].id}"]`)!);

    const trigger = entry.getByRole("button", { name: "Add an example line" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const panel = entry.getByRole("group", { name: "Example lines for work experience" });
    const items = within(panel).getAllByRole("button");
    expect(items.map((b) => b.textContent)).toEqual([...PHRASES.en.experience]);
    expect(within(panel).getByText("Replace each [blank] with your own details.")).toBeInTheDocument();

    await user.click(items[0]);
    expect(entry.queryByRole("group", { name: "Example lines for work experience" })).toBeNull();
    const phrase = PHRASES.en.experience[0];
    expect(state.cv.experience[0].description).toBe(`${before}\n- ${phrase}`);
    const textarea = entry.getByRole("textbox", { name: /Responsibilities and achievements/ }) as HTMLTextAreaElement;
    expect(textarea).toHaveFocus();
    expect(selected(textarea)).toBe("[process]");
    expect(textarea.selectionStart).toBe(before.length + 3 + phrase.indexOf("[process]"));

    // Typing replaces the blank.
    await user.keyboard("invoice approval");
    expect(state.cv.experience[0].description).toBe(
      `${before}\n- ${phrase.replace("[process]", "invoice approval")}`,
    );
  });

  it("works from the keyboard", async () => {
    const user = userEvent.setup();
    const cv = sampleCV();
    cv.projects[0].description = "";
    const state = renderForm(cv);
    const section = await openPanel(user, "projects");
    const trigger = within(section).getAllByRole("button", { name: "Add an example line" })[0];
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    const panel = within(section).getByRole("group", { name: "Example lines for projects" });
    const items = within(panel).getAllByRole("button");
    expect(items[0]).toHaveFocus();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(state.cv.projects[0].description).toBe(`- ${PHRASES.en.projects[1]}`);
    const textarea = within(section).getAllByRole("textbox", { name: /Description/ })[0] as HTMLTextAreaElement;
    expect(textarea).toHaveFocus();
    expect(selected(textarea)).toBe("[feature]");

    // Escape closes the list and returns to the trigger without changing anything.
    trigger.focus();
    await user.keyboard("{ArrowDown}{Escape}");
    expect(within(section).queryByRole("group", { name: "Example lines for projects" })).toBeNull();
    expect(trigger).toHaveFocus();
    expect(state.cv.projects[0].description).toBe(`- ${PHRASES.en.projects[1]}`);
  });

  it("adds a summary starter as the next sentence", async () => {
    const user = userEvent.setup();
    const cv = sampleCV();
    const before = cv.summary;
    const state = renderForm(cv);
    const section = await openPanel(user, "summary");
    await user.click(within(section).getByRole("button", { name: "Add an example sentence" }));
    const panel = within(section).getByRole("group", { name: "Example sentences for your summary" });
    await user.click(within(panel).getByRole("button", { name: PHRASES.en.summary[8] }));
    expect(state.cv.summary).toBe(`${before.trimEnd()} ${PHRASES.en.summary[8]}`);
    const textarea = within(section).getByRole("textbox", { name: /Summary/ }) as HTMLTextAreaElement;
    expect(textarea).toHaveFocus();
    expect(selected(textarea)).toBe("[certification or qualification]");
  });

  it("offers the starters in the CV's language, not the interface language", async () => {
    const user = userEvent.setup();
    const cv = sampleCV();
    cv.meta.cvLanguage = "id";
    renderForm(cv, "en");
    const section = await openPanel(user, "experience");
    await user.click(within(section).getAllByRole("button", { name: "Add an example line" })[0]);
    const panel = within(section).getByRole("group", { name: "Example lines for work experience" });
    expect(within(panel).getAllByRole("button").map((b) => b.textContent)).toEqual([...PHRASES.id.experience]);
  });

  it("is labelled in Indonesian", async () => {
    const user = userEvent.setup();
    const cv = sampleCV();
    cv.meta.cvLanguage = "id";
    renderForm(cv, "id");
    const section = await openPanel(user, "experience");
    await user.click(within(section).getAllByRole("button", { name: "Tambah contoh kalimat" })[0]);
    const panel = within(section).getByRole("group", { name: "Contoh kalimat untuk pengalaman kerja" });
    expect(within(panel).getByText("Ganti setiap [isian] dengan data Anda sendiri.")).toBeInTheDocument();
  });

  it("doesn't offer a starter that would no longer fit in the field", async () => {
    const user = userEvent.setup();
    const cv = sampleCV();
    cv.experience[0].description = "x".repeat(4990);
    renderForm(cv);
    const section = await openPanel(user, "experience");
    const entry = within(section.querySelector<HTMLElement>(`[data-item-id="${cv.experience[0].id}"]`)!);
    await user.click(entry.getByRole("button", { name: "Add an example line" }));
    const panel = entry.getByRole("group", { name: "Example lines for work experience" });
    for (const item of within(panel).getAllByRole("button")) expect(item).toBeDisabled();
  });
});
