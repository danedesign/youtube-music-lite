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

## Plain HTML playlist mode (0.9.0)

- Opt-in via `htmlMode`. Active only when `location.pathname === '/playlist'` and a `ytmusic-two-column-browse-results-renderer[is-playlist-detail-page]` element has track rows. The cached page element can persist after navigating away, so the pathname check is required.
- Data comes from the live DOM: row link `.title-column yt-formatted-string.title a` (a `watch?v=…&list=…` URL), title, `.secondary-flex-columns` text, `.fixed-columns` duration, `.explicit-badge`. Hrefs are accepted only if same-origin `/watch`. All text is set with `textContent`.
- As of 0.9.1 the list is text only: each row is one flex line with a 44px minimum height (kept for touch targets), and the album and explicit badge are no longer shown. The inspected 38-track playlist renders 194 elements.
- The list is a sibling placed before the native page element. The native element is hidden with `display: none` once a list has rendered, so the document still contains it (5,599 elements versus 271 for the plain list on the inspected 38-track playlist). Hiding does not stop YouTube Music's own scripts or image fetches, so no speed-up is claimed.
- Plain `<a href>` links cause a full page reload (verified: a page marker was lost and the navigation type was `navigate`). Forwarding the click to the native row's link keeps the SPA alive (marker kept, correct track playing, no reload). The handler therefore forwards, with a 1.5 s fallback to the plain link.
- A `MutationObserver` watches only the native page element's subtree (our list is outside it) with a 250 ms debounce, and is disconnected when the mode is off or the page is not a playlist.
- Continuation: YouTube Music loads more rows when its own continuation item scrolls into view, which a hidden element cannot do. **Load more tracks** briefly un-hides the native list and scrolls its continuation item into view. Not verified, because the inspected playlist had no continuation item.

### Player page and navigation events (0.10.1)

- Starting a song sets `ytmusic-app-layout[player-page-open][player-ui-state=PLAYER_PAGE_OPEN]` and the URL becomes `/watch?v=…&list=…`; the list page stays in the document underneath. YouTube Music's own `button[aria-label="Minimize player page"]` returns the URL to the list and shows the mini player (`PLAYER_BAR_ONLY`) with the same page and scroll position. Verified this works while a song was playing (playback continued).
- The script closes the player page itself after the video's `playing` event (3.5 s grace). Closing it immediately was not verified to be safe, so it waits. While waiting, `html.ytm-lite-no-player ytmusic-player-page` is `opacity: 0` and non-interactive. The guard stops after 8 s at the latest.
- While the player page is open YouTube Music sets `visibility: hidden` on `ytmusic-browse-response` (checked: display block, opacity 1, visibility hidden), which hides the whole list page. A transparent player layer alone therefore showed a black screen; the guard also forces `ytmusic-browse-response` to `visibility: visible`. With that, a real click was measured at about 0.2 s from tap to Minimize, with the list as the top element and playback continuing.
- The mobile-web list rows have no thumbnail play overlay (`ytmusic-play-button-renderer` is absent), so there is no native control that plays a track without opening the player page.
- The plain list is kept (not torn down) while `location.pathname === '/watch'`, so returning does not rebuild it.
- Navigation events: on the inspected build only `yt-navigate` reached `window` (a bubbling listener saw it after the pathname changed; a capture listener saw it before). `yt-navigate-finish` and `yt-page-data-updated` did not fire for a song tap, and minimising the player page fired nothing. The script therefore also uses `popstate` and re-checks after navigation at 0.3 s, 0.9 s and 2.2 s. Other navigation types (search, tabs, history back) were not each inspected.
- Verification caveat: part-way through testing the pane stopped starting playback for any song, including a native tap with no script (player state -1, `readyState` 0), and later started again on its own. Playback-dependent results were taken from runs where playback worked (state 1, `currentTime` advancing).

### Home page (0.10.0)

- Active when `location.pathname === '/'` and `ytmusic-browse-response ytmusic-section-list-renderer` exists. The signed-out home page was a section list of `ytmusic-carousel-shelf-renderer` shelves (plus a chip cloud and a taste-builder card, which are not rendered). Shelf title and strapline come from `ytmusic-carousel-shelf-basic-header-renderer`.
- Items are `ytmusic-responsive-list-item-renderer` (songs, `watch?v=…` links, subtitle trimmed to the text before ` • `) or `ytmusic-two-row-item-renderer` (playlists and albums, `playlist?list=…` links, `.subtitle` text). Hrefs are accepted only for same-origin `/watch`, `/playlist`, `/browse` and `/channel/` paths.
- Taps are forwarded to the matching native link; a song and a playlist card were verified to navigate in-app (page marker kept). Chips use buttons without anchors, so they are omitted.
- The inspected page drew 5 shelves and 71 items as 223 plain elements; the hidden native section list held 7,801 elements. A signed-in home page, other page types, and continuation loading on home were not inspected.

## Measurements

The optional diagnostics panel reads `performance.getEntriesByType('navigation')` and `performance.getEntriesByType('resource')` where exposed, counts current DOM elements, and reports script apply time and observer callbacks. Browsers may omit transfer sizes, and Safari does not expose every requested measure. The script cannot measure a disabled-script baseline from the current page, accurately isolate YouTube's JavaScript execution, or claim improvements without equivalent before/after sessions. No benchmark results are claimed.

## Validation still needed

On an actual iPhone in Safari, check initial load, search keyboard, portrait/landscape rotation, Safari address-bar changes, track changes, queue and lyrics panels, background/resume, and reset/restore. Also verify desktop Violentmonkey and Tampermonkey. If a selector no longer matches, capture a diagnostics snapshot and inspect the relevant live element before changing selectors.
