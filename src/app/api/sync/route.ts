import { type NextRequest, NextResponse } from "next/server";
import { accountsOpen } from "@/lib/platform";
import { readText } from "@/server/body";
import { currentUser, serverDb, userDb } from "@/server/db";
import { readSync } from "@/server/sync";
import { MAX_BODY } from "@/server/verify";

const answer = (status: number, body: unknown) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const problem = (status: number, text: string) => answer(status, { problem: text });

/** Merges a device's revision dates and active days with the account's, and sends back the result. */
export async function POST(request: NextRequest) {
  if (!accountsOpen) return problem(404, "Accounts aren't open.");
  const user = await currentUser(await userDb());
  if (!user) return problem(401, "Sign in first.");

  const text = await readText(request, MAX_BODY);
  if (text === null) return problem(413, "That's too much.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return problem(400, "That isn't JSON.");
  }
  const sent = readSync(body, new Date().toISOString().slice(0, 10));
  if (!sent) return problem(400, "That isn't saved progress.");
  // Another tab changed accounts. One player's progress must not end up with the other.
  if (sent.player !== user) return problem(409, "Someone else is signed in now.");

  const { data, error } = await serverDb().rpc("sync_progress", { p_user: user, p_reviews: sent.reviews, p_days: sent.days });
  return error ? problem(503, "Saving failed. Try again later.") : answer(200, data);
}
