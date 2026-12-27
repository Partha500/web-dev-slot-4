"use client";

import type { Expr } from "@/engine/ast";
import type { WorldOp } from "@/engine/world";
import { worlds } from "@/engine/worlds";
import type { Draft } from "@/levels/draft";
import { LOGIC_BLOCKS } from "@/levels/schema";
import { Field } from "../ui/Field";
import { Tick } from "./SceneForm";

const NAMES: Record<(typeof LOGIC_BLOCKS)[number], string> = {
  repeat: "repeat … times", count: "count from … to …", while: "while …", if: "if …", if_else: "if … else …", set: "set a variable", change: "change a variable",
  var: "variables", compare: "compare: = < >", math: "maths: + − × ÷", logic: "and, or", not: "not", again: "solve again (recursion)",
};

/** Which blocks players get. */
export function ToolboxForm({ draft, set }: { draft: Draft; set: (change: Partial<Draft>) => void }) {
  const ops = worlds[draft.world].ops as unknown as WorldOp<unknown>[];
  const starts = ops.filter((o) => o.kind === "number" && !o.args.length);
  const params = draft.params ?? [];
  const setParams = (next: typeof params) => set({ params: next.length ? next : undefined });
  const change = (i: number, part: Partial<(typeof params)[number]>) => setParams(params.map((p, k) => (k === i ? { ...p, ...part } : p)));

  return (
    <div className="grid gap-5">
      <fieldset>
        <legend className="font-semibold">Blocks of this world</legend>
        <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {ops.map((o) => <Tick key={o.name} label={o.label.replace(/%\d/g, "…")} checked={draft.ops.includes(o.name)} onChange={(on) => set({ ops: ops.map((x) => x.name).filter((n) => (n === o.name ? on : draft.ops.includes(n))) })} />)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-semibold">General blocks</legend>
        <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {LOGIC_BLOCKS.map((b) => (
            <Tick key={b} label={NAMES[b]} checked={draft.blocks.includes(b)} onChange={(on) => set({
              blocks: LOGIC_BLOCKS.filter((x) => (x === b ? on : draft.blocks.includes(x))),
              // One doesn't work without the other.
              ...(b === "again" && { params: on ? (draft.params ?? [{ name: draft.vars[0] ?? "n", start: 1 }]) : undefined, vars: on && !draft.vars.length ? ["n"] : draft.vars }),
            })} />
          ))}
        </div>
      </fieldset>
      <Field label="Variables" help="Short lowercase names, such as i, j, best. At most 6.">
        {/* Only when done typing: half a name would become a variable of its own. */}
        <input key={draft.vars.join()} defaultValue={draft.vars.join(", ")} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} onBlur={(e) => {
          const vars = [...new Set(e.target.value.split(/[\s,]+/).filter(Boolean))];
          if (vars.join() !== draft.vars.join()) set({ vars });
        }} autoCapitalize="none" autoComplete="off" className="field" />
      </Field>
      {params.length > 0 && (
        <fieldset className="slot grid gap-3 p-3 sm:p-4">
          <legend className="px-1 font-semibold">Values the program gets</legend>
          {params.map((p, i) => (
            <div key={i} className="grid grid-cols-2 gap-3">
              <Field label={`Name ${i + 1}`}><select value={p.name} onChange={(e) => change(i, { name: e.target.value })} className="field">{[...new Set([p.name, ...draft.vars])].map((v) => <option key={v}>{v}</option>)}</select></Field>
              <Field label="First value">
                <select value={JSON.stringify(p.start)} onChange={(e) => change(i, { start: JSON.parse(e.target.value) as Expr })} className="field">
                  {[...new Set([JSON.stringify(p.start), "0", "1", ...starts.map((o) => JSON.stringify({ call: o.name }))])].map((s) => {
                    const op = starts.find((o) => s === JSON.stringify({ call: o.name }));
                    return <option key={s} value={s}>{op?.label ?? s}</option>;
                  })}
                </select>
              </Field>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {params.length < 2 && <button type="button" onClick={() => setParams([...params, { name: draft.vars.find((v) => v !== params[0].name) ?? "m", start: 1 }])} className="btn btn-quiet px-3">Add a second value</button>}
            {params.length > 1 && <button type="button" onClick={() => setParams(params.slice(0, 1))} className="btn btn-quiet px-3">Remove the second value</button>}
          </div>
        </fieldset>
      )}
    </div>
  );
}
