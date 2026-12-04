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
- Playlist compact mode reduces the header thumbnail to 120px and track rows to 60px while retaining touch targets.
- A compact HTML playlist screen can replace the mobile playlist view, including user playlists and auto-playlists such as Liked Music. It keeps the YouTube Music top navigation and mini-player, opens tracks through standard YouTube Music watch links, forwards Shuffle to YouTube Music, and offers a local title sort.
- Balanced, Performance, and Ultra Lite profiles.
- Individual controls for animations, background effects, artwork hints, Comments, Related content, and audio-focused presentation.
- Locally saved settings, debug logging, diagnostics, reset, and a restore-original toggle.
- Diagnostics report only browser-exposed values: navigation timings when available, DOM element count, resource count and known transfer bytes, observer callback count, and userscript apply time.
- Works through standard DOM/CSS APIs without manager-specific APIs, external dependencies, network filtering, or playback interception.

## Profiles and limits

**Balanced** applies layout fixes and reduces motion while retaining optional content. **Performance** also suppresses expensive visual effects and hides optional Comments/Related sections. **Ultra Lite** applies the strongest visual simplifications and hides those optional sections; it keeps YouTube Music's own search, library, queue, lyrics and player intact. Profile settings can be overridden with the individual switches.

The script does not claim to convert video playback to audio-only, stop YouTube telemetry, defer application bundles, or reduce requests it cannot safely identify. It does not interfere with authentication, subscriptions, playback authorization, or audio delivery. `loading="lazy"` is applied only to off-screen images already in the document, so it may not prevent YouTube Music from fetching images itself.

## Configuration

Settings are saved in local storage under `ytm-lite-settings-v1`. The **Restore original interface** button removes the script's stylesheet effects until the page is reloaded; your saved choices remain. **Reset defaults** restores the standard Balanced profile and compact mobile UI. Debug mode writes concise messages to the browser console. The distribution includes update metadata for compatible userscript managers.

The custom HTML playlist screen is enabled by default on mobile playlist URLs. Turn off **Compact HTML playlist UI** in YTM Lite settings to return to the native playlist page. Its title sort changes only the displayed list order; YouTube Music controls playback and the queue order.

## Investigation and known limitations

See [docs/technical-notes.md](docs/technical-notes.md) for the inspection boundary and implementation rationale, and [CHANGELOG.md](CHANGELOG.md) for changes. The supplied screenshot attachments were not present in this checkout, and no live YouTube Music page or iOS device was available to inspect. YouTube Music is a frequently changing application; selectors are best-effort and the script fails safely when expected elements are absent. Please use the diagnostics panel when reporting issues and verify on actual iOS Safari.

This is an unofficial community userscript and is not affiliated with Google or YouTube.
