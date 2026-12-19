# EE06 testing plan — Jeremiah and Muktar

**Status:** The pair agreed that Muktar tests Jeremiah's price update flow and Jeremiah tests Muktar's quote and enquiry flow. The separate EE06 convention requires Jest and colocated `.test.ts` files. We will compare conclusions only after recording our own investigation evidence.

## 1. Agree who tests whose code

| Code under test | Main author | Test author and reviewer of behaviour |
| --- | --- | --- |
| `src/quote.ts`, `src/render-workshop.ts`, `src/repair-form.ts`, `src/validate-workshop.ts`, the estimator in `src/script.ts`, and the customer-facing catalogue | Muktar | Jeremiah |
| `src/price-update.ts` and its request flow | Jeremiah | Muktar |

The pair confirmed this ownership split. Both of us may inspect the whole customer journey. The table assigns the tests we deliver, not the conclusions we must reach.

**Question to settle first:** The new brief says Kwame can update prices himself. The current site says its price form prepares a WhatsApp draft and a developer publishes the change. We should acknowledge this mismatch and agree what the existing feature is meant to do for this lab. We should not claim that the form publishes prices when it does not.

## 2. Investigate separately, before deciding on a fault

Each person reads the other's code before discussing it, then writes `docs/ee06/<name>/investigation.md`. Record:

1. What the customer reported, what is known, and what remains unknown.
2. Specific hypotheses, without selecting a favourite in advance: a firm-looking price, a subtotal read as a final quote, a bike type or service choice, work discovered on inspection, an old tab, or an outdated published price.
3. A scenario table with the catalogue value, bike and service selected, route through the page, wording shown, expected meaning, and observed result. Cover the service card, estimator option, subtotal, detailed breakdown, and prepared enquiry for the same job.
4. Fixed-price, bike-dependent, inspection-only, mixed-work, and “Other / not sure” cases where relevant. Check a page left open across an update if it is reproducible.
5. A conclusion supported by evidence: fault found, no fault in the checked paths, or unresolved. If the customer's exact session cannot be reconstructed, say what evidence is missing and limit the conclusion accordingly.

Ask Kwame for the service, bike type, date and time, the price he saw, and any screenshot or saved message. We can compare our independent findings after we have recorded them. There is no required number of reproduction attempts; each attempt must answer a distinct question.

## 3. Choose the smallest test setup that works

The original repository ran `node --test tests/*.test.js` and had no Jest configuration. The pair confirmed that EE06 requires Jest and colocated `.test.ts` files. Muktar added the minimal Jest setup in a focused commit on the price-update test branch; it remains subject to review before merge. The existing Node tests still run through `npm test`.

The test PR must prove that the chosen runner executes TypeScript tests with this project's ESM imports, that DOM tests have a realistic environment, that existing tests still run, and that `npm test`, lint, formatting, typecheck, build, and CI pass from a clean install. Include test files in lint and formatting. Remove a smoke test only if it asserts no useful behaviour. Keep the old Node tests until their replacement is reviewed.

Random order and repeat runs can expose shared-state bugs; they do not prove a test would catch a broken price.

## 4. Write tests against the other person's behaviour

Jeremiah's tests should protect the price customers actually see and carry forward: pricing kind and bike rule, inclusion and inspection handling, card and estimator wording, subtotal versus final-price wording, and the enquiry breakdown. Include a DOM path so a correct pure quote function cannot hide a misleading page label.

Muktar's tests should protect the price-update flow: fields generated from the catalogue, which services are deliberately absent, amount validation, preview and unchanged values, the prepared message, the selected recipient step, and the fact that preparing a draft does not publish a price. Test the behaviour the current form promises; record the publishing limitation separately.

Use representative cases and boundaries, not a file or test count target. Assert visible output or meaningful state changes. Mock external boundaries such as time, storage, clipboard, popup/navigation, or network only when a case needs them. Reset test state. A multi-step customer journey may need several actions in one test.

For each proposed test, ask: **What realistic code change would make this fail, and what customer mistake would that change cause?** Try a few deliberate changes against important tests, then undo them. Delete or improve tests that keep passing when their claimed behaviour breaks.

### If we find a real fault

The person assigned to test that area commits a failing regression test first and records its failing output. Then commit the smallest fix separately and record the passing result. The code's author reviews the fix. If a fault is found outside a person's assigned area, coordinate so the appropriate cross-test still appears first. Do not rewrite history after review has begun.

## 5. Add the further test after comparing coverage

After both test sets are visible, identify **one new case neither of us covered**. Add a test that fails when that case breaks. Explain who would encounter it, why the existing tests missed it, and why it was worth adding. We should not preselect this case now, because then it would no longer be a newly discovered gap.

## 6. Explain coverage and review the pair's tests

Each person writes `docs/ee06/<name>/coverage.md` explaining what their tests protect, what remains untested, what the mocks assume, and the most important remaining gap. Coverage percentages may be recorded if useful, but never presented as proof of safety.

On the partner's PR, review the tests against code you wrote. For each meaningful test or group, say what behaviour it claims, what break you tried or reasoned through, and whether the assertion would fail. Flag a false-passing test or a missing critical customer path as **Blocking**; label lower-risk additions **Optional**. Explain the practical consequence. Use the repository PR template and add a final review summary.

## 7. Branches, checks, and submission

Use one feature branch and PR per person's tests, based on `develop`. The shared Jest setup is in a separate commit on Muktar's branch. Keep commits focused (`test(scope): ...`, `fix(scope): ...`, `docs(scope): ...`), keep the red test before its fix in history, and merge through reviewed PRs using merge commits. The existing conventions require no force-push once review starts.

Before merge, run `npm test`, `npm run typecheck`, `npm run lint`, `npm run format:check`, and `npm run build`. Verify CI from a clean install. The PR description links the investigation and coverage notes and identifies the red and green commits if a fault was fixed.

Each submission links the repository, that person's test PR and written work, and the partner PR they reviewed with comments.

## Decision still to discuss

- How should we describe the gap between the brief's owner-managed prices and the current developer-published price form?

We will not agree on a verdict for the customer's complaint until both investigations have evidence.
