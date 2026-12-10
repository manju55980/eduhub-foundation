# Review follow-up

Specifies the five changes named in `docs/overall_points/points.md`, plus the CI lint step that review named. The due date on the sheet is Friday 12 December 2026.

The merge and the gate are also described in `student-hybrid-rag.md` and `student-eval-gate.md`. This file adds no table, no column, and no screen. The re-ranker, the judge, and the CI eval are in the application code. The embed host, the recording, and the repository tag are not.

## Re-ranker

`fuseChunks` stays the rank merge. After that merge, catalogue search and the course tutor re-rank before they keep 5 rows.

The re-ranker is one Ollama `llama3.2` chat call, the model already used for the level comparison. Temperature is 0. The call receives the query and at most 10 merged chunks (`hybridCandidateLimit`), with each chunk’s id, title, and body. It returns those ids in relevance order as JSON. No new package is added.

A chunk the model omits stays after the returned ids, in merge order. A response that is not JSON, or a connection that still fails after the existing retry, fails the search the same way a failed embedding does. The student sees “The AI request failed.” The eval script exits and does not write the report.

The tutor still limits the list to this course’s chunks and FAQ chunks before the re-rank, then keeps 5. Catalogue search re-ranks the merged list and keeps 5. Both call the same function.

## Scorecard

`scripts/hybrid-rag-evaluation.ts` still uses the 90 queries in `scripts/fixtures/rag-queries.json`, still embeds with `nomic-embed-text`, and still opens a student session so row policies apply. It writes `docs/assessment-4/hybrid-rag.md` and a JSON result beside that file. The Markdown is the readable report. The gate reads the JSON.

The report keeps the vector list and the merge list, and adds the re-ranked list. Hit@5 and MRR@5 use the definitions in `student-rag-evaluation.md`.

The bar from the review is the noisy set: re-ranked Hit@5 higher than vector Hit@5 on that same run. The saved vector noisy Hit@5 is 0.867. The script prints the new number from the run. It does not copy the previous hybrid number forward.

## Faithfulness judge

The lexical helpers in `hybrid-search.ts` stay for the tests that already describe them. The report’s faithfulness column becomes an Ollama judge. The script does not call Gemini for this score.

For each query, `llama3.2` writes a short answer from the re-ranked top 5 only. A second `llama3.2` call returns `supported` or `unsupported` for that answer against those five chunks. The query scores 1 or 0. The All-row figure is the mean. Temperature is 0. Both calls return JSON. A parse failure fails the run.

The answer is the model’s answer. It is not `lexicalAnswer`.

Context precision and answer relevance stay the lexical definitions in `student-hybrid-rag.md` until a later spec changes them.

The cutoff 1.000 in `student-eval-gate.md` belongs to the lexical score. It is not reused for the judged score. This file does not choose the judged cutoff. The first judged All-row number is written in the report. The gate does not fail the build on that column until a cutoff is chosen after that run.

## CI

`.github/workflows/ci.yml` drops the `eslint --fix` step. Lint is `npm run lint` on the committed tree. A formatting error fails that step.

The eval step runs `scripts/hybrid-rag-evaluation.ts` on the runner. The gate reads the JSON that script writes. It does not parse `docs/assessment-4/hybrid-rag.md` or `docs/assessment-3/level-accuracy-comparison.md` to decide the hybrid scores.

The job installs Ollama and pulls `nomic-embed-text` and `llama3.2`. `OLLAMA_HOST` for that job is `http://127.0.0.1:11434`. The job’s Supabase URL, service-role key, and publishable key come from GitHub Actions secrets. They are not committed. The script still signs in as an existing student, as it does locally.

The build job does not install Ollama and does not run the 90-query script. A missing hybrid JSON file, or a noisy re-ranked Hit@5 that is not above the vector Hit@5, does not fail the build. Macro F1 below 0.80 still fails the build. The level-classifier check stays on the saved comparison file, at 0.80, because this follow-up does not re-run those 40 rows.

## Embeddings, without a tunnel

The owner will not run a Cloudflare quick tunnel, and will not host a model. Rebuilding the FAQ corpus is acceptable. The live query embed and the live re-rank now call Gemini. The corpus rows are still the old `nomic-embed-text` vectors until `scripts/seed-rag-chunks.ts` is run with `GEMINI_API_KEY`.

The stored rows are 768-dimension vectors from Ollama `nomic-embed-text`. A query vector has to come from the same model. The deployed functions reach that model only through `OLLAMA_HOST`. The live re-rank call uses Ollama `llama3.2` on that same host, so removing the tunnel without moving the re-rank leaves catalogue search and the tutor failing on every question.

The path to build:

1. Embed documents and queries with `embedTexts` in `supabase/functions/_shared/embeddings.ts`. That call is already `gemini-embedding-001` at 768 dimensions and it already reads `GEMINI_API_KEY`. No new secret and no new host.
2. Re-embed every `rag_chunks` row with that same call before any live query uses it. The column stays `vector(768)`. The old `nomic-embed-text` values are replaced, because a Gemini query vector against a nomic row is not a meaningful score. Fill the local embed cache first. Upsert the database only after the cache has every row. A quota stop before that leaves the current nomic rows in place.
3. Move the live re-rank call to the Gemini chat model the tutor already uses, `gemini-3.5-flash-lite`, with the same `GEMINI_API_KEY`. One JSON call, temperature 0, same id order as the Ollama re-ranker. The deployed functions then do not read `OLLAMA_HOST`.
4. The scorecard embeds and re-ranks with Gemini too, so the table describes the live path. The faithfulness judge stays Ollama `llama3.2` on the GitHub runner. That job still pulls `llama3.2`. It no longer needs `nomic-embed-text`. The runner needs a `GEMINI_API_KEY` secret. That secret is not set by this plan.

Rejected for this study setup:

- A tunnel, a virtual machine, or any other host for Ollama.
- Keyword search only. `search_knowledge_text` needs no model, and it also drops the vector comparison the review asked to beat.
- Mixing the two embedding models in one table.

## Demo and tag

After the re-ranker and the judge are in the saved report, update `docs/assessment-4/demo.md` and `docs/assessment-4/decision-log.md` so they describe this run. The 3–5 minute recording and the repository tag are the owner’s submission steps. This spec does not invent a tag name and does not store a video in the repository.

## Tests

Unit tests call the re-ranker and the judge parser with a fake response. They do not call Ollama. One case expects a non-JSON re-rank response to fail. One case expects the noisy-set comparison to fail when the re-ranked Hit@5 is not above the vector Hit@5. The existing lexical faithfulness tests stay.

## Out of scope

- A new package, a cross-encoder download, or a hosted Ollama process.
- Changing the `vector(768)` column. Replacing the stored values is the seed step, and that command has not been run.
- Rewriting `courses.level`, or replacing the 40-row classifier set.
- A second live call to `completion-webhook`.
- Choosing the judged faithfulness cutoff before the first judged run exists.
- The Dev Control Tower filing.
