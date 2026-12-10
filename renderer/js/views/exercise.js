/* Exercise editor in the style of Exercism: instructions/tests/results on the
   left, code editor on the right, "Run tests" with Ctrl+Enter. */
(function () {
  'use strict';

  const LANG_LABEL = { python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript', sql: 'SQL', mongodb: 'MongoDB (JS)' };
  const FILE = {
    implement: { python: 'solution.py', javascript: 'solution.js', typescript: 'solution.ts' },
    'write-tests': { python: 'test_app.py', javascript: 'app.test.js', typescript: 'app.test.ts' },
    playwright: { python: 'test_shop.py', javascript: 'shop.spec.js', typescript: 'shop.spec.ts' },
    sql: { sql: 'query.sql' },
    mongo: { mongodb: 'query.js' },
  };
  const TEST_FILE = { python: 'test_solution.py', javascript: 'solution.test.js', typescript: 'solution.test.ts' };
  const APP_FILE = { python: 'app.py', javascript: 'app.js', typescript: 'app.ts' };
  const ST_ICON = { pass: 'circle-check', fail: 'circle-x', error: 'triangle-alert', skip: 'skip-forward' };

  function codeBlock(code, lang) {
    const mode = { python: 'python', javascript: 'javascript', typescript: 'text/typescript', sql: 'text/x-pgsql', mongodb: 'javascript' }[lang];
    const id = `cb-${Math.random().toString(36).slice(2)}`;
    setTimeout(() => {
      const elx = document.getElementById(id);
      if (elx && window.CodeMirror && CodeMirror.runMode) { elx.textContent = ''; CodeMirror.runMode(code, mode, elx); }
    }, 0);
    return `<pre class="code-block cm-s-qaforge"><code id="${id}">${esc(code)}</code></pre>`;
  }

  function table(t, title) {
    if (!t) return '';
    return `<div class="res-table"><h5>${title} <small>${t.rows.length} row${t.rows.length === 1 ? '' : 's'}</small></h5>
      <div class="table-wrap"><table><thead><tr>${t.fields.map((f) => `<th>${esc(f)}</th>`).join('')}</tr></thead>
      <tbody>${t.rows.slice(0, 100).map((r) => `<tr>${r.map((v) => `<td>${v === null ? '<i class="null">NULL</i>' : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  }

  function jsonBlock(v, title) {
    return `<div class="res-table"><h5>${title}</h5><pre class="json">${esc(JSON.stringify(v, null, 2))}</pre></div>`;
  }

  function renderResult(r) {
    if (!r) return '<div class="empty">' + icon('play', 30) + '<p>Press <b>Run tests</b> (Ctrl+Enter) to check your code.</p></div>';
    const cls = r.status === 'pass' ? 'pass' : r.status === 'fail' ? 'fail' : 'error';
    let html = `<div class="result-banner ${cls}">${icon(r.status === 'pass' ? 'trophy' : r.status === 'fail' ? 'circle-x' : 'triangle-alert', 24)}
      <div><b>${esc(r.headline)}</b><small>${r.ms ? `${(r.ms / 1000).toFixed(1)} s` : ''}</small></div></div>`;
    if (r.needsSetup) {
      html += `<div class="notice">${icon('wrench', 18)}<span>This exercise needs <b>${esc(r.needsSetup)}</b>.</span><a class="btn btn-small btn-primary" href="#/settings">Open environment settings</a></div>`;
    }
    if (r.fatal && !(r.phases || []).length) html += `<pre class="err-block">${esc(r.fatal)}</pre>`;
    for (const ph of r.phases || []) {
      html += `<section class="phase ${ph.status}"><h4>${icon(ST_ICON[ph.status] || 'circle', 18)} ${esc(ph.title)}</h4>`;
      if (ph.compileErrors) html += `<div class="compile"><b>Compile errors</b><pre class="err-block">${esc(ph.compileErrors.join('\n'))}</pre></div>`;
      if (ph.fatal) html += `<pre class="err-block">${esc(ph.fatal)}</pre>`;
      if (ph.tests && ph.tests.length) {
        html += `<ul class="test-list ${ph.kind === 'mutants' ? 'mutants' : ''}">${ph.tests.map((t) => `
          <li class="t-${t.status}">
            <details ${t.status !== 'pass' && t.message ? 'open' : ''}>
              <summary>${icon(ST_ICON[t.status] || 'circle', 16)}<span class="t-name">${ph.kind === 'mutants' ? icon('bug', 14) : ''}${esc(t.name)}</span>${t.ms ? `<small>${t.ms} ms</small>` : ''}</summary>
              ${t.message ? `<pre>${esc(t.message)}</pre>` : ''}
            </details>
          </li>`).join('')}</ul>`;
      } else if (!ph.compileErrors && !ph.fatal) {
        html += '<p class="muted">No tests were found. Test functions must start with <code>test</code>.</p>';
      }
      html += '</section>';
    }
    if (r.tables) html += `<div class="compare">${table(r.tables.actual, 'Your result')}${table(r.tables.expected, 'Expected result')}</div>`;
    if (r.json) html += `<div class="compare">${jsonBlock(r.json.actual, 'Your result')}${r.status !== 'pass' ? jsonBlock(r.json.expected, 'Expected result') : ''}</div>`;
    if (r.output) html += `<details class="console"><summary>${icon('terminal', 15)} Console output</summary><pre>${esc(r.output)}</pre></details>`;
    return html;
  }

  function celebrate(ex, nextId) {
    const confetti = Array.from({ length: 36 }, (_, i) => `<i style="--x:${Math.random() * 100}%;--d:${(Math.random() * 0.8).toFixed(2)}s;--c:${['#604FCD', '#FDFF00', '#2E8C70', '#FF7AA2', '#3B82F6'][i % 5]}"></i>`).join('');
    modal({
      title: '',
      body: `<div class="celebrate"><div class="confetti">${confetti}</div>${icon('trophy', 56)}<h2>Exercise completed!</h2><p>You solved <b>${esc(ex.title)}</b>. A mentor-style reference solution is now unlocked in the <b>Solution</b> tab. Compare approaches!</p></div>`,
      actions: [
        { label: 'View solution', onClick: () => { const b = $('[data-tab="solution"]'); if (b) b.click(); } },
        nextId ? { label: 'Next exercise →', kind: 'btn-primary', onClick: () => { location.hash = `#/tracks/${ex.trackId}/exercises/${nextId}`; } }
          : { label: 'Back to track', kind: 'btn-primary', onClick: () => { location.hash = `#/tracks/${ex.trackId}/exercises`; } },
      ],
    });
  }

  Views.exercise = {
    async render(el, { track, exercise }) {
      await App.refreshProgress();
      const ex = await App.api('content:exercise', { track, exercise });
      const trackInfo = await App.api('content:track', track);
      const idx = trackInfo.exercises.findIndex((e) => e.id === exercise);
      const nextId = trackInfo.exercises[idx + 1] ? trackInfo.exercises[idx + 1].id : null;
      const saved = App.progress.exercises[`${track}/${exercise}`] || { code: {} };
      let lang = saved.lang && ex.langs.includes(saved.lang) ? saved.lang : ex.langs[0];
      const prefLangs = App.config.languages || [];
      if (!saved.lang && ex.langs.length > 1) lang = ex.langs.find((l) => prefLangs.includes(l)) || lang;
      let result = null;
      let running = false;
      let tab = 'instructions';

      const tabs = () => {
        const list = [['instructions', 'book-open', 'Instructions']];
        if (ex.kind === 'implement') list.push(['tests', 'list-checks', 'Tests']);
        if (ex.kind === 'write-tests') list.push(['app', 'file-text', 'Code under test']);
        list.push(['results', 'flask-conical', 'Results']);
        if (ex.solution || (result && result.solution)) list.push(['solution', 'star', 'Solution']);
        return list;
      };

      el.innerHTML = `<div class="editor-page">
        <header class="ed-bar">
          <a class="icon-btn" href="#/tracks/${track}/exercises" title="Back to track">${icon('arrow-left', 18)}</a>
          ${logo(ex.logo, 28)}
          <div class="ed-title"><small>${esc(ex.trackTitle)}</small><h2>${esc(ex.title)}</h2></div>
          ${diffChip(ex.difficulty)} ${kindChip(ex.kind)}
          <span class="grow"></span>
          ${ex.langs.length > 1 ? `<div class="seg lang-seg">${ex.langs.map((l) => `<button data-lang="${l}" class="${l === lang ? 'on' : ''}">${esc(LANG_LABEL[l])}</button>`).join('')}</div>` : `<span class="chip">${esc(LANG_LABEL[lang])}</span>`}
          <button class="btn btn-ghost" id="reset-btn" title="Restore the starter code">${icon('rotate-ccw', 16)} Reset</button>
          <button class="btn btn-primary" id="run-btn">${icon('play', 16)} Run tests <kbd>Ctrl ↵</kbd></button>
        </header>
        <div class="ed-split">
          <section class="ed-left">
            <nav class="ed-tabs" id="ed-tabs"></nav>
            <div class="ed-panel" id="ed-panel"></div>
          </section>
          <section class="ed-right">
            <div class="file-tab">${icon('file-text', 14)} <span id="file-name"></span><span class="grow"></span><span class="save-state" id="save-state"></span></div>
            <div class="cm-host" id="cm-host"></div>
          </section>
        </div>
      </div>`;

      const panel = $('#ed-panel', el);
      const drawTabs = () => {
        $('#ed-tabs', el).innerHTML = tabs().map(([id, ic, label]) => `<button data-tab="${id}" class="${id === tab ? 'on' : ''}">${icon(ic, 15)} ${label}${id === 'results' && result ? `<span class="tab-dot ${result.status}"></span>` : ''}</button>`).join('');
      };
      const drawPanel = () => {
        if (tab === 'instructions') {
          panel.innerHTML = `<div class="md">${md(ex.instructions)}</div>
            ${ex.hints.length ? `<div class="hints"><h4>${badge('lightbulb', 'orange', 14)} Stuck?</h4>${ex.hints.map((h, i) => `<details class="hint"><summary>Hint ${i + 1}</summary><div class="md">${md(h)}</div></details>`).join('')}</div>` : ''}`;
          highlightBlocks(panel);
        } else if (tab === 'tests') {
          panel.innerHTML = `<p class="muted">These tests run against your <code>${FILE.implement[lang]}</code> when you press Run.</p><div class="file-label">${TEST_FILE[lang]}</div>${codeBlock(ex.tests[lang], lang)}`;
        } else if (tab === 'app') {
          panel.innerHTML = `<p class="muted">This is the correct implementation. Your tests in <code>${FILE['write-tests'][lang]}</code> import it. When grading, QA Forge also runs them against <b>${ex.mutantCount} secretly broken copies</b>, and your tests should fail on each one.</p><div class="file-label">${APP_FILE[lang]}</div>${codeBlock(ex.app[lang], lang)}`;
        } else if (tab === 'results') {
          panel.innerHTML = running ? '<div class="empty"><div class="spinner"></div><p>Running your tests…</p></div>' : renderResult(result);
        } else if (tab === 'solution') {
          const sol = (result && result.solution) || ex.solution || {};
          panel.innerHTML = `<p class="muted">A reference solution. Yours doesn't need to look the same: there are many good answers.</p>${codeBlock(sol[lang] || Object.values(sol)[0] || '', sol[lang] ? lang : ex.langs[0])}`;
        }
      };
      const setTab = (t) => { tab = t; drawTabs(); drawPanel(); };
      $('#ed-tabs', el).addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); });

      // ----- editor
      const saveState = $('#save-state', el);
      const save = debounce(async (code) => {
        try { App.progress = await App.api('progress:saveCode', { track, exercise, lang, code }); saveState.textContent = 'Saved'; } catch { saveState.textContent = 'Not saved'; }
      }, 700);
      let cm = null;
      const mountEditor = () => {
        $('#cm-host', el).innerHTML = '';
        $('#file-name', el).textContent = FILE[ex.kind][lang];
        const code = (saved.code && saved.code[lang]) || ex.starter[lang] || '';
        cm = createEditor($('#cm-host', el), {
          value: code, lang, onRun: run,
          onChange: (v) => { saveState.textContent = 'Saving…'; saved.code[lang] = v; save(v); },
        });
        cm.setSize('100%', '100%');
        setTimeout(() => { cm.refresh(); cm.focus(); }, 30);
      };

      async function run() {
        if (running) return;
        running = true;
        const btn = $('#run-btn', el);
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner tiny light"></span> Running…';
        setTab('results');
        try {
          result = await App.api('run:exercise', { track, exercise, lang, code: cm.getValue() });
        } catch (err) {
          result = { status: 'error', headline: 'Could not run your code', phases: [], fatal: err.message };
        }
        running = false;
        btn.disabled = false;
        btn.innerHTML = `${icon('play', 16)} Run tests <kbd>Ctrl ↵</kbd>`;
        const wasDone = App.exState(track, exercise) === 'completed';
        await App.refreshProgress();
        setTab('results');
        if (result.status === 'pass' && !wasDone) celebrate(ex, nextId);
      }

      $('#run-btn', el).addEventListener('click', run);
      $('#reset-btn', el).addEventListener('click', async () => {
        if (!(await confirmDialog('Reset code?', 'Your code for this exercise will be replaced by the starter code.', 'Reset', true))) return;
        cm.setValue(ex.starter[lang] || '');
      });
      $$('.lang-seg button', el).forEach((b) => b.addEventListener('click', () => {
        lang = b.dataset.lang;
        $$('.lang-seg button', el).forEach((x) => x.classList.toggle('on', x === b));
        result = null;
        mountEditor();
        drawTabs(); drawPanel();
      }));
      const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } };
      document.addEventListener('keydown', onKey);

      drawTabs(); drawPanel(); mountEditor();
      return () => document.removeEventListener('keydown', onKey);
    },
  };
}());
