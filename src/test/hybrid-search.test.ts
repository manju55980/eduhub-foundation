import { describe, expect, it } from "vitest";

import {
  judgeRetrievedAnswer,
  rerankWithOllama,
} from "../../supabase/functions/_shared/hybrid-judge.ts";
import {
  answerRelevance,
  applyRerankOrder,
  contextPrecision,
  faithfulness,
  fuseChunks,
  keywordQuery,
  lexicalAnswer,
  parseJudgeVerdict,
  parseRerankIds,
  type HybridChunk,
} from "../../supabase/functions/_shared/hybrid-search.ts";

function chunk(id: string, title: string, body = ""): HybridChunk {
  return {
    id,
    sourceType: "faq",
    title,
    body,
    courseId: null,
    similarity: 0.5,
  };
}

describe("hybrid search", () => {
  it("builds an or query from the longer words", () => {
    expect(keywordQuery("What is a Prompt engineering tip?")).toBe(
      "what or prompt or engineering or tip",
    );
  });

  it("ranks a row that is in both lists and shares the query words first", () => {
    const vector = [chunk("a", "Other topic"), chunk("b", "Prompt engineering")];
    const text = [chunk("b", "Prompt engineering"), chunk("c", "Prompt notes")];
    const fused = fuseChunks(vector, text, "prompt engineering");
    expect(fused.map((row) => row.id)).toEqual(["b", "a", "c"]);
    expect(fused[0]?.similarity).toBe(0.5);
  });

  it("scores context precision from the expected key", () => {
    expect(contextPrecision(["faq:0001"], ["faq:0002", "faq:0001"])).toBe(0.5);
    expect(contextPrecision([], ["faq:0001"])).toBeNull();
  });

  it("scores an answer copied from the retrieved text", () => {
    const answer = lexicalAnswer("prompt engineering", [
      "Prompt engineering starts with a clear task.",
    ]);
    expect(faithfulness(answer, ["Prompt engineering starts with a clear task."])).toBe(1);
    expect(answerRelevance("prompt engineering", answer)).toBe(1);
  });

  it("keeps an omitted chunk after the ids the model returned", () => {
    const chunks = [chunk("a", "A"), chunk("b", "B"), chunk("c", "C")];
    expect(parseRerankIds({ ids: ["b", "b"] })).toEqual(["b", "b"]);
    expect(applyRerankOrder(chunks, ["b"]).map((row) => row.id)).toEqual(["b", "a", "c"]);
    expect(parseRerankIds({ ids: [1] })).toBeNull();
    expect(parseJudgeVerdict({ verdict: "supported" })).toBe(1);
    expect(parseJudgeVerdict({ verdict: "unsupported" })).toBe(0);
    expect(parseJudgeVerdict({ verdict: "maybe" })).toBeNull();
  });
});

describe("ollama re-ranker and judge", () => {
  function chat(content: string, status = 200) {
    return new Response(JSON.stringify({ message: { content } }), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }

  it("orders chunks from the model ids", async () => {
    const fetchImpl = async () => chat(JSON.stringify({ ids: ["b", "a"] }));
    const ranked = await rerankWithOllama({
      host: "http://127.0.0.1:11434",
      query: "prompt",
      chunks: [chunk("a", "A"), chunk("b", "B")],
      fetchImpl,
    });
    expect(ranked.ok).toBe(true);
    if (ranked.ok) expect(ranked.chunks.map((row) => row.id)).toEqual(["b", "a"]);
  });

  it("fails when the re-rank response is not JSON", async () => {
    const ranked = await rerankWithOllama({
      host: "http://127.0.0.1:11434",
      query: "prompt",
      chunks: [chunk("a", "A"), chunk("b", "B")],
      fetchImpl: async () => chat("not json"),
    });
    expect(ranked).toEqual({ ok: false, message: "The AI request failed." });
  });

  it("scores a supported answer from the judge JSON", async () => {
    const replies = [
      JSON.stringify({ answer: "A prompt states the task." }),
      JSON.stringify({ verdict: "supported" }),
    ];
    const judged = await judgeRetrievedAnswer({
      host: "http://127.0.0.1:11434",
      query: "What is a prompt?",
      chunks: [chunk("a", "Prompt", "A prompt states the task.")],
      fetchImpl: async () => chat(replies.shift() ?? ""),
    });
    expect(judged).toEqual({
      ok: true,
      faithfulness: 1,
      answer: "A prompt states the task.",
    });
  });
});
