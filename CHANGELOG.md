# Changelog

## 0.10.2 — 2026-12-04

- Fixed tapping a song still putting you on a blank or player screen. While its player page is open, YouTube Music sets `visibility: hidden` on the whole browse page, including the plain list, so making the player layer transparent (0.10.1) only showed a black screen. While the tap guard runs, the browse page is now forced visible and the player layer is transparent and non-interactive, so the list stays on screen.
- Hardened the tap fallback: it will no longer force a full page reload if the player page opened and was already minimised (a fast phone can be back on the list before the 1.5 s check).
- Verified live with a real mouse click: the player page was open for about 0.2 s (opened, then the video's `playing` event, then Minimize), the list was the top element throughout, the page ended on the playlist with scroll unchanged, and the song kept playing in the mini player.
- Not verified on an iPhone: timing and the `playing` event can differ in Safari.

## 0.10.1 — 2026-12-04

- Tapping a song in the plain HTML list no longer leaves you on YouTube Music's full player page. The script waits for the song's own `playing` event (or 3.5 seconds), then closes the player page with YouTube Music's own **Minimize player page** button, so the song keeps playing in the mini player and you stay on the list. The player layer is kept invisible while this happens. If the button is not found, the player page simply stays open as it would natively.
- The plain list is no longer torn down while the player page is open (`/watch`), so returning no longer rebuilds it from the top; the list element and its scroll position are kept.
- Fixed the tap fallback: it compared URLs, and after the player page minimised the URL equalled the list's own URL, which wrongly triggered a full page reload. It now checks for a navigation event.
- Fixed navigation detection. On the inspected build `yt-navigate-finish` never fired and only `yt-navigate` (start of navigation) reached `window`. The script now listens to `yt-navigate`, `yt-navigate-finish` and `popstate`, and re-checks after 0.3 s, 0.9 s and 2.2 s because the new page renders after the event.
- Not verified: audio actually playing after an automatic minimise. During testing this browser pane stopped starting playback for any song, including a native tap with no script running, so only the list, scroll, no-reload and mini-player behaviour could be confirmed.

## 0.10.0 — 2026-12-04

- The plain HTML mode now covers the home page as well as playlists. The switch is renamed **Plain HTML playlists and home** and keeps the same saved setting, so existing choices carry over.
- On `/`, each carousel shelf becomes a bold heading followed by one plain line per item ("Title — Artist", or the card's subtitle for playlists and albums). Links cover YouTube Music's own `/watch`, `/playlist`, `/browse` and `/channel/` pages only.
- Taps are forwarded to the native card's link, so songs and playlists open in-app without a reload (verified live for a song and a playlist card). If nothing navigates, the plain link is followed.
- On the inspected signed-out home page: 5 shelves and 71 items drawn as 223 elements, against 7,801 elements in the hidden native section list. This is about what is drawn, not a speed measurement.
- Not included on home: genre/mood chips, the artist taste-builder card, artwork, and shelves that are not carousels. Signed-in home layouts were not inspected.

## 0.9.1 — 2026-12-04

- Stripped the plain HTML playlist list down to text only: one system font and one colour, no backgrounds, borders, rounded buttons, grey secondary text, or bold track titles.
- Each track is now a single line: number, "Title — Artist", and duration. The album and explicit marker are dropped. The header is the title plus one info line, and **Play** and **Load more tracks** are plain underlined text.
- Rows keep a 44px minimum height so they stay easy to tap. The 38-track test playlist now renders 194 elements, down from 271.

## 0.9.0 — 2026-12-04

- Added an opt-in **Plain HTML playlists** switch (off by default). On `/playlist` pages it renders a text-only list built from the native playlist DOM: title, owner and details, a Play link, and numbered rows with title, artist/album, and duration. It uses no images, no custom fonts, and about 270 DOM elements for a 38-track playlist.
- Rows are semantic links to YouTube Music's own watch URLs. Taps are forwarded to the native row's link, so playback stays in the app without a page reload; if that does not navigate, the plain link is followed instead. Modified clicks (new tab) are left to the browser.
- The native playlist page is hidden only after a plain list has rendered, and shown again if reading it fails or the page is not a playlist. Top navigation and the mini-player are untouched. **Restore original interface** removes the plain list.
- Pages with more tracks than are loaded get a **Load more tracks** button that briefly shows the native list so YouTube Music loads the next batch. This path is untested against a long playlist.
- Not included: shuffle, artwork, sorting, and library/home pages.
- No performance gain is claimed. The native playlist stays in the document (hidden), so YouTube Music's own scripts and image requests are unchanged.

## 0.8.0 — 2026-12-04

- Made compact playlist mode far more noticeable on mobile widths (below 700px). The playlist header is now a side-by-side layout: a 96px thumbnail beside the title, owner, and subtitle lines, with the action buttons on one row beneath and a smaller Play button.
- Track rows are now 52px high with no gap, 40px artwork, 14px titles, and 12px secondary text (previously 60px rows with 120px header art).
- Measured on the live 375px-wide playlist: header height 330px to 152px; first track moved from 457px to 279px from the top. Still pure CSS; native controls and playback are untouched.

## 0.7.1 — 2026-12-04

- Fixed compact playlist titles being larger than the native title: the compact title is now 18px instead of 24px (native is 20px at 375px wide). Found while testing 0.7.0 on the live site.

## 0.7.0 — 2026-12-04

- Rewrote the userscript. The stylesheet is now static and injected once at `document-start`; each setting toggles a class on `<html>`, so changing a setting no longer regenerates CSS and there is no flash of the uncompacted layout.
- Removed the document-wide `MutationObserver`. YouTube Music's dynamically added content is covered by the CSS itself; the only DOM work (marking off-screen images lazy) runs on navigation, resize, and settings changes, and is capped at 300 images.
- Settings changes and **Reset defaults** now apply immediately without a page reload. **Restore original interface** removes the stylesheet and every class the script added.
- Renamed the "Hide Comments" switch to "Hide message banners" to match what it actually hides (`ytmusic-message-renderer`); removed an unverified community-page selector.
- Diagnostics now report apply runs and lazy-marked images instead of observer callbacks.

## 0.6.0 — 2026-12-04

- Removed the replacement HTML playlist screen and its custom playback code. Playlist browsing and playback now use YouTube Music's native page and controls.
- Reduced compact playlist styling to a few mobile CSS overrides for the header, title, and track rows.

## 0.5.2 — 2026-12-04

- Fixed song selection in the compact HTML playlist UI by making each row a direct YouTube Music track link instead of forwarding clicks through a hidden native row.
- The Play action now opens the first playlist track through its standard watch URL, retaining YouTube Music's playlist context.

## 0.5.1 — 2026-12-04

- Fixed custom UI detection for YouTube Music auto-playlists such as Liked Music, whose responsive header is not nested inside an editable playlist renderer.
- Confirmed the live page exposes playlist metadata, artwork, native Play control, and track rows through the page DOM.

## 0.5.0 — 2026-12-04

- Added a working compact HTML playlist screen for mobile widths.
- The custom screen reads the current playlist from YouTube Music, keeps native search and the mini-player visible, and forwards Play, Shuffle, and track selection to YouTube Music's own controls.
- Added a local title sort and a settings control inside the custom screen.

## 0.4.0 — 2026-12-04

- Replaced ineffective shadow-root rules with selectors for the actual ShadyDOM playlist header and track-row elements.
- Compact mode shrinks the playlist header artwork from 200px to 120px and reduces track rows from 68px plus 8px gaps to 60px plus 2px gaps.

## 0.3.0 — 2026-12-04

- Added userscript manager update metadata.

## 0.2.0 — 2026-12-04

- Added a compact mobile UI option, enabled by default, that tightens shelf spacing and card widths and reduces now-playing artwork size on small screens.
- Reduced the settings launcher to a smaller `YTM` button.

## 0.1.0 — 2026-12-04

- Initial release of the mobile layout and performance enhancement userscript.
- Added three profiles, a compact settings panel, local persistence, diagnostics, and restore/reset controls.
- Added responsive artwork, touch-target, safe-area, reduced-motion, and optional content styling.
- Documented the limits of what a userscript can safely optimise without inspecting YouTube's live application.
