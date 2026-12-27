import type { WorkspaceJson } from "@/blocks/convert";
import { type Draft, format, parseDraft } from "@/levels/draft";
import { DRAFT, loadDraftText, saveDraftText, saveWork } from "@/lib/progress";

/** The solution's blocks are saved like the blocks of a level. */
export const workSlug = (draft: Pick<Draft, "id">) => DRAFT + draft.id;

export const loadDraft = () => parseDraft(loadDraftText());
export const saveDraft = (draft: Draft) => saveDraftText(JSON.stringify(draft));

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
