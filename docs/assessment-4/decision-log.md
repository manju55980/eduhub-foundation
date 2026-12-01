# Assessment 4 decision log

Live app: [https://eduhub-foundation.vercel.app/](https://eduhub-foundation.vercel.app/). Repository: [manju55980/eduhub-foundation](https://github.com/manju55980/eduhub-foundation). The four-minute demo is [demo.md](demo.md). Role passwords stay out of this repository.

## Done

- The course tutor is one supervisor, `ai-tutor`, over a planner, a retriever, and a grader. One live trace is in [tutor-trace.md](tutor-trace.md). Confidence below 0.70, or a verdict with no citation, is refused.
- Catalogue search and the tutor merge vector rows with English full-text rows. The scores sit beside the Assessment 2 table in [hybrid-rag.md](hybrid-rag.md). All-row faithfulness is 1.000 for both lists.
- Gemini and Ollama `llama3.2` each score macro F1 1.000 on all 40 held-out rows. A supported answer makes the next tutor question harder. A partial or unsupported answer makes it easier.
- `completion-webhook` checks a Svix signature, upserts one HubSpot contact per completed enrollment, and tries a failed write again. A second delivery does not call HubSpot. The owner reports that this function is deployed. This log did not repeat a live completion call.
- GitHub Actions runs `scripts/eval-gate.ts` on the saved reports. The build fails when All-row faithfulness is below 1.000 or either macro F1 is below 0.80. The passing run on main is [CI run 9](https://github.com/manju55980/eduhub-foundation/actions/runs/45598494854). A unit test with a lower score shows the gate blocking.

## Cut

- No fine-tuned model. The classifier is the existing Gemini and Ollama comparison, and it does not write `courses.level`.
- Faithfulness, answer relevance, and context precision copy words from the retrieved text. They do not call a judge model.
- Hybrid Hit@5 on all 90 queries is 0.520. Vector Hit@5 is 0.773. The keyword list pulled other notes above the nearest vector neighbour. Those numbers stay.
- The course title is not sent to HubSpot. The contact lifecycle is set to `customer`. No custom property was created.
- `resend-webhook` still records opened and failed mail only.

## Reflect

The strongest piece is the saved tutor trace together with a CI gate that reads the saved reports and does not call a model. With more time, the next step is a model judge for faithfulness, and a stable embed host so live retrieval does not depend on a tunnel that changes when it restarts.
