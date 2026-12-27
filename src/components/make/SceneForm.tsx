"use client";

import { useState } from "react";
import type { WorldId } from "@/engine/worlds";
import type { DraftTest } from "@/levels/draft";
import { Field } from "../ui/Field";
import { PixelIcon } from "../ui/PixelIcon";

type Input = DraftTest["input"];
interface Props {
  input: Input;
  onChange: (input: Input) => void;
}

/** The parts of one scene. Each world has its own. */
export function SceneForm({ world, ...props }: Props & { world: WorldId }) {
  switch (world) {
    case "row": return <RowForm {...props} />;
    case "canteen": return <CanteenForm {...props} />;
    case "campus": return <CampusForm {...props} />;
    case "city": return <CityForm {...props} />;
  }
}

/** Text that stands for something else. What was typed stays, even while it makes no sense yet. */
function Parsed<T>({ label, help, value, show, read, onChange }: { label: string; help: string; value: T; show: (value: T) => string; read: (text: string) => T; onChange: (value: T) => void }) {
  const [text, setText] = useState(() => show(value));
  return (
    <Field label={label} help={help}>
      <input value={text} onChange={(e) => { setText(e.target.value); onChange(read(e.target.value)); }} autoComplete="off" className="field" />
    </Field>
  );
}

const numbers = (text: string) => (text.match(/-?\d+/g) ?? []).map(Number);

export function NumberField({ label, help, value, onChange, min = 1 }: { label: string; help?: string; value: number | undefined; onChange: (value: number | undefined) => void; min?: number }) {
  return (
    <Field label={label} help={help}>
      <input type="number" inputMode="numeric" min={min} value={value ?? ""} onChange={(e) => onChange(Number.isNaN(e.target.valueAsNumber) ? undefined : Math.trunc(e.target.valueAsNumber))} className="field" />
    </Field>
  );
}

