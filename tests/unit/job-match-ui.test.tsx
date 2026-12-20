import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChecksPanel } from "@/components/builder/ChecksPanel";
import { JOB_MATCH_DEBOUNCE_MS, JobMatch } from "@/components/builder/JobMatch";
import { createEmptyCV, type CVData, type Language } from "@/lib/cv-schema";
import { I18nProvider } from "@/lib/i18n";
import { sampleCV } from "@/lib/sample-cv";

function cv(): CVData {
  const data = createEmptyCV();
  data.personal.fullName = "Alex Example";
  data.summary = "Analyst who builds dashboards in Power BI.";
  data.technicalSkills = [{ id: "s1", name: "SQL", level: "" }];
  return data;
}

function renderMatch(data: CVData = cv(), lang: Language = "en") {
  return render(
    <I18nProvider initialLang={lang}>
      <JobMatch cv={data} />
    </I18nProvider>,
  );
}

/** Types into the box and lets the debounce run. */
function paste(label: RegExp, text: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value: text } });
  act(() => {
    vi.advanceTimersByTime(JOB_MATCH_DEBOUNCE_MS);
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("JobMatch", () => {
  it("shows only the box and the privacy hint until something is pasted", () => {
    renderMatch();
    const box = screen.getByRole("textbox", { name: "Paste a job ad" });
    expect(box).toHaveAccessibleDescription(/isn’t saved or sent anywhere/);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("lists matched and missing keywords after typing pauses", () => {
    vi.useFakeTimers();
    renderMatch();
    fireEvent.change(screen.getByLabelText("Paste a job ad"), {
      target: { value: "Skills: SQL, Power BI, Tableau and dashboards." },
    });
    // Nothing yet: the comparison waits for a pause in typing.
    act(() => {
      vi.advanceTimersByTime(JOB_MATCH_DEBOUNCE_MS - 1);
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(screen.getByRole("status")).toHaveTextContent("3 of 4 keywords from the ad appear in your CV.");
    const found = screen.getByRole("list", { name: /In your CV/ });
    expect(
      within(found)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["Power BI", "SQL", "dashboards"]);
    const missing = screen.getByRole("list", { name: /Not in your CV/ });
    expect(
      within(missing)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["Tableau"]);
    expect(screen.getByText("Add a missing word only where it truly describes your experience.")).toBeInTheDocument();
  });

  it("hides the results again when the box is cleared", () => {
    vi.useFakeTimers();
    renderMatch();
    paste(/Paste a job ad/, "Tableau");
    expect(screen.getByRole("status")).toHaveTextContent("0 of 1 keyword from the ad appears in your CV.");
    expect(screen.getByText("None yet.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Paste a job ad"), { target: { value: "" } });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("says so when every keyword is there, or when the text has none", () => {
    vi.useFakeTimers();
    renderMatch();
    paste(/Paste a job ad/, "SQL and Power BI");
    expect(screen.getByText("Every keyword from the ad is already in your CV.")).toBeInTheDocument();
    paste(/Paste a job ad/, "We are looking for you!");
    expect(screen.getByRole("status")).toHaveTextContent(/No keywords found yet/);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("keeps the ad out of storage", () => {
    vi.useFakeTimers();
    renderMatch();
    paste(/Paste a job ad/, "Secret Corp needs Tableau");
    expect(JSON.stringify({ ...localStorage })).not.toContain("Tableau");
    expect(sessionStorage.length).toBe(0);
  });

  it("speaks Indonesian", () => {
    vi.useFakeTimers();
    renderMatch(cv(), "id");
    paste(/Tempel teks lowongan kerja/, "Menguasai SQL dan Tableau.");
    expect(screen.getByRole("status")).toHaveTextContent("1 dari 2 kata kunci lowongan ada di CV Anda.");
    expect(screen.getByRole("list", { name: /Sudah ada di CV/ })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: /Belum ada di CV/ })).toBeInTheDocument();
  });
});

describe("ChecksPanel", () => {
  it("shows the job ad comparison below the findings", () => {
    render(
      <I18nProvider initialLang="en">
        <ChecksPanel cv={sampleCV()} pages={1} onJump={() => {}} />
      </I18nProvider>,
    );
    const panel = screen.getByTestId("checks-panel");
    const section = within(panel).getByRole("region", { name: "Compare with a job ad" });
    expect(within(section).getByRole("textbox", { name: "Paste a job ad" })).toBeInTheDocument();
  });

  it("leaves it out while the CV is empty", () => {
    render(
      <I18nProvider initialLang="en">
        <ChecksPanel cv={createEmptyCV()} pages={0} onJump={() => {}} />
      </I18nProvider>,
    );
    expect(screen.queryByRole("textbox", { name: "Paste a job ad" })).toBeNull();
  });
});
