# JavaScript lab implementation

## What I found

The repair form already generated a WhatsApp message, but it could open twice because `window.open` with `noopener` can return `null` even when the tab opens. The fallback then navigated the current page. A phone field accepted any non-empty text, and the page described a WhatsApp message as ready without giving the customer a way to recover or send it if the popup was blocked. Repair-guide links did not preselect a service. The filter could leave a stale timer running, the hero fallback missed image failures that happened before initialization, and the mobile menu stayed open after focus left it or the viewport widened.

## Decisions and behaviour

- The form accepts Ghana numbers in local `0` and international `+233` form, with spaces or dashes; it also accepts an optional `0` after `+233`. It requires a preferred Monday–Saturday date and a workshop-hours time; a time already past today is rejected. Validation marks each invalid field and focuses the first one.
- A valid form produces an **Enquiry ready** panel with WhatsApp, copy, and email actions and moves focus to its heading. WhatsApp is opened once. If the popup is blocked, the panel stays available, and the current page stays put. The page never claims that the workshop received the request; the customer still has to send it in their chosen app.
- The four repair-guide links use the same service preselection as the service cards. The tyre repair guide selects **Tyre & tube replacement** because it describes fitting a fresh tube. Wheel truing selects **Not sure — need an inspection** because there is no listed wheel-truing service or price. Programmatic preselection dispatches `change`, so validation and draft saving observe it.
- The filter cancels its prior note timer and hides the reset action when all services are shown. Picking a problem scrolls to its results and replays the highlight; resetting keeps the page in place and moves focus to the services heading. The image fallback checks an already failed image, and the mobile menu closes when focus leaves the header or the viewport reaches desktop width.
- Unfinished form values are saved in `sessionStorage`, so a reload in the same tab can restore the draft. Prepared requests are saved in `localStorage` with clear controls for the draft and request history. Repeating an unchanged request does not create another list entry. This is only a device-side reminder. It cannot track delivery or workshop progress, and the UI says **prepared**, never **sent**. Storage failures leave the contact actions usable and show a notice.
- Unused starter templates and comments were removed after their relevant behaviour was implemented on the visible form. The templates were not used by the page and repeated live form IDs. The supplied lab brief does not require preserving them. ESLint now parses the JavaScript as modules, matching the existing HTML and Vite build.

## Why the extra improvement belongs

Customers may be interrupted while describing a repair, especially on a phone. Restoring a draft prevents them from retyping. A local list of prepared enquiries gives them a way to see what they attempted and try again if they did not complete the send step. This addresses Kwame's concern about a form that appears to make a request disappear. The clear controls matter because devices can be shared.

## Checks

- `npm run lint`: pass.
- `npm run format:check`: pass.
- `npm run build`: pass.
- Browser: empty fields and invalid Ghana number show errors; Sunday is rejected; wheel-truing link selects inspection and clears the service error; draft survives reload; valid form shows a prepared summary and local entry; both clear controls work. Review follow-up checks confirmed that mobile filtering scrolls to its result, reset focuses the services heading and restores all eight cards, the tyre guide selects tube replacement, valid spaced and dashed phone numbers work, the summary receives focus, and a repeated submit keeps one saved entry.
