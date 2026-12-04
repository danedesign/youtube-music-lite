// ==UserScript==
// @name         YouTube Music Mobile Enhanced (YTM Lite)
// @namespace    https://github.com/danedesign/youtube-music-lite
// @version      0.8.0
// @description  Compact YouTube Music mobile layout using lightweight, class-gated CSS overrides.
// @author       danedesign
// @match        https://music.youtube.com/*
// @run-at       document-start
// @grant        none
// @downloadURL  https://github.com/danedesign/youtube-music-lite/raw/refs/heads/main/dist/ytm-lite.user.js
// @updateURL    https://github.com/danedesign/youtube-music-lite/raw/refs/heads/main/dist/ytm-lite.user.js
// @license      MIT
// ==/UserScript==

(() => {
  'use strict';

  if (window.__ytmLiteInitialized) return;
  window.__ytmLiteInitialized = true;

  const KEY = 'ytm-lite-settings-v1';
  const STYLE_ID = 'ytm-lite-styles';
  const PANEL_ID = 'ytm-lite-panel';
  const BUTTON_ID = 'ytm-lite-open';
  const ROOT_PREFIX = 'ytm-lite-';
  const MAX_IMAGE_HINTS = 300;

  // null on a toggle means "inherit from the selected profile".
  const DEFAULTS = Object.freeze({
    profile: 'balanced', layout: true, compactUI: true, artwork: true,
    animations: null, backgrounds: null, comments: null, related: null, audioFocus: null,
    debug: false, restored: false
  });
  const PROFILES = Object.freeze({
    balanced: { animations: true, backgrounds: false, comments: false, related: false, audioFocus: false },
    performance: { animations: true, backgrounds: true, comments: true, related: true, audioFocus: false },
    ultra: { animations: true, backgrounds: true, comments: true, related: true, audioFocus: true }
  });
  // [settings key, root class suffix]. Every class is removed when the script is restored/disabled.
  const FLAGS = [
    ['layout', 'layout'], ['compactUI', 'compact'], ['animations', 'motion'],
    ['backgrounds', 'bg'], ['comments', 'comments'], ['related', 'related'], ['audioFocus', 'audio']
  ];

  const root = document.documentElement;
  let settings = readSettings();
  let timer = 0;
  let applyCount = 0;
  let applyDuration = 0;
  let imageHints = 0;
  let panel = null;
  let launcher = null;

  // ---- Settings -----------------------------------------------------------

  function readSettings() {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
    catch (_) { return { ...DEFAULTS }; }
  }

  function saveSettings() {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); }
    catch (error) { log('Could not save settings', error); }
  }

  function log(...args) {
    if (settings.debug) console.info('[YTM Lite]', ...args);
  }

  function effective(key) {
    if (settings[key] !== null && settings[key] !== undefined) return !!settings[key];
    return !!(PROFILES[settings.profile] || PROFILES.balanced)[key];
  }

  // ---- Styles (static; behaviour is gated by classes on <html>) -----------

  const R = (name) => `html.${ROOT_PREFIX}${name}`;
  const PLAYLIST = 'ytmusic-two-column-browse-results-renderer[is-playlist-detail-page]';
  const PLAYLIST_HEADER = `${PLAYLIST} ytmusic-responsive-header-renderer`;
  const PLAYLIST_ROW = `${PLAYLIST} ytmusic-responsive-list-item-renderer`;

  const CSS = `
    :root { --ytm-lite-safe-bottom: env(safe-area-inset-bottom, 0px); }
    #ytm-lite-open, #ytm-lite-panel { font: 14px/1.4 system-ui, -apple-system, sans-serif; color: #f8f8f8; }
    #ytm-lite-open { position: fixed; z-index: 2147483000; right: max(10px, env(safe-area-inset-right, 0px)); bottom: max(14px, var(--ytm-lite-safe-bottom)); min-height: 32px; border: 1px solid #ffffff30; border-radius: 999px; padding: 6px 10px; font-size: 12px; background: #202124dd; color: white; box-shadow: 0 2px 10px #0004; }
    #ytm-lite-panel { position: fixed; z-index: 2147483001; right: max(10px, env(safe-area-inset-right, 0px)); bottom: calc(60px + var(--ytm-lite-safe-bottom)); box-sizing: border-box; width: min(340px, calc(100vw - 20px)); max-height: min(78vh, 680px); max-height: min(78dvh, 680px); overflow: auto; padding: 16px; border: 1px solid #ffffff30; border-radius: 16px; background: #181818f5; box-shadow: 0 8px 32px #0009; }
    #ytm-lite-panel[hidden] { display: none; }
    #ytm-lite-panel h2 { margin: 0 0 12px; font-size: 18px; }
    #ytm-lite-panel label { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 40px; }
    #ytm-lite-panel select, #ytm-lite-panel button { min-height: 40px; border-radius: 8px; border: 1px solid #ffffff40; padding: 7px 10px; background: #292929; color: inherit; }
    #ytm-lite-panel button { margin: 4px 4px 0 0; }
    #ytm-lite-panel pre { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 12px; }

    ${R('layout')} body { overflow-x: hidden; }
    ${R('layout')} ytmusic-player-page { min-height: 100vh; min-height: 100dvh; padding-bottom: var(--ytm-lite-safe-bottom) !important; }
    ${R('layout')} ytmusic-player-page .image,
    ${R('layout')} ytmusic-player-page .image-container { max-width: min(78vw, 52vh, 54dvh) !important; max-height: min(78vw, 52vh, 54dvh) !important; margin-inline: auto !important; }
    ${R('layout')} ytmusic-player-page tp-yt-paper-slider,
    ${R('layout')} ytmusic-player-page #progress-bar { min-height: 28px; touch-action: pan-y; }
    @media (max-width: 700px) {
      ${R('layout')} ytmusic-player-page #player-bar,
      ${R('layout')} ytmusic-player-page .player-bar { padding-bottom: max(8px, var(--ytm-lite-safe-bottom)) !important; }
    }
    @media (orientation: landscape) and (max-height: 600px) {
      ${R('layout')} ytmusic-player-page .image,
      ${R('layout')} ytmusic-player-page .image-container { max-width: min(48vw, 52vh) !important; max-height: 52vh !important; }
    }

    @media (max-width: 700px) {
      ${R('compact')} ${PLAYLIST} ytmusic-playlist-shelf-renderer { margin-block: 0 !important; }
      /* Header: artwork beside the text instead of stacked above it. */
      ${R('compact')} ${PLAYLIST_HEADER} { display: grid !important; grid-template-columns: 96px minmax(0, 1fr); column-gap: 12px; align-items: center; width: 100% !important; max-width: none !important; box-sizing: border-box; padding: 8px 12px 0 !important; text-align: left !important; }
      ${R('compact')} ${PLAYLIST_HEADER} .thumbnail { grid-column: 1; grid-row: 1 / span 4; width: 96px !important; height: 96px !important; margin: 0 !important; }
      ${R('compact')} ${PLAYLIST_HEADER} h1,
      ${R('compact')} ${PLAYLIST_HEADER} .facepile-container,
      ${R('compact')} ${PLAYLIST_HEADER} .subtitle-wrapper,
      ${R('compact')} ${PLAYLIST_HEADER} .second-subtitle-container { grid-column: 2; justify-self: stretch !important; width: 100% !important; box-sizing: border-box; margin: 0 !important; display: flex !important; flex-wrap: wrap; justify-content: flex-start !important; align-items: center; text-align: left !important; min-height: 0 !important; }
      ${R('compact')} ${PLAYLIST_HEADER} h1 { font-size: 18px !important; line-height: 1.2 !important; }
      ${R('compact')} ${PLAYLIST_HEADER} .facepile-container { height: 24px !important; }
      ${R('compact')} ${PLAYLIST_HEADER} #action-buttons { grid-column: 1 / -1; margin: 0 !important; padding: 0 !important; height: auto !important; justify-content: space-between !important; }
      ${R('compact')} ${PLAYLIST_HEADER} ytmusic-play-button-renderer { transform: scale(.75); transform-origin: center; margin: -8px 0 !important; }
      ${R('compact')} ${PLAYLIST_HEADER} #header-description,
      ${R('compact')} ${PLAYLIST_HEADER} #countdown-timer { grid-column: 1 / -1; }
      /* Track rows: 52px with 40px artwork and slightly smaller type. */
      ${R('compact')} ${PLAYLIST_ROW} { height: 52px !important; min-height: 52px !important; margin-bottom: 0 !important; }
      ${R('compact')} ${PLAYLIST_ROW} .left-items,
      ${R('compact')} ${PLAYLIST_ROW} .left-items ytmusic-thumbnail-renderer,
      ${R('compact')} ${PLAYLIST_ROW} .left-items yt-img-shadow,
      ${R('compact')} ${PLAYLIST_ROW} .left-items img { width: 40px !important; height: 40px !important; }
      ${R('compact')} ${PLAYLIST_ROW} .title-column yt-formatted-string.title { font-size: 14px !important; }
      ${R('compact')} ${PLAYLIST_ROW} .secondary-flex-columns yt-formatted-string { font-size: 12px !important; }
      ${R('compact')} ytmusic-player-page .image,
      ${R('compact')} ytmusic-player-page .image-container { max-width: min(64vw, 42vh, 44dvh) !important; max-height: min(64vw, 42vh, 44dvh) !important; }
    }
    @media (orientation: landscape) and (max-height: 600px) {
      ${R('compact')} ytmusic-player-page .image,
      ${R('compact')} ytmusic-player-page .image-container { max-width: min(42vw, 46vh) !important; max-height: 46vh !important; }
    }

    ${R('motion')} *, ${R('motion')} *::before, ${R('motion')} *::after { scroll-behavior: auto !important; animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }
    ${R('bg')} ytmusic-player-page [style*="backdrop-filter"],
    ${R('bg')} ytmusic-player-page [style*="blur("] { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
    ${R('comments')} ytmusic-message-renderer { display: none !important; }
    ${R('related')} ytmusic-player-page ytmusic-carousel-shelf-renderer,
    ${R('related')} ytmusic-player-page ytmusic-two-row-item-renderer { display: none !important; }
    ${R('audio')} ytmusic-player-page #background,
    ${R('audio')} ytmusic-player-page .blur-background { display: none !important; }
    @media (prefers-reduced-motion: reduce) {
      ${R('layout')} *, ${R('layout')} *::before, ${R('layout')} *::after { animation-duration: .001ms !important; transition-duration: .001ms !important; }
    }
  `;

  function ensureStyle() {
    let style = document.getElementById(STYLE_ID);
    if (style) return;
    style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    (document.head || root).appendChild(style);
  }

  function removeStyle() {
    document.getElementById(STYLE_ID)?.remove();
  }

  // ---- Applying settings --------------------------------------------------

  function setRootClasses() {
    for (const [key, suffix] of FLAGS) {
      root.classList.toggle(ROOT_PREFIX + suffix, !settings.restored && effective(key));
    }
  }

  // Marks images already in the document and well off-screen as lazy. Bounded and
  // only run on navigation/settings changes, never from a page-wide observer.
  function markOffscreenImages() {
    if (!settings.artwork && settings.profile === 'balanced') return;
    const viewport = window.innerHeight || 0;
    const images = document.querySelectorAll('img:not([loading])');
    for (const img of images) {
      if (imageHints >= MAX_IMAGE_HINTS) break;
      const rect = img.getBoundingClientRect();
      if (rect.top > viewport * 1.5 || rect.bottom < -viewport) {
        img.loading = 'lazy';
        imageHints++;
      }
    }
  }

  function apply() {
    const t0 = performance.now();
    applyCount++;
    setRootClasses();
    if (settings.restored) removeStyle();
    else { ensureStyle(); markOffscreenImages(); }
    applyDuration = performance.now() - t0;
    log('Applied', settings.profile, settings.restored ? '(restored)' : '');
  }

  function scheduleApply(delay = 160) {
    clearTimeout(timer);
    timer = setTimeout(apply, delay);
  }

  function update(change) {
    Object.assign(settings, change);
    saveSettings();
    scheduleApply(0);
  }

  // ---- Diagnostics (browser-exposed values only) --------------------------

  function diagnostics() {
    const nav = performance.getEntriesByType?.('navigation')?.[0];
    const resources = performance.getEntriesByType?.('resource') || [];
    const knownBytes = resources.reduce((sum, entry) => sum + (entry.transferSize || 0), 0);
    return {
      pageLoadMs: nav ? Math.round(nav.loadEventEnd || nav.domContentLoadedEventEnd || 0) : 'unavailable',
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd || 0) : 'unavailable',
      domElements: document.getElementsByTagName('*').length,
      resourceEntries: resources.length,
      knownTransferBytes: knownBytes || 'unavailable (often restricted by browser/cache)',
      userscriptApplyMs: Math.round(applyDuration * 100) / 100,
      applyRuns: applyCount,
      imagesMarkedLazy: imageHints,
      longTaskApi: 'not read'
    };
  }

  // ---- Settings panel (DOM APIs only) -------------------------------------

  function toggleRow(label, key) {
    const row = document.createElement('label');
    const text = document.createElement('span');
    text.textContent = label;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = effective(key);
    input.addEventListener('change', () => update({ [key]: input.checked, restored: false }));
    row.append(text, input);
    return row;
  }

  function button(label, onClick) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.addEventListener('click', onClick);
    return el;
  }

  function buildPanel() {
    if (panel) return panel;
    panel = document.createElement('section');
    panel.id = PANEL_ID;
    panel.hidden = true;
    panel.setAttribute('aria-label', 'YTM Lite settings');

    const heading = document.createElement('h2');
    heading.textContent = 'YTM Lite settings';

    const profileLabel = document.createElement('label');
    profileLabel.append(document.createTextNode('Profile'));
    const select = document.createElement('select');
    for (const [value, label] of [['balanced', 'Balanced'], ['performance', 'Performance'], ['ultra', 'Ultra Lite']]) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      select.append(option);
    }
    select.value = settings.profile;
    select.addEventListener('change', () => {
      update({ profile: select.value, restored: false });
      refreshToggles();
    });
    profileLabel.append(select);

    const toggles = document.createElement('div');
    const rows = [
      ['Mobile layout fixes', 'layout'], ['Compact mobile UI', 'compactUI'], ['Reduce motion', 'animations'],
      ['Simplify backgrounds', 'backgrounds'], ['Off-screen artwork hints', 'artwork'], ['Hide message banners', 'comments'],
      ['Hide Related content', 'related'], ['Audio-focused appearance', 'audioFocus'], ['Debug logging', 'debug']
    ];
    function refreshToggles() { toggles.replaceChildren(...rows.map(([label, key]) => toggleRow(label, key))); }
    refreshToggles();

    const output = document.createElement('pre');
    output.hidden = true;
    const measure = button('Show diagnostics', () => {
      output.textContent = JSON.stringify(diagnostics(), null, 2);
      output.hidden = !output.hidden;
      measure.textContent = output.hidden ? 'Show diagnostics' : 'Refresh diagnostics';
    });
    const reset = button('Reset defaults', () => {
      settings = { ...DEFAULTS };
      saveSettings();
      apply();
      select.value = settings.profile;
      refreshToggles();
    });
    const restore = button('Restore original interface', () => {
      update({ restored: true });
      panel.hidden = true;
      launcher?.setAttribute('aria-expanded', 'false');
    });

    const actions = document.createElement('div');
    actions.append(measure, reset, restore);
    panel.append(heading, profileLabel, toggles, actions, output);
    root.append(panel);
    return panel;
  }

  function ensureLauncher() {
    if (launcher?.isConnected) return;
    launcher = document.createElement('button');
    launcher.id = BUTTON_ID;
    launcher.type = 'button';
    launcher.textContent = 'YTM';
    launcher.title = 'YTM Lite settings';
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-controls', PANEL_ID);
    launcher.addEventListener('click', () => {
      const p = buildPanel();
      p.hidden = !p.hidden;
      launcher.setAttribute('aria-expanded', String(!p.hidden));
    });
    root.append(launcher);
  }

  // ---- Lifecycle ----------------------------------------------------------

  // Classes and stylesheet are applied immediately (document-start) so there is no
  // flash of the uncompacted layout; the UI is added once the DOM is ready.
  apply();

  function init() {
    ensureLauncher();
    apply();
    window.addEventListener('yt-navigate-finish', () => scheduleApply(), { passive: true });
    window.addEventListener('resize', () => scheduleApply(300), { passive: true });
    window.addEventListener('pagehide', () => clearTimeout(timer), { once: true });
    log('Initialized');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
