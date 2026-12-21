# Wheelhouse workshop data contract

**Status:** Working pair contract for review, 14 December 2026. The pricing classification and sample amounts below are lab assumptions, not statements confirmed by Kwame. Both branches should use the same service IDs and pricing cases. Record any pair amendments here before merging the implementations.

## What a service is

A service is a stable ID, customer-facing name and description, category, visual icon, one pricing case, and an explicit list of other jobs it includes. Eight IDs are required: `basic-tune-up`, `tyre-tube-replacement`, `brake-overhaul`, `gear-overhaul`, `full-bike-rebuild`, `puncture-repair`, `chain-replacement`, and `custom-builds-upgrades`. The catalogue is a `Record<ServiceId, Service>` so one cannot be forgotten. Names are presentation text, not references in quote rules.

The pricing discriminant is one of:

| Case | Required data | Forbidden data | Customer consequence |
| --- | --- | --- | --- |
| `fixed` | One positive whole-number amount in pesewas | Bike price map and inspection reason | A displayed price cannot be blank or secretly vary by bike. |
| `bike-dependent` | A price or explicit `not-offered` answer for each supported bike; reason for variation | A single fixed amount | A bike cannot silently receive the wrong price. |
| `inspection-required` | Reason Kwame must inspect | All numeric prices | The page cannot show GH₵0 or invent a quote. |

`BikeType` is limited to road, mountain, hybrid, BMX, and children's bikes, which the current site names. `other` is a customer selection and triggers a bike check, not a sixth priced category. The monetary fields use integer pesewas to avoid decimal rounding. TypeScript enforces the shapes in source code; a validation step also checks positive amounts, nonblank text, complete bike coverage, variation, valid IDs, and inclusion cycles.

## Required and optional content

| Field | Rule | Why |
| --- | --- | --- |
| `name`, `description`, `category`, `icon`, `pricing` | Required; category and icon have literal unions | Cards, filters, and form choices cannot be half-empty or refer to an unknown style. |
| `includes` | Required, even when empty; IDs only | A missing coverage rule does not lead to double charging. |
| `isNew`, `highlight` | Optional `true`; omission means no badge or accent | Decoration does not become required business data. |
| Guide topic, turnaround, title, explanation, tip, image source and alt, link text and target | Required | Every guide has usable content and an accessible image. This deliberately delays publication until a photo is supplied. |
| Guide target | Service ID or inspection enquiry | A wheel-truing guide can ask for inspection without inventing a wheel-truing price. |
| `pricesUpdated`, storage fee, category labels | Required catalogue values | These cannot drift between the page and a separate FAQ or script. |

The eight cards appear in catalogue order. “Not sure — need an inspection” is a form choice, not a ninth service. The existing form stores service names; a migration to IDs would need a plan for saved drafts and history.

## Provisional lab pricing

| Service | Case | Assumed price / bike rule | Included work |
| --- | --- | --- | --- |
| Basic tune-up | Fixed | GH₵80 | None |
| Tyre & tube replacement | Fixed | GH₵75 | Puncture repair |
| Brake overhaul | Inspection | Kwame checks the brake system and worn parts | None |
| Gear system overhaul | Bike-dependent | Road, hybrid, children GH₵170; mountain GH₵190; BMX not offered | None |
| Full bike rebuild | Bike-dependent | Road, hybrid, BMX, children GH₵400; mountain GH₵480 | Basic tune-up, tyre & tube replacement, puncture repair |
| Puncture repair | Fixed | GH₵30 | None |
| Chain replacement | Fixed | GH₵90 | None |
| Custom builds & upgrades | Inspection | Depends on the chosen parts and setup | None |

GH₵190, GH₵480, and the BMX exclusion were invented for this lab. The other figures came from the existing site and may also be out of date. Brake overhaul is not included in the assumed rebuild price because its cost is unknown until inspection. These assumptions must be reviewed before any real customer deployment.

## Quote and enquiry rules

The estimator accepts a bike type and selected service IDs. It lists priced items, inspection items, bike-check items, unavailable items, and items included by another priced job separately. It only shows a **priced subtotal** when at least one selected job can be priced. That subtotal excludes unpriced work and is never described as Kwame's final quote. If the bike type is `other`, jobs with one price for every bike still count towards the subtotal, and bike-dependent jobs are left out until the bike is checked. Inclusion applies only when the covering service has a price for that bike.

The extra improvement on Muktar's branch is a bike-aware enquiry builder. It carries the current bike type, chosen work, subtotal, and unpriced items into the prepared contact message, without writing a stale generated line into the customer's notes. Kwame receives a clearer request and customers see uncertainty before travelling to the shop. The partner's separate improvement should be documented in their own PR.

## Publishing limitation

A single TypeScript catalogue makes updates consistent but does not itself let Kwame edit and publish prices without help. An owner-friendly publishing process remains an open business requirement. Editable JSON would need the same runtime validation because TypeScript cannot enforce types on untrusted file content.
