import { describe, expect, it } from "vitest";
import type { Program } from "@/engine/ast";
import type { WorldId } from "@/engine/worlds";
import { check, type Draft, format, fromExample, fromFile, GOALS, inputProblem, parseDraft, slugOf, toFile, toolboxFor } from "./draft";
import { getLevel, loadPacks } from "./load";
import { levelSchema } from "./schema";

const levels = loadPacks().flatMap((p) => p.levels);
const swap: Program = [{ id: "x", do: "call", call: "swap", args: [1, 2] }];
const open = (slug: string) => fromFile(JSON.stringify(levels.find((l) => l.slug === slug)!.file), "1")!;
const words = {
  title: "My new level", concept: "Swapping", story: "Two friends want to trade seats today.", task: "Swap the first two.", hints: ["Try the swap block."],
  lesson: { idea: "A swap needs a third place.", time: "O(1)", spot: "Two things trade places.", trap: "Losing one of the two values.", quiz: [1, 2].map(() => ({ q: "Is it fast?", options: ["Yes", "No"], answer: 0, why: "It is one step." })) },
};
const fresh = (change: Partial<Draft> = {}): Draft => ({ ...fromExample(getLevel("trading-places")!, "1"), ...words, ...change });

describe("making a level", () => {
  it.each(levels.map((l) => [l.slug, l.file] as const))("%s passes the checks and survives being opened and saved", (_, file) => {
    const { draft, solution } = fromFile(format(file), "1")!;
    const result = check(draft, solution);
    expect(result.problems).toEqual([]);
    const saved = toFile(draft, solution, result.stars!);
    expect(levelSchema.parse(JSON.parse(format(saved)))).toEqual({ ...file, stars: result.stars });
  });

  it("starts from an example without its words", () => {
    const { problems } = check(fromExample(getLevel("trading-places")!, "1"), swap);
    expect(problems).toContain("The title is too short. Write at least 3 characters.");
    expect(problems).toContain("Question 2, option 1 is too short. Write at least 1 characters.");
    expect(check(fresh(), swap)).toEqual({ problems: [], stars: { blocks: 1, steps: expect.any(Number) } });
  });

  it.each<[string, Partial<Draft>, Program, RegExp]>([
    ["an empty solution", {}, [], /solution is empty/],
    ["a wrong solution", {}, [...swap, ...swap], /fails on scene 1/],
    ["a level that is already solved", { starter: swap }, swap, /already solved/],
    ["a block players don't get", { ops: ["students"] }, swap, /don’t get: swap/],
    ["a title that is taken", { title: "Trading places" }, swap, /already a level/],
    ["a scene that can't exist", { tests: [{ input: { values: [1] } }, { input: { values: [1, 2] } }] }, swap, /^Scene 1/],
    ["recursion without values", { blocks: ["again"] }, swap, /belong together/],
  ])("notices %s", (_, change, solution, problem) => {
    expect(check(fresh(change), solution, ["trading-places"]).problems).toEqual(expect.arrayContaining([expect.stringMatching(problem)]));
  });

  it("offers exactly what the solution needs", () => {
    for (const { slug } of levels) {
      const { draft, solution } = open(slug);
      expect(check({ ...draft, ...toolboxFor(draft, solution) }, solution).problems).toEqual([]);
    }
  });

  it("refuses files that aren't levels", () => {
    for (const text of ["", "nope", "{}", "[]", '{"world":"row"}']) expect(fromFile(text, "1")).toBeNull();
  });

  it("refuses a file with a block that doesn't exist, instead of breaking the editor", () => {
    const file = levels[0].file;
    expect(fromFile(JSON.stringify({ ...file, ops: ["swop"] }), "1")).toBeNull();
    expect(fromFile(JSON.stringify({ ...file, solution: [{ do: "call", call: "swop" }] }), "1")).toBeNull();
  });

  it("opens stored drafts again, finished or not, and refuses damaged ones", () => {
    const again = (draft: unknown) => parseDraft(JSON.stringify(draft));
    for (const { slug } of levels) expect(again(open(slug).draft)).toEqual(open(slug).draft);
    const half = fresh({ title: "", tests: [{ input: { values: [] } }, { input: { values: [500] } }], vars: ["NOT ok"] });
    expect(again(half)).toEqual(half);
    for (const bad of [null, {}, { ...half, ops: ["swop"] }, { ...half, tests: [{}] }, { ...half, tests: [] }, { ...half, world: "moon" }, { ...half, goal: { type: "fly" } }, { ...half, starter: [1] }, { ...half, world: "campus" }]) {
      expect(again(bad)).toBeNull();
    }
    expect(parseDraft("{")).toBeNull();
    expect(parseDraft(null)).toBeNull();
  });

  it("has words for every goal a level can have", () => {
    for (const { file } of levels) expect(GOALS[file.world].map((g) => g.goal)).toContainEqual(file.goal);
    for (const [world, goals] of Object.entries(GOALS)) {
      const file = levels.find((l) => l.file.world === world)!.file;
      for (const { goal } of goals) expect(levelSchema.safeParse({ ...file, goal }).success).toBe(true);
    }
  });

  it("explains scenes that can't be drawn", () => {
    expect(inputProblem("row", { values: [3, 1], ranges: [[1, 5]] })).toMatch(/inside the row/);
    expect(inputProblem("city", { places: [[0, 0], [1, 1]], roads: [[1, 1, 4]] })).toMatch(/two different places/);
    for (const { file } of levels) for (const t of file.tests) expect(inputProblem(file.world as WorldId, t.input)).toBeNull();
  });

  it("makes addresses from titles", () => expect(slugOf("  Don’t stop: go! ")).toBe("dont-stop-go"));
});
