# EE06 testing plan: Jeremiah and Muktar

**Status:** agreed plan, merged from both drafts. We investigate the customer's report independently and compare conclusions only after each of us has recorded our own evidence.

Sources: the EE06 brief, the EE06 Learning Path (chapters 1–14), the EE06 Testing Conventions, the EE03 Team Conventions and `CONTRIBUTING.md`. Where the EE06 Testing Conventions settle a question, this plan follows them.

## 1. Who tests whose code

| Code under test | Main author | Tested by |
| --- | --- | --- |
| `src/quote.ts`, `src/render-workshop.ts`, `src/repair-form.ts`, `src/validate-workshop.ts`, the estimator in `src/script.ts`, and the customer-facing catalogue | Muktar | Jeremiah |
| `src/price-update.ts` and its request flow | Jeremiah | Muktar |

The pair confirmed this split. `git blame` shows who last changed a line, not who designed the behaviour. Both of us can look at the whole customer journey; the table only decides whose tests we deliver. Each PR description states this split in one line, as the conventions require.

**The brief and the site disagree.** The brief says Kwame can update prices himself, without asking anyone. The current form only prepares a WhatsApp draft, and a developer publishes the change. We describe the form as it actually behaves, never as publishing prices. We record the mismatch in both investigations, because a published price that lags behind Kwame's real one is one possible explanation for the complaint.

## 2. Investigate separately (deliverable 1)

Each person reads the other's code before discussing it, then writes `docs/ee06/<name>/investigation.md` containing:

1. **The three-column table, written before opening the code** (chapter 1): what the customer said, what it's tempting to assume, and what nobody knows. The last column needs at least four entries, each one checkable.
2. **Hypotheses, with no favourite picked in advance:**
   - a price that looks firm
   - a subtotal read as the final quote
   - the bike type or service the customer chose
   - work discovered on inspection
   - an old tab left open
   - a published price that was out of date
