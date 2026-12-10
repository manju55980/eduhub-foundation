# Assessment 4 demo

About four minutes. Live app: [https://eduhub-foundation.vercel.app/](https://eduhub-foundation.vercel.app/). Sign in as the student who is already enrolled in **Advanced Developer Documentation and Process Mastery**. Do not read a password out of this file.

`npm run demo:assessment-4` checks that the saved tutor trace and the two score reports are still in place, then prints this order. It does not call Gemini or Ollama.

If the embed tunnel on this computer is down, or Gemini is busy, skip the live clicks and read the saved trace in `docs/assessment-4/tutor-trace.md`. That file is a real `ai-tutor` call from 26 November 2026.

## 0:00 Course tutor

Open My Courses, then that course. The card is **Check an answer**, under Study Companion. It is not a sidebar item and it is not the Learning Assistant.

Say: the function is the supervisor. It plans lessons from this course, retrieves notes, then asks one question. A later click grades the answer. Confidence below 0.70, or a verdict with no citation, is refused.

Choose **Give me a question**. The label is **Starting question**. The lesson text used to write the question stays hidden.

## 1:10 Grade

If the live question arrives, answer with one sentence from the notes: a 10x developer writes a 5-minute setup guide once, instead of repeating the same Slack reply. Choose **Check my answer**.

Point at three blocks: Plan, Retrieved context, and Feedback. The verdict is `supported`, `partial`, or `unsupported`, with the cited titles. No number is shown, and no submission is written.

If the live call does not return, open `docs/assessment-4/tutor-trace.md` and read this instead. The question asked what a 10x developer writes once. The plan listed six lessons. The retrieved notes included “The 10x Mindset: Documentation as Leverage.” The answer talked about living READMEs. The verdict was **unsupported**, citing that setup-guide lesson.

## 2:20 Harder or easier

On a successful grade, choose **Give me another question**. The label is **Harder than the last question** after `supported`, and **Easier than the last question** after `partial` or `unsupported`. The earlier grade stays on screen, so the before and the after are the two questions. The course level and the lessons are not rewritten.

## 3:00 Scores and the CI gate

Open `docs/assessment-4/hybrid-rag.md` beside `docs/assessment-2/rag-evaluation.md`. Same 90 questions. Vector is the first 5 rows from `match_knowledge`. Hybrid is the rank merge. Re-ranked is that list after one Ollama `llama3.2` call. The gate reads `hybrid-rag.json` and fails when noisy re-ranked Hit@5 is not above vector Hit@5 on that run.

The 7 December merge, before this re-ranker, scored All-row Hit@5 0.520 against vector 0.773. Read the Re-ranked Hit@5 column from the latest script run. Do not quote 0.520 as the re-ranked score.

Judged faithfulness is an Ollama `llama3.2` answer written from the re-ranked notes, then a second call that marks it supported or unsupported. The All-row figure is the mean. It is not a word-copy score, and it is not a gate cutoff yet.

The held-out level classifier is macro F1 1.000 on all 40 rows, in `docs/assessment-3/level-accuracy-comparison.md`. GitHub Actions runs lint, the tests, and the production build. It does not install Ollama. The build fails when either macro F1 is below 0.80. A missing hybrid run, or a noisy re-ranked Hit@5 that does not beat the vector list, does not fail the build. A unit test with macro F1 0.799 shows that cutoff blocking. The earlier passing run on main, [CI run 9](https://github.com/manju55980/eduhub-foundation/actions/runs/45598494854), read the saved Markdown.

## Leave out

- The course-completion webhook. It is deployed, as reported, and this four-minute script does not call it. Resend still records opened and failed mail only.
- A fine-tuned model. The classifier is the existing Gemini and Ollama comparison.
- A stable public tunnel URL. It changes when the tunnel restarts.
- Reading the Decision Log aloud. It is `decision-log.md`. The Dev Control Tower filing is not in this demo.
