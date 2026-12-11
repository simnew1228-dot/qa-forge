/* First-run setup wizard. Every service is provisioned in its own step with a
   live log, can be retried or skipped, and the app never depends on a step
   having succeeded. */
(function () {
  'use strict';

  const STEPS = [
    { id: 'welcome', title: 'Welcome', icon: 'sparkles' },
    { id: 'languages', title: 'Languages', icon: 'code' },
    { id: 'python', title: 'Python', icon: 'terminal' },
    { id: 'postgres', title: 'PostgreSQL', icon: 'database' },
    { id: 'mongo', title: 'MongoDB', icon: 'leaf' },
    { id: 'browser', title: 'Browser', icon: 'globe' },
    { id: 'finish', title: 'Ready!', icon: 'rocket' },
  ];

  const LANGS = [
    ['python', 'Python', 'Easiest to read. Great for API and data testing.'],
    ['javascript', 'JavaScript', 'The language of the web and most test tools.'],
    ['typescript', 'TypeScript', 'JavaScript with types. Pick it if you already know some JavaScript.'],
  ];
  const BROWSERS = { msedge: 'Microsoft Edge', chrome: 'Google Chrome', chromium: 'Playwright Chromium' };

  function svcState(id) { return App.service(id).state; }
  const busy = (id) => svcState(id) === 'starting';

  function stepState(id) {
    if (['welcome', 'languages', 'finish'].includes(id)) return null;
    return svcState(id);
  }

  function logBox() { return '<pre class="setup-log" id="setup-log"></pre>'; }

  function statusLine(id) {
    const s = App.service(id);
    const map = {
      ready: ['ok', 'circle-check', 'Ready'], starting: ['busy', 'loader', 'Working…'], error: ['bad', 'triangle-alert', 'Failed'],
      missing: ['warn', 'circle', 'Not installed'], skipped: ['muted', 'skip-forward', 'Skipped'], unknown: ['muted', 'circle', 'Not set up yet'], stopped: ['muted', 'circle', 'Stopped'],
    };
    const [cls, ic, label] = map[s.state] || map.unknown;
    // Beginners don't need connection strings here (they are in Settings → Environment).
    const detail = s.state === 'ready' && (id === 'postgres' || id === 'mongo') ? 'Running on this computer' : s.detail || '';
    return `<div class="status-line ${cls}">${s.state === 'starting' ? '<span class="spinner tiny"></span>' : icon(ic, 18)}<b>${label}</b><span>${esc(detail)}</span></div>`;
  }

  const FRIENDLY = { ready: 'Ready', starting: 'Still starting…', error: 'Needs attention', missing: 'Not installed', skipped: 'Skipped', stopped: 'Stopped' };
  const LANG_NAME = { python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript' };

  const BODIES = {
    welcome: () => `<div class="setup-hero">${brandMark(84)}<h1>Welcome to QA Forge</h1>
      <p>Your personal training ground to become a QA engineer: a learning roadmap, hands-on exercises in
      Python, JavaScript, TypeScript, SQL, MongoDB and Playwright, all running <b>locally on this computer</b>.</p>
      <p class="muted">This short setup prepares the tools the exercises need. Each step can be retried or skipped, and you can change everything later in Settings.</p>
      <label class="field">What should we call you?<input class="input" id="learner" placeholder="Your name (optional)" value="${esc(App.config.learnerName || '')}"></label></div>`,

    languages: () => {
      const current = App.config.languages.length === 1 ? App.config.languages[0] : 'python';
      return `<h2>Which programming language do you want to start with?</h2>
      <p class="muted">Choose <b>one</b>. Your lessons, tests and Playwright examples will use it. Never coded before? Pick <b>Python</b>: it reads almost like English.</p>
      <div class="lang-cards">${LANGS.map(([l, name, text]) => `<label class="lang-card"><input type="radio" name="start-lang" value="${l}" ${l === current ? 'checked' : ''}>
        ${l === 'python' ? `<span class="rec-tag">${icon('star', 12)} Best for beginners</span>` : ''}
        ${logo(l, 48)}<b>${name}</b><small>${text}</small></label>`).join('')}</div>
      <p class="muted small">${icon('info', 14, 'c-blue')} SQL, MongoDB and Playwright tracks are always included. You can add another language later in <b>Settings → Learning</b>.</p>`;
    },

    python: () => `<h2>${logo('python', 30)} Python 3</h2>
      <p class="muted">Needed for the Python track and Python Playwright tests. Skip it if you only want JavaScript/TypeScript.</p>
      ${statusLine('python')}
      <div class="btn-row">
        <button class="btn btn-ghost" data-run="python" data-opt="{}" ${busy('python') ? 'disabled' : ''}>${icon('search', 16)} ${svcState('python') === 'ready' ? 'Check again' : 'Detect again'}</button>
        ${svcState('python') !== 'ready' ? `<button class="btn btn-primary" data-run="python" data-opt='{"install":"winget"}' ${busy('python') ? 'disabled' : ''}>${icon('download', 16)} Install Python automatically</button>
        <a class="btn btn-ghost ext" href="#" data-ext="https://www.python.org/downloads/windows/">${icon('external-link', 16)} Download from python.org</a>` : ''}
        ${svcState('python') === 'ready' && !(App.service('python').extra || {}).playwright ? `<button class="btn btn-primary" data-run="python" data-opt='{"pipPlaywright":true}' ${busy('python') ? 'disabled' : ''}>${icon('download', 16)} Install Python Playwright</button>` : ''}
      </div>
      <p class="muted small">Automatic install uses <code>winget</code> (built into Windows) and installs Python 3.12 for your user only. When installing from python.org, tick <b>“Add python.exe to PATH”</b>.</p>
      ${logBox()}`,

    postgres: () => dbBody('postgres', 'PostgreSQL', 'postgresql', 'A real PostgreSQL 17 server for the SQL track, built into QA Forge. Data is stored in your user profile and only listens on this computer.', 'postgresql://user:password@localhost:5432/mydb'),
    mongo: () => dbBody('mongo', 'MongoDB', 'mongodb', 'A real MongoDB 7 server for the NoSQL track, built into QA Forge. Data is stored in your user profile and only listens on this computer.', 'mongodb://localhost:27017'),

    browser: () => {
      const ex = App.service('browser').extra || {};
      return `<h2>${logo('playwright', 30)} Browser for Playwright</h2>
      <p class="muted">Playwright drives a real browser. Microsoft Edge is already installed on Windows, so nothing needs to be downloaded.</p>
      ${statusLine('browser')}
      <div class="radio-list">
        <label><input type="radio" name="ch" value="msedge" ${App.config.browser.channel === 'msedge' ? 'checked' : ''} ${ex.msedge ? '' : 'disabled'}> <b>Microsoft Edge</b> <small>${ex.msedge ? `Found ${icon('circle-check', 14, 'c-ok')} (recommended)` : 'Not found'}</small></label>
        <label><input type="radio" name="ch" value="chrome" ${App.config.browser.channel === 'chrome' ? 'checked' : ''} ${ex.chrome ? '' : 'disabled'}> <b>Google Chrome</b> <small>${ex.chrome ? `Found ${icon('circle-check', 14, 'c-ok')}` : 'Not found'}</small></label>
        <label><input type="radio" name="ch" value="chromium" ${App.config.browser.channel === 'chromium' ? 'checked' : ''}> <b>Playwright Chromium</b> <small>${ex.chromium ? `Downloaded ${icon('circle-check', 14, 'c-ok')}` : 'Download ~150 MB'}</small></label>
      </div>
      <div class="btn-row">${browserButton()}</div>
      ${logBox()}`;
    },

    finish: () => `<div class="setup-hero">${icon('rocket', 64)}<h1>You're all set!</h1>
      <p>Here's your environment. Anything that isn't ready can be fixed later in <b>Settings → Environment</b>.</p>
      <ul class="finish-list">${['python', 'postgres', 'mongo', 'browser'].map((id) => `<li>${statusDot(svcState(id))} <b>${esc(App.service(id).label)}</b><span>${FRIENDLY[svcState(id)] || 'Not set up yet'}</span></li>`).join('')}</ul>
      <p class="muted">Press <b>Start learning</b> and we'll open your first lesson in ${esc(LANG_NAME[App.config.languages[0]] || 'Python')}.</p></div>`,
  };

  /** "Use this browser" is only clickable when it would change something. */
  function browserButton(selected) {
    const cur = App.config.browser.channel;
    const sel = selected || cur;
    if (busy('browser')) return `<button class="btn btn-primary" id="apply-browser" disabled><span class="spinner tiny"></span> Setting up…</button>`;
    if (sel === cur && svcState('browser') === 'ready') return `<button class="btn btn-done" id="apply-browser" disabled>${icon('circle-check', 16)} ${BROWSERS[cur]} is in use</button>`;
    return `<button class="btn btn-primary" id="apply-browser">${icon('check', 16)} Use ${BROWSERS[sel]}</button>`;
  }

  function dbBody(id, label, lg, text, ph) {
    const cfg = App.config[id];
    const ready = svcState(id) === 'ready';
    return `<h2>${logo(lg, 30)} ${label}</h2><p class="muted">${text}</p>
      ${statusLine(id)}
      ${ready ? `<p class="done-note">${icon('circle-check', 16, 'c-ok')} ${label} is ready. Nothing else to do here: press <b>Continue</b>.</p>` : ''}
      <details class="adv" ${ready ? '' : 'open'}><summary>${ready ? 'Advanced: change or repair' : 'Options'}</summary>
      <div class="radio-list">
        <label><input type="radio" name="mode" value="embedded" ${cfg.mode === 'embedded' ? 'checked' : ''}> <b>Built-in ${label}</b> <small>Recommended: nothing else to install.</small></label>
        <label><input type="radio" name="mode" value="external" ${cfg.mode === 'external' ? 'checked' : ''}> <b>Use my own server</b> <small>Connection URL:</small></label>
        <input class="input" id="ext-url" placeholder="${ph}" value="${esc(cfg.externalUrl || '')}" ${cfg.mode === 'external' ? '' : 'hidden'}>
        <label><input type="radio" name="mode" value="skip" ${cfg.mode === 'skip' ? 'checked' : ''}> <b>Skip for now</b> <small>The ${label} exercises will be unavailable.</small></label>
      </div>
      <div class="btn-row"><button class="btn ${ready ? 'btn-ghost' : 'btn-primary'}" id="setup-db" ${busy(id) ? 'disabled' : ''}>${busy(id) ? '<span class="spinner tiny"></span> Setting up…' : `${icon(ready ? 'rotate-ccw' : 'play', 16)} ${ready ? 'Set up again' : `Set up ${label}`}`}</button></div>
      </details>
      ${ready ? '' : `<p class="muted small">${icon('clock', 14)} First-time setup takes up to a minute.</p>`}
      ${logBox()}`;
  }

  const SERVICE_STEPS = ['python', 'postgres', 'mongo', 'browser'];

  function footerButtons(step) {
    if (step.id === 'finish') return `<button class="btn btn-primary btn-lg" id="finish">${icon('rocket', 18)} Start learning</button>`;
    if (!SERVICE_STEPS.includes(step.id)) return `<button class="btn btn-primary" id="next">${step.id === 'welcome' ? 'Get started' : 'Continue'} ${icon('arrow-right', 16)}</button>`;
    const st = svcState(step.id);
    if (st === 'ready' || st === 'skipped') return `<button class="btn btn-primary" id="next">Continue ${icon('arrow-right', 16)}</button>`;
    if (st === 'starting') return `<button class="btn btn-primary" disabled><span class="spinner tiny"></span> Please wait…</button>`;
    return `<button class="btn btn-ghost" id="skip">Skip for now ${icon('arrow-right', 16)}</button>`;
  }

  Views.setup = {
    async render(el, params) {
      App.config = await App.api('settings:get');
      let idx = Math.max(0, STEPS.findIndex((s) => s.id === params.step));
      const logs = {};

      const draw = () => {
        const step = STEPS[idx];
        el.innerHTML = `<div class="setup-shell">
          <aside class="setup-steps">
            <div class="setup-brand">${brandMark(30)} <b>QA Forge</b> <small>Setup</small></div>
            <ol>${STEPS.map((s, i) => {
              const st = stepState(s.id);
              const mark = i < idx && !st ? icon('check', 14) : st === 'ready' ? icon('check', 14) : st === 'error' ? icon('x', 14) : st === 'starting' ? '<span class="spinner tiny"></span>' : String(i + 1);
              return `<li class="${i === idx ? 'on' : ''} ${st ? `st-${st}` : i < idx ? 'st-ready' : ''}" data-go="${i}"><span class="num">${mark}</span>${icon(s.icon, 16)} ${s.title}</li>`;
            }).join('')}</ol>
            <p class="muted small">You can change everything later in Settings.</p>
          </aside>
          <section class="setup-main">
            <div class="setup-body">${BODIES[step.id]()}</div>
            <footer class="setup-nav">
              ${idx > 0 ? `<button class="btn btn-ghost" id="back">${icon('arrow-left', 16)} Back</button>` : '<span></span>'}
              <span class="grow"></span>
              ${footerButtons(step)}
            </footer>
          </section>
        </div>`;
        const lb = $('#setup-log', el);
        if (lb) { lb.textContent = logs[step.id] || ''; lb.hidden = !logs[step.id]; lb.scrollTop = lb.scrollHeight; }
      };

      const go = async (delta) => {
        const step = STEPS[idx];
        if (step.id === 'welcome') App.config = await App.api('settings:set', { learnerName: ($('#learner', el).value || '').trim() });
        if (step.id === 'languages') {
          const pick = $('input[name="start-lang"]:checked', el);
          if (pick) App.config = await App.api('settings:set', { languages: [pick.value] });
        }
        idx = Math.min(STEPS.length - 1, Math.max(0, idx + delta));
        // Python step is optional when Python wasn't chosen.
        if (STEPS[idx].id === 'python' && !App.config.languages.includes('python') && svcState('python') !== 'ready') {
          logs.python = 'Python was not selected. You can skip this step.';
        }
        history.replaceState(null, '', `#/setup/${STEPS[idx].id}`);
        draw();
        autoStart(STEPS[idx].id);
      };

      // A beginner should not have to know what "Set up PostgreSQL" means: start it for them.
      const tried = new Set();
      const autoStart = (id) => {
        if (tried.has(id) || !['postgres', 'mongo', 'browser'].includes(id)) return;
        const st = svcState(id);
        if (st === 'ready' || st === 'starting' || st === 'skipped' || st === 'error') return;
        tried.add(id);
        if (id === 'browser') {
          const ex = App.service('browser').extra || {};
          const ch = ex[App.config.browser.channel] ? App.config.browser.channel : ex.msedge ? 'msedge' : ex.chrome ? 'chrome' : null;
          if (ch) runStep('browser', { channel: ch, download: false });
          return;
        }
        if (App.config[id].mode === 'embedded') runStep(id, { mode: 'embedded', externalUrl: '' });
      };

      const runStep = async (stepId, options) => {
        logs[stepId] = `${logs[stepId] || ''}▶ ${new Date().toLocaleTimeString()} starting…\n`;
        draw();
        await App.api('setup:run', { step: stepId, options });
        App.config = await App.api('settings:get');
        draw();
      };

      const onClick = async (e) => {
        const t = e.target;
        if (t.closest('#next')) return go(1);
        if (t.closest('#back')) return go(-1);
        if (t.closest('#skip')) {
          const id = STEPS[idx].id;
          if (id === 'postgres' || id === 'mongo') await App.api('setup:run', { step: id, options: { mode: 'skip' } });
          App.config = await App.api('settings:get');
          return go(1);
        }
        if (t.closest('#finish')) {
          App.config = await App.api('setup:finish');
          toast('Setup complete. Happy testing!', 'success');
          location.hash = await App.firstLessonHash();
          return undefined;
        }
        const goto = t.closest('[data-go]');
        if (goto) { idx = Number(goto.dataset.go); history.replaceState(null, '', `#/setup/${STEPS[idx].id}`); draw(); autoStart(STEPS[idx].id); return undefined; }
        const r = t.closest('[data-run]');
        if (r) return runStep(r.dataset.run, JSON.parse(r.dataset.opt || '{}'));
        if (t.closest('#setup-db')) {
          const id = STEPS[idx].id;
          const mode = $('input[name="mode"]:checked', el).value;
          const externalUrl = ($('#ext-url', el).value || '').trim();
          if (mode === 'external' && !externalUrl) { toast('Enter a connection URL', 'error'); return undefined; }
          return runStep(id, { mode, externalUrl });
        }
        if (t.closest('#apply-browser') && !t.closest('#apply-browser').disabled) {
          const ch = ($('input[name="ch"]:checked', el) || {}).value || 'msedge';
          return runStep('browser', { channel: ch, download: ch === 'chromium' && !(App.service('browser').extra || {}).chromium });
        }
        return undefined;
      };
      el.addEventListener('click', onClick);
      const onChange = (e) => {
        if (e.target.name === 'ch') { const slot = $('#apply-browser', el); if (slot) slot.outerHTML = browserButton(e.target.value); }
        if (e.target.name === 'mode') { const u = $('#ext-url', el); if (u) u.hidden = e.target.value !== 'external'; }
      };
      el.addEventListener('change', onChange);

      const unsub = App.subscribe((what) => {
        // Re-render on status changes, but never while the learner is typing on a form step.
        if (what === 'services' && !['welcome', 'languages'].includes(STEPS[idx].id)) {
          const url = $('#ext-url', el);
          const typed = url ? url.value : null;
          const mode = $('input[name="mode"]:checked', el);
          const modeVal = mode ? mode.value : null;
          const ch = $('input[name="ch"]:checked', el);
          const chVal = ch ? ch.value : null;
          draw();
          if (chVal && $(`input[name="ch"][value="${chVal}"]`, el)) { $(`input[name="ch"][value="${chVal}"]`, el).checked = true; const b = $('#apply-browser', el); if (b) b.outerHTML = browserButton(chVal); }
          if (typed !== null && $('#ext-url', el)) $('#ext-url', el).value = typed;
          if (modeVal && $(`input[name="mode"][value="${modeVal}"]`, el)) { $(`input[name="mode"][value="${modeVal}"]`, el).checked = true; if ($('#ext-url', el)) $('#ext-url', el).hidden = modeVal !== 'external'; }
        }
        if (what && what.type === 'log') {
          const key = what.step === 'mongo' || what.step === 'postgres' || what.step === 'python' || what.step === 'browser' ? what.step : STEPS[idx].id;
          logs[key] = `${logs[key] || ''}${what.line}\n`;
          const lb = $('#setup-log', el);
          if (lb && STEPS[idx].id === key) { lb.hidden = false; lb.textContent = logs[key]; lb.scrollTop = lb.scrollHeight; }
        }
      });
      draw();
      autoStart(STEPS[idx].id);
      return () => { unsub(); el.removeEventListener('click', onClick); el.removeEventListener('change', onChange); };
    },
  };
}());
