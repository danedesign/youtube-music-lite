// ==UserScript==
// @name         YouTube Music Mobile Enhanced (YTM Lite)
// @namespace    https://github.com/danedesign/youtube-music-lite
// @version      0.3.0
// @description  Mobile layout fixes and optional conservative rendering optimisations for YouTube Music.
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

  const KEY = 'ytm-lite-settings-v1';
  const STYLE_ID = 'ytm-lite-styles';
  const PANEL_ID = 'ytm-lite-panel';
  const BUTTON_ID = 'ytm-lite-open';
  const DEFAULTS = Object.freeze({
    profile: 'balanced', layout: true, compactUI: true, animations: null, backgrounds: null,
    artwork: true, comments: null, related: null, audioFocus: null,
    debug: false, restored: false
  });
  const PROFILES = {
    balanced: { animations: true, backgrounds: false, comments: false, related: false, audioFocus: false },
    performance: { animations: true, backgrounds: true, comments: true, related: true, audioFocus: false },
    ultra: { animations: true, backgrounds: true, comments: true, related: true, audioFocus: true }
  };
  let settings = readSettings();
  let observer;
  const shadowRoots = new Map();
  let timer;
  let observerCallbacks = 0;
  let applyDuration = 0;
  let style;
  let panel;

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

  function cssText() {
    const p = PROFILES[settings.profile] || PROFILES.balanced;
    const reduceMotion = settings.animations ?? p.animations;
    const removeBackgrounds = settings.backgrounds ?? p.backgrounds;
    const hideComments = settings.comments ?? p.comments;
    const simplifyRelated = settings.related ?? p.related;
    const compact = settings.audioFocus ?? p.audioFocus;
    return `
      :root { --ytm-lite-safe-bottom: env(safe-area-inset-bottom, 0px); --ytm-lite-safe-top: env(safe-area-inset-top, 0px); }
      html { overscroll-behavior-y: contain; }
      body { overflow-x: hidden !important; }
      #ytm-lite-open, #ytm-lite-panel { font: 14px/1.4 system-ui, -apple-system, sans-serif; color: #f8f8f8; }
      #ytm-lite-open { position: fixed; z-index: 2147483000; right: max(10px, env(safe-area-inset-right, 0px)); bottom: max(14px, var(--ytm-lite-safe-bottom)); border: 1px solid #ffffff30; border-radius: 999px; padding: 7px 10px; font-size: 12px; background: #202124dd; color: white; box-shadow: 0 2px 10px #0004; }
      #ytm-lite-panel { position: fixed; z-index: 2147483001; right: max(10px, env(safe-area-inset-right, 0px)); bottom: calc(60px + var(--ytm-lite-safe-bottom)); box-sizing: border-box; width: min(340px, calc(100vw - 20px)); max-height: min(78dvh, 680px); overflow: auto; padding: 16px; border: 1px solid #ffffff30; border-radius: 16px; background: #181818f5; box-shadow: 0 8px 32px #0009; }
      #ytm-lite-panel[hidden] { display: none; }
      #ytm-lite-panel h2 { margin: 0 0 12px; font-size: 18px; }
      #ytm-lite-panel label { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 40px; }
      #ytm-lite-panel select, #ytm-lite-panel button { min-height: 40px; border-radius: 8px; border: 1px solid #ffffff40; padding: 7px 10px; background: #292929; color: inherit; }
      #ytm-lite-panel button { margin: 4px 4px 0 0; }
      #ytm-lite-panel pre { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 12px; }
      ${settings.layout ? `
        ytmusic-player-page, #player-page, .player-page { min-height: 100vh; min-height: 100dvh; padding-bottom: var(--ytm-lite-safe-bottom) !important; }
        ytmusic-player-page #player, #player-page #player, .player-page #player { min-height: 0 !important; }
        ytmusic-player-page img, #player-page img, .player-page img { object-fit: contain; }
        ytmusic-player-page .image, ytmusic-player-page .image-container, #player-page .image, #player-page .image-container { max-width: min(78vw, 52vh, 54dvh) !important; max-height: min(78vw, 52vh, 54dvh) !important; margin-inline: auto !important; }
        ytmusic-player-page tp-yt-paper-slider, ytmusic-player-page #progress-bar, #player-page tp-yt-paper-slider { min-height: 28px; touch-action: pan-y; }
      ` : ''}
      ${reduceMotion ? `*, *::before, *::after { scroll-behavior: auto !important; animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; }` : ''}
      ${removeBackgrounds ? `ytmusic-player-page [style*="backdrop-filter"], ytmusic-player-page [style*="blur("], #player-page [style*="backdrop-filter"] { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }` : ''}
      ${hideComments ? `ytmusic-section-list-renderer[page-type="MUSIC_PAGE_TYPE_COMMUNITY"], ytmusic-message-renderer { display: none !important; }` : ''}
      ${simplifyRelated ? `ytmusic-player-page ytmusic-carousel-shelf-renderer, ytmusic-player-page ytmusic-two-row-item-renderer { display: none !important; }` : ''}
      ${compact ? `ytmusic-player-page #background, ytmusic-player-page .blur-background { display: none !important; }` : ''}
      @media (orientation: landscape) and (max-height: 600px) { ytmusic-player-page .image, ytmusic-player-page .image-container { max-height: 52vh !important; max-width: 48vw !important; } }
      ${settings.compactUI ? `
        @media (max-width: 700px) {
          ytmusic-detail-header-renderer, ytmusic-playlist-shelf-renderer { margin-block: 0 !important; }
          ytmusic-player-page .image, ytmusic-player-page .image-container, #player-page .image, #player-page .image-container { max-width: min(64vw, 42vh, 44dvh) !important; max-height: min(64vw, 42vh, 44dvh) !important; }
          ytmusic-shelf-renderer { margin-block: 4px !important; }
          ytmusic-shelf-renderer h2 { margin-block: 4px 8px !important; font-size: 18px !important; }
          ytmusic-two-row-item-renderer { width: clamp(112px, 32vw, 148px) !important; }
          ytmusic-chip-cloud-chip-renderer { margin: 2px !important; }
          ytmusic-responsive-list-item-renderer { min-height: 56px !important; }
        }
        @media (orientation: landscape) and (max-height: 600px) {
          ytmusic-player-page .image, ytmusic-player-page .image-container { max-width: min(42vw, 46vh) !important; max-height: 46vh !important; }
        }
      ` : ''}
      @media (max-width: 700px) { ytmusic-player-page #player-bar, ytmusic-player-page .player-bar { padding-bottom: max(8px, var(--ytm-lite-safe-bottom)) !important; } }
      @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .001ms !important; transition-duration: .001ms !important; } }
    `;
  }

  function shadowCssText() {
    if (settings.restored || !settings.compactUI) return '';
    return `
      @media (max-width: 700px) {
        :host(ytmusic-detail-header-renderer), :host(ytmusic-playlist-shelf-renderer) { margin-block: 0 !important; padding-block: 0 !important; }
        ytmusic-responsive-list-item-renderer { min-height: 54px !important; }
        ytmusic-two-row-item-renderer { width: clamp(112px, 32vw, 148px) !important; }
        ytmusic-chip-cloud-chip-renderer { margin: 2px !important; }
        .image, .image-container { max-width: min(64vw, 42vh, 44dvh) !important; max-height: min(64vw, 42vh, 44dvh) !important; }
      }
      @media (orientation: landscape) and (max-height: 600px) {
        .image, .image-container { max-width: min(42vw, 46vh) !important; max-height: 46vh !important; }
      }
    `;
  }

  function inspectForShadowRoots(node) {
    if (!node || node.nodeType !== 1) return;
    const inspect = (element) => {
      const root = element.shadowRoot;
      if (root && !shadowRoots.has(root)) {
        const shadowStyle = document.createElement('style');
        shadowStyle.textContent = shadowCssText();
        root.append(shadowStyle);
        const rootObserver = new MutationObserver((records) => {
          observerCallbacks++;
          for (const record of records) for (const added of record.addedNodes) inspectForShadowRoots(added);
        });
        rootObserver.observe(root, { childList: true, subtree: true });
        shadowRoots.set(root, { style: shadowStyle, observer: rootObserver });
        for (const child of root.querySelectorAll('*')) inspect(child);
      }
    };
    inspect(node);
    for (const child of node.querySelectorAll('*')) inspect(child);
  }

  function refreshShadowStyles() {
    const text = shadowCssText();
    for (const [root, entry] of shadowRoots) {
      if (!root.host.isConnected) {
        entry.observer.disconnect();
        shadowRoots.delete(root);
        continue;
      }
      if (settings.restored) { entry.style.remove(); continue; }
      if (!entry.style.isConnected) root.append(entry.style);
      if (entry.style.textContent !== text) entry.style.textContent = text;
    }
  }

  function ensureStyle() {
    if (settings.restored) { style?.remove(); style = null; return; }
    const t0 = performance.now();
    if (!style || !style.isConnected) {
      style = document.getElementById(STYLE_ID) || document.createElement('style');
      style.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(style);
    }
    const nextCss = cssText();
    if (style.textContent !== nextCss) style.textContent = nextCss;
    applyDuration = performance.now() - t0;
  }

  function markOffscreenImages() {
    if (!(settings.artwork || settings.profile !== 'balanced')) return;
    const images = document.querySelectorAll('img:not([loading])');
    for (const img of images) {
      const rect = img.getBoundingClientRect();
      if (rect.top > innerHeight * 1.5 || rect.bottom < -innerHeight) img.loading = 'lazy';
    }
  }

  function apply() {
    if (settings.restored) {
      style?.remove(); style = null;
      document.documentElement.classList.remove('ytm-lite-compact-ui');
      refreshShadowStyles();
      return;
    }
    document.documentElement.classList.toggle('ytm-lite-compact-ui', !!settings.compactUI);
    ensureStyle();
    refreshShadowStyles();
    markOffscreenImages();
    log('Applied', settings.profile);
  }

  function scheduleApply() {
    clearTimeout(timer);
    timer = setTimeout(apply, 160);
  }

  function diagnostics() {
    const nav = performance.getEntriesByType?.('navigation')?.[0];
    const resources = performance.getEntriesByType?.('resource') || [];
    const knownBytes = resources.reduce((sum, entry) => sum + (entry.transferSize || 0), 0);
    return {
      pageLoadMs: nav ? Math.round(nav.loadEventEnd || nav.domContentLoadedEventEnd || 0) : 'unavailable',
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd || 0) : 'unavailable',
      domElements: document.getElementsByTagName('*').length,
      resourceEntries: resources.length,
      openShadowRootsStyled: shadowRoots.size,
      knownTransferBytes: knownBytes || 'unavailable (often restricted by browser/cache)',
      userscriptApplyMs: Math.round(applyDuration * 100) / 100,
      observerCallbacks: observerCallbacks,
      longTaskApi: 'unavailable in many Safari versions; no long-task entries read'
    };
  }

  function toggle(label, key) {
    const row = document.createElement('label');
    const text = document.createElement('span'); text.textContent = label;
    const input = document.createElement('input'); input.type = 'checkbox'; input.checked = settings[key] ?? !!PROFILES[settings.profile]?.[key];
    input.addEventListener('change', () => { settings[key] = input.checked; settings.restored = false; saveSettings(); scheduleApply(); });
    row.append(text, input); return row;
  }

  function buildPanel() {
    if (document.getElementById(PANEL_ID)) { panel = document.getElementById(PANEL_ID); return; }
    panel = document.createElement('section'); panel.id = PANEL_ID; panel.hidden = true; panel.setAttribute('aria-label', 'YTM Lite settings');
    const heading = document.createElement('h2'); heading.textContent = 'YTM Lite settings'; panel.append(heading);
    const profileLabel = document.createElement('label'); profileLabel.append(document.createTextNode('Profile'));
    const select = document.createElement('select');
    for (const [value, label] of [['balanced','Balanced'],['performance','Performance'],['ultra','Ultra Lite']]) {
      const option = document.createElement('option'); option.value = value; option.textContent = label; select.append(option);
    }
    select.value = settings.profile;
    select.addEventListener('change', () => { settings.profile = select.value; settings.restored = false; saveSettings(); scheduleApply(); });
    profileLabel.append(select); panel.append(profileLabel);
    panel.append(toggle('Mobile layout fixes', 'layout'), toggle('Compact mobile UI', 'compactUI'), toggle('Reduce motion', 'animations'), toggle('Simplify backgrounds', 'backgrounds'), toggle('Off-screen artwork hints', 'artwork'), toggle('Hide Comments', 'comments'), toggle('Hide Related content', 'related'), toggle('Audio-focused appearance', 'audioFocus'), toggle('Debug logging', 'debug'));
    const actions = document.createElement('div');
    const measure = document.createElement('button'); measure.type = 'button'; measure.textContent = 'Show diagnostics';
    const output = document.createElement('pre'); output.hidden = true;
    measure.addEventListener('click', () => { output.textContent = JSON.stringify(diagnostics(), null, 2); output.hidden = !output.hidden; measure.textContent = output.hidden ? 'Show diagnostics' : 'Refresh diagnostics'; });
    const reset = document.createElement('button'); reset.type='button'; reset.textContent='Reset defaults'; reset.addEventListener('click', () => { settings={...DEFAULTS}; saveSettings(); location.reload(); });
    const restore = document.createElement('button'); restore.type='button'; restore.textContent='Restore original interface'; restore.addEventListener('click', () => { settings.restored=true; saveSettings(); apply(); if (panel) panel.hidden=true; });
    actions.append(measure, reset, restore); panel.append(actions, output);
    document.documentElement.append(panel);
  }

  function ensureButton() {
    if (document.getElementById(BUTTON_ID)) return;
    const button = document.createElement('button'); button.id = BUTTON_ID; button.type='button'; button.textContent='YTM'; button.title='YTM Lite settings';
    button.setAttribute('aria-expanded','false'); button.setAttribute('aria-controls', PANEL_ID);
    button.addEventListener('click', () => { buildPanel(); panel.hidden=!panel.hidden; button.setAttribute('aria-expanded', String(!panel.hidden)); });
    document.documentElement.append(button);
  }

  function init() {
    if (window.__ytmLiteInitialized) return;
    window.__ytmLiteInitialized = true;
    buildPanel(); ensureButton(); apply();
    inspectForShadowRoots(document.documentElement);
    observer = new MutationObserver((records) => {
      observerCallbacks++;
      let hasPageContent = false;
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType === 1 && node.id !== STYLE_ID && node.id !== PANEL_ID && node.id !== BUTTON_ID) {
          inspectForShadowRoots(node);
          hasPageContent = true;
        }
      }
      if (hasPageContent) scheduleApply();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('yt-navigate-finish', scheduleApply, { passive:true });
    window.addEventListener('resize', scheduleApply, { passive:true });
    window.addEventListener('pagehide', () => { clearTimeout(timer); observer?.disconnect(); for (const entry of shadowRoots.values()) entry.observer.disconnect(); shadowRoots.clear(); }, { once:true });
    log('Initialized');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once:true });
  else init();
})();
