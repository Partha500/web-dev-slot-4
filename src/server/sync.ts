import { z } from "zod";
import { loadPacks } from "@/levels/load";
import { BREAKS } from "@/lib/review";
import { addDays } from "@/lib/stats";

const KEEP_DAYS = 400;

const syncSchema = z.strictObject({
  /** Who the browser thinks is signed in. */
  player: z.uuid(),
  reviews: z.record(z.string().max(60), z.strictObject({ step: z.int().min(0).max(BREAKS.length - 1), due: z.iso.date(), at: z.int().min(0) })),
  days: z.record(z.iso.date(), z.int().min(0)),
});

export type SyncRequest = z.infer<typeof syncSchema>;

/** Checks what a browser sent, and keeps only real levels and recent days. `null` if it makes no sense. */
export function readSync(body: unknown, today: string): SyncRequest | null {
  const parsed = syncSchema.safeParse(body);
  if (!parsed.success) return null;
  const { player, reviews, days } = parsed.data;
  const levels = new Set(loadPacks().flatMap((p) => p.levels.map((l) => l.slug)));
  // Somewhere it is already tomorrow.
  const [first, last] = [addDays(today, -KEEP_DAYS), addDays(today, 1)];
  const latestDue = addDays(last, BREAKS[BREAKS.length - 1]);
  return {
    player,
    reviews: Object.fromEntries(Object.entries(reviews).filter(([slug, r]) => levels.has(slug) && r.due <= latestDue)),
    days: Object.fromEntries(Object.entries(days).filter(([day]) => day >= first && day <= last).map(([day, runs]) => [day, Math.min(runs, 10_000)])),
  };
}
