"use client";

import type { Draft } from "@/levels/draft";
import { DIFFICULTIES } from "@/levels/schema";
import { Field } from "../ui/Field";

interface Props {
  draft: Draft;
  set: (change: Partial<Draft>) => void;
}

const swap = <T,>(list: readonly T[], i: number, value: T) => list.map((x, k) => (k === i ? value : x));

/** Title, story, task and hints. */
export function WordsForm({ draft, set }: Props) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Title"><input value={draft.title} onChange={(e) => set({ title: e.target.value })} maxLength={28} className="field" /></Field>
        <Field label="Idea it teaches" help="Such as “Two pointers”."><input value={draft.concept} onChange={(e) => set({ concept: e.target.value })} maxLength={24} className="field" /></Field>
        <Field label="Difficulty"><select value={draft.difficulty} onChange={(e) => set({ difficulty: e.target.value as Draft["difficulty"] })} className="field">{DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}</select></Field>
      </div>
      <Field label="Story" help="One or two sentences that set the scene."><textarea rows={2} value={draft.story} onChange={(e) => set({ story: e.target.value })} maxLength={200} className="field" /></Field>
      <Field label="Task" help="What to do, in one line. Always visible while playing."><input value={draft.task} onChange={(e) => set({ task: e.target.value })} maxLength={90} className="field" /></Field>
      {draft.hints.map((hint, i) => (
        <Field key={i} label={`Hint ${i + 1}`} help={i === 0 ? "Go from a nudge to nearly the answer." : undefined}><textarea rows={2} value={hint} onChange={(e) => set({ hints: swap(draft.hints, i, e.target.value) })} maxLength={200} className="field" /></Field>
      ))}
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={draft.hints.length >= 4} onClick={() => set({ hints: [...draft.hints, ""] })} className="btn">Add a hint</button>
        <button type="button" disabled={draft.hints.length <= 1} onClick={() => set({ hints: draft.hints.slice(0, -1) })} className="btn btn-quiet">Remove the last hint</button>
      </div>
    </div>
  );
}

/** What players keep: shown after winning and when revising. */
export function LessonForm({ draft, set }: Props) {
  const { lesson } = draft;
  const change = (part: Partial<Draft["lesson"]>) => set({ lesson: { ...lesson, ...part } });
  const ask = (i: number, part: Partial<Draft["lesson"]["quiz"][number]>) => change({ quiz: swap(lesson.quiz, i, { ...lesson.quiz[i], ...part }) });
  return (
    <div className="grid gap-4">
      <Field label="What to remember"><textarea rows={2} value={lesson.idea} onChange={(e) => change({ idea: e.target.value })} maxLength={200} className="field" /></Field>
      <Field label="Time complexity" help="Such as O(n) or O(n log n)."><input value={lesson.time} onChange={(e) => change({ time: e.target.value })} className="field" /></Field>
      <Field label="How to spot it" help="What a problem looks like that needs this."><textarea rows={2} value={lesson.spot} onChange={(e) => change({ spot: e.target.value })} maxLength={200} className="field" /></Field>
      <Field label="Classic mistake"><textarea rows={2} value={lesson.trap} onChange={(e) => change({ trap: e.target.value })} maxLength={200} className="field" /></Field>
      {lesson.quiz.map((item, i) => (
        <fieldset key={i} className="slot grid gap-3 p-3 sm:p-4">
          <legend className="px-1 font-pixel text-lg text-amber">Question {i + 1}</legend>
          <Field label="Question"><input value={item.q} onChange={(e) => ask(i, { q: e.target.value })} maxLength={140} className="field" /></Field>
          <div className="grid gap-2">
            <p className="font-semibold">Options <span className="text-sm font-normal text-muted">Mark the right one.</span></p>
            {item.options.map((option, k) => (
              <div key={k} className="flex items-center gap-2">
                <label className="grid size-11 shrink-0 place-items-center"><input type="radio" name={`answer-${i}`} checked={item.answer === k} onChange={() => ask(i, { answer: k })} aria-label={`Option ${k + 1} is right`} className="size-5 accent-mint" /></label>
                <input value={option} onChange={(e) => ask(i, { options: swap(item.options, k, e.target.value) })} maxLength={80} aria-label={`Question ${i + 1}, option ${k + 1}`} className="field" />
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={item.options.length >= 4} onClick={() => ask(i, { options: [...item.options, ""] })} className="btn btn-quiet px-3">Add an option</button>
              <button type="button" disabled={item.options.length <= 2} onClick={() => ask(i, { options: item.options.slice(0, -1), answer: Math.min(item.answer, item.options.length - 2) })} className="btn btn-quiet px-3">Remove the last option</button>
            </div>
          </div>
          <Field label="Why it is right"><input value={item.why} onChange={(e) => ask(i, { why: e.target.value })} maxLength={160} className="field" /></Field>
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={lesson.quiz.length >= 4} onClick={() => change({ quiz: [...lesson.quiz, { q: "", options: ["", ""], answer: 0, why: "" }] })} className="btn">Add a question</button>
        <button type="button" disabled={lesson.quiz.length <= 2} onClick={() => change({ quiz: lesson.quiz.slice(0, -1) })} className="btn btn-quiet">Remove the last question</button>
      </div>
    </div>
  );
}
