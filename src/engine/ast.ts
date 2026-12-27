/**
 * A player's program as plain data. Blocks are converted to this shape, and
 * the interpreter, the code export and the level files all use it.
 * `id` is the id of the block a node came from, so the UI can highlight it.
 */
export type ArithmeticOp = "+" | "-" | "*" | "/";
export type CompareOp = "<" | "<=" | "==" | "!=" | ">=" | ">";
export type LogicOp = "and" | "or";

export type Expr =
  | number
  | { id?: string; var: string }
  | { id?: string; op: ArithmeticOp | CompareOp | LogicOp; a: Expr; b: Expr }
  | { id?: string; not: Expr }
  | { id?: string; call: string; args?: Expr[] }
  /** An empty slot. Running it stops the program with a friendly message. */
  | { id?: string; hole: true };

export type Stmt =
  | { id?: string; do: "repeat"; times: Expr; body: Stmt[] }
  | { id?: string; do: "count"; var: string; from: Expr; to: Expr; body: Stmt[] }
  | { id?: string; do: "while"; cond: Expr; body: Stmt[] }
  | { id?: string; do: "if"; cond: Expr; then: Stmt[]; else?: Stmt[] }
  | { id?: string; do: "set"; var: string; value: Expr }
  | { id?: string; do: "change"; var: string; by: Expr }
  | { id?: string; do: "call"; call: string; args?: Expr[] }
  /** Runs the whole program again with other values: recursion. */
  | { id?: string; do: "again"; args: Expr[] };

export type Program = Stmt[];

/**
 * A value the program is given. With these, a program is a function called
 * `solve`: each call has its own variables, and `again` calls it once more.
 */
export interface Param {
  name: string;
  /** Its value in the first call. */
  start: Expr;
}

export const ARITHMETIC_OPS: readonly ArithmeticOp[] = ["+", "-", "*", "/"];
export const COMPARE_OPS: readonly CompareOp[] = ["<", "<=", "==", "!=", ">=", ">"];
export const LOGIC_OPS: readonly LogicOp[] = ["and", "or"];

/** Number of statement blocks. Values inside slots are free, so stars reward structure. */
export function countBlocks(program: Program): number {
  let total = 0;
  for (const s of program) {
    total += 1;
    if (s.do === "if") total += countBlocks(s.then) + countBlocks(s.else ?? []);
    else if ("body" in s) total += countBlocks(s.body);
  }
  return total;
}