export function Tick({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5 shrink-0 accent-mint" />{label}</label>;
}

function RowForm({ input, onChange }: Props) {
  const set = (change: Input) => onChange({ ...input, ...change });
  const ranges = (input.ranges ?? []) as [number, number][];
  return (
    <div className="grid gap-4">
      <Parsed label="Numbers in the row" help="2 to 9 numbers from 1 to 99, such as 4, 2, 7." value={input.values as number[]} show={(v) => v.join(", ")} read={numbers} onChange={(values) => set({ values })} />
      <div className="grid gap-x-6 sm:grid-cols-2">
        <Tick label="Cover the numbers at first" checked={input.hidden === true} onChange={(on) => set({ hidden: on || undefined })} />
        <Tick label="Notes under the seats" checked={input.notes === true} onChange={(on) => set({ notes: on || undefined })} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField label="Wanted number (optional)" value={input.target as number | undefined} onChange={(target) => set({ target })} />
        <Parsed
          label="Ranges (optional)" help="First and last seat, such as 1-3, 2-5." value={ranges}
          show={(v) => v.map((r) => r.join("-")).join(", ")}
          read={(text) => [...text.matchAll(/(\d+)\s*-\s*(\d+)/g)].map((m): [number, number] => [Number(m[1]), Number(m[2])])}
          onChange={(list) => set({ ranges: list.length ? list : undefined })}
        />
      </div>
    </div>
  );
}

const SHOWS = [["trays", "Trays"], ["people", "People"], ["lids", "Lids"]] as const;

function CanteenForm({ input, onChange }: Props) {
  const lids = input.show === "lids";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="What waits in the line">
        <select value={input.show as string} className="field" onChange={(e) => {
          const show = e.target.value;
          if ((show === "lids") === lids) onChange({ ...input, show });
          else onChange({ show, values: show === "lids" ? "()[]" : [3, 1, 2] });
        }}>
          {SHOWS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </Field>
      {lids
        ? <Parsed key="lids" label="Lids" help="1 to 8 of ( ) [ ] { }" value={input.values as string} show={(v) => v} read={(text) => text.replace(/\s/g, "")} onChange={(values) => onChange({ ...input, values })} />
        : <Parsed key="numbers" label="Numbers in the line" help="1 to 8 numbers from 1 to 99." value={input.values as number[]} show={(v) => v.join(", ")} read={numbers} onChange={(values) => onChange({ ...input, values })} />}
    </div>
  );
}

const ROOMS = { ".": { name: "room", next: "#", look: "bg-[#d8b27a]" }, "#": { name: "wall", next: "D", look: "bg-[#33434a]" }, D: { name: "door", next: ".", look: "bg-coral text-bg-deep" } } as const;

function CampusForm({ input, onChange }: Props) {
  const map = input.map as string[];
  const width = map[0].length;
  const resize = (w: number, h: number) => onChange({ map: Array.from({ length: h }, (_, y) => (map[y] ?? "").padEnd(w, ".").slice(0, w)) });
  return (
    <div className="grid gap-4">
      <div>
        <p className="font-semibold">Map</p>
        <p className="mb-2 text-sm text-muted">Tap a square to change it: room, wall, door.</p>
        <div className="overflow-x-auto pb-1">
          <div className="grid w-max gap-0.5" role="group" aria-label="Map">
            {map.map((line, y) => (
              <div key={y} className="flex gap-0.5">
                {[...line].map((c, x) => {
                  const room = ROOMS[c as keyof typeof ROOMS];
                  return (
                    <button
                      key={x} type="button" aria-label={`Row ${y + 1}, column ${x + 1}: ${room.name}`}
                      onClick={() => onChange({ map: map.map((l, k) => (k === y ? l.slice(0, x) + room.next + l.slice(x + 1) : l)) })}
                      className={`size-11 border border-bg-deep text-sm font-bold ${room.look}`}
                    >
                      {c === "D" ? "Door" : ""}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Columns"><select value={width} onChange={(e) => resize(Number(e.target.value), map.length)} className="field">{[2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}</select></Field>
        <Field label="Rows"><select value={map.length} onChange={(e) => resize(width, Number(e.target.value))} className="field">{[2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></Field>
      </div>
    </div>
  );
}

function CityForm({ input, onChange }: Props) {
  const places = input.places as [number, number][];
  const roads = input.roads as [number, number, number][];
  const set = (change: Input) => onChange({ ...input, ...change });
  const at = (x: number, y: number) => places.findIndex(([px, py]) => px === x && py === y);

  function toggle(x: number, y: number) {
    const k = at(x, y);
    if (k < 0) return set({ places: [...places, [x, y]] });
    // Later places move up by one, and so do their roads.
    const moved = (p: number) => (p > k + 1 ? p - 1 : p);
    const target = input.target as number | undefined;
    set({
      places: places.filter((_, i) => i !== k),
      roads: roads.filter(([a, b]) => a !== k + 1 && b !== k + 1).map(([a, b, n]) => [moved(a), moved(b), n]),
      target: target === k + 1 ? undefined : target && moved(target),
    });
  }

  const change = (i: number, part: number, value: number) => set({ roads: roads.map((r, k) => (k === i ? r.map((v, p) => (p === part ? value : v)) : r)) });
  return (
    <div className="grid gap-5">
      <div>
        <p className="font-semibold">Places</p>
        <p className="mb-2 text-sm text-muted">Tap a square to add or remove a place. The first one is the start.</p>
        <div className="overflow-x-auto pb-1">
          <div className="grid w-max grid-cols-7 gap-0.5" role="group" aria-label="Places">
            {[0, 1, 2].flatMap((y) => [0, 1, 2, 3, 4, 5, 6].map((x) => {
              const k = at(x, y);
              return <button key={`${x}-${y}`} type="button" aria-label={k < 0 ? `Add a place in row ${y + 1}, column ${x + 1}` : `Remove place ${k + 1}`} onClick={() => toggle(x, y)} className={`slot size-11 font-bold ${k < 0 ? "" : "slot-active"}`}>{k < 0 ? "" : k + 1}</button>;
            }))}
          </div>
        </div>
      </div>
      <fieldset>
        <legend className="font-semibold">Roads</legend>
        {roads.length > 0 && <p aria-hidden="true" className="mt-1 grid grid-cols-[1fr_1fr_1fr_2.75rem] gap-2 text-sm text-muted"><span>From</span><span>To</span><span>Length</span></p>}
        <ul className="mt-1 grid gap-2">
          {roads.map((road, i) => (
            <li key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2">
              {[0, 1].map((part) => (
                <select key={part} aria-label={`Road ${i + 1} ${part ? "to" : "from"}`} value={road[part]} onChange={(e) => change(i, part, Number(e.target.value))} className="field">
                  {places.map((_, p) => <option key={p} value={p + 1}>{p + 1}</option>)}
                </select>
              ))}
              <input type="number" inputMode="numeric" min={1} max={99} aria-label={`Length of road ${i + 1}`} value={road[2] || ""} onChange={(e) => change(i, 2, Math.trunc(e.target.valueAsNumber) || 0)} className="field" />
              <button type="button" aria-label={`Remove road ${i + 1}`} onClick={() => set({ roads: roads.filter((_, k) => k !== i) })} className="btn btn-quiet btn-icon"><PixelIcon name="cross" /></button>
            </li>
          ))}
        </ul>
        <button type="button" disabled={places.length < 2} onClick={() => set({ roads: [...roads, [Math.max(1, places.length - 1), places.length, 1]] })} className="btn mt-3">Add a road</button>
      </fieldset>
      <Field label="Target (optional)" help="For levels that look for a way to one place.">
        <select value={(input.target as number | undefined) ?? ""} onChange={(e) => set({ target: e.target.value ? Number(e.target.value) : undefined })} className="field">
          <option value="">None</option>
          {places.map((_, p) => <option key={p} value={p + 1}>Place {p + 1}</option>)}
        </select>
      </Field>
    </div>
  );
}
