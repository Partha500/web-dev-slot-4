import type { ReactNode } from "react";

/** A label above its input, with an optional line of help. */
export function Field({ label, help, children }: { label: string; help?: ReactNode; children: ReactNode }) {
  return <label className="grid min-w-0 content-start gap-1.5"><span className="font-semibold">{label}</span>{children}{help && <span className="text-sm text-muted">{help}</span>}</label>;
}
