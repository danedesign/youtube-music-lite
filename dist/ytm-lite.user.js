// ==UserScript==
// @name         YouTube Music Mobile Enhanced (YTM Lite)
// @namespace    https://github.com/danedesign/youtube-music-lite
// @version      0.10.2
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
    profile: 'balanced', layout: true, compactUI: true, artwork: true, htmlMode: false,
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
  let htmlBox = null;
  let htmlObserver = null;
  let htmlObservedPage = null;
  let htmlTimer = 0;
  let htmlSignature = '';
  let htmlTracks = 0;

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
  const HOME = 'ytmusic-browse-response ytmusic-section-list-renderer';
  const PLAYLIST_HEADER =`${PLAYLIST} ytmusic-responsive-header-renderer`;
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

    /* Plain HTML playlist mode. The native renderer is hidden only after the plain list has rendered. */
    html.ytm-lite-html ${PLAYLIST}, html.ytm-lite-html ${HOME} { display: none !important; }
    html.ytm-lite-html.ytm-lite-html-loading ${PLAYLIST}, html.ytm-lite-html.ytm-lite-html-loading ${HOME} { display: block !important; }
    html.ytm-lite-html.ytm-lite-html-loading #ytm-lite-html { display: none; }
    /* While a tapped song's player page is being minimised again, keep that layer invisible. */
    html.ytm-lite-no-player ytmusic-player-page { opacity: 0 !important; transition: none !important; pointer-events: none !important; }
    /* YouTube Music sets visibility:hidden on the browse page (and so on the list) while its player page is open. */
    html.ytm-lite-no-player ytmusic-browse-response { visibility: visible !important; }
    /* Text only: one font, one colour, no backgrounds, borders, images or effects. */
    #ytm-lite-html { box-sizing: border-box; margin: 0; padding: 8px 12px calc(96px + var(--ytm-lite-safe-bottom)); font: 15px/1.3 system-ui, -apple-system, sans-serif; color: #f1f1f1; }
    #ytm-lite-html h1, #ytm-lite-html h2, #ytm-lite-html p { margin: 0; font: inherit; }
    #ytm-lite-html h1, #ytm-lite-html h2 { font-weight: 700; }
    #ytm-lite-html h2 { margin-top: 16px; }
    #ytm-lite-html a, #ytm-lite-html button { color: inherit; text-decoration: none; }
    #ytm-lite-html .ytm-lite-play, #ytm-lite-html button { display: inline-block; min-height: 44px; margin: 0; padding: 12px 0; border: 0; background: none; font: inherit; text-decoration: underline; }
    #ytm-lite-html ol, #ytm-lite-html ul { margin: 0; padding: 0; list-style: none; }
    #ytm-lite-html li a { display: flex; gap: 8px; align-items: center; min-height: 44px; }
    #ytm-lite-html .n { flex: none; min-width: 2em; }
    #ytm-lite-html .t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    #ytm-lite-html .d { flex: none; }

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
    syncHtml();
    applyDuration = performance.now() - t0;
    log('Applied', settings.profile, settings.restored ? '(restored)' : '');
  }

  function scheduleApply(delay = 160) {
    clearTimeout(timer);
    timer = setTimeout(apply, delay);
  }

  let navTimers = [];

  function onNavigate() {
    navTimers.forEach(clearTimeout);
    navTimers = [setTimeout(apply, 300), setTimeout(syncHtml, 900), setTimeout(syncHtml, 2200)];
  }

  function update(change) {
    Object.assign(settings, change);
    saveSettings();
    scheduleApply(0);
  }

  // ---- Plain HTML playlist mode -------------------------------------------
  // Reads the current playlist from YouTube Music's own DOM and renders a text-only list.
  // Rows are ordinary links to YouTube Music's own watch URLs; nothing about playback,
  // authentication or media delivery is recreated. The native page is hidden only while a
  // plain list is on screen and is restored if anything goes wrong.

  const squash = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();

  function watchHref(href) {
    try {
      const url = new URL(href, location.origin);
      return url.origin === location.origin && url.pathname === '/watch' ? url.href : '';
    } catch (_) { return ''; }
  }

  // Links the plain home list may show: YouTube Music's own watch, playlist and browse pages.
  function pageHref(href) {
    try {
      const url = new URL(href, location.origin);
      const ok = url.pathname === '/watch' || url.pathname === '/playlist' || url.pathname === '/browse' || url.pathname.startsWith('/channel/');
      return url.origin === location.origin && ok ? url.href : '';
    } catch (_) { return ''; }
  }

  // The cached native page can stay in the document after navigating away, so the pathname
  // decides which page (if any) is current.
  function activePage() {
    if (location.pathname === '/playlist') {
      const page = document.querySelector(PLAYLIST);
      return page ? { kind: 'playlist', page } : null;
    }
    if (location.pathname === '/') {
      const page = document.querySelector(HOME);
      return page ? { kind: 'home', page } : null;
    }
    return null;
  }

  function readHome(page) {
    const sections = [];
    for (const shelf of page.querySelectorAll('ytmusic-carousel-shelf-renderer')) {
      const head = shelf.querySelector('ytmusic-carousel-shelf-basic-header-renderer');
      const title = [squash(head?.querySelector('.strapline')), squash(head?.querySelector('.title'))].filter(Boolean).join(' · ');
      const items = [];
      for (const card of shelf.querySelectorAll('ytmusic-responsive-list-item-renderer, ytmusic-two-row-item-renderer')) {
        const link = card.querySelector('.title a') || card.querySelector('a.yt-simple-endpoint');
        const href = pageHref(link?.getAttribute('href') || '');
        const name = squash(card.querySelector('.title'));
        if (!href || !name) continue;
        const sub = card.matches('ytmusic-responsive-list-item-renderer')
          ? squash(card.querySelector('.secondary-flex-columns yt-formatted-string')).split(' • ')[0]
          : squash(card.querySelector('.subtitle'));
        items.push({ href, name, sub });
      }
      if (items.length) sections.push({ title, items });
    }
    return { sections, hasMore: !!page.querySelector('ytmusic-continuation-item-renderer') };
  }

  function readPlaylist(page) {
    const header = page.querySelector('ytmusic-responsive-header-renderer');
    const tracks = [];
    for (const row of page.querySelectorAll('ytmusic-responsive-list-item-renderer')) {
      const link = row.querySelector('.title-column yt-formatted-string.title a') || row.querySelector('a.yt-simple-endpoint');
      const href = watchHref(link?.getAttribute('href') || '');
      const title = squash(row.querySelector('yt-formatted-string.title'));
      if (!href || !title) continue;
      const columns = [...row.querySelectorAll('.secondary-flex-columns yt-formatted-string')].map(squash).filter(Boolean);
      tracks.push({
        href, title, details: columns.join(' · '),
        duration: squash(row.querySelector('.fixed-columns yt-formatted-string')),
        explicit: !!row.querySelector('.explicit-badge')
      });
    }
    return {
      title: squash(header?.querySelector('h1')) || document.title,
      owner: squash(header?.querySelector('.facepile-container')),
      meta: [squash(header?.querySelector('.subtitle-wrapper')), squash(header?.querySelector('.second-subtitle-container'))].filter(Boolean).join(' · '),
      hasMore: !!page.querySelector('ytmusic-continuation-item-renderer'),
      tracks
    };
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // Starting a song makes YouTube Music open its full player page. In plain mode the list should
  // stay put, so the player page is closed again with YouTube Music's own Minimize control as
  // soon as it opens. Playback continues in the mini player. The layer is hidden meanwhile and
  // the guard always expires, so if the control cannot be found the native player page simply
  // stays open.
  let playerGuardStop = null;
  let playerGuardOpened = false;

  function releasePlayerGuard() {
    playerGuardStop?.();
  }

  function guardPlayerPage() {
    releasePlayerGuard();
    const layout = document.querySelector('ytmusic-app-layout');
    if (!layout) return;
    playerGuardOpened = false;
    let opened = false;
    let armed = false;
    let graceTimer = 0;
    const stop = () => {
      clearTimeout(expiry);
      clearTimeout(graceTimer);
      document.removeEventListener('playing', minimize, true);
      observer.disconnect();
      root.classList.remove('ytm-lite-no-player');
      playerGuardStop = null;
    };
    // Closing the player page before the song has started playback leaves it paused and never
    // started (observed), so wait for the video's own `playing` event, with a time limit.
    function minimize() {
      document.removeEventListener('playing', minimize, true);
      clearTimeout(graceTimer);
      const button = document.querySelector('ytmusic-player-page button[aria-label="Minimize player page"]')
        || document.querySelector('button[aria-label="Minimize player page"]');
      button?.click();
    }
    const check = () => {
      if (layout.hasAttribute('player-page-open')) {
        opened = true;
        playerGuardOpened = true;
        if (!armed) {
          armed = true;
          document.addEventListener('playing', minimize, true);
          graceTimer = setTimeout(minimize, 3500);
        }
      } else if (opened) {
        stop();
      }
    };
    const observer = new MutationObserver(check);
    observer.observe(layout, { attributes: true, attributeFilter: ['player-page-open', 'player-ui-state'] });
    const expiry = setTimeout(stop, 8000);
    playerGuardStop = stop;
    root.classList.add('ytm-lite-no-player');
    check();
  }

  // Taps are forwarded to YouTube Music's own track link so playback stays in-app (no page
  // reload). If the native link is missing, or the URL has not changed shortly after, the plain
  // link is followed instead. Modified clicks (new tab etc.) are left to the browser.
  function onHtmlClick(event) {
    const link = event.target.closest?.('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const page = activePage()?.page;
    if (!page) return;
    const target = link.href;
    let nativeLink = null;
    for (const candidate of page.querySelectorAll('ytmusic-responsive-list-item-renderer a.yt-simple-endpoint, ytmusic-two-row-item-renderer a.yt-simple-endpoint')) {
      if (pageHref(candidate.getAttribute('href') || '') === target) { nativeLink = candidate; break; }
    }
    if (!nativeLink) return;
    event.preventDefault();
    // Compare navigation events, not URLs: after the player page is minimised the URL returns to
    // the list's own URL, which would otherwise look like "nothing happened".
    let navigated = false;
    const mark = () => { navigated = true; };
    window.addEventListener('yt-navigate', mark, { once: true, capture: true });
    window.addEventListener('yt-navigate-finish', mark, { once: true });
    const before = location.href;
    if (new URL(target).pathname === '/watch') guardPlayerPage();
    nativeLink.click();
    setTimeout(() => {
      window.removeEventListener('yt-navigate', mark, true);
      window.removeEventListener('yt-navigate-finish', mark);
      // Any sign the app navigated counts (the URL may already be back on the list by now).
      if (navigated || playerGuardOpened || location.href !== before) return;
      releasePlayerGuard();
      location.assign(target);
    }, 1500);
  }

  function buildHtmlBox(data) {
    const box = el('main');
    box.id = 'ytm-lite-html';
    box.addEventListener('click', onHtmlClick);
    box.append(el('h1', '', data.title));
    const info = [data.owner, data.meta].filter(Boolean).join(' · ');
    if (info) box.append(el('p', '', info));
    const play = el('a', 'ytm-lite-play', 'Play');
    play.href = data.tracks[0].href;
    box.append(play);
    const list = el('ol');
    data.tracks.forEach((track, index) => {
      const item = el('li');
      const link = el('a');
      link.href = track.href;
      const artist = track.details.split(' · ')[0];
      link.append(el('span', 'n', String(index + 1)), el('span', 't', artist ? `${track.title} — ${artist}` : track.title), el('span', 'd', track.duration));
      item.append(link);
      list.append(item);
    });
    box.append(list);
    if (data.hasMore) {
      const more = el('button', '', 'Load more tracks');
      more.type = 'button';
      more.addEventListener('click', () => loadMoreTracks(more));
      box.append(more);
    }
    return box;
  }

  function buildHomeBox(data) {
    const box = el('main');
    box.id = 'ytm-lite-html';
    box.addEventListener('click', onHtmlClick);
    for (const section of data.sections) {
      if (section.title) box.append(el('h2', '', section.title));
      const list = el('ul');
      for (const item of section.items) {
        const entry = el('li');
        const link = el('a');
        link.href = item.href;
        link.append(el('span', 't', item.sub ? `${item.name} — ${item.sub}` : item.name));
        entry.append(link);
        list.append(entry);
      }
      box.append(list);
    }
    if (data.hasMore) {
      const more = el('button', '', 'Load more');
      more.type = 'button';
      more.addEventListener('click', () => loadMoreTracks(more));
      box.append(more);
    }
    return box;
  }

  function teardownHtml() {
    releasePlayerGuard();
    clearTimeout(htmlTimer);
    htmlObserver?.disconnect();
    htmlObserver = null;
    htmlObservedPage = null;
    htmlBox?.remove();
    htmlBox = null;
    htmlSignature = '';
    htmlTracks = 0;
    root.classList.remove('ytm-lite-html', 'ytm-lite-html-loading');
  }

  function syncHtml() {
    if (settings.restored || !settings.htmlMode) { teardownHtml(); return; }
    // The player page sits over the cached list page. Keep the plain list exactly as it is while
    // it is open, so coming back does not rebuild the list (and reset it to the top).
    if (location.pathname === '/watch' && htmlBox?.isConnected) return;
    const active = activePage();
    if (!active) { teardownHtml(); return; }
    const { kind, page } = active;
    try {
      const data = kind === 'home' ? readHome(page) : readPlaylist(page);
      const items = kind === 'home' ? data.sections.reduce((sum, s) => sum + s.items.length, 0) : data.tracks.length;
      if (!items) {
        // Native page has not populated yet (or changed shape): leave it visible and wait.
        root.classList.remove('ytm-lite-html');
        htmlBox?.remove();
        htmlBox = null;
        htmlSignature = '';
      } else {
        const flat = kind === 'home' ? data.sections.flatMap((s) => s.items) : data.tracks;
        const signature = [kind, location.search, data.sections?.length, items, flat[0].href, flat[flat.length - 1].href, data.hasMore].join('|');
        if (signature !== htmlSignature || !htmlBox?.isConnected) {
          htmlBox?.remove();
          htmlBox = kind === 'home' ? buildHomeBox(data) : buildHtmlBox(data);
          page.parentElement.insertBefore(htmlBox, page);
          htmlSignature = signature;
          htmlTracks = items;
        }
        root.classList.add('ytm-lite-html');
      }
      watchPlaylist(page);
    } catch (error) {
      log('Plain HTML mode failed; showing native page', error);
      teardownHtml();
    }
  }

  function scheduleHtml(delay = 250) {
    clearTimeout(htmlTimer);
    htmlTimer = setTimeout(syncHtml, delay);
  }

  // Watches only the playlist page's own subtree (our list lives outside it), so rows added by
  // YouTube Music's continuation loading are picked up without feedback loops.
  function watchPlaylist(page) {
    if (htmlObservedPage === page) return;
    htmlObserver?.disconnect();
    htmlObservedPage = page;
    htmlObserver = new MutationObserver(() => scheduleHtml());
    htmlObserver.observe(page, { childList: true, subtree: true });
  }

  function loadMoreTracks(button) {
    const page = activePage()?.page;
    const marker = page?.querySelector('ytmusic-continuation-item-renderer');
    if (!marker) { scheduleHtml(0); return; }
    const y = window.scrollY;
    button.disabled = true;
    button.textContent = 'Loading…';
    root.classList.add('ytm-lite-html-loading');
    marker.scrollIntoView({ block: 'center' });
    setTimeout(() => {
      root.classList.remove('ytm-lite-html-loading');
      syncHtml();
      window.scrollTo(0, y);
    }, 2500);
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
      plainHtmlTracksRendered: htmlTracks,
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
      ['Mobile layout fixes', 'layout'], ['Compact mobile UI', 'compactUI'], ['Plain HTML playlists and home', 'htmlMode'], ['Reduce motion', 'animations'],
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
    // Inspected build: only `yt-navigate` (start of a navigation) reaches window; `yt-navigate-finish`
    // did not fire. Listen for both, and for history navigation, then re-check a few times because
    // the new page renders after the event. Bounded timers, no polling.
    window.addEventListener('yt-navigate', onNavigate, { passive: true, capture: true });
    window.addEventListener('yt-navigate-finish', onNavigate, { passive: true });
    window.addEventListener('popstate', onNavigate, { passive: true });
    window.addEventListener('resize', () => scheduleApply(300), { passive: true });
    window.addEventListener('pagehide', () => clearTimeout(timer), { once: true });
    log('Initialized');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
