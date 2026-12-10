export const classifierF1Threshold = 0.8;

const setNames = ["matching", "noisy", "extreme", "all"] as const;
const scoreFields = [
  "queries",
  "vectorHitAt5",
  "hybridHitAt5",
  "rerankedHitAt5",
  "vectorMrrAt5",
  "hybridMrrAt5",
  "rerankedMrrAt5",
  "vectorPrecision",
  "hybridPrecision",
  "rerankedPrecision",
  "judgedFaithfulness",
  "vectorRelevance",
  "hybridRelevance",
  "rerankedRelevance",
] as const;

export type HybridSetName = (typeof setNames)[number];
export type HybridSetScore = Record<(typeof scoreFields)[number], number>;
export type HybridRunScores = Record<HybridSetName, HybridSetScore>;

export type GateResult = {
  ok: boolean;
  failures: string[];
  vectorHitAt5: number | null;
  rerankedHitAt5: number | null;
  judgedFaithfulness: number | null;
  geminiF1: number | null;
  ollamaF1: number | null;
};

export function parseHybridRun(
  value: unknown,
): { ok: true; scores: HybridRunScores } | { ok: false; message: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, message: "The hybrid run JSON is missing." };
  }
  const record = value as Record<string, unknown>;
  const scores = {} as HybridRunScores;
  for (const name of setNames) {
    const row = record[name];
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      return { ok: false, message: `The hybrid run has no ${name} set.` };
    }
    const cells = row as Record<string, unknown>;
    const parsed = {} as HybridSetScore;
    for (const field of scoreFields) {
      const number = cells[field];
      if (typeof number !== "number" || !Number.isFinite(number)) {
        return { ok: false, message: `The hybrid run ${name} set has no ${field}.` };
      }
      parsed[field] = number;
    }
    scores[name] = parsed;
  }
  return { ok: true, scores };
}

export function evaluateBuild(value: unknown, levelMarkdown: string): GateResult {
  const scored = evaluateHybridRun(value, levelMarkdown);
  const failures = scored.failures.filter(
    (failure) => !failure.startsWith("Noisy re-ranked") && !failure.startsWith("The hybrid run"),
  );
  return { ...scored, failures, ok: failures.length === 0 };
}

export function evaluateHybridRun(value: unknown, levelMarkdown: string): GateResult {
  const failures: string[] = [];
  const run = parseHybridRun(value);
  const f1 = readClassifierF1(levelMarkdown);
  if (!run.ok) failures.push(run.message);
  if (!f1.ok) failures.push(f1.message);
  if (run.ok && !(run.scores.noisy.rerankedHitAt5 > run.scores.noisy.vectorHitAt5)) {
    failures.push(
      `Noisy re-ranked Hit@5 ${run.scores.noisy.rerankedHitAt5.toFixed(3)} is not above vector Hit@5 ${run.scores.noisy.vectorHitAt5.toFixed(3)}.`,
    );
  }
  if (f1.ok && f1.gemini < classifierF1Threshold) {
    failures.push(`Gemini macro F1 ${f1.gemini.toFixed(3)} is below 0.800.`);
  }
  if (f1.ok && f1.ollama < classifierF1Threshold) {
    failures.push(`Ollama macro F1 ${f1.ollama.toFixed(3)} is below 0.800.`);
  }
  return {
    ok: failures.length === 0,
    failures,
    vectorHitAt5: run.ok ? run.scores.noisy.vectorHitAt5 : null,
    rerankedHitAt5: run.ok ? run.scores.noisy.rerankedHitAt5 : null,
    judgedFaithfulness: run.ok ? run.scores.all.judgedFaithfulness : null,
    geminiF1: f1.ok ? f1.gemini : null,
    ollamaF1: f1.ok ? f1.ollama : null,
  };
}

function readClassifierF1(markdown: string) {
  const line = markdown.split(/\r?\n/).find((row) => /^\|\s*F1 \(macro\)\s*\|/.test(row));
  if (!line) return { ok: false as const, message: "The level report has no macro F1 row." };
  const cells = line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());
  const gemini = Number(cells[1]);
  const ollama = Number(cells[2]);
  if (!Number.isFinite(gemini) || !Number.isFinite(ollama)) {
    return { ok: false as const, message: "The level report has no macro F1 scores." };
  }
  return { ok: true as const, gemini, ollama };
}
