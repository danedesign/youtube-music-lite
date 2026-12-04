# Changelog

## 0.4.0 — 2026-12-04

- Debugged the shared mobile playlist tab and replaced ineffective shadow-root rules with selectors for the actual ShadyDOM playlist header and track-row elements.
- Compact mode now shrinks the playlist header artwork from 200px to 120px, tightens its metadata/action spacing, and reduces track rows from 68px plus 8px gaps to 60px plus 2px gaps.
- Confirmed the currently open tab was using an older pre-0.2 script build; update the userscript before expecting these rules to appear.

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
