// ==UserScript==
// @name         YouTube Music Mobile Enhanced (YTM Lite)
// @namespace    https://github.com/danedesign/youtube-music-lite
// @version      0.5.2
// @description  Compact mobile playlist interface with native YouTube Music playback controls.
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
  const CUSTOM_ID = 'ytm-lite-custom-playlist';
  const DEFAULTS = Object.freeze({
    profile: 'balanced', layout: true, compactUI: true, htmlUI: true, animations: null, backgrounds: null,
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
  let timer;
  let observerCallbacks = 0;
  let applyDuration = 0;
  let style;
  let panel;
  let customView;
  let customSort = 'original';
  let lastPlaylistSignature = '';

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
      #${CUSTOM_ID}[hidden] { display: none !important; }
      #${CUSTOM_ID} { position: fixed; z-index: 100; inset: 64px 0 calc(68px + env(safe-area-inset-bottom, 0px)); display: flex; flex-direction: column; overflow: hidden; background: #090909; color: #f5f5f5; font: 14px/1.4 system-ui, -apple-system, sans-serif; }
      #${CUSTOM_ID} .ytm-lite-summary { display: grid; grid-template-columns: 76px minmax(0,1fr); align-items: center; gap: 12px; padding: 12px 16px 8px; }
      #${CUSTOM_ID} .ytm-lite-cover { width: 76px; height: 76px; object-fit: cover; border-radius: 8px; background: #222; }
      #${CUSTOM_ID} .ytm-lite-title { margin: 0 0 4px; font-size: 20px; line-height: 1.2; font-weight: 700; }
      #${CUSTOM_ID} .ytm-lite-owner, #${CUSTOM_ID} .ytm-lite-details { color: #aaa; font-size: 12px; }
      #${CUSTOM_ID} .ytm-lite-actions { display: flex; align-items: center; gap: 8px; padding: 4px 16px 10px; }
      #${CUSTOM_ID} button, #${CUSTOM_ID} select { color: inherit; font: inherit; }
      #${CUSTOM_ID} .ytm-lite-action { min-height: 42px; padding: 0 16px; border: 0; border-radius: 22px; background: #292929; }
      #${CUSTOM_ID} .ytm-lite-action-primary { min-width: 98px; color: #111 !important; background: #fff !important; font-weight: 700 !important; }
      #${CUSTOM_ID} .ytm-lite-list-heading { display: flex; align-items: center; justify-content: space-between; padding: 4px 16px 6px; color: #bbb; }
      #${CUSTOM_ID} .ytm-lite-sort { min-height: 34px; padding: 0 8px; border: 1px solid #444; border-radius: 8px; background: #181818; }
      #${CUSTOM_ID} .ytm-lite-tracks { min-height: 0; flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 0 8px 8px; }
      #${CUSTOM_ID} .ytm-lite-track { display: grid; width: 100%; box-sizing: border-box; grid-template-columns: 44px minmax(0,1fr) auto; align-items: center; gap: 10px; min-height: 58px; padding: 5px 8px; border: 0; border-radius: 8px; text-align: left; text-decoration: none; color: inherit; background: transparent; cursor: pointer; }
      #${CUSTOM_ID} .ytm-lite-track:active { background: #ffffff1c; }
      #${CUSTOM_ID} .ytm-lite-track:focus-visible { outline: 2px solid #fff; outline-offset: -2px; }
      #${CUSTOM_ID} .ytm-lite-track[aria-current="true"] { background: #ffffff14; }
      #${CUSTOM_ID} .ytm-lite-track-art { width: 44px; height: 44px; border-radius: 4px; object-fit: cover; background: #222; }
      #${CUSTOM_ID} .ytm-lite-track-copy { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
      #${CUSTOM_ID} .ytm-lite-track-title, #${CUSTOM_ID} .ytm-lite-track-artist { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      #${CUSTOM_ID} .ytm-lite-track-artist, #${CUSTOM_ID} .ytm-lite-duration { color: #aaa; font-size: 12px; }
      #${CUSTOM_ID} .ytm-lite-empty { padding: 24px 16px; color: #aaa; }
      html.ytm-lite-custom-playlist-active ytmusic-two-column-browse-results-renderer[is-playlist-detail-page] { display: none !important; }
      html.ytm-lite-custom-playlist-active #ytm-lite-open { display: none !important; }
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
          ytmusic-editable-playlist-detail-header-renderer,
          ytmusic-playlist-detail-header-renderer,
          ytmusic-playlist-shelf-renderer { margin-block: 0 !important; }
          ytmusic-responsive-header-renderer .thumbnail { width: 120px !important; height: 120px !important; margin: 12px 8px 8px !important; }
          ytmusic-responsive-header-renderer h1 { margin-block: 0 !important; font-size: 24px !important; }
          ytmusic-responsive-header-renderer .facepile-container,
          ytmusic-responsive-header-renderer .subtitle-wrapper { margin-top: 4px !important; }
          ytmusic-responsive-header-renderer #action-buttons { height: 56px !important; margin-top: 8px !important; }
          ytmusic-responsive-header-renderer ytmusic-play-button-renderer { height: 56px !important; }
          ytmusic-responsive-list-item-renderer { height: 60px !important; min-height: 60px !important; margin-bottom: 2px !important; }
          ytmusic-two-column-browse-results-renderer #primary { margin-inline: 16px !important; }
          ytmusic-two-column-browse-results-renderer #secondary { margin-inline: 12px !important; }
          ytmusic-player-page .image, ytmusic-player-page .image-container, #player-page .image, #player-page .image-container { max-width: min(64vw, 42vh, 44dvh) !important; max-height: min(64vw, 42vh, 44dvh) !important; }
          ytmusic-shelf-renderer { margin-block: 4px !important; }
          ytmusic-shelf-renderer h2 { margin-block: 4px 8px !important; font-size: 18px !important; }
          ytmusic-two-row-item-renderer { width: clamp(112px, 32vw, 148px) !important; }
          ytmusic-chip-cloud-chip-renderer { margin: 2px !important; }
        }
        @media (orientation: landscape) and (max-height: 600px) {
          ytmusic-player-page .image, ytmusic-player-page .image-container { max-width: min(42vw, 46vh) !important; max-height: 46vh !important; }
        }
      ` : ''}
      @media (max-width: 700px) { ytmusic-player-page #player-bar, ytmusic-player-page .player-bar { padding-bottom: max(8px, var(--ytm-lite-safe-bottom)) !important; } }
      @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .001ms !important; transition-duration: .001ms !important; } }
    `;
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
      document.documentElement.classList.remove('ytm-lite-custom-playlist-active');
      if (customView) customView.hidden = true;
      return;
    }
    document.documentElement.classList.toggle('ytm-lite-compact-ui', !!settings.compactUI);
    ensureStyle();
    markOffscreenImages();
    syncCustomPlaylistUI();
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
      knownTransferBytes: knownBytes || 'unavailable (often restricted by browser/cache)',
      userscriptApplyMs: Math.round(applyDuration * 100) / 100,
      observerCallbacks: observerCallbacks,
      longTaskApi: 'unavailable in many Safari versions; no long-task entries read'
    };
  }

  function readPlaylist() {
    const header = document.querySelector('ytmusic-two-column-browse-results-renderer[is-playlist-detail-page] ytmusic-responsive-header-renderer');
    const rows = [...document.querySelectorAll('ytmusic-playlist-shelf-renderer ytmusic-responsive-list-item-renderer')];
    if (!header) return null;
    const parts = (node) => (node?.textContent || '').split(/\s+/).map((part) => part.trim()).filter(Boolean);
    const tracks = rows.map((row) => {
      const link = row.querySelector('a[href*="watch?"]');
      const detail = parts(row.querySelector('.secondary-flex-columns'));
      const durationIndex = detail.findIndex((part) => /^\d{1,2}:\d{2}$/.test(part));
      return {
        row,
        href: link?.href || '',
        title: (row.querySelector('.title')?.textContent || link?.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' '),
        artist: (durationIndex < 0 ? detail : detail.slice(0, durationIndex)).join(' '),
        duration: durationIndex < 0 ? '' : detail[durationIndex],
        artwork: row.querySelector('.thumbnail img')?.src || row.querySelector('img')?.src || ''
      };
    }).filter((track) => track.title && track.href);
    const title = (header.querySelector('h1 .title')?.textContent || header.querySelector('h1')?.textContent || '').trim();
    return {
      title,
      owner: parts(header.querySelector('.facepile-container')).join(' '),
      details: [parts(header.querySelector('.subtitle-wrapper')).join(' '), parts(header.querySelector('.second-subtitle-container')).join(' ')].filter(Boolean).join(' · '),
      artwork: header.querySelector('.thumbnail img')?.src || '',
      tracks
    };
  }

  function ensureCustomView() {
    if (customView?.isConnected) return customView;
    customView = document.createElement('main');
    customView.id = CUSTOM_ID;
    customView.hidden = true;
    customView.setAttribute('aria-label', 'Compact YouTube Music playlist');
    const summary = document.createElement('header'); summary.className = 'ytm-lite-summary';
    const cover = document.createElement('img'); cover.className = 'ytm-lite-cover'; cover.alt = ''; cover.loading = 'lazy';
    const summaryCopy = document.createElement('div');
    const title = document.createElement('h1'); title.className = 'ytm-lite-title';
    const owner = document.createElement('div'); owner.className = 'ytm-lite-owner';
    const details = document.createElement('div'); details.className = 'ytm-lite-details';
    summaryCopy.append(title, owner, details); summary.append(cover, summaryCopy);
    const actions = document.createElement('div'); actions.className = 'ytm-lite-actions';
    const play = document.createElement('button'); play.className = 'ytm-lite-action ytm-lite-action-primary'; play.type = 'button'; play.textContent = 'Play';
    play.addEventListener('click', () => {
      const firstTrack = readPlaylist()?.tracks[0];
      if (firstTrack?.href) location.assign(firstTrack.href);
    });
    const shuffle = document.createElement('button'); shuffle.className = 'ytm-lite-action'; shuffle.type = 'button'; shuffle.textContent = 'Shuffle';
    shuffle.addEventListener('click', () => {
      const native = [...document.querySelectorAll('button[aria-label="Shuffle"], button[title="Shuffle"]')].find((button) => !button.closest(`#${CUSTOM_ID}`));
      native?.click();
    });
    const settingsButton = document.createElement('button'); settingsButton.className = 'ytm-lite-action'; settingsButton.type = 'button'; settingsButton.textContent = 'Settings';
    settingsButton.addEventListener('click', () => { buildPanel(); panel.hidden = !panel.hidden; });
    actions.append(play, shuffle, settingsButton);
    const listHeading = document.createElement('div'); listHeading.className = 'ytm-lite-list-heading';
    const count = document.createElement('span');
    const sort = document.createElement('select'); sort.className = 'ytm-lite-sort'; sort.setAttribute('aria-label', 'Sort tracks');
    for (const [value, label] of [['original','Playlist order'],['title','Title A–Z']]) {
      const option = document.createElement('option'); option.value = value; option.textContent = label; sort.append(option);
    }
    sort.value = customSort;
    sort.addEventListener('change', () => { customSort = sort.value; lastPlaylistSignature = ''; syncCustomPlaylistUI(); });
    listHeading.append(count, sort);
    const trackList = document.createElement('div'); trackList.className = 'ytm-lite-tracks'; trackList.setAttribute('role', 'list');
    customView.append(summary, actions, listHeading, trackList);
    customView._ytmLiteParts = { cover, title, owner, details, count, trackList };
    (document.body || document.documentElement).append(customView);
    return customView;
  }

  function syncCustomPlaylistUI() {
    const isPlaylist = location.pathname === '/playlist' && new URLSearchParams(location.search).has('list');
    const isMobile = window.matchMedia ? matchMedia('(max-width: 700px)').matches : innerWidth <= 700;
    if (!settings.htmlUI || !isPlaylist || !isMobile) {
      document.documentElement.classList.remove('ytm-lite-custom-playlist-active');
      if (customView) customView.hidden = true;
      return;
    }
    const playlist = readPlaylist();
    if (!playlist) return;
    const view = ensureCustomView();
    const { cover, title, owner, details, count, trackList } = view._ytmLiteParts;
    const signature = JSON.stringify([playlist.title, playlist.owner, playlist.details, playlist.artwork, customSort, playlist.tracks.map((track) => [track.href, track.title, track.artist, track.duration, track.artwork])]);
    if (signature !== lastPlaylistSignature) {
      lastPlaylistSignature = signature;
      cover.src = playlist.artwork;
      title.textContent = playlist.title || 'Playlist';
      owner.textContent = playlist.owner;
      details.textContent = playlist.details;
      count.textContent = `${playlist.tracks.length} tracks`;
      const activeVideo = new URLSearchParams(location.search).get('v');
      const tracks = playlist.tracks.slice();
      if (customSort === 'title') tracks.sort((a, b) => a.title.localeCompare(b.title));
      const fragment = document.createDocumentFragment();
      for (const track of tracks) {
        const button = document.createElement('a'); button.href = track.href; button.className = 'ytm-lite-track'; button.setAttribute('role', 'listitem');
        if (new URL(track.href, location.href).searchParams.get('v') === activeVideo) button.setAttribute('aria-current', 'true');
        const image = document.createElement('img'); image.className = 'ytm-lite-track-art'; image.src = track.artwork; image.alt = ''; image.loading = 'lazy';
        const copy = document.createElement('span'); copy.className = 'ytm-lite-track-copy';
        const trackTitle = document.createElement('span'); trackTitle.className = 'ytm-lite-track-title'; trackTitle.textContent = track.title;
        const artist = document.createElement('span'); artist.className = 'ytm-lite-track-artist'; artist.textContent = track.artist;
        copy.append(trackTitle, artist);
        const duration = document.createElement('span'); duration.className = 'ytm-lite-duration'; duration.textContent = track.duration;
        button.append(image, copy, duration);
        fragment.append(button);
      }
      trackList.replaceChildren(fragment);
    }
    view.hidden = false;
    document.documentElement.classList.add('ytm-lite-custom-playlist-active');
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
    panel.append(toggle('Compact HTML playlist UI', 'htmlUI'), toggle('Mobile layout fixes', 'layout'), toggle('Compact mobile UI', 'compactUI'), toggle('Reduce motion', 'animations'), toggle('Simplify backgrounds', 'backgrounds'), toggle('Off-screen artwork hints', 'artwork'), toggle('Hide Comments', 'comments'), toggle('Hide Related content', 'related'), toggle('Audio-focused appearance', 'audioFocus'), toggle('Debug logging', 'debug'));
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
    observer = new MutationObserver((records) => {
      observerCallbacks++;
      let hasPageContent = false;
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType === 1 && node.id !== STYLE_ID && node.id !== PANEL_ID && node.id !== BUTTON_ID) {
          hasPageContent = true;
        }
      }
      if (hasPageContent) scheduleApply();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('yt-navigate-finish', scheduleApply, { passive:true });
    window.addEventListener('resize', scheduleApply, { passive:true });
    window.addEventListener('pagehide', () => { clearTimeout(timer); observer?.disconnect(); }, { once:true });
    log('Initialized');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once:true });
  else init();
})();
