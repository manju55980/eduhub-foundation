import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { evaluateBuild } from "../supabase/functions/_shared/eval-gate.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const levels = readFileSync(
  resolve(root, "docs/assessment-3/level-accuracy-comparison.md"),
  "utf8",
);
const result = evaluateBuild(readRun(resolve(root, "docs/assessment-4/hybrid-rag.json")), levels);

console.log(
  `Noisy Hit@5 ${result.vectorHitAt5 ?? "missing"} / ${result.rerankedHitAt5 ?? "missing"}. Judged faithfulness ${result.judgedFaithfulness ?? "missing"}. Macro F1 ${result.geminiF1 ?? "missing"} / ${result.ollamaF1 ?? "missing"}.`,
);
if (!result.ok) {
  for (const failure of result.failures) console.error(failure);
  process.exit(1);
}
console.log("Eval gate passed.");

function readRun(path: string) {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as unknown;
  } catch {
    return null;
  }
}
