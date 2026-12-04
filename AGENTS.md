# Agent guidance

## Project purpose

YTM Lite is an unofficial, dependency-free userscript that progressively improves YouTube Music on mobile. Preserve YouTube Music's own playback, account, search, library, queue, and navigation behavior.

## Source and release files

- Edit `src/ytm-lite.user.js` as the canonical userscript source.
- Keep `dist/ytm-lite.user.js` byte-for-byte in sync with the source. Before committing a source change, copy the source file to `dist/ytm-lite.user.js`.
- Update `README.md`, `CHANGELOG.md`, and `docs/technical-notes.md` when user-visible behavior, configuration, compatibility, or known limitations change.
- Keep the userscript metadata header in the distribution file valid. It must target only `https://music.youtube.com/*`, remain dependency-free, and use `@grant none` unless a documented need changes that choice.

## Safety and compatibility

- Prefer progressive CSS enhancement and standard browser APIs. Do not replace YouTube Music's player or depend on undocumented internals when a resilient CSS or DOM enhancement works.
- Do not intercept or block network requests, disable telemetry, alter authentication or subscription checks, or change playback authorization or audio delivery.
- Do not claim audio-only playback, reduced network usage, or measured performance gains unless the implementation and equivalent before/after measurements demonstrate them.
- Treat YouTube Music selectors as unstable. Use defensive feature detection, tolerate missing elements, and fail without disrupting the page.
- Inspect the live page before choosing a component selector. The inspected YouTube Music playlist used document-accessible Polymer/ShadyDOM elements and had no native open shadow roots; do not assume CSS must be injected into shadow roots. Recheck after YouTube changes its renderer.
- Keep mutations bounded. Debounce `MutationObserver` work, avoid polling and repeated whole-document scans, and prevent observer feedback loops when changing the script's own DOM or styles.
- Persist user preferences locally. Keep the restore-original and reset controls functional and ensure a disabled optimization does not continue to affect the page through its profile defaults.
- Respect iOS safe areas, dynamic viewport sizing, keyboard behavior, and native gestures. Do not treat desktop emulation as proof of iOS Safari compatibility.

## Changes and verification

- Keep the settings panel compact and accessible on mobile; create UI labels and text with DOM APIs rather than injecting untrusted HTML.
- The optional custom playlist screen must source content from the current YouTube Music DOM, use semantic buttons for actions, and forward playback actions to native YouTube Music controls. Keep top navigation and mini-player available; never recreate authentication or media delivery.
- Update the version in the userscript metadata and changelog when preparing a release.
- When verification is requested, check that the source and distribution files match, that the userscript parses, and that the documented install instructions match the current release. Report any live-site or physical-device checks that could not be performed.
- Never present theoretical optimizations as measured results. Diagnostics must report only values the browser exposes and identify unavailable measurements.
