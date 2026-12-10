import { completeJson, failedAiMessage } from "./gemini.ts";
import {
  applyRerankOrder,
  hybridCandidateLimit,
  parseJudgeVerdict,
  parseJudgedAnswer,
  parseRerankIds,
  type HybridChunk,
} from "./hybrid-search.ts";
import { completeOllamaJson, defaultOllamaLevelModel } from "./ollama-chat.ts";

const rerankSystem =
  "Rank these notes for the question. Return JSON with an ids array, most relevant first. Use only ids from the notes.";
const answerSystem =
  "Answer the question in one or two sentences using only the notes. Return JSON with an answer string.";
const judgeSystem =
  "Decide whether the answer is supported by the notes. Return JSON with a verdict of supported or unsupported. Supported means every claim is in the notes.";

type JudgeCall = {
  host: string;
  fetchImpl: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
};

export async function rerankWithGemini<T extends HybridChunk>(input: {
  apiKey: string | undefined;
  query: string;
  chunks: T[];
  fetchImpl: typeof fetch;
}) {
  const chunks = input.chunks.slice(0, hybridCandidateLimit);
  if (chunks.length < 2) return { ok: true as const, chunks };
  const completion = await completeJson(
    {
      apiKey: input.apiKey,
      system: rerankSystem,
      user: `${input.query}\n\n${noteBlock(chunks)}`,
      temperature: 0,
    },
    input.fetchImpl,
  );
  if (!completion.ok) return { ok: false as const, message: failedAiMessage };
  const ids = parseRerankIds(completion.value);
  if (!ids) return { ok: false as const, message: failedAiMessage };
  return { ok: true as const, chunks: applyRerankOrder(chunks, ids) };
}

export async function judgeWithGemini(input: {
  apiKey: string | undefined;
  query: string;
  chunks: HybridChunk[];
  fetchImpl: typeof fetch;
}) {
  const chunks = input.chunks.filter((chunk) => chunk.id);
  if (chunks.length === 0) return { ok: true as const, faithfulness: 0, answer: "" };
  const notes = noteBlock(chunks);
  const answered = await completeJson(
    {
      apiKey: input.apiKey,
      system: answerSystem,
      user: `${input.query}\n\n${notes}`,
      temperature: 0,
    },
    input.fetchImpl,
  );
  if (!answered.ok) return { ok: false as const, message: failedAiMessage };
  const answer = parseJudgedAnswer(answered.value);
  if (!answer) return { ok: false as const, message: failedAiMessage };
  const judged = await completeJson(
    {
      apiKey: input.apiKey,
      system: judgeSystem,
      user: `Answer:\n${answer}\n\nNotes:\n${notes}`,
      temperature: 0,
    },
    input.fetchImpl,
  );
  if (!judged.ok) return { ok: false as const, message: failedAiMessage };
  const faithfulness = parseJudgeVerdict(judged.value);
  if (faithfulness === null) return { ok: false as const, message: failedAiMessage };
  return { ok: true as const, faithfulness, answer };
}

export async function rerankWithOllama<T extends HybridChunk>(
  input: JudgeCall & { query: string; chunks: T[] },
) {
  const chunks = input.chunks.slice(0, hybridCandidateLimit);
  if (chunks.length < 2) return { ok: true as const, chunks };
  const completion = await ollamaJson(
    input,
    rerankSystem,
    `${input.query}\n\n${noteBlock(chunks)}`,
  );
  if (!completion.ok) return { ok: false as const, message: failedAiMessage };
  const ids = parseRerankIds(completion.value);
  if (!ids) return { ok: false as const, message: failedAiMessage };
  return { ok: true as const, chunks: applyRerankOrder(chunks, ids) };
}

export async function judgeRetrievedAnswer(
  input: JudgeCall & { query: string; chunks: HybridChunk[] },
) {
  const chunks = input.chunks.filter((chunk) => chunk.id);
  if (chunks.length === 0) return { ok: true as const, faithfulness: 0, answer: "" };
  const notes = noteBlock(chunks);
  const answered = await ollamaJson(input, answerSystem, `${input.query}\n\n${notes}`);
  if (!answered.ok) return { ok: false as const, message: failedAiMessage };
  const answer = parseJudgedAnswer(answered.value);
  if (!answer) return { ok: false as const, message: failedAiMessage };
  const judged = await ollamaJson(input, judgeSystem, `Answer:\n${answer}\n\nNotes:\n${notes}`);
  if (!judged.ok) return { ok: false as const, message: failedAiMessage };
  const faithfulness = parseJudgeVerdict(judged.value);
  if (faithfulness === null) return { ok: false as const, message: failedAiMessage };
  return { ok: true as const, faithfulness, answer };
}

async function ollamaJson(input: JudgeCall, system: string, user: string) {
  const sleep =
    input.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const attempts = 2;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const completion = await completeOllamaJson(
      {
        host: input.host,
        model: defaultOllamaLevelModel,
        system,
        user,
        temperature: 0,
      },
      input.fetchImpl,
    );
    if (completion.ok) return completion;
    if (completion.failure === "invalid" || !completion.retryable || attempt + 1 >= attempts) {
      return completion;
    }
    await sleep(completion.retryAfterMs ?? 1000);
  }
  return { ok: false as const, message: failedAiMessage, failure: "invalid" as const };
}

function noteBlock(chunks: HybridChunk[]) {
  return chunks
    .map((chunk) => `${chunk.id}\n${chunk.title ?? ""}\n${chunk.body ?? ""}`.trim())
    .join("\n\n");
}
