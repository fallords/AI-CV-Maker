import { expect, test } from "@playwright/test";
import { sampleCV } from "@/lib/sample-cv";
import { appStorage, editorTab, expectNoAxeViolations, fullNameField, seedCV } from "./helpers";

test("the Check tab compares the CV with a pasted job ad, locally and without saving it", async ({ page }) => {
  await seedCV(page, sampleCV());
  await page.goto("/builder/");
  await expect(fullNameField(page)).toHaveValue("Alex Example");
  await editorTab(page, "Check");

  const section = page.getByTestId("checks-panel").getByRole("region", { name: "Compare with a job ad" });
  const box = section.getByRole("textbox", { name: "Paste a job ad" });
  await expect(box).toBeVisible();
  // Nothing but the box and its hint until something is pasted.
  await expect(section.getByRole("list")).toHaveCount(0);

  const origin = new URL(page.url()).origin;
  const external: string[] = [];
  page.on("request", (req) => {
    if (!req.url().startsWith(origin) && !req.url().startsWith("data:") && !req.url().startsWith("blob:"))
      external.push(req.url());
  });

  await box.fill("We need SQL, Power BI, Tableau and Kubernetes. You will maintain dashboards for managers.");
  await expect(section.getByRole("status")).toHaveText("5 of 7 keywords from the ad appear in your CV.");
  const found = section.getByRole("list", { name: /In your CV/ });
  await expect(found.getByRole("listitem")).toHaveText(["Power BI", "SQL", "maintain", "dashboards", "managers"]);
  const missing = section.getByRole("list", { name: /Not in your CV/ });
  await expect(missing.getByRole("listitem")).toHaveText(["Tableau", "Kubernetes"]);
  await expect(section.getByText("Add a missing word only where it truly describes your experience.")).toBeVisible();
  await expectNoAxeViolations(page);

  // The ad never leaves the page: no requests, nothing stored.
  expect(external).toEqual([]);
  expect(JSON.stringify(await appStorage(page))).not.toContain("Kubernetes");

  // Clearing the box clears the results.
  await box.fill("");
  await expect(section.getByRole("list")).toHaveCount(0);
});
