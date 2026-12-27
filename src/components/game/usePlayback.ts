"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { Judgement } from "@/engine/judge";
import { Player } from "@/lib/player";

const SPEEDS = [1, 2, 4];
/** Moments shown of a loop that never ends. */
const ENDLESS_PREVIEW = 24;

export interface Playable {
  judgement: Judgement<unknown>;
  /** Test being shown. */
  test: number;
  /** Plays by itself, unless it was started with Step. */
  startWith: "play" | "step";
}

/** Plays back one test of a run, or shows the scene at rest without one. */
export function usePlayback(run: Playable | null, atRest: unknown) {
  const [speed, setSpeed] = useState(1);
  const verdict = run?.judgement.verdicts[run.test];
  const player = useMemo(() => {
    if (!verdict) return new Player(atRest, []);
    const { start, frames, error } = verdict.run;
    // Nobody needs to watch an endless loop for ten minutes to get the point.
    return new Player(start, error?.reason === "too-long" ? frames.slice(0, ENDLESS_PREVIEW) : frames);
  }, [verdict, atRest]);
  const view = useSyncExternalStore(player.subscribe, player.getView, player.getView);

  useEffect(() => {
    player.setSpeed(speed);
  }, [player, speed]);

  useEffect(() => {
    if (run) player[run.startWith]();
  }, [run, player]);

  return { player, view, verdict, speed, finished: run !== null && view.done, nextSpeed: () => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]) };
}
