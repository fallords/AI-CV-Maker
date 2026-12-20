import { expect, test } from "@playwright/test";
import { PHRASES } from "@/lib/phrases";
import { sampleCV } from "@/lib/sample-cv";
import { editorTab, expectNoAxeViolations, fullNameField, openSection, seedCV } from "./helpers";

const PHRASE = PHRASES.en.experience[0]; // "Reduced [process] time by [number]% by [what you changed]"

test("an example line goes into the description and the preview, and the Check tab flags its blanks", async ({
  page,
}) => {
  const cv = sampleCV();
  await seedCV(page, cv);
  await page.goto("/builder/");
  await expect(fullNameField(page)).toHaveValue("Alex Example");
  const preview = page.getByRole("document", { name: "CV preview" });

  const section = await openSection(page, "Work experience");
  const entry = section.locator(`li[data-item-id="${cv.experience[0].id}"]`);
  const trigger = entry.getByRole("button", { name: "Add an example line" });
  await trigger.click();
  const panel = entry.getByRole("group", { name: "Example lines for work experience" });
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Replace each [blank] with your own details.")).toBeVisible();
  await expect(panel.getByRole("button").first()).toBeFocused();
  await expectNoAxeViolations(page);

  await panel.getByRole("button", { name: PHRASE }).click();
  await expect(panel).toBeHidden();
  const description = entry.getByRole("textbox", { name: /Responsibilities and achievements/ });
  await expect(description).toBeFocused();
  await expect(description).toHaveValue(new RegExp(`\\n- ${PHRASE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
  const selection = await description.evaluate((el: HTMLTextAreaElement) =>
    el.value.slice(el.selectionStart, el.selectionEnd),
  );
  expect(selection).toBe("[process]");
  await expect(preview).toContainText("Reduced [process] time by [number]% by [what you changed]");

  // Typing replaces the selected blank; the others are still there for the checker to find.
  await page.keyboard.type("month-end reporting");
  await expect(preview).toContainText("Reduced month-end reporting time by [number]%");

  await editorTab(page, "Check");
  const finding = page.getByTestId("checks-panel").getByRole("button", { name: /There are still 2 \[blanks\] to fill in/ });
  await expect(finding).toBeVisible();
  await finding.click();
  await expect(description).toBeFocused();
});

test("the list of example lines fits a 360px screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await seedCV(page, sampleCV());
  await page.goto("/builder/");
  const section = await openSection(page, "Work experience");
  const trigger = section.getByRole("button", { name: "Add an example line" }).first();
  const triggerBox = (await trigger.boundingBox())!;
  expect(triggerBox.height).toBeGreaterThanOrEqual(40);
  await trigger.click();
  const panel = section.getByRole("group", { name: "Example lines for work experience" });
  await expect(panel).toBeVisible();
  const box = (await panel.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  for (const item of await panel.getByRole("button").all()) {
    expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(40);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
