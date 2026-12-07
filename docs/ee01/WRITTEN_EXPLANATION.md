# Wheelhouse Bike Repair: Decisions and Behaviour

**Author:** Jeremiah
**Branches:** `bugfix/js-fixes`, `feature/quote-estimator`
**Pull request:** <add link>

## 1. What I found, fixed and why

**1. Stop WhatsApp opening twice.** Submitting the form opened WhatsApp twice, or navigated the page away, because `noopener` makes `window.open` return `null`, so the fallback always ran. I now open the popup normally, so WhatsApp opens once and the fallback only runs when the popup is truly blocked. This matters because Kwame needs each enquiry to arrive once, and the page to look like it worked.

**2. Validate Ghana phone numbers.** The phone field was only checked for being empty. It now validates Ghana phone numbers. Kwame needs a number he can call or message back.

**3. Show an "Enquiry ready" summary.** The only handoff was WhatsApp, so a blocked popup or a phone without WhatsApp lost the enquiry. I added an "Enquiry ready" summary with WhatsApp, copy and email buttons, so the customer can still send the enquiry another way and it is not lost.

**4. Add a preferred drop-off date and time.** The form had no drop-off date or time. I added both, with no past dates or Sundays. Kwame can plan his day, and customers cannot request a day the workshop is closed.

**5. Connect the "Book..." links.** The four "Book..." links in the repair guide did not connect to the form. They now preselect the matching service using `data-service`, so one tap takes the customer to the form with the right service chosen.

**6. Clear the old form error after preselecting a service.** A service error stayed on screen after a service was preselected. The old error is now cleared, so a correct choice no longer looks wrong.

**7. Fix the service filter.** The filter's old timer could hide a newer message, the page jumped on scroll, and the reset button showed when no filter was active. I cancelled the old timer, stopped the jump, and hid the reset button when inactive. This removes confusing messages and unexpected page movement.

**8. Show the hero fallback when the image fails early.** The hero fallback was missed if the image failed before the script ran. The fallback now shows in that case too, so the page still looks right on slow or offline connections.

**9. Close the mobile menu properly.** The mobile menu stayed open when focus left it or the screen grew past 850px. It now closes in both cases, so keyboard users and people rotating their phones are not left with a stuck menu.

**10. Remove unused templates and starter comments.** Unused templates and starter comments were left in the code. I removed them, which leaves less dead code to maintain.

## 2. What the code is doing under the surface

This section describes my implementation on `bugfix/js-fixes` and `feature/quote-estimator`. The merged `develop` branch combines it with my pair's enquiry flow.

**Form submit (fixes 1 to 4).** The `submit` handler calls `preventDefault()`, reads and trims each field, and validates all of them in one pass. Errors are set with `aria-invalid` and a message element, and focus moves to the first invalid field. Nothing is sent until every field passes. Errors clear as soon as the customer corrects a field.

**Phone validation.** The number is stripped of spaces and hyphens, and a `+233` prefix is converted to a leading `0`. It must then be 10 digits starting with `0`, with a second digit of `2`, `3` or `5`. That covers mobile numbers and Kumasi landlines such as the workshop's own.

**Date and time.** Today's date is built from local date parts rather than `toISOString()`, which uses UTC and can return the wrong day. Dates are compared as `YYYY-MM-DD` strings, which sort correctly. The Sunday check parses the date at noon (`T12:00:00`) so a timezone shift cannot move it to another day. For today's date, a time slot at or before the current hour is rejected.

**WhatsApp bug (fix 1).** The old code passed `noopener` to `window.open`, which makes it always return `null`, so the fallback ran every time. The popup is now opened normally, and `popup.opener = null` is set afterwards to keep the security benefit. If the popup is truly blocked, the summary tells the customer to use the "Open WhatsApp" button, and the enquiry stays on the page.

**Message and summary (fix 3).** The message is built once, then encoded with `encodeURIComponent` for both the `wa.me` and `mailto:` links, so line breaks and special characters survive. The status says the enquiry is **ready but not sent yet**, so customers are not misled. The copy button uses the Clipboard API and shows a fallback message if it is unavailable. Editing any field afterwards hides the summary and tells the customer to submit again, so a stale message cannot be sent.

**Preselection (fixes 5 and 6).** Links with `data-service` set the select's value and then dispatch a `change` event. The same listener that handles manual changes clears the old error, so there is only one code path.

**Filter (fix 7).** The 3-second "Showing all services" timer is stored and cleared with `clearTimeout` on every new filter, so an old timer cannot hide a newer message. The scroll target is calculated from the header and mobile bar heights and clamped, so the page no longer jumps past the results. `prefers-reduced-motion` is respected. The reset button is hidden when no filter is active.

**Hero and menu (fixes 8 and 9).** If the image failed before the script ran, the `error` event was missed. The script now also checks `complete && naturalWidth === 0`. For the menu, `focusout` closes it only when focus moves to a real element outside the header, since a `null` target is just a click on non-focusable content. A `matchMedia('(min-width: 851px)')` listener closes it when the screen grows.

## 3. Additional improvement: quote estimator

Customers had no way to get an upfront price before getting in touch. The estimator lets them tick repairs and see a starting price (from each checkbox's `data-price`), then apply it to the form.

- A full rebuild already covers certain services (`REBUILD_INCLUDES`), so those are not added to the total, and anything else is shown as "Priced separately".
- A puncture repair is not counted when a tube replacement is chosen.
- Applying an estimate replaces any earlier generated `Estimate:` line in the notes (matched with a regex) and keeps whatever the customer typed.
- Applying also sets the service dropdown to the most expensive billed service.

It belongs on the site permanently because it gives customers a price before they message, and the form arrives with the service and starting price already filled in. The price is always labelled "from" and confirmed after inspection.

## 4. Checks

- `npm run lint`, `npm run format:check` and `npm run build` pass.
- Estimator, verified in review: Full bike rebuild plus Brake overhaul shows GH₵ 400, and applying a changed estimate leaves a single estimate line with customer notes preserved.
