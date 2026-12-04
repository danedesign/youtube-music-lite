# YouTube Music Mobile Enhanced (YTM Lite)

An unofficial, dependency-free userscript that improves YouTube Music on small screens and offers optional, conservative rendering optimisations. It progressively enhances YouTube Music instead of replacing its player or altering playback requests.

## Install

Download [`dist/ytm-lite.user.js`](dist/ytm-lite.user.js) and install it in a userscript manager.

- **iPhone/iPad:** Install the [Userscripts Safari extension](https://apps.apple.com/au/app/userscripts/id1463298887), enable it in iOS Settings → Apps → Safari → Extensions, grant access to `music.youtube.com`, then import the `.user.js` file.
- **Desktop:** Install Violentmonkey or Tampermonkey, then open the `.user.js` file or create a script and paste its contents.
- Open or reload <https://music.youtube.com>. Use the small **YTM Lite** button near the lower-right corner to change settings.

## Features

- Responsive now-playing artwork, control spacing, touch targets, safe-area padding, and dynamic viewport sizing.
- Compact mobile UI enabled by default, with smaller now-playing artwork, tighter shelves, and reduced card widths; switch it off in settings to restore the original spacing.
- Native playlist compact mode (below 700px wide) uses CSS only: the header becomes a side-by-side layout with 96px artwork beside the title and details, and track rows shrink from 68px to 52px with 40px artwork. On the inspected 375px-wide playlist this moved the first track up by about 180px. YouTube Music's own playlist controls and playback are retained.
- In plain HTML mode, tapping a song plays it and closes YouTube Music's full player page again, so you stay on your list (playback continues in the mini player).
- Optional **Plain HTML playlists and home** (off by default): on the home page each shelf becomes a heading and plain text lines linking to YouTube Music's own songs and playlists. On playlist pages, replaces the visible list with plain text lines (number, title — artist, duration) read from the native page. Tapping a track plays it through YouTube Music's own link, and top navigation and the mini-player stay. It has no artwork, shuffle, or sorting, and it does not claim to speed anything up; it only draws far less on screen.
- Balanced, Performance, and Ultra Lite profiles.
- Individual controls for animations, background effects, artwork hints, message banners, Related content, and audio-focused presentation.
- Locally saved settings that apply immediately, plus debug logging, diagnostics, reset, and a restore-original toggle.
- One static stylesheet gated by classes on `<html>`; no page-wide `MutationObserver` or polling.
- Diagnostics report only browser-exposed values: navigation timings when available, DOM element count, resource count and known transfer bytes, userscript apply time and run count, and images marked lazy.
- Works through standard DOM/CSS APIs without manager-specific APIs, external dependencies, network filtering, or playback interception.

## Profiles and limits

**Balanced** applies layout fixes and reduces motion while retaining optional content. **Performance** also suppresses expensive visual effects and hides message banners and Related sections. **Ultra Lite** applies the strongest visual simplifications and hides those optional sections; it keeps YouTube Music's own search, library, queue, lyrics and player intact. Profile settings can be overridden with the individual switches.

The script does not claim to convert video playback to audio-only, stop YouTube telemetry, defer application bundles, or reduce requests it cannot safely identify. It does not interfere with authentication, subscriptions, playback authorization, or audio delivery. `loading="lazy"` is applied only to off-screen images already in the document, so it may not prevent YouTube Music from fetching images itself.

## Configuration

Settings are saved in local storage under `ytm-lite-settings-v1`. The **Restore original interface** button removes the script's stylesheet and classes until you change a setting again; your saved choices remain. **Reset defaults** restores the standard Balanced profile and compact mobile UI without a reload. Debug mode writes concise messages to the browser console. The distribution includes update metadata for compatible userscript managers.

The script keeps YouTube Music's native playlist page and controls. Turn off **Compact mobile UI** in YTM Lite settings to restore the original playlist spacing.

## Investigation and known limitations

See [docs/technical-notes.md](docs/technical-notes.md) for the inspection boundary and implementation rationale, and [CHANGELOG.md](CHANGELOG.md) for changes. The supplied screenshot attachments were not present in this checkout, and no live YouTube Music page or iOS device was available to inspect. YouTube Music is a frequently changing application; selectors are best-effort and the script fails safely when expected elements are absent. Please use the diagnostics panel when reporting issues and verify on actual iOS Safari.

This is an unofficial community userscript and is not affiliated with Google or YouTube.
