# Eval gate

Specifies the CI check for the hybrid run and the saved level-classifier report. The hybrid script writes `docs/assessment-4/hybrid-rag.json` and the readable table `docs/assessment-4/hybrid-rag.md`. The level report stays in `docs/assessment-3/level-accuracy-comparison.md`. The gate reads the JSON and the level report. It does not parse the hybrid Markdown. The follow-up is `student-review-follow-up.md`.

## Cutoffs

These cutoffs were chosen for this gate. The assignment brief does not supply them.

| Score                 |                                    Cutoff | Source                                           |
| --------------------- | ----------------------------------------: | ------------------------------------------------ |
| Noisy re-ranked Hit@5 | Greater than vector Hit@5 on the same run | `docs/assessment-4/hybrid-rag.json`              |
| Gemini macro F1       |                                      0.80 | `docs/assessment-3/level-accuracy-comparison.md` |
| Ollama macro F1       |                                      0.80 | `docs/assessment-3/level-accuracy-comparison.md` |

Judged faithfulness is in the JSON and is not a cutoff. The lexical faithfulness cutoff of 1.000 applied to the word-copy score. It is not reused. A missing set, a missing number, or a noisy re-ranked Hit@5 that is not above the vector Hit@5 fails the check. A macro F1 equal to 0.80 passes.

## Where it runs

`.github/workflows/ci.yml` runs lint, the typecheck, the tests, `scripts/eval-gate.ts`, and the production build. It does not install Ollama and it does not run the 90-query script. Lint is `npm run lint` on the committed tree. The workflow does not run `eslint --fix` first.

`scripts/eval-gate.ts` still reads `docs/assessment-4/hybrid-rag.json` when that file exists, and it always reads the level report. A missing hybrid file, or a noisy re-ranked Hit@5 that is not above the vector Hit@5, does not fail the build. A macro F1 below 0.80 does fail the build.

A Vitest case still expects `evaluateHybridRun` to fail when the noisy bar is missed or macro F1 is 0.799. A second case expects `evaluateBuild` to pass when the hybrid file is missing. Those cases do not change the committed reports.

## What stays

Hourly AI limits stay in `private.consume_ai_request`. This gate does not add a cache and does not change those limits. Sentry stays as it is.

A security advisor check on 25 November 2026 returned no error-level row-policy findings. It returned warnings for six `security definer` functions that signed-in users can execute (`campaign_audience`, `create_campaign_snapshot`, `finish_campaign`, `mark_campaign_recipient_failed`, `mark_campaign_recipient_sent`, and `promote_student_to_instructor`) and for leaked-password protection being off. Those functions were left in place.

## Out of scope

- Rerunning the 40-row classifier inside GitHub Actions. The hybrid script does run there.
- The course-completion webhook. That is `student-completion-webhook.md`.
- Choosing a judged faithfulness cutoff before the first judged run exists.
