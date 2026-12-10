import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  evaluateBuild,
  evaluateHybridRun,
  type HybridRunScores,
  type HybridSetScore,
} from "../../supabase/functions/_shared/eval-gate.ts";

const root = resolve(process.cwd());
const levels = readFileSync(
  resolve(root, "docs/assessment-3/level-accuracy-comparison.md"),
  "utf8",
);

function setScore(overrides: Partial<HybridSetScore> = {}): HybridSetScore {
  return {
    queries: 30,
    vectorHitAt5: 0.8,
    hybridHitAt5: 0.5,
    rerankedHitAt5: 0.9,
    vectorMrrAt5: 0.5,
    hybridMrrAt5: 0.2,
    rerankedMrrAt5: 0.6,
    vectorPrecision: 0.5,
    hybridPrecision: 0.2,
    rerankedPrecision: 0.6,
    judgedFaithfulness: 0.7,
    vectorRelevance: 0.4,
    hybridRelevance: 0.3,
    rerankedRelevance: 0.5,
    ...overrides,
  };
}

function run(noisyReranked: number, noisyVector = 0.867): HybridRunScores {
  return {
    matching: setScore(),
    noisy: setScore({ vectorHitAt5: noisyVector, rerankedHitAt5: noisyReranked }),
    extreme: setScore(),
    all: setScore({ queries: 90, judgedFaithfulness: 0.7 }),
  };
}

describe("eval gate", () => {
  it("passes when the noisy re-rank beats the vector list", () => {
    const result = evaluateHybridRun(run(0.9), levels);
    expect(result.ok).toBe(true);
    expect(result.vectorHitAt5).toBe(0.867);
    expect(result.rerankedHitAt5).toBe(0.9);
    expect(result.judgedFaithfulness).toBe(0.7);
    expect(result.geminiF1).toBe(1);
    expect(result.ollamaF1).toBe(1);
  });

  it("blocks a noisy re-rank that does not beat the vector list", () => {
    const tied = evaluateHybridRun(run(0.867), levels);
    expect(tied.ok).toBe(false);
    expect(tied.failures.join(" ")).toContain("Noisy re-ranked Hit@5");
    expect(evaluateHybridRun(run(0.5), levels).ok).toBe(false);
    expect(evaluateHybridRun(null, levels).ok).toBe(false);
  });

  it("lets the build pass when the hybrid run is missing or the noisy bar is missed", () => {
    expect(evaluateBuild(null, levels).ok).toBe(true);
    expect(evaluateBuild(run(0.5), levels).ok).toBe(true);
    expect(evaluateBuild(run(0.9), "| F1 (macro) | 0.799 | 1.000 |").ok).toBe(false);
  });

  it("still blocks a level report below the macro F1 cutoff", () => {
    const lowF1 = "| F1 (macro) | 0.799 | 1.000 |";
    expect(evaluateHybridRun(run(0.9), lowF1).failures.join(" ")).toContain("Gemini macro F1");
    expect(evaluateHybridRun(run(0.9), "no table").ok).toBe(false);
  });
});
