# EE06 investigation: customer price complaint

## What we know

A customer recalls a firm site price, then received a higher quote after Kwame inspected the bike. We do not have the customer's service, bike type, selected items, page date, screenshot, or saved enquiry. That prevents us from reconstructing the exact visit or proving which person misread the page.

I inspected the current `develop` code and ran the local page at `http://127.0.0.1:5173/wheelhouse-bike-repair/`. These observations are from the current catalogue; they do not establish what an old tab or a previous deployment displayed.

## What I checked

| Path | Observation | Consequence |
| --- | --- | --- |
| Service cards | Gear system overhaul says **FROM GH₵ 170**; brake overhaul says **After inspection** without a number. | The cards distinguish a starting figure from inspection-only work. |
| Estimator before bike choice | Gear system overhaul says **From GH₵ 170**. | The initial label signals uncertainty. |
| Estimator after choosing Mountain bike | Gear system overhaul changes to **GH₵ 190** with no “From” qualifier. | A customer scanning the selectable item can reasonably take the number as settled. |
| Estimator after selecting that service | Shows **PRICED SUBTOTAL GH₵ 190**, the mountain-bike reason, and “Kwame will confirm the final work and price.” | Later text qualifies the number, but the earlier option still appears firm. |
| Price update form | Entering `80` in Basic tune-up, whose current value is GH₵ 80, then preparing a draft produces “1 price change(s) ready” and `GH₵ 80 → GH₵ 80`. | The draft falsely describes an unchanged value as a change; it may waste the developer's time and obscure real updates. |
| Price update publishing | The form prepares a recipient-free WhatsApp link and says a developer must publish the catalogue change. | It does not itself alter the live price. This is a limitation of the existing implementation relative to the brief's statement that Kwame can update prices himself. |

## Code paths and conclusion

`src/render-workshop.ts` initially labels bike-dependent prices “From”. `src/script.ts` replaces that label with bare `formatGhs(...)` after a bike is selected. This is a real wording defect that could explain the customer's memory, though the current evidence cannot establish that it caused this particular complaint. Jeremiah is testing Muktar's quote and estimator area; this reproduction should inform those tests.

In Jeremiah's `src/price-update.ts`, `updatePreview` accepts any valid positive amount and the submit handler adds every nonblank input to `changes`. It never compares the entered amount with `entry.amountPesewas`, so an unchanged value is called an update. This is a separate reproducible fault in the area assigned to Muktar's tests. A regression test should fail on the present code before the fix is committed.

I also checked whether the page itself says that the price is final. The estimator status says Kwame confirms it, and the service card says “From”. Those cautions limit the problem, but they do not remove the bare number in the dynamic option. To assess the actual customer's report, ask Kwame for the service, bike type, number seen, visit date, and any screenshot or prepared message; compare that with the deployed catalogue at the time.
