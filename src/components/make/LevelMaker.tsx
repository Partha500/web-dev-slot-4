"use client";

import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toWorkspace } from "@/blocks/convert";
import type { Program } from "@/engine/ast";
import { countBlocks } from "@/engine/ast";
import { check, type Check, type Draft, fromExample, fromFile, GOALS, plain, toFile, toolboxFor } from "@/levels/draft";
import type { Level } from "@/levels/types";
import { getOwner, subscribeSaved } from "@/lib/progress";
import { useMe } from "@/lib/remote";
import type { BlockEditorHandle } from "../game/BlockEditor";
import { Dialog } from "../ui/Dialog";
import { Field } from "../ui/Field";
import { PixelIcon } from "../ui/PixelIcon";
import { Bench, fileName } from "./Bench";
import { download, loadDraft, newId, saveDraft, switchDraft } from "./draftStore";
import { NumberField, SceneForm } from "./SceneForm";
import { ToolboxForm } from "./ToolboxForm";
import { LessonForm, WordsForm } from "./WordsForm";

const GUIDE = "https://github.com/open-source-code-camp/web-dev-slot-4/blob/main/CONTRIBUTING.md";
const MAX_SCENES = 6;

interface Example {
  pack: string;
  level: Level;
}

interface Props {
  examples: Example[];
  taken: string[];
}

/** Each player has a draft of their own, so signing in or out opens another one. */
export function LevelMaker(props: Props) {
  useMe();
  const player = useSyncExternalStore(subscribeSaved, getOwner);
  return <Maker key={player} {...props} />;
}

