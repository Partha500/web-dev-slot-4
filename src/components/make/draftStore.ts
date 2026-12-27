import type { WorkspaceJson } from "@/blocks/convert";
import { type Draft, format, GOALS, toFile } from "@/levels/draft";
import { saveWork } from "@/lib/progress";

const KEY = "algoblocks:v1:draft";

/** The solution's blocks are saved like the blocks of a level. No real level's address has a "~". */
export const workSlug = (draft: Pick<Draft, "id">) => `~draft-${draft.id}`;

export function loadDraft(): Draft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(KEY) ?? "null") as Draft | null;
    // An older or damaged draft must not break the page. A missing part shows up here.
    if (!draft?.id || !(draft.world in GOALS)) return null;
    toFile(draft, [], { blocks: 1, steps: 1 });
    return Array.isArray(draft.tests) && draft.tests.length && Array.isArray(draft.hints) && Array.isArray(draft.lesson?.quiz) && Array.isArray(draft.ops) && Array.isArray(draft.vars) && Array.isArray(draft.blocks) ? draft : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Storage is blocked or full. The draft still works until the page closes.
  }
}

/** Replaces the draft, and forgets the blocks of the old one. */
export function switchDraft(old: Draft, next: Draft, work: WorkspaceJson | null) {
  saveWork(workSlug(old), null);
  saveWork(workSlug(next), work);
  saveDraft(next);
}

export function download(name: string, content: unknown) {
  const url = URL.createObjectURL(new Blob([`${format(content)}\n`], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const newId = () => Date.now().toString(36);
