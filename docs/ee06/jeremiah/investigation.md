# Investigation: "not a from price, an actual price"

**Investigator:** Jeremiah, testing Muktar's part of the project

**Verdict: a real fault.** The page shows four jobs as settled prices when they are starting figures. Whether this fault is what this particular customer saw is not settled, because we do not know when he visited or which job he looked at.

## 1. What the report tells us

I already knew some of the pricing code from EE05. This table leaves that out and uses only the report.

| What was said | What it is tempting to assume | What nobody knows |
| --- | --- | --- |
| The site gave "not a from price, an actual price". | The page is wrong. | Which job he looked at, and where on the page he read the price. |
| Kwame quoted more once the bike was open. | The two prices were for the same work. | Whether the higher quote included extra work. |
| The customer was fairly certain. | He remembers the wording exactly. | Whether he kept a screenshot or sent an enquiry message. |
| Kwame heard about it when the customer arrived. | He had just looked at the site. | When he looked, and whether the tab had been open for days. |
| Nothing was said about his bike or device. | It does not matter. | His bike type, what he selected, and his screen size. |

## 2. Possible explanations

1. A label presents an estimate as final.
2. The estimator subtotal was read as a final quote.
3. The bike type or combination of jobs changed what he saw.
4. Kwame found extra work, and the listed price was right for the job as described.
5. He had an old tab open, or saw an earlier release.
6. A saved draft brought back an old price.

## 3. Ten attempts, one change each

I ran attempts 1 to 7 by loading the real `index.html` and `src/script.ts` in jsdom and reading the text on the page. I repeated the fixed-price checks in Microsoft Edge for attempt 9. Attempts 8 and 10 come from reading the code and the release history.

| # | What I changed | What I expected | What happened |
| --- | --- | --- | --- |
| 1 | Looked at a fixed-price card (Basic tune-up) | A starting price | **"PRICE GH₵ 80"** |
| 2 | Looked at a bike-dependent card (Gear system overhaul) | A starting price | "FROM GH₵ 170" |
| 3 | Moved to the estimator, no bike chosen | Starting prices | Gears "From GH₵ 170", brakes "After inspection", tune-up **"GH₵ 80"** |
| 4 | Chose Mountain and ticked gears | The mountain price | "GH₵ 190", with "Kwame will confirm the final work and price" under the subtotal |
| 5 | Added inspection work (brakes) to a tune-up | A warning that the subtotal is incomplete | Subtotal GH₵ 80, with "The subtotal covers priced work only" |
| 6 | Chose "Other / not sure" for a rebuild, tune-up and tyres | No misleading total | Subtotal **GH₵ 155**, with the rebuild marked "Bike check needed". A road bike gives GH₵ 400 for the same choices |
| 7 | Reloaded with a saved quote | An old price might return | Only the job IDs are saved, so prices are worked out again from the current catalogue |
| 8 | Considered a tab left open across a release | Old prices stay | Nothing in `src/` refreshes the page, so an open tab keeps the release it loaded |
| 9 | Narrowed the screen to 360px | The warning might be hidden | The estimator warning stays visible. The note under the service cards is **2,565px below** the first "PRICE" card, compared with 514px on a 1280px screen |
| 10 | Compared the releases merged to `main` | The same wording throughout | The wording changed, as shown below |

| Merged to `main` | Service cards | Estimator |
| --- | --- | --- |
| 27 and 28 November | All seven prices "STARTING AT" | None |
| 7 December | "STARTING AT" | Bare amounts, such as "Brake overhaul GH₵ 140", with the total labelled "STARTING FROM" |
| 14 December (`e3e7998`) | Tune-up, tyres, puncture and chain changed to **"PRICE"** | Bare amounts for the same four jobs |

| The card at 360px | The estimator at 360px |
| --- | --- |
| ![Basic tune-up card reading PRICE GH₵ 80](screenshots/before-card-360.png) | ![Estimator with Basic tune-up at a bare GH₵ 80](screenshots/before-estimator-360.png) |

## 4. Tracing the cause

1. The catalogue marks the four jobs as `fixed`. `WORKSHOP-DATA-DECISIONS.md` defines that as "the price stays the same for all supported bicycle types". It means the price does not depend on the bike. It does not mean the price is final.
2. `displayedPrice` in `src/render-workshop.ts` turns `fixed` into the label "PRICE", while bike-dependent jobs get "FROM".
3. The estimator adds "From" only when the card label is "FROM", so the four jobs appear as bare amounts.
4. When a bike is chosen, `updateEstimate` in `src/script.ts` rewrites every option as a bare amount.

The wording arrived in commit `3ff92e5`. The catalogue data is not the cause. The display code is.

## 5. Why this is a real fault

- **It breaks what Kwame asked for.** The brief says a page "presenting an estimate as though it were settled" is doing the exact thing he asked to be fixed.
- **The page contradicts itself.** Its own note says "Kwame confirms the work and final price before starting", so no listed figure is final. The card says otherwise.
- **The customer's words match the page.** The page uses "FROM" for some jobs and "PRICE" for others. Someone reading "PRICE" as "not a from price" has read it correctly.
- **Nobody confirmed the change.** The same amounts were "STARTING AT" until 14 December. `docs/ee05/data-contract.md` calls them assumptions that Kwame has not confirmed.
- **It happens every time.** Open the page and look at any of the four jobs.

**The best argument against this** is that the code does what its author intended, and a note warns the customer. I do not think that holds. The intention conflicts with Kwame's request, and on a phone the note is almost three screens below the price.

## 6. What is still not settled

I cannot say which of these the customer met:

- the "PRICE" label, if he visited after the 14 December release
- a bare estimator amount from the 7 December release, or an old tab from that week
- a correct starting price, followed by extra work found on inspection
- the GH₵ 155 subtotal from attempt 6, read as the price of a rebuild

I can rule out a saved draft restoring an old price (attempt 7), and inspection-only work showing an amount in the current release (attempts 3 and 5).

**To settle it, Kwame should ask the customer:** which job, which bike, what day he looked, and whether he has a screenshot or the WhatsApp message. Kwame should also check whether his higher quote was for the same work.

## 7. Questions this raised

- **For Kwame:** once a customer picks a bike, is a bike-specific price such as GH₵ 190 final, or still a starting figure? Commit `8bc777f` removed "From" there on purpose, so I have not treated it as part of this fault.
- **For Muktar:** `docs/ee05/data-contract.md` says no subtotal is shown for "Other", but the page shows one (attempt 6), and `tests/quote.test.js` expects one. Which is right?
- **For both of us:** the brief says Kwame can update prices himself. The current form only prepares a WhatsApp message for a developer, so the published price can fall behind his real one.
