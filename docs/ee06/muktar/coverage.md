# EE06 coverage: Jeremiah's price update flow

Muktar wrote `src/price-update.test.ts` against Jeremiah's `src/price-update.ts`. The tests run the actual form initializer in Jest's jsdom environment. They create only the required `#visit` anchor, submit the visible form, and inspect its generated fields, error state, status, and WhatsApp draft URL. They do not mock the price form or its catalogue.

## What these tests protect

| Test | Observable failure it would catch |
| --- | --- |
| Fixed and bike-specific field generation | A future change omits a priced bike variant, invents a price field for inspection-only work, or drops the storage fee. |
| Invalid decimal amount | The form accepts more than two decimal places, prepares a misleading draft, or fails to point the owner to the bad field. |
| Sole unchanged amount | The form calls the catalogue's existing value a new price. This failed before `fix(prices): omit unchanged update amounts`. |
| Mixed changed and unchanged amounts | A real update draft also includes a no-op entry and reports an inflated change count. This failed before the same fix. |
| Prepared WhatsApp draft | The form routes to the recipient-free WhatsApp share URL, includes the old and new amount, explains that a developer publishes the change, and leaves the in-memory catalogue price alone. |

The two unchanged-price tests were run and observed failing on commit `76569d4` (three passing, two failing), then passing after commit `f56821a`. These assertions inspect output that would change if the guarded behavior were removed; they do not merely check that a function was called.

## Kill-list

I temporarily made each change below to `src/price-update.ts`, ran only the named Jest test, then restored the original source. Each run failed with one failed test; a subsequent `git diff -- src/` was empty and the full suite passed. These mutations are checks of the tests, not product changes.

After Jeremiah's tooling PR #37 merged, the suite passed with the agreed `ts-jest` transformer and Jest randomization using seeds `20261219` and `20261220`. The existing Node suite ran on both commands. The completed 13-test suite also passed from a clean clone after `npm ci`, with seeds `20261221` and `20261222`. The 17 Node tests, typecheck, lint, formatting, and build passed there too.

| Test | Temporary break | Why the failure matters |
| --- | --- | --- |
| Fixed and bike-specific field generation | Rename the generated storage fee key. | The storage fee input disappears from its expected place. |
| Invalid decimal amount | Permit three decimal places in the price regex. | The form accepts an amount it cannot quote precisely in pesewas. |
| Sole unchanged amount | Stop excluding an amount equal to the catalogue value. | The form calls a no-op a price change. |
| Mixed changed and unchanged amounts | Make the same comparison break with a real change also present. | The draft includes a misleading extra line and count. |
| Prepared WhatsApp draft | Add a hardcoded recipient to the WhatsApp URL. | Kwame loses the explicit step of choosing the developer. |

## What they do not protect

- jsdom does not prove the form looks usable at mobile widths or that a real WhatsApp client opens and sends. The link test checks its URL and message, not delivery.
- The tests do not verify who can read the public client-side login, and the form does not authenticate on a server. It prepares a request; it cannot publish a price. A developer still edits and deploys the catalogue.
- The current customer complaint concerns the quote estimator's wording and an unknown visit. Jeremiah's tests should cover that customer path. These form tests cannot reconstruct an old deployment, an old tab, or the customer's memory.
- They do not cover every currency boundary (such as very large integers), every invalid field at once, or an actual catalogue update after the developer receives the message. Those are useful future cases; passing these tests does not imply those paths are safe.

If the published catalogue becomes stale while a customer keeps an old page open, nothing here would notice. The next gaps to close are the estimator's firm-looking dynamic label, a real stale-page comparison across deployments, and price-update validation boundaries. The test setup stubs only `scrollIntoView`, because jsdom has no layout to scroll; it does not stub form generation, validation, or message construction.

## Review follow-up and further test

After comparing Jeremiah's PR #38 with this suite, I added the further test: reject `90071992547409.93` cedis. Converting that amount to pesewas exceeds JavaScript's safe integer range. Neither suite checked this case. It protects Kwame from preparing a draft with rounded, inaccurate money. Removing `Number.isSafeInteger` made this test fail; restoring it made the test pass. This is an input boundary check, not a claim that the workshop normally charges such amounts.

Jeremiah's review also prompted seven tests: initial hidden state, incorrect password, correct login, zero price, single decimal digit, changed-price preview, and invalidating a prepared draft after an edit. Each caught its corresponding deliberate break: showing the section immediately, accepting any password, rejecting the correct password, accepting zero, using `padStart`, always showing unchanged preview text, and keeping an old link visible. All temporary changes were restored. The suite now has 13 tests. These login tests protect UI behavior only; public JavaScript credentials do not provide server authentication.

I reviewed all 16 tests in #38 in an isolated copy. Each passed normally and failed after a corresponding deliberate break. The review records remaining gaps rather than treating a passing suite as complete protection.
