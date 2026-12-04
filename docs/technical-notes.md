# Technical notes and investigation report

## Scope

The project brief calls for an investigation of YouTube Music's live DOM, custom elements, shadow roots, route lifecycle, resource requests, and iOS Safari layout. This checkout had no existing project files; the referenced conversations contain the design brief but no completed script or live-site inspection results. No authenticated YouTube Music page or physical iOS device was available during implementation. The exact cause of artwork disappearing in the supplied screenshots therefore remains unverified; those image attachments were not available in this checkout.

## Implementation choices

- Use CSS progressive enhancement with a small lifecycle module instead of replacing YouTube Music components. This avoids coupling playback to undocumented internals.
- YouTube Music places many controls and content rows inside open shadow roots. Install the compact CSS into each discovered open root, and watch those roots for newly added component hosts. Closed shadow roots remain inaccessible to a userscript.
- Compact mobile UI is enabled by default and only applies below a 700px viewport width. It reduces shelf/card dimensions and artwork size while keeping playback controls and navigation elements intact; switch it off in the settings panel to restore the original spacing.
- Observe only document subtree mutations, debounce updates, and stop observing while applying our own class/style changes. The observer only reapplies the stylesheet and marks existing off-screen images for native lazy loading; it does not repeatedly rewrite the page.
- Prefer semantic attributes and a short list of known YouTube Music element selectors. Missing elements are ignored. YouTube can change these selectors at any time.
- Keep queue, lyrics, search, account, player controls, and media requests under YouTube Music's control. No request blocking, telemetry filtering, authentication changes, or video-to-audio claims are made.
- Use safe-area environment variables and `dvh` with `vh` fallback. CSS applies responsive sizing to artwork containers and increases seek control hit areas while leaving existing buttons and event handlers in place.
- Profile changes alter presentation only. Hiding optional sections may improve perceived clutter but is not evidence of reduced CPU or network use.

## Measurements

The optional diagnostics panel reads `performance.getEntriesByType('navigation')` and `performance.getEntriesByType('resource')` where exposed, counts current DOM elements, and reports script apply time and observer callbacks. Browsers may omit transfer sizes, and Safari does not expose every requested measure. The script cannot measure a disabled-script baseline from the current page, accurately isolate YouTube's JavaScript execution, or claim improvements without equivalent before/after sessions. No benchmark results are claimed.

## Validation still needed

On an actual iPhone in Safari, check initial load, search keyboard, portrait/landscape rotation, Safari address-bar changes, track changes, queue and lyrics panels, background/resume, and reset/restore. Also verify desktop Violentmonkey and Tampermonkey. If a selector no longer matches, capture a diagnostics snapshot and inspect the relevant live element before changing selectors.
