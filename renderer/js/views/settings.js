/* Settings: version & updates, environment (services), learning prefs, data. */
(function () {
  'use strict';

  const STATE_TEXT = { ready: 'Running', starting: 'Working…', error: 'Error', missing: 'Not installed', skipped: 'Skipped', stopped: 'Stopped', unknown: 'Unknown' };

  function updateBox() {
    const u = App.updater || {};
    const v = App.info.version;
    let body = '';
    switch (u.state) {
      case 'dev': body = `<p class="muted">${icon('info', 15)} Updates are available in the installed app (not when running from source).</p>`; break;
      case 'checking': body = '<p><span class="spinner tiny"></span> Checking for updates…</p>'; break;
      case 'latest': body = `<p class="ok-text">${icon('circle-check', 16)} You're up to date (version ${esc(v)}).</p>`; break;
      case 'available': body = `<div class="upd-available"><p><b>${icon('sparkles', 16)} Version ${esc(u.version)} is available</b>${u.date ? ` <small class="muted">released ${new Date(u.date).toLocaleDateString()}</small>` : ''}</p>
        ${u.notes ? `<pre class="notes">${esc(u.notes)}</pre>` : ''}<button class="btn btn-primary" data-upd="download">${icon('download', 16)} Download update</button></div>`; break;
      case 'downloading': body = `<p>Downloading version ${esc(u.version || '')}… ${Math.round(u.percent || 0)}% ${u.total ? `<small class="muted">(${fmtBytes(u.transferred)} of ${fmtBytes(u.total)})</small>` : ''}</p>
        <div class="progress"><span style="width:${Math.round(u.percent || 0)}%"></span></div>`; break;
      case 'downloaded': body = `<p class="ok-text">${icon('circle-check', 16)} Version ${esc(u.version)} is ready to install.</p>
        <p class="muted small">QA Forge will close, install the update and reopen. Your progress, settings and databases are kept.</p>
        <button class="btn btn-primary" data-upd="install">${icon('refresh-cw', 16)} Restart &amp; install</button>`; break;
      case 'installing': body = '<p><span class="spinner tiny"></span> Closing services and installing…</p>'; break;
      case 'error': body = `<p class="err-text">${icon('triangle-alert', 16)} ${esc(u.message || 'Update failed')}</p>`; break;
      default: body = '<p class="muted">Click “Check for updates” to look for a new version.</p>';
    }
    return body;
  }

  function serviceCard(s) {
    const actions = [];
    const extra = s.extra || {};
    if (s.id === 'postgres' || s.id === 'mongo') {
      actions.push(`<button class="btn btn-small btn-ghost" data-svc="${s.id}" data-act="restart">${icon('refresh-cw', 14)} ${s.state === 'ready' ? 'Restart' : 'Start'}</button>`);
      if (s.state === 'ready') {
        actions.push(`<button class="btn btn-small btn-ghost" data-svc="${s.id}" data-act="stop">${icon('power', 14)} Stop</button>`);
        actions.push(`<button class="btn btn-small btn-ghost" data-svc="${s.id}" data-act="reseed">${icon('rotate-ccw', 14)} Reset sample data</button>`);
      }
      if (extra.mode !== 'external') actions.push(`<button class="btn btn-small btn-ghost danger" data-svc="${s.id}" data-act="repair">${icon('wrench', 14)} Repair</button>`);
      actions.push(`<button class="btn btn-small btn-ghost" data-setup="${s.id}">${icon('settings', 14)} Change…</button>`);
    }
    if (s.id === 'python') {
      actions.push(`<button class="btn btn-small btn-ghost" data-svc="python" data-act="restart">${icon('search', 14)} Detect again</button>`);
      if (s.state !== 'ready') {
        actions.push(`<button class="btn btn-small btn-primary" data-step="python" data-opt='{"install":"winget"}'>${icon('download', 14)} Install Python (winget)</button>`);
        actions.push('<a class="btn btn-small btn-ghost ext" data-ext="https://www.python.org/downloads/windows/" href="#">python.org</a>');
      } else if (!extra.playwright) {
        actions.push(`<button class="btn btn-small btn-primary" data-step="python" data-opt='{"pipPlaywright":true}'>${icon('download', 14)} Install Python Playwright</button>`);
      }
    }
    if (s.id === 'browser') {
      actions.push(`<button class="btn btn-small btn-ghost" data-svc="browser" data-act="restart">${icon('search', 14)} Detect again</button>`);
      if (!extra.chromium) actions.push(`<button class="btn btn-small btn-ghost" data-step="browser" data-opt='{"download":true}'>${icon('download', 14)} Download Chromium</button>`);
    }
    const copyable = ['postgres', 'mongo', 'demo'].includes(s.id) && s.state === 'ready';
    return `<div class="svc-card st-${s.state}">
      <div class="svc-top">${statusDot(s.state)}<h4>${esc(s.label)}</h4><span class="state-chip st-${s.state}">${STATE_TEXT[s.state] || s.state}</span></div>
      <div class="svc-detail-row">${copyable ? `<code>${esc(s.detail)}</code><button class="icon-btn" data-copy="${esc(s.detail)}" title="Copy">${icon('copy', 14)}</button>` : `<span>${esc(s.detail || '')}</span>`}</div>
      ${actions.length ? `<div class="btn-row">${actions.join('')}</div>` : ''}
    </div>`;
  }

  function changeDialog(id) {
    const cfg = App.config[id === 'postgres' ? 'postgres' : 'mongo'];
    const label = id === 'postgres' ? 'PostgreSQL' : 'MongoDB';
    const ph = id === 'postgres' ? 'postgresql://user:password@localhost:5432/mydb' : 'mongodb://localhost:27017';
    const m = modal({
      title: `${label} source`,
      body: `<div class="radio-list">
        <label><input type="radio" name="mode" value="embedded" ${cfg.mode === 'embedded' ? 'checked' : ''}> <b>Built-in ${label}</b> <small>Recommended: runs inside QA Forge.</small></label>
        <label><input type="radio" name="mode" value="external" ${cfg.mode === 'external' ? 'checked' : ''}> <b>My own server</b> <small>Connect to a server you installed yourself.</small></label>
        <input class="input" id="ext-url" placeholder="${ph}" value="${esc(cfg.externalUrl || '')}">
        <label><input type="radio" name="mode" value="skip" ${cfg.mode === 'skip' ? 'checked' : ''}> <b>Don't use ${label}</b> <small>Exercises that need it will be unavailable.</small></label>
      </div>`,
      actions: [
        { label: 'Cancel' },
        {
          label: 'Apply', kind: 'btn-primary', onClick: () => {
            const mode = $('input[name="mode"]:checked', m.el).value;
            const externalUrl = $('#ext-url', m.el).value.trim();
            if (mode === 'external' && !externalUrl) { toast('Enter a connection URL', 'error'); return false; }
            App.api('setup:run', { step: id, options: { mode, externalUrl } }).then(async () => { App.config = await App.api('settings:get'); });
            return true;
          },
        },
      ],
    });
  }

  Views.settings = {
    async render(el) {
      App.config = await App.api('settings:get');
      const c = App.config;
      el.innerHTML = `<div class="container settings">
        <header class="page-head"><div><h1>${badge('settings', 'purple', 24)} Settings</h1></div></header>

        <section class="card about-card">
          <div class="about-top">
            ${brandMark(64)}
            <div><h2>QA Forge</h2>
              <div class="version-line"><span class="version-badge">Version ${esc(App.info.version)}</span><small class="muted">Electron ${esc(App.info.electron)} · ${esc(App.info.platform)}</small></div></div>
            <span class="grow"></span>
            <button class="btn btn-primary" id="check-upd">${icon('refresh-cw', 16)} Check for updates</button>
          </div>
          <div class="update-box" id="update-box">${updateBox()}</div>
          <div class="about-foot">
            <label class="switch"><input type="checkbox" id="auto-upd" ${c.updates.autoCheck ? 'checked' : ''}><span></span> Check for updates automatically on start</label>
            <span class="grow"></span>
            <a href="#" class="link ext" data-ext="${esc(App.info.homepage)}">${icon('globe', 14)} Website</a>
            <a href="#" class="link ext" data-ext="${esc(App.info.repo)}/releases">${icon('history', 14)} Release history</a>
          </div>
        </section>

        <section class="card">
          <div class="card-head"><h3>${badge('server', 'blue')} Environment</h3><a class="link" href="#/setup">${icon('wrench', 14)} Run setup wizard again</a></div>
          <p class="muted">Everything runs locally on this computer. If something fails, try <b>Restart</b>, then <b>Repair</b> (re-creates that database).</p>
          <div class="svc-grid" id="svc-grid"></div>
          <details class="log-panel" id="log-panel"><summary>${icon('terminal', 15)} Activity log</summary><pre id="log-out"></pre></details>
        </section>

        <section class="card">
          <h3>${badge('graduation-cap', 'green')} Learning</h3>
          <div class="form-grid">
            <label>Your name<input class="input" id="learner-name" value="${esc(c.learnerName || '')}" placeholder="Shown on your dashboard"></label>
            <label>Browser for Playwright
              <select class="input" id="channel">
                <option value="msedge" ${c.browser.channel === 'msedge' ? 'selected' : ''}>Microsoft Edge (recommended)</option>
                <option value="chrome" ${c.browser.channel === 'chrome' ? 'selected' : ''}>Google Chrome</option>
                <option value="chromium" ${c.browser.channel === 'chromium' ? 'selected' : ''}>Playwright Chromium (download)</option>
              </select></label>
          </div>
          <label class="switch"><input type="checkbox" id="headed" ${c.browser.headed ? 'checked' : ''}><span></span> Show the browser while Playwright tests run (slow motion)</label>
          <label class="switch"><input type="checkbox" id="unlock-all" ${(c.ui || {}).unlockAll ? 'checked' : ''}><span></span> Unlock all exercises (skip the step-by-step order, for experienced learners)</label>
          <p class="muted small">Languages you are learning</p>
          <div class="lang-picks">${['python', 'javascript', 'typescript'].map((l) => `<label class="lang-pick"><input type="checkbox" value="${l}" ${c.languages.includes(l) ? 'checked' : ''}>${logo(l, 22)} ${l[0].toUpperCase() + l.slice(1)}</label>`).join('')}</div>
        </section>

        <section class="card">
          <h3>${badge('folder-open', 'orange')} Data</h3>
          <div class="btn-row">
            <button class="btn btn-ghost" data-path="data">${icon('folder-open', 16)} Open data folder</button>
            <button class="btn btn-ghost" data-path="logs">${icon('file-text', 16)} Open logs</button>
            <button class="btn btn-ghost danger" id="reset-progress">${icon('trash-2', 16)} Reset learning progress</button>
          </div>
        </section>
      </div>`;

      const drawServices = () => { $('#svc-grid', el).innerHTML = App.services.map(serviceCard).join(''); };
      const drawUpdate = () => { $('#update-box', el).innerHTML = updateBox(); };
      drawServices();

      const logOut = $('#log-out', el);
      const unsub = App.subscribe((what) => {
        if (what === 'services') drawServices();
        if (what === 'updater') drawUpdate();
        if (what && what.type === 'log') {
          logOut.textContent += `[${what.step}] ${what.line}\n`;
          logOut.scrollTop = logOut.scrollHeight;
          $('#log-panel', el).open = true;
        }
      });

      $('#check-upd', el).addEventListener('click', async () => {
        App.updater = { state: 'checking' }; drawUpdate();
        App.updater = await App.api('updater:check'); drawUpdate();
      });
      $('#update-box', el).addEventListener('click', async (e) => {
        const b = e.target.closest('[data-upd]'); if (!b) return;
        b.disabled = true;
        if (b.dataset.upd === 'download') App.updater = await App.api('updater:download');
        if (b.dataset.upd === 'install') App.updater = await App.api('updater:install');
        drawUpdate();
      });
      $('#auto-upd', el).addEventListener('change', async (e) => { App.config = await App.api('settings:set', { updates: { autoCheck: e.target.checked } }); });

      $('.settings', el).addEventListener('click', async (e) => {
        const svc = e.target.closest('[data-svc]');
        if (svc) {
          const { act } = svc.dataset;
          if (act === 'repair' && !(await confirmDialog('Repair database?', 'This deletes the local database files and creates them again with fresh sample data. Your learning progress is not affected.', 'Repair', true))) return;
          svc.disabled = true;
          await App.api('services:action', { id: svc.dataset.svc, action: act });
          if (act === 'reseed') toast('Sample data restored', 'success');
          return;
        }
        const step = e.target.closest('[data-step]');
        if (step) { step.disabled = true; await App.api('setup:run', { step: step.dataset.step, options: JSON.parse(step.dataset.opt || '{}') }); return; }
        const setup = e.target.closest('[data-setup]');
        if (setup) { changeDialog(setup.dataset.setup); return; }
        const copy = e.target.closest('[data-copy]');
        if (copy) { await App.api('clipboard:write', copy.dataset.copy); toast('Copied to clipboard', 'success', 1500); return; }
        const p = e.target.closest('[data-path]');
        if (p) App.api('shell:openPath', p.dataset.path);
      });

      const saveName = debounce(async (v) => { App.config = await App.api('settings:set', { learnerName: v }); }, 500);
      $('#learner-name', el).addEventListener('input', (e) => saveName(e.target.value.trim()));
      $('#channel', el).addEventListener('change', async (e) => {
        App.config = await App.api('settings:set', { browser: { channel: e.target.value } });
        if (e.target.value === 'chromium' && !(App.service('browser').extra || {}).chromium) {
          if (await confirmDialog('Download Chromium?', 'Playwright Chromium (~150 MB) will be downloaded from Microsoft\'s CDN.', 'Download')) App.api('setup:run', { step: 'browser', options: { download: true } });
        }
      });
      $('#unlock-all', el).addEventListener('change', async (e) => { App.config = await App.api('settings:set', { ui: { unlockAll: e.target.checked } }); toast(e.target.checked ? 'All exercises are unlocked' : 'Exercises unlock one by one again', 'success'); });
      $('#headed', el).addEventListener('change', async (e) => { App.config = await App.api('settings:set', { browser: { headed: e.target.checked } }); });
      $$('.lang-pick input', el).forEach((cb) => cb.addEventListener('change', async () => {
        const langs = $$('.lang-pick input', el).filter((x) => x.checked).map((x) => x.value);
        App.config = await App.api('settings:set', { languages: langs });
      }));
      $('#reset-progress', el).addEventListener('click', async () => {
        if (!(await confirmDialog('Reset all progress?', 'Completed exercises, saved code and roadmap status will be erased. This cannot be undone.', 'Reset progress', true))) return;
        App.progress = await App.api('progress:reset'); toast('Progress reset', 'success');
      });
      return unsub;
    },
  };
}());