function Maker({ examples, taken }: Props) {
  const [draft, setDraft] = useState<Draft>(() => loadDraft() ?? fromExample(examples[0].level, newId()));
  const [scene, setScene] = useState(0);
  const [result, setResult] = useState<(Check & { solution: Program }) | null>(null);
  const [next, setNext] = useState<{ draft: Draft; solution: Program } | null>(null);
  const [notice, setNotice] = useState("");
  const editor = useRef<BlockEditorHandle>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => saveDraft(draft), [draft]);

  const set = (change: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...change }));
    setResult(null);
    setNotice("");
  };
  const read = () => plain(editor.current?.read() ?? []);
  const setTest = (change: Partial<Draft["tests"][number]>) => set({ tests: draft.tests.map((t, i) => (i === scene ? { ...t, ...change } : t)) });

  function replace({ draft: fresh, solution }: { draft: Draft; solution: Program }) {
    switchDraft(draft, fresh, solution.length ? toWorkspace(solution) : null);
    setDraft(fresh);
    setScene(0);
    setResult(null);
    setNotice("");
    setNext(null);
  }

  async function openFile(chosen: File | undefined) {
    if (!chosen) return;
    const opened = fromFile(await chosen.text(), newId());
    if (opened) setNext(opened);
    else setNotice("That isn’t a finished level file.");
  }

  const goals = GOALS[draft.world];
  const goal = goals.findIndex((g) => JSON.stringify(g.goal) === JSON.stringify(draft.goal));
  const test = draft.tests[scene];

  return (
    <div className="grid gap-6">
      <Part title="Start" note="Pick the scene that is closest to your idea. You can change everything.">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-64">
            <Field label="Start from">
              <select value="" onChange={(e) => setNext({ draft: fromExample(examples[Number(e.target.value)].level, newId()), solution: [] })} className="field">
                <option value="" disabled>Choose an example</option>
                {examples.map((x, i) => <option key={x.pack} value={i}>{x.pack}: {x.level.title}</option>)}
              </select>
            </Field>
          </div>
          <button type="button" onClick={() => file.current?.click()} className="btn">Open a level file</button>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" aria-label="Level file" onChange={(e) => { void openFile(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
        <p role="status" className="mt-2 text-amber empty:hidden">{notice}</p>
      </Part>

      <Part title="Scene and goal" note="Players see scene 1. The others are secret, and catch answers that only work for the first one.">
        <div className="grid gap-5">
          <Field label="Solved means">
            <select value={goal} onChange={(e) => set({ goal: goals[Number(e.target.value)].goal })} className="field">
              {goals.map((g, i) => <option key={g.label} value={i}>{g.label}</option>)}
            </select>
          </Field>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Scene to change">
            {draft.tests.map((_, i) => <button key={i} type="button" aria-pressed={i === scene} onClick={() => setScene(i)} className={`slot min-h-11 px-4 font-semibold ${i === scene ? "slot-active" : ""}`}>Scene {i + 1}</button>)}
            <button type="button" disabled={draft.tests.length >= MAX_SCENES} onClick={() => { set({ tests: [...draft.tests, { ...test }] }); setScene(draft.tests.length); }} className="btn">Copy it</button>
            <button type="button" disabled={draft.tests.length <= 2} onClick={() => { set({ tests: draft.tests.filter((_, i) => i !== scene) }); setScene(Math.max(0, scene - 1)); }} className="btn btn-quiet">Remove it</button>
          </div>
          <SceneForm key={`${draft.id}-${scene}-${draft.tests.length}`} world={draft.world} input={test.input} onChange={(input) => setTest({ input: JSON.parse(JSON.stringify(input)) })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField label="Most looks (optional)" help="Set it to rule out slow answers. Run your solution to see what it needs." value={test.maxLooks} onChange={(maxLooks) => setTest({ maxLooks })} />
            <NumberField label="Most moves (optional)" value={test.maxActions} onChange={(maxActions) => setTest({ maxActions })} />
          </div>
        </div>
      </Part>

      <Part title="Blocks for players">
        <ToolboxForm key={draft.id} draft={draft} set={set} />
      </Part>

      <Part title="Your solution" note="Solve it yourself. It proves that the level can be won, and sets the star limits. Players never see it.">
        <Bench draft={draft} scene={scene} onScene={setScene} editor={editor} onEdit={() => setResult(null)} />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => { const program = read(); if (program.length) set(toolboxFor(draft, program)); }} className="btn">Offer only the blocks I used</button>
          <button type="button" onClick={() => set({ starter: read() })} className="btn">Give these blocks to players</button>
          {draft.starter.length > 0 && <button type="button" onClick={() => set({ starter: [] })} className="btn btn-quiet">Let players start empty</button>}
          <p className="text-muted">{draft.starter.length ? `Players start with ${countBlocks(draft.starter)} ${countBlocks(draft.starter) === 1 ? "block" : "blocks"}.` : "Players start with no blocks."}</p>
        </div>
      </Part>

      <Part title="Words"><WordsForm draft={draft} set={set} /></Part>
      <Part title="What players keep" note="Shown after winning, and again when they revise."><LessonForm draft={draft} set={set} /></Part>

      <Part title="Check and save">
        <button type="button" onClick={() => { const solution = read(); setResult({ ...check(draft, solution, taken), solution }); }} className="btn btn-main text-lg">Check my level</button>
        <div role="status" className="mt-4 empty:hidden">
          {result && result.problems.length > 0 && (
            <>
              <p className="font-semibold text-amber">{result.problems.length === 1 ? "One thing is left:" : `${result.problems.length} things are left:`}</p>
              <ul className="mt-2 grid gap-1.5">
                {result.problems.map((p) => <li key={p} className="flex gap-3 leading-snug"><PixelIcon name="cross" className="mt-1 size-3.5 text-danger" /><span>{p}</span></li>)}
              </ul>
            </>
          )}
          {result?.stars && !result.problems.length && (
            <div className="slot grid gap-3 p-4">
              <p className="flex items-center gap-3 font-pixel text-xl text-mint"><PixelIcon name="check" /> Your level is ready!</p>
              <p className="text-muted">Stars: at most {result.stars.blocks} {result.stars.blocks === 1 ? "block" : "blocks"}, and at most {result.stars.steps} steps over all scenes. That is a little more than your solution needs.</p>
              <div><button type="button" onClick={() => download(fileName(draft), toFile(draft, result.solution, result.stars!))} className="btn btn-main">Download {fileName(draft)}</button></div>
              <p className="leading-snug text-muted">To share it with everyone, add the file to a pack in <code className="text-text">src/levels/packs</code> and open a pull request. <a href={GUIDE} className="text-mint underline underline-offset-4">The guide shows how</a>.</p>
            </div>
          )}
        </div>
      </Part>

      <Dialog open={next !== null} title="Start over?" onClose={() => setNext(null)}>
        <p className="text-muted">This replaces the draft you have now, with its blocks and words.</p>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={() => setNext(null)} className="btn">Keep my draft</button>
          <button type="button" onClick={() => next && replace(next)} className="btn btn-main">Replace it</button>
        </div>
      </Dialog>
    </div>
  );
}

function Part({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="panel min-w-0 p-4 sm:p-5">
      <h2 className="font-pixel text-2xl">{title}</h2>
      {note && <p className="mt-1 max-w-[65ch] leading-snug text-muted">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