3. **A log of reproduction attempts.** Make ten attempts, each **changing one thing** (the data, the route through the page, the device, or the time), and stop at ten (chapter 2). Record the catalogue value, the bike and service, the route, the wording shown, the expected meaning, and what actually happened. Cover the service card, estimator option, subtotal, breakdown and the prepared enquiry for the same job. Include fixed-price, bike-dependent, inspection-only, mixed-work and "Other / not sure" cases, and a page left open across a price change.
4. **A verdict, with the evidence behind it:** a real fault (name the input or state that causes it), not a fault (say whether it was the design, the customer's route through the page, or an old page), or not settled yet (say what was tried and what is needed next). If the customer's exact visit can't be reconstructed, limit the conclusion and say so.
5. **What we need from Kwame:** the service, the bike type, the date and time of the visit, the price the customer saw, and any screenshot or saved WhatsApp message.

Checkpoint: guided session 1 ("What do we actually know?"). We compare findings only after both investigations are recorded.

## 3. Shared tooling first (Jeremiah, reviewed by Muktar)

Jest is required: chapter 5 sets up Jest with ts-jest and jsdom, and the Testing Conventions require a separate commit for "Jest, ts-jest, the jsdom environment and the config". The conventions also put tests **beside their source**, as `src/<name>.test.ts`, one file per source file.

Jest is already set up on Jeremiah's local branch, which hasn't been pushed yet. Before the PR:

- [ ] Rename the branch from `chore/jest-setup` to `feature/jest-setup`. EE03 allows only `feature/` and `bugfix/`.
- [ ] Set `testMatch` to `['<rootDir>/src/**/*.test.ts']`. Once tests sit in `src/`, typecheck, ESLint and Prettier already cover them.
- [ ] Add `--randomize` to `test:jest`, and make `npm test` run both suites: `node --test tests/*.test.js && npm run test:jest`.
- [ ] Delete `tests/smoke.test.ts`. Its `document.body` assertion can never fail, and its price check repeats other tests.
- [ ] Keep the old Node tests in `tests/*.test.js` until their replacements are reviewed, and say so in the PR.
- [ ] Prove that the setup runs a TypeScript test with this project's ESM imports and a DOM, and that `npm test`, lint, format, typecheck, build and CI all pass from a clean install.
- [ ] Put all of this in one tooling commit and open one PR into `develop`. Merge it with a merge commit, and branch both test PRs from it afterwards.

## 4. Tests on each other's code (deliverable 2)

| | Jeremiah | Muktar |
| --- | --- | --- |
| Branch (off `develop` after section 3) | `feature/quote-and-enquiry-tests` | `feature/price-update-tests` |
| What to protect | The pricing kind and bike rule, inclusion and inspection handling, wording on the cards and estimator, subtotal versus final-price wording, and the enquiry breakdown | Fields generated from the catalogue, services that are deliberately absent, amount validation, the preview and unchanged values, the prepared message, the recipient step, and the fact that a draft doesn't publish a price |
| DOM path | `src/script.test.ts`: an **integration test** of the estimator wiring, labelled as one, so a correct quote function can't hide a misleading label on the page | Form-level tests through the DOM, which needs `#visit` present or the form never renders |

House rules (Testing Conventions):

- **Arrange, act, assert, with one action per test.** In a customer-journey test, steps such as choosing a bike type are arrangement; the one action is the step whose result we check. If a test needs two actions, split it.
- **Name each test with a sentence about the behaviour.** Use at most one level of `describe`, named for the unit under test.
- **Assert on what the customer sees or what changes, not on private helpers.**
- **Mock only external boundaries:** time, storage, clipboard, popups, navigation and the network, and only where a case needs it. Reset mocks and fake timers between tests.
- **Choose cases for what they represent and for their boundaries,** not to hit a count of tests or files.
- **Before a test goes in, answer: what realistic code change would make it fail, and what customer mistake would that change cause?** If there's no answer, the test doesn't go in.

### If we find a real fault

The person assigned to test that area commits the failing regression test on its own and records the failing output. The smallest fix goes in a separate commit, with the passing result recorded. The code's author reviews the fix. If the fault is outside your assigned area, coordinate so that the right person's failing test still comes first. Don't rewrite history once review has started.

## 5. The test neither of us covered (deliverable 5)

**Each of us adds one**, because every deliverable is submitted individually. Choose it **after both test sets are visible**, so it really is a case neither of us covered. Don't pick it in advance. Look for boundaries, empty cases, error paths and unusual input (chapter 13). The test must fail when the relevant line breaks. Say who would hit the case and when, why our tests missed it, and why it was worth adding.

## 6. Kill-list, coverage write-up and review (deliverables 3 and 4)

**Kill-list (chapter 9).** For every test, record the code change that made it fail and how it failed. Undo each change and check that `git diff src/` is clean. Delete or rewrite any test that has no killing change.

**`docs/ee06/<name>/coverage.md`.** What the tests protect, what isn't tested, what the mocks assume, and which gaps to close first, in order.
- **No coverage percentage anywhere.** Chapter 11 caps the Understand mark if coverage is given as a number.
- Include at least one sentence of the form "If … nothing here would notice".

**Review, on the partner's PR.** For each test or group of tests:
- what behaviour it claims to protect
- what break you tried, and whether the test failed
- whether it checks behaviour or implementation
- which branch of your own code it leaves untested
- whether any mock behaves differently from your real code

Label each comment with the EE03 type (issue, suggestion, question, nitpick, praise). Mark it **Blocking** if the suite would otherwise mislead someone into thinking an area is protected, or **Worth noting** otherwise, and give the practical consequence. End with a must-fix list. Checkpoint: guided session 2. Each of us brings one of the other's tests we're unsure about, plus the change we'd make to try to break it.

## 7. Branches, checks and submission

- One feature branch and one PR per person, based on `develop` after the tooling PR. Pull `develop` in and resolve conflicts there before opening the PR.
- Commit subjects follow `test(scope): …`, `fix(scope): …` or `docs(scope): …`, at 50 characters or fewer.
- Merge with **merge commits, never squash**, so the failing test stays visible before its fix. No force-push once review has started.
- Before merging, run `npm test` twice in a random order and from a clean clone, and note the seeds. Then run `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build`. CI must be green.
- The PR description says whose code is whose, links `investigation.md` and `coverage.md`, and, if there was a fault, names the commit where the test fails and the commit where it passes.
- Each of us submits links to: the repository, our own test PR and written work, and the partner's PR we reviewed.

## Current branch reconciliation

Muktar opened draft PR #36 with Jest and SWC before learning that Jeremiah already had an unpublished `ts-jest` setup. That branch history is real and was not rewritten. Jeremiah's tooling PR #37 was reviewed, approved, and merged into `develop`; Muktar then merged `develop` into `feature/price-update-tests` with a merge commit, resolved the package conflicts in favor of the agreed `ts-jest` setup, removed SWC, and confirmed Jest runs all five colocated tests. Full lint, format, typecheck, build, and two randomized runs pass. PR #36 remains draft until the ten-attempt investigation, clean-clone run, further test selected after both test sets are visible, and pair review are complete.

## Decisions

| Decision | Status |
| --- | --- |
| Jest, and test files beside their source files? | **Settled** by the Testing Conventions and chapter 5: yes |
| Who tests whose code | **Settled:** Jeremiah tests Muktar's quote and enquiry code; Muktar tests Jeremiah's price update code |
| How to describe the gap between the brief's "Kwame updates prices himself" and the draft-only form | Agreed approach: describe the form as it behaves, and record the mismatch in both investigations |
| Merge commit or squash | **Settled:** merge commit (`CONTRIBUTING.md`), which keeps red-then-green visible |
| The customer's complaint: fault or not | Not to be agreed until both investigations have evidence |
