import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

/** The level maker, from an example to a finished file and back. */
const part = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const example = readFileSync("src/levels/packs/08-recursion/04-split-and-merge.json", "utf8");

async function openFile(page: Page, content: string) {
  await page.getByLabel("Level file").setInputFiles({ name: "level.json", mimeType: "application/json", buffer: Buffer.from(content) });
}

test("a new level can be made, checked and downloaded", async ({ page }) => {
  await page.goto("/make");
  await expect(page.locator(".blocklyFlyout").first()).toBeVisible();
  await page.getByRole("button", { name: "Check my level" }).click();
  await expect(page.getByText("Your solution is empty. Build it with blocks first.")).toBeVisible();

  const solution = part(page, "Your solution");
  await page.locator(".blocklyFlyout .blocklyDraggable").filter({ hasText: "swap" }).first().locator(".blocklyText").first().click();
  await solution.getByRole("button", { name: "Run", exact: true }).click();
  await solution.getByLabel("Move through the run").press("End");
  await expect(solution.getByText("Solved!")).toBeVisible();

  const words = part(page, "Words");
  await words.getByLabel("Title").fill("My first level");
  await words.getByLabel("Idea it teaches").fill("Swapping");
  await words.getByLabel("Story").fill("Two friends want to trade seats.");
  await words.getByLabel("Task").fill("Swap the first two.");
  await words.getByLabel("Hint 1").fill("Try the swap block.");
  const lesson = part(page, "What players keep");
  await lesson.getByLabel("What to remember").fill("A swap needs a third place.");
  await lesson.getByLabel("How to spot it").fill("Two things trade places.");
  await lesson.getByLabel("Classic mistake").fill("Losing one of the two values.");
  for (const i of [1, 2]) {
    const question = lesson.getByRole("group", { name: `Question ${i}` });
    await question.getByLabel("Question", { exact: true }).fill("Is a swap fast?");
    await question.getByRole("textbox", { name: "option 1" }).fill("Yes");
    await question.getByRole("textbox", { name: "option 2" }).fill("No");
    await question.getByLabel("Why it is right").fill("It is one step.");
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  // The draft is still there after a reload.
  await page.reload();
  await expect(words.getByLabel("Title")).toHaveValue("My first level");
  await expect(page.locator(".blocklyBlockCanvas .blocklyDraggable").and(page.locator(":not(.blocklyFlyout *)")).filter({ hasText: "swap" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Check my level" }).click();
  await expect(page.getByText("Your level is ready!")).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download my-first-level.json" }).click()]);
  expect(JSON.parse(readFileSync(await file.path(), "utf8"))).toMatchObject({ title: "My first level", world: "row", solution: [{ do: "call", call: "swap", args: [1, 2] }], stars: { blocks: 1 } });
});

test("a level file can be opened, and mistakes in it are explained", async ({ page }) => {
  await page.goto("/make");
  await expect(page.locator(".blocklyFlyout").first()).toBeVisible();
  await openFile(page, "{}");
  await expect(page.getByText("That isn’t a finished level file.")).toBeVisible();
  await openFile(page, example);
  await page.getByRole("button", { name: "Replace it" }).click();
  await expect(page.getByText("to solve lo, hi")).toBeVisible();
  await page.getByRole("button", { name: "Check my level" }).click();
  await expect(page.getByText("There is already a level with this title.")).toBeVisible();

  await page.getByLabel("Numbers in the row").fill("7");
  await expect(page.getByText("Scene 1 needs fixing before you can run anything.")).toBeVisible();
  await page.getByLabel("Numbers in the row").fill("7, 1, 4");
  await part(page, "Your solution").getByRole("button", { name: "Run", exact: true }).click();
  await part(page, "Your solution").getByLabel("Move through the run").press("End");
  await expect(page.getByText("Solved!")).toBeVisible();
});

test("changing a variable's name never changes the solution", async ({ page }) => {
  await page.goto("/make");
  await openFile(page, example);
  await page.getByRole("button", { name: "Replace it" }).click();
  const blocks = page.locator(".blocklyBlockCanvas .blocklyDraggable").and(page.locator(":not(.blocklyFlyout *)"));
  await expect(blocks.filter({ hasText: "set" }).filter({ hasText: "mid" }).first()).toBeVisible();
  const names = page.getByRole("textbox", { name: "Variables" });
  await names.fill("lo, hi, mi");
  await names.blur();
  await page.getByRole("button", { name: "Check my level" }).click();
  await expect(page.getByText("Your solution uses blocks that players don’t get: mid.")).toBeVisible();
  await names.fill("lo, hi, mid");
  await names.blur();
  await page.getByRole("button", { name: "Check my level" }).click();
  await expect(page.getByText("One thing is left:")).toBeVisible(); // only the title is taken
});

test("maps and cities can be drawn by tapping", async ({ page }) => {
  await page.goto("/make");
  const choose = async (name: RegExp) => {
    const list = page.getByLabel("Start from");
    await list.selectOption({ label: await list.locator("option").filter({ hasText: name }).innerText() });
    await page.getByRole("button", { name: "Replace it" }).click();
  };
  await choose(/Lights on/);
  await page.getByRole("button", { name: "Row 1, column 2: room" }).click();
  await expect(page.getByRole("button", { name: "Row 1, column 2: wall" })).toBeVisible();
  await expect(page.locator(".blocklyFlyout").first()).toBeVisible();
  await choose(/Shortest roads/);
  await page.getByRole("button", { name: "Remove place 5" }).click();
  await expect(page.getByLabel("Length of road 4")).toBeVisible();
  await expect(page.getByLabel("Length of road 5")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
