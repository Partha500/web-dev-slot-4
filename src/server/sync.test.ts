import { describe, expect, it } from "vitest";
import { readSync } from "./sync";

const player = "7b0c1b54-3c5e-4d53-9f58-6a1f9d1c2b3a";
const good = { step: 1, due: "2026-12-30", at: 5 };
const read = (body: object) => readSync({ player, reviews: {}, days: {}, ...body }, "2026-12-27");

describe("reading what a device sent", () => {
  it("keeps real levels and recent days", () => {
    const sent = read({ reviews: { "seat-sort": good, "no-such-level": good }, days: { "2026-12-28": 2, "2026-12-29": 1, "2020-01-01": 3, "2026-12-01": 99_999 } });
    expect(sent).toEqual({ player, reviews: { "seat-sort": good }, days: { "2026-12-28": 2, "2026-12-01": 10_000 } });
  });

  it("drops revision dates that no break leads to", () => {
    expect(read({ reviews: { "seat-sort": { ...good, due: "2099-01-01" } } })?.reviews).toEqual({});
  });

  it.each([
    { player: "ana" },
    { reviews: { "seat-sort": { ...good, step: 6 } } },
    { reviews: { "seat-sort": { ...good, due: "2026-02-31" } } },
    { reviews: { "seat-sort": { ...good, at: -1 } } },
    { days: { soon: 1 } },
    { days: { "2026-12-20": -1 } },
    { points: 999 },
  ])("refuses %j", (body) => expect(read(body)).toBeNull());
});
