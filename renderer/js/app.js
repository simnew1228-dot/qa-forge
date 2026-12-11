/* QA Forge renderer bootstrap and hash router. */
(function () {
  'use strict';

  const ROUTES = [
    [/^#?\/?$/, 'dashboard', () => ({})],
    [/^#\/roadmap(?:\/([\w-]+))?$/, 'roadmap', (m) => ({ node: m[1] })],
    [/^#\/tracks$/, 'tracks', () => ({})],
    [/^#\/tracks\/([\w-]+)(?:\/(overview|concepts|exercises))?$/, 'track', (m) => ({ id: m[1], tab: m[2] || 'overview' })],
    [/^#\/tracks\/([\w-]+)\/exercises\/([\w-]+)$/, 'exercise', (m) => ({ track: m[1], exercise: m[2] })],
    [/^#\/projects$/, 'projects', () => ({})],
    [/^#\/projects\/([\w-]+)(?:\/(journey|brief|docs|plan|cases|bugs|report))?$/, 'project', (m) => ({ id: m[1], tab: m[2] || 'journey' })],
    [/^#\/playground(?:\/(sql|mongo|shop))?$/, 'playground', (m) => ({ tab: m[1] || 'sql' })],
    [/^#\/settings$/, 'settings', () => ({})],
    [/^#\/setup(?:\/([\w-]+))?$/, 'setup', (m) => ({ step: m[1] })],
  ];

  let cleanup = null;
  let renderSeq = 0;

  function navKey(view) {
    if (view === 'exercise' && /^#\/tracks\/(web-shop|mobile-bank|gov-image-api|hotel-booking|clinic-data)\//.test(location.hash)) return 'projects';
    return { exercise: 'tracks', track: 'tracks', project: 'projects' }[view] || view;
  }

  async function route() {
    const hash = location.hash || '#/';
    let match = null;
    for (const [re, view, params] of ROUTES) {
      const m = re.exec(hash);
      if (m) { match = { view, params: params(m) }; break; }
    }
    if (!match) { location.hash = '#/'; return; }
    if (!App.config.setupComplete && match.view !== 'setup') { location.hash = '#/setup'; return; }

    const seq = ++renderSeq;
    if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
    document.body.classList.toggle('setup-mode', match.view === 'setup');
    document.body.dataset.view = match.view;
    $$('#main-nav a, .header-right [data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === navKey(match.view)));

    const el = $('#view');
    el.className = `view view-${match.view}`;
    el.innerHTML = '<div class="page-loading"><div class="spinner"></div></div>';
    try {
      const out = await Views[match.view].render(el, match.params);
      if (seq !== renderSeq) { if (typeof out === 'function') out(); return; }
      cleanup = typeof out === 'function' ? out : null;
    } catch (err) {
      console.error(err);
      if (seq === renderSeq) {
        el.innerHTML = `<div class="container"><div class="card error-card">${icon('triangle-alert', 28)}<h2>Something went wrong</h2><p>${esc(err.message)}</p><a class="btn btn-primary" href="#/">Back to dashboard</a></div></div>`;
      }
    }
    window.scrollTo(0, 0);
  }

  function renderHeader() {
    $('#brand-mark').innerHTML = brandMark(32);
    $$('[data-icon]').forEach((s) => { s.outerHTML = icon(s.dataset.icon, 18); });
  }

  function renderEnvPill() {
    const relevant = App.services.filter((s) => ['postgres', 'mongo', 'browser', 'python'].includes(s.id));
    const ready = relevant.filter((s) => s.state === 'ready').length;
    const starting = relevant.some((s) => s.state === 'starting');
    const bad = relevant.some((s) => s.state === 'error');
    const pill = $('#env-pill');
    pill.className = `env-pill ${bad ? 'bad' : starting ? 'busy' : ready === relevant.length ? 'good' : 'warn'}`;
    pill.innerHTML = `${starting ? '<span class="spinner tiny"></span>' : icon(bad ? 'triangle-alert' : 'server', 15)} <span>${ready}/${relevant.length} services</span>`;
    pill.title = relevant.map((s) => `${s.label}: ${s.state}`).join('\n');
  }

  function renderUpdatePill() {
    const u = App.updater || {};
    const pill = $('#update-pill');
    const show = ['available', 'downloading', 'downloaded'].includes(u.state);
    pill.hidden = !show;
    if (!show) return;
    const text = u.state === 'downloaded' ? 'Restart to update' : u.state === 'downloading' ? `Downloading ${Math.round(u.percent || 0)}%` : `Update ${u.version || ''}`;
    pill.innerHTML = `${icon('download', 14)} ${esc(text)}`;
  }

  async function boot() {
    renderHeader();
    try {
      [App.info, App.config, App.progress, App.services, App.updater, App.tracks, App.roadmap] = await Promise.all([
        App.api('app:info'), App.api('settings:get'), App.api('progress:get'), App.api('services:status'),
        App.api('updater:status'), App.api('content:tracks'), App.api('content:roadmap'),
      ]);
    } catch (err) {
      $('#view').innerHTML = `<div class="container"><div class="card error-card"><h2>QA Forge failed to load</h2><p>${esc(err.message)}</p></div></div>`;
      return;
    }
    document.title = `QA Forge ${App.info.version}`;
    window.qa.on('services:update', (list) => { App.services = list; renderEnvPill(); App.emit('services'); });
    window.qa.on('updater:event', (u) => { App.updater = u; renderUpdatePill(); App.emit('updater'); });
    window.qa.on('setup:log', (entry) => App.emit({ type: 'log', ...entry }));
    window.qa.on('app:error', (e) => toast(`Background error: ${e.message}`, 'error', 7000));
    window.addEventListener('hashchange', route);
    renderEnvPill();
    renderUpdatePill();
    route();
  }

  window.addEventListener('error', (e) => console.error(e.error || e.message));
  window.addEventListener('unhandledrejection', (e) => { console.error(e.reason); toast(e.reason && e.reason.message ? e.reason.message : 'Unexpected error', 'error'); });
  boot();
}());
