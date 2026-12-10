# Assessment 4 review

Live app: [https://eduhub-foundation.vercel.app/](https://eduhub-foundation.vercel.app/). Repository: [manju55980/eduhub-foundation](https://github.com/manju55980/eduhub-foundation). The brief is [assessment-4.md](../../specs/assessment-4/assessment-4.md). The Decision Log is [decision-log.md](../assessment-4/decision-log.md).

One reviewer. The sheet is an AI review for the tech lead to confirm or edit. It scores the 7 December 2026 build, marked late, against the multi-agent tutor brief shared 23 November 2026. The reviewer checked `docs/assessment-4`, `ai-tutor`, `completion-webhook`, and CI. The score is **74 / 110**. The sheet label is Good.

This file records that review. It does not change the app. The follow-up is specified in [student-review-follow-up.md](../../specs/features/student/student-review-follow-up.md).

## Score

The six criteria sum to 69. Ambition adds 2. The written comment scores the two bonuses together at 5/10, and 69 + 5 = 74. The polish line in the pasted sheet is the digit 5 and does not show a denominator.

| Criterion                            |        Marks |
| ------------------------------------ | -----------: |
| Feature works end-to-end             |      17 / 25 |
| Technical depth and correct approach |      14 / 20 |
| Evaluation and before-after evidence |       9 / 20 |
| Free-tools constraint                |      10 / 10 |
| Tests and reliability                |       8 / 10 |
| Docs, write-up, and demo             |      11 / 15 |
| Bonus: exceptional ambition          |        2 / 5 |
| Bonus: production-grade polish       |            5 |
| **Total**                            | **74 / 110** |

## Accepted

- The course tutor is a supervisor over a planner, a retriever, and a grader. One saved trace is in the repository. After a grade, the next question is harder or easier.
- The grader refuses a verdict with no citation, and refuses confidence below 0.70. Learner text is redacted for email and phone patterns before it is sent on.
- `completion-webhook` checks a Svix signature, dedupes a completed enrollment, and retries a failed HubSpot write. This review did not call that function again.
- The build uses free tools only.
- The suite has 63 test files, including the eval-gate unit test and the hourly AI limits.
- The Decision Log and the four-minute demo script are in place.

## What lowered the score

- A live catalogue search or tutor retrieval still needs the local Ollama tunnel. The tunnel URL changes when it restarts.
- Hybrid retrieval is the rank merge in `fuseChunks`. There is no re-ranker. On the saved 90-query run, noisy Hit@5 is 0.433 for the merge and 0.867 for the vector list. All-row Hit@5 is 0.520 for the merge and 0.773 for the vector list. Those figures are in [hybrid-rag.md](../assessment-4/hybrid-rag.md).
- Faithfulness 1.000 copies words from the retrieved text. It is not a model judge.
- Macro F1 is 1.000 on all 40 held-out rows for Gemini and for Ollama `llama3.2`. The reviewer reads that set as too easy. The classifier still does not write `courses.level`.
- CI runs `eslint --fix` before `npm run lint`. A formatting error is rewritten in the job and does not fail the lint step.
- The recorded demo is the Loom from 12 November 2026. This review found no newer recording.
- The ambition bonus is 2/5.
- The scored revision is the 7 December 2026 build, and the sheet marks it late.

## Closed

- The GitHub Actions secrets `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_PUBLISHABLE_KEY` are set on the repository. The hybrid evaluation step can read them on the next push. This note did not open the secrets page again, and it did not watch a run finish.

## Due Friday 12 December 2026

1. Add a re-ranker and beat vector Hit@5 on the noisy set. The re-ranker is in the application code. The noisy-set number waits for the evaluation run.
2. Score faithfulness with an Ollama judge. The judge is in the evaluation script. The All-row number waits for that same run.
3. Make CI run the evaluation. The workflow runs the script and the gate reads its JSON. The secrets above are set. A finished green run is not recorded here yet.
4. Stop using the Cloudflare quick tunnel for a live query. Catalogue search and the tutor now embed and re-rank with Gemini. The stored notes are still the old vectors until the seed script is run. The build does not fail while that run is missing.
5. Record a 3–5 minute demo and tag the repository.

## Left as recorded

- The course-completion webhook was not called again for this score. The owner’s earlier deployment report still stands. This review does not add a new live call.
- A harder level-classifier set is not one of the five items above. Macro F1 1.000 stays the recorded weakness.
- Role passwords stay out of this repository.
