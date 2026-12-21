# What my tests protect, and what they do not

These tests cover Muktar's part of the project: the service cards, the estimator, the quote rules, the enquiry text and form, and the catalogue check. They do not cover my own price update form, which Muktar tested.

## What could still break without anyone noticing

In the order I would close them:

1. **A wrong price in the catalogue.** I changed chain replacement from GH₵ 90 to GH₵ 900. Every test passed, and so did the catalogue check. If Kwame's real price and the published price differ, nothing here would notice. A test cannot fix this. It needs Kwame's confirmed price list, and a way to publish his changes promptly.
2. **The "From" amount on bike-dependent jobs.** If the card showed the highest bike price instead of the lowest, nothing here would notice. A customer would be put off by a price higher than the real starting point.
3. **The note under the service cards.** If the line saying Kwame confirms the final price disappeared, nothing here would notice. The label on each card now carries the message, so this matters less than it did.
4. **The enquiry a customer actually sends.** I test the text of the quote. I do not test the route from the estimator, through the form, to WhatsApp. If the form dropped the quote on the way, nothing here would notice.
5. **How the page looks.** jsdom does not lay out a page. If "From" were cut off or hidden on a phone, nothing here would notice. I checked 360px and 1280px by eye in Microsoft Edge, once.
6. **An old open tab.** The tests always load today's code. They cannot show what a tab opened last week still says.

A bike-specific price, such as GH₵ 190 for mountain gears, still appears without "From" once a bike is chosen. That was a deliberate choice, and I have asked whether Kwame considers it final. No test takes a side.

## What the stand-ins assume

- **The clock.** The drop-off tests set the date and time. They assume the customer's device has the right time and is in Ghana's time zone.
- **Screen-size checks.** jsdom has no `matchMedia`, so the page tests supply an empty one. Anything that depends on screen size is untested.

Nothing else is replaced. The quote rules, catalogue and page code are the real ones.

## What is protected, and how I know

I broke the code on purpose for every test, watched the test fail, and undid the change.

| Test | What I broke | What the test reported |
| --- | --- | --- |
| Service cards show fixed-price jobs as starting prices | Card label back to "PRICE" | Received "PRICE GH₵ 80" |
| Estimator options show fixed-price jobs as starting prices | Removed "From" before a bike is chosen | Received "GH₵ 80" |
| Choosing a bike keeps fixed-price jobs marked as starting prices | Removed "From" after a bike is chosen | Received "GH₵ 80" |
| Service cards never show an amount for inspection-only jobs | Showed zero instead of "After inspection" | Received "PRICE GH₵ 0" |
| A subtotal that leaves out inspection work says so | Always used the "listed price" sentence | Received "All selected work has a listed price…" |
| A fully priced subtotal still says Kwame confirms the price | Changed the sentence to "This is the final price" | Received that sentence |
| The subtotal on the page adds up the chosen jobs | Doubled the amount shown | Expected GH₵ 170, received GH₵ 340 |
| Shows pesewas as cedis with two decimal places | Removed the division by 100 | Received "GH₵ 7,550.00" |
| Charges the price listed for the chosen bike | Always used the road price | Expected 200, received 100 |
| Inspection-only work has no subtotal rather than a zero price | Returned the running total instead of `null` | Received 0 |
| An enquiry for inspection-only work never quotes an amount | Put an amount in the inspection line | Found "GH₵" in the message |
| An enquiry with a price says Kwame confirms the final amount | Deleted the closing line | The line was missing |
| Accepts a drop-off time one minute from now | Rejected times one minute early | Received "Choose a future time today." |
| Rejects a drop-off time that is exactly now | Changed `<=` to `<` | Received no error |
| Rejects a bike-dependent job that has no price for any bike | Turned the check off | The error was missing |
| A rebuild with no price for an unknown bike does not absorb the priced jobs | Let unpriced jobs include others | Received "basic-tune-up: included" |

The tests in `src/script.test.ts` are integration tests. They load the real page with the catalogue, quote rules and estimator working together. The rest test one module at a time.

## The further test: a rebuild for an unknown bike

**The case.** A customer does not know what type of bike they have, so they pick "Other / not sure". They tick a full rebuild and a tune-up.

**What it protects.** A rebuild normally includes the tune-up, but here the rebuild has no price until Kwame checks the bike. The tune-up must keep its own price. If that rule broke, the page would say the tune-up is included in a job with no price, and the customer would arrive expecting not to pay for it separately.

**Why neither of us had covered it.** The existing tests check a rebuild for a known bike, and an unknown bike without a rebuild, but never the two together. Muktar's tests cover the price update form. With this rule broken, the older tests all still passed.

**What it leaves open.** It checks how each job is described, not the subtotal. Our data contract says "Other" should show no subtotal, but the page shows one. That is a question for Muktar, listed in the [investigation](investigation.md).

## The fix, before and after

The three tests in commit `c591774` fail. The fix in `55ec954` makes them pass.

| Before, 360px | After, 360px | After, 1280px |
| --- | --- | --- |
| ![Estimator with bare amounts](screenshots/before-estimator-360.png) | ![Estimator with From on the fixed-price jobs](screenshots/after-estimator-360.png) | ![Estimator on a wide screen](screenshots/after-estimator-1280.png) |
