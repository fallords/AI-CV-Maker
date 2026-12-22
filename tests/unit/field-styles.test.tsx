import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LetterForm } from "@/components/letter/LetterForm";
import { SelectField, TextField } from "@/components/ui/Field";
import { MonthField } from "@/components/ui/MonthField";
import { inputClass, selectClass } from "@/components/ui/styles";
import { I18nProvider } from "@/lib/i18n";
import { sampleLetter, richSampleCV } from "@/lib/sample-cv";

const noop = () => {};
const classes = (className: string) => className.split(/\s+/);

describe("form control padding", () => {
  // Selects draw their own chevron (appearance: none), so the browser adds no padding before
  // their text: the same 12px on the left as the inputs lines the text up, and the right
  // side leaves room for the chevron.
  it("gives selects the inputs' left padding and room for the chevron, and is otherwise the same", () => {
    expect(classes(inputClass)).toContain("px-3");
    expect(classes(selectClass)).toEqual(expect.arrayContaining(["pl-3", "pr-9", "select-chevron"]));
    expect(classes(selectClass)).not.toContain("px-3");
    expect(classes(selectClass)).not.toContain("px-2");
    const own = ["px-3", "pl-3", "pr-9", "select-chevron"];
    const rest = (c: string) => classes(c).filter((x) => !own.includes(x)).sort();
    expect(rest(selectClass)).toEqual(rest(inputClass));
  });

  it("uses the select style for SelectField and MonthField, and the input style for TextField", () => {
    const { container } = render(
      <I18nProvider initialLang="en">
        <TextField label="Name" value="" onChange={noop} />
        <SelectField label="Level" value="a" onChange={noop} options={[{ value: "a", label: "A" }]} />
        <MonthField label="Start" value="2024-01" onChange={noop} />
      </I18nProvider>,
    );
    const selects = Array.from(container.querySelectorAll("select"));
    expect(selects).toHaveLength(3);
    for (const select of selects) expect(select.className).toBe(selectClass);
    expect(container.querySelector("input")?.className).toBe(inputClass);
  });

  it("lines up the letter's “Fill in from a CV” select with the inputs below it", () => {
    const { container } = render(
      <I18nProvider initialLang="en">
        <LetterForm
          letter={sampleLetter()}
          dispatch={noop}
          cvOptions={[{ id: "cv-1", name: "Jane CV" }]}
          loadCV={() => richSampleCV()}
        />
      </I18nProvider>,
    );
    const selects = Array.from(container.querySelectorAll("select"));
    expect(selects.length).toBeGreaterThan(0);
    for (const select of selects) {
      expect(classes(select.className)).toEqual(expect.arrayContaining(["pl-3", "select-chevron"]));
      expect(classes(select.className)).not.toContain("px-2");
    }
  });
});
