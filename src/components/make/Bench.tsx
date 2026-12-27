"use client";

import dynamic from "next/dynamic";
import { type RefObject, useMemo, useState } from "react";
import type { Program } from "@/engine/ast";
import type { Judgement } from "@/engine/judge";
import { type Draft, inputProblem, playable, slugOf } from "@/levels/draft";
import { judgeLevel, startState } from "@/levels/play";
import type { Level } from "@/levels/types";
import { useMedia } from "@/lib/useMedia";
import type { BlockEditorHandle } from "../game/BlockEditor";
import { Transport } from "../game/Transport";
import { type Playable, usePlayback } from "../game/usePlayback";
import { scenes } from "../scene";
import { SceneCanvas } from "../scene/SceneCanvas";
import { Loader } from "../ui/Loader";
import { PixelIcon } from "../ui/PixelIcon";
import { workSlug } from "./draftStore";

const BlockEditor = dynamic(() => import("../game/BlockEditor"), { ssr: false, loading: () => <Loader text="Unpacking blocks…" /> });

interface Run extends Playable {
  program: Program;
}

/** The scene and the author's own solution, with the same blocks and the same rules as in the game. */
export function Bench({ draft, scene, onScene, editor, onEdit }: { draft: Draft; scene: number; onScene: (i: number) => void; editor: RefObject<BlockEditorHandle | null>; onEdit: () => void }) {
  const wide = useMedia("(min-width: 60rem)");
  const [ready, setReady] = useState(false);
  const [stored, setRun] = useState<{ run: Run; of: Draft } | null>(null);
  // A run says nothing about a draft that has changed since.
  const run = stored?.of === draft ? { ...stored.run, test: Math.min(scene, draft.tests.length - 1) } : null;
  const current = useStable(run);

  const wrong = draft.tests.findIndex((t) => inputProblem(draft.world, t.input));
  const input = draft.tests[scene].input;
  const drawable = !inputProblem(draft.world, input);
  const atRest = useMemo(() => (drawable ? startState({ world: draft.world, tests: [{ input }] } as unknown as Level) : null), [draft.world, input, drawable]);
  const { player, view, verdict, finished, speed, nextSpeed } = usePlayback(current, atRest);

  const { blocks, ops, vars, params, world, id } = draft;
  // The editor starts again for a new level object, so make one only if the blocks changed.
  const level = useMemo(() => ({ slug: workSlug({ id }), world, blocks, ops, vars, params, starter: [] }) as unknown as Level, [id, world, blocks, ops, vars, params]);

  function start(startWith: "play" | "step") {
    const program = editor.current?.read() ?? [];
    setRun({ of: draft, run: { program, judgement: judgeLevel(playable(draft), program) as Judgement<unknown>, test: scene, startWith } });
  }

  const steps = current?.judgement.verdicts[current.test].run;
  return (
    <div className="grid border border-line lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex min-w-0 flex-col">
        {drawable && atRest !== null ? (
          <SceneCanvas scene={scenes[world]} tick={player.tick} moment={player.getMoment} mood={!finished ? "idle" : verdict?.passed ? "win" : "fail"} bad={verdict?.focus} described={player.getMoment().after} className="h-56 w-full lg:h-auto lg:min-h-72 lg:flex-1" />
        ) : (
          <p className="grid h-56 place-items-center bg-bg-deep p-6 text-center text-amber">{inputProblem(draft.world, input)}</p>
        )}
        <div className="flex flex-wrap gap-2 border-t border-line bg-moss p-2" role="group" aria-label="Scene to show">
          {draft.tests.map((_, i) => {
            const passed = current?.judgement.verdicts[i]?.passed;
            return (
              <button key={i} type="button" aria-pressed={i === scene} onClick={() => onScene(i)} className={`slot flex min-h-11 items-center gap-2 px-3 text-sm font-semibold ${i === scene ? "slot-active" : ""}`}>
                {passed !== undefined && <PixelIcon name={passed ? "check" : "cross"} className={`size-3.5 ${passed ? "text-mint" : "text-danger"}`} />}
                Scene {i + 1}
              </button>
            );
          })}
        </div>
        <p role="status" className="min-h-12 border-t border-line bg-moss px-3 py-3 leading-snug">
          {wrong >= 0 ? <span className="text-amber">Scene {wrong + 1} needs fixing before you can run anything.</span>
            : !finished || !verdict ? <span className="text-muted">Solve it with blocks, then press Run.</span>
            : !current?.program.length ? "Your program is empty. Tap a block to add it."
            : verdict.passed ? <><strong className="text-mint">Solved!</strong> {steps && `${steps.steps - steps.actions} looks, ${steps.actions} moves.`}</>
            : <><strong className="text-danger">Not solved.</strong> {verdict.message}</>}
        </p>
        <Transport
          view={view} ready={ready && wrong < 0} hasRun={current !== null} speed={speed}
          onRun={() => (current && !view.done ? player.play() : start("play"))}
          onPause={player.pause}
          onStep={() => (current && !view.done ? player.step() : start("step"))}
          onSeek={player.seek}
          onReset={() => setRun(null)}
          onSpeed={nextSpeed}
        />
      </div>
      <section aria-label="Your solution" className="relative h-[70dvh] min-h-96 min-w-0 bg-[#132124] max-lg:border-t max-lg:border-line lg:h-auto lg:min-h-[34rem] lg:border-l lg:border-line">
        {wide !== null && (
          <BlockEditor
            key={id} ref={editor} level={level} fromMemory={false} compact={!wide}
            activeId={finished ? undefined : player.getMoment().frame?.blockId}
            errorId={finished ? verdict?.blockId : undefined}
            onEdit={() => { setRun(null); onEdit(); }}
            onReady={() => setReady(true)}
          />
        )}
        <div className="absolute top-2 right-2 flex gap-1.5">
          <button type="button" onClick={() => editor.current?.undo()} aria-label="Undo" title="Undo" className="btn btn-icon"><PixelIcon name="undo" /></button>
          <button type="button" onClick={() => editor.current?.removeSelected()} aria-label="Delete the selected block" title="Delete selected block" className="btn btn-icon"><PixelIcon name="trash" /></button>
        </div>
      </section>
    </div>
  );
}

/** The same object for as long as the run and its scene stay the same, so that playing doesn't start over. */
function useStable(run: Run | null): Run | null {
  const { judgement, test, startWith, program } = run ?? {};
  return useMemo(() => (judgement && program && startWith && test !== undefined ? { judgement, test, startWith, program } : null), [judgement, test, startWith, program]);
}

export const fileName = (draft: Draft) => `${slugOf(draft.title) || "my-level"}.json`;
