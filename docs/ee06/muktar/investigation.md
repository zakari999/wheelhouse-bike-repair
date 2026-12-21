# EE06 investigation: customer price complaint

## The report and the unknowns

The EE06 method asks for this table before reading code. I read the code first, so this is a retrospective record, not a claim that I followed that order. I am retaining the distinction between evidence and assumptions.

| What the customer said | Tempting assumption | What nobody has established yet |
| --- | --- | --- |
| The site showed a price that seemed firm. Kwame quoted more after inspecting the bike. | The estimator definitely promised a final price, or the customer definitely misread it. | Which service and bike type the customer chose; which page or route displayed the number; the exact amount and wording seen; when the page was opened; whether the tab was refreshed after a price update; whether the customer saved an enquiry or screenshot. |

I read Jeremiah's `src/price-update.ts` and the quote/render/form paths, then used the local site at `http://127.0.0.1:5173/wheelhouse-bike-repair/`. These are observations of the current catalogue and build. They cannot establish what a previous deployment displayed.

## Control and ten single-change comparisons

The control is the current catalogue's **Gear system overhaul**: road GH₵ 170, mountain GH₵ 190, BMX not offered, and an unknown bike needing a check. Its service card says **FROM GH₵ 170** and its initial estimator option says **From GH₵ 170**. The following log changes one route, selection, bike, service, or page-freshness condition at a time from the stated comparison. Form contact fields in attempt 3 are setup for inspecting the prepared message, not the price variable under test.

| # | Single change and comparison | Catalogue, bike, service and route | Expected meaning | Observed result |
| --- | --- | --- | --- | --- |
| 1 | Select mountain instead of no bike | Gear overhaul, mountain, unchecked estimator option | Bike-specific amount still signals an estimate. | Option becomes bare **GH₵ 190**; “From” disappears. |
| 2 | Check the gear service after attempt 1 | Gear overhaul, mountain, estimator breakdown | Show a priced subtotal, not a final quote. | **PRICED SUBTOTAL GH₵ 190**; reason shown; status says Kwame confirms final work and price. |
| 3 | Carry the same selection into an enquiry | Gear overhaul, mountain, prepared request; test contact details and a future Monday were form setup | A customer-facing draft retains the bike and final-price caveat. | WhatsApp draft says bike type mountain, gear GH₵ 190, “Priced subtotal … (excludes unpriced work)” and Kwame confirms the final price. It is prepared, not sent. |
| 4 | Change mountain to road with gear still selected | Gear overhaul, road, estimator | Use road amount and keep the same caveat. | Option becomes bare **GH₵ 170**; subtotal GH₵ 170; confirmation status remains. |
| 5 | Change road to BMX with gear still selected | Gear overhaul, BMX, estimator | Never quote an unavailable job. | Option says **Not offered**, no priced subtotal, and breakdown says it is not offered for that bike. |
| 6 | Change BMX to Other / not sure | Gear overhaul, unknown bike, estimator | Do not borrow another bike's price. | Option says **Bike check needed**, no priced subtotal, and breakdown requires a check. |
| 7 | Add brake overhaul to the mountain gear selection | Mountain gear plus brake, estimator | Keep inspected work out of the priced subtotal. | Subtotal remains GH₵ 190; brake line says priced after inspection and gives a reason. |
| 8 | Remove gear from attempt 7 | Mountain, brake only, estimator | Inspection-only work has no fake zero or firm price. | **No priced work yet**; brake is listed as priced after inspection. |
| 9 | Add fixed Basic tune-up to attempt 8 | Mountain, basic tune-up plus brake, estimator | Fixed work contributes GH₵ 80; brake remains unpriced. | Subtotal GH₵ 80; breakdown has separate fixed and inspection lines. |
| 10 | Compare a held-open tab with a newly opened tab | Current page, same catalogue and displayed update date | A stale tab could explain a historical mismatch only if the published price changed while it stayed open. | Both tabs showed “Lab example prices, updated 2026-11.” No deployment or catalogue update occurred during the attempt, so staleness remains untested rather than ruled out. |

## What the evidence supports

There is a **real wording defect** in the current estimator: `src/render-workshop.ts` initially marks bike-dependent prices “From”, but `src/script.ts` replaces the option label with bare `formatGhs(...)` after bike selection. A customer scanning that option could reasonably recall a firm price. The later subtotal and enquiry message qualify it, so this does not prove that this particular customer saw a final-price promise. Jeremiah is assigned to test Muktar's quote and estimator path; the failing test should precede any fix to that code.

I also found a separate fault in Jeremiah's price update flow: entering the existing GH₵ 80 for Basic tune-up produced a WhatsApp draft claiming “GH₵ 80 → GH₵ 80” was a change. `src/price-update.ts` accepted every nonblank valid input without comparing it with the catalogue amount. The regression tests failed before commit `f56821a` fixed this path. This fault does not explain the customer's higher quote, but it can make price update requests misleading.

The brief says Kwame can update prices himself. The current form only prepares a WhatsApp draft for a developer to publish. That gap may leave a live price behind Kwame's actual price; these attempts do not establish whether that happened here. To investigate the actual visit, ask Kwame for the service, bike type, date and time, price seen, and any screenshot or saved message, then compare them with the deployment and catalogue that were live at that time.
