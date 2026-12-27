import "server-only";
import type { NextRequest } from "next/server";

/** Reads a request's text, and stops as soon as it is too long. */
export async function readText(request: NextRequest, max: number): Promise<string | null> {
  const reader = request.body?.pipeThrough(new TextDecoderStream()).getReader();
  let text = "";
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    text += value;
    if (text.length > max) {
      await reader.cancel();
      return null;
    }
  }
  return text;
}
