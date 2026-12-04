# Technical notes and investigation report

## Scope

The project brief calls for an investigation of YouTube Music's live DOM, custom elements, route lifecycle, resource requests, and iOS Safari layout. This checkout had no existing project files; the referenced conversations contain the design brief but no completed script or live-site inspection results. On 2026-12-04, the shared `music.youtube.com/playlist?list=PLawQLZCBL2ws` browser tab was inspected at a 331 CSS-pixel viewport. It exposed zero native open shadow roots; its Polymer/ShadyDOM elements and `style-scope` classes were accessible from the document. The exact cause of artwork disappearing in the separate supplied screenshots remains unverified.

## Implementation choices

- Use CSS progressive enhancement with a small lifecycle module instead of replacing YouTube Music components. This avoids coupling playback to undocumented internals.
- The inspected playlist used `ytmusic-editable-playlist-detail-header-renderer` and `ytmusic-responsive-header-renderer` for its header, with a 200px `.thumbnail`; rows were `ytmusic-responsive-list-item-renderer` at 68px high with an 8px bottom margin. As of 0.8.0 compact mode targets those observed document elements: the header (a block container in the native layout) becomes a two-column grid with a 96px thumbnail beside the title, owner, and subtitle lines, with the action row spanning both columns and the Play button scaled to 75%; rows become 52px high with no gap, 40px artwork, 14px titles, and 12px secondary text. Measured at 375px on the inspected playlist: header 330px to 152px, first track top 457px to 279px.
- The Liked Music auto-playlist uses `ytmusic-responsive-header-renderer` directly under the playlist page renderer rather than nesting it under an editable/detail header component. Detect the header from the playlist page renderer so both page types work.
- Playlist playback, selection, sorting, and queue behavior stay entirely in YouTube Music's native interface.
- Compact playlist styling uses only a handful of mobile CSS overrides for the native header, title, and track rows. It does not hide or replace the native playlist renderer.
- Compact mobile UI is enabled by default and only applies below a 700px viewport width. It keeps playlist controls and row touch targets while reducing header and list spacing; switch it off in the settings panel to restore the original spacing.
- As of 0.7.0 the stylesheet is static and injected once; every optimisation is a rule gated by a class on `<html>` (`ytm-lite-layout`, `-compact`, `-motion`, `-bg`, `-comments`, `-related`, `-audio`). Because the rules are selector-based, they cover content YouTube Music adds later, so no page-wide `MutationObserver` is needed. The only DOM work is marking existing off-screen images for native lazy loading (capped at 300), run from a debounced `yt-navigate-finish`/resize handler and on settings changes.
- Prefer semantic attributes and a short list of known YouTube Music element selectors. Missing elements are ignored. YouTube can change these selectors at any time.
- Keep queue, lyrics, search, account, player controls, and media requests under YouTube Music's control. No request blocking, telemetry filtering, authentication changes, or video-to-audio claims are made.
- Use safe-area environment variables and `dvh` with `vh` fallback. CSS applies responsive sizing to artwork containers and increases seek control hit areas while leaving existing buttons and event handlers in place.
- Profile changes alter presentation only. Hiding optional sections may improve perceived clutter but is not evidence of reduced CPU or network use.

## Measurements

The optional diagnostics panel reads `performance.getEntriesByType('navigation')` and `performance.getEntriesByType('resource')` where exposed, counts current DOM elements, and reports script apply time and observer callbacks. Browsers may omit transfer sizes, and Safari does not expose every requested measure. The script cannot measure a disabled-script baseline from the current page, accurately isolate YouTube's JavaScript execution, or claim improvements without equivalent before/after sessions. No benchmark results are claimed.

## Validation still needed

On an actual iPhone in Safari, check initial load, search keyboard, portrait/landscape rotation, Safari address-bar changes, track changes, queue and lyrics panels, background/resume, and reset/restore. Also verify desktop Violentmonkey and Tampermonkey. If a selector no longer matches, capture a diagnostics snapshot and inspect the relevant live element before changing selectors.
