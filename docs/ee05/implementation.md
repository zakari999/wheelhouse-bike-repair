# Wheelhouse TypeScript lab: implementation and decisions

## What I found and changed

The previous page repeated eight service names and seven numeric prices in HTML cards, estimator checkboxes, form options, and string-based JavaScript rules. It treated the seven priced jobs as though every bike received the same amount. Custom builds was omitted from the estimator; brake overhaul had a number despite the agreed inspection-only lab assumption. Changing one price or label could leave the page and enquiry disagreeing.

I moved the catalogue and four repair guides to `src/data/workshop.ts`. `src/render-workshop.ts` creates the cards, estimator options, guide cards, booking options, price date, and FAQ storage fee from that data. `src/script.ts` and `src/repair-form.ts` carry the existing filter, navigation, enquiry, storage, and accessibility behaviour into TypeScript. Service IDs are references in quote rules; the booking dropdown still displays/stores customer-facing names to preserve existing saved requests. The eight services are required; “Not sure — need an inspection” remains a separate form choice.

## Why the model is strict or permissive

| Decision | Real-world mistake prevented or accepted |
| --- | --- |
| `ServiceId` and `Record<ServiceId, Service>` are literal and complete | A guide or inclusion rule cannot point to a misspelled service, and a service cannot vanish from one part of the page. |
| `Pricing` is a discriminated union | A fixed service must have an amount; an inspection service cannot carry one; bike-dependent work must answer for every listed bike. |
| Prices use integer pesewas | Quote sums avoid fractional cedi rounding errors. A build-time validator rejects zero, negative, and non-whole values that TypeScript cannot exclude. |
| A bike-dependent record permits `not-offered` | A BMX customer can be told a gear overhaul is unavailable instead of receiving a false quote. Validation requires at least one priced bike and genuine price variation. |
| `reason` is required for bike-dependent and inspection pricing | Customers learn why a price rises or cannot be given yet. The validator rejects blank text. |
| `includes` is required, even if empty | A forgotten coverage rule is visible in the source and cannot silently cause double charging. Validation rejects cycles and inspection work in coverage rules. |
| Category and icon IDs are narrowed unions | Rendered filters and card visuals cannot reference unknown labels or styles. |
| Each guide needs title, explanation, tip, turnaround, image with alt, link text, and typed target | The common repair section cannot publish a half-empty card or dead booking target. Requiring a photo delays a new guide until an image is available; I would reconsider that if Kwame needs to publish text-only explanations quickly. |
| `isNew` and `highlight` are optional `true` flags | Ordinary cards need no redundant false values. |
| `other` bike type is an enquiry choice, not a priced bike | An unfamiliar model is sent to Kwame for a check instead of receiving a guessed amount. |

## Additional improvement: bike-aware quote and enquiry builder

The old estimator only summed `data-price` numbers. The new pure `buildQuoteSummary(selectedIds, bikeType)` function produces distinct priced, inspection, bike-check, not-offered, and included lines. A priced covering job removes its included jobs from the subtotal. An inspection-only job never contributes GH₵0. The subtotal appears only if at least one job has a listed amount; it is labelled **priced subtotal**, not a final quote. The selected bike, current service list, and explanation of unpriced work are generated into the WhatsApp or email message. User notes remain untouched. Editing the bike or chosen jobs hides an already prepared message so a stale contact link is not mistaken for the current request. The draft restores the selection, and request history distinguishes enquiries whose selections differ.

For a customer, this means seeing a mountain-bike rebuild price and a separate brake inspection requirement before travelling to Adum. For Kwame, the message states which work was selected and what still needs his assessment. A single data edit updates the cards, estimator, and enquiry text together, reducing the awkward price mismatch described in the brief.

## Limits and reflection

The lab brief does not provide current prices or Kwame's actual bike classifications. GH₵190 for a mountain-bike gear overhaul, GH₵480 for a mountain-bike rebuild, the BMX exclusion, and the inspection classifications are **documented lab assumptions**. The other amounts came from the old site and may also be outdated. The page labels them as lab examples and says Kwame must confirm work and final price. These values should be verified before a real deployment.

I kept the catalogue in TypeScript to make impossible combinations fail compilation. That still leaves Kwame needing developer help to publish price changes. An owner-facing editor or managed content workflow would be the next business step; an editable JSON file alone would also require full runtime validation. I would prefer first obtaining a real price sheet and confirming the rebuild coverage rule with Kwame rather than inferring them from existing HTML.

## Verification

`npm run lint`, `npm run format:check`, and `npm run build` pass. Build runs `tsc --noEmit` and catalogue validation before Vite. Node's test runner covers varying bike prices, inspection and unavailable work, inclusion, invalid catalogue data, legacy request storage, and the message breakdown. A browser check confirmed the eight rendered cards, eight estimator choices, four guides, mountain-bike subtotal, inspection line, form preselection, and draft restoration. These checks do not substitute for Kwame's confirmation of the sample business data.
