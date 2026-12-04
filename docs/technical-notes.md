# Technical notes and investigation report

## Scope

The project brief calls for an investigation of YouTube Music's live DOM, custom elements, route lifecycle, resource requests, and iOS Safari layout. This checkout had no existing project files; the referenced conversations contain the design brief but no completed script or live-site inspection results. On 2026-12-04, the shared `music.youtube.com/playlist?list=PLawQLZCBL2ws` browser tab was inspected at a 331 CSS-pixel viewport. It exposed zero native open shadow roots; its Polymer/ShadyDOM elements and `style-scope` classes were accessible from the document. The exact cause of artwork disappearing in the separate supplied screenshots remains unverified.

## Implementation choices

- Use CSS progressive enhancement with a small lifecycle module instead of replacing YouTube Music components. This avoids coupling playback to undocumented internals.
- The inspected playlist used `ytmusic-editable-playlist-detail-header-renderer` and `ytmusic-responsive-header-renderer` for its header, with a 200px `.thumbnail`; rows were `ytmusic-responsive-list-item-renderer` at 68px high with an 8px bottom margin. Compact mode targets those observed document elements and reduces them to 120px thumbnail and 60px rows with 2px gaps.
- The Liked Music auto-playlist uses `ytmusic-responsive-header-renderer` directly under the playlist page renderer rather than nesting it under an editable/detail header component. Detect the header from the playlist page renderer so both page types work.
- The mobile custom playlist UI reads playlist title, owner, detail text, artwork, row title, artist, duration, thumbnail, and watch link from those live DOM nodes. It activates only on `/playlist?list=...` at viewports up to 700px. The custom Play action clicks the playlist's native play host, Shuffle forwards to YouTube Music's shuffle button, and each track row clicks its native watch link. Native navigation and mini-player remain visible.
- The title sort is presentation-only. The native queue is unchanged until the user chooses a track or starts the playlist through YouTube Music.
- Compact mobile UI is enabled by default and only applies below a 700px viewport width. It keeps playlist controls and row touch targets while reducing header and list spacing; switch it off in the settings panel to restore the original spacing.
- Observe only document subtree mutations, debounce updates, and stop observing while applying our own class/style changes. The observer only reapplies the stylesheet and marks existing off-screen images for native lazy loading; it does not repeatedly rewrite the page.
- Prefer semantic attributes and a short list of known YouTube Music element selectors. Missing elements are ignored. YouTube can change these selectors at any time.
- Keep queue, lyrics, search, account, player controls, and media requests under YouTube Music's control. No request blocking, telemetry filtering, authentication changes, or video-to-audio claims are made.
- Use safe-area environment variables and `dvh` with `vh` fallback. CSS applies responsive sizing to artwork containers and increases seek control hit areas while leaving existing buttons and event handlers in place.
- Profile changes alter presentation only. Hiding optional sections may improve perceived clutter but is not evidence of reduced CPU or network use.

## Measurements

The optional diagnostics panel reads `performance.getEntriesByType('navigation')` and `performance.getEntriesByType('resource')` where exposed, counts current DOM elements, and reports script apply time and observer callbacks. Browsers may omit transfer sizes, and Safari does not expose every requested measure. The script cannot measure a disabled-script baseline from the current page, accurately isolate YouTube's JavaScript execution, or claim improvements without equivalent before/after sessions. No benchmark results are claimed.

## Validation still needed

On an actual iPhone in Safari, check initial load, search keyboard, portrait/landscape rotation, Safari address-bar changes, track changes, queue and lyrics panels, background/resume, and reset/restore. Also verify desktop Violentmonkey and Tampermonkey. If a selector no longer matches, capture a diagnostics snapshot and inspect the relevant live element before changing selectors.
