/* Playground: free SQL / MongoDB queries and the demo shop for exploratory testing. */
(function () {
  'use strict';

  const SQL_SAMPLES = [
    ['All open bugs', "SELECT id, title, severity, module\nFROM bugs\nWHERE status = 'open'\nORDER BY priority_score DESC;"],
    ['Test runs per result', 'SELECT result, COUNT(*) AS runs, ROUND(AVG(duration_ms)) AS avg_ms\nFROM test_runs\nGROUP BY result;'],
    ['Orders with customer', 'SELECT o.id, u.name, o.status, o.total\nFROM orders o\nJOIN users u ON u.id = o.user_id\nORDER BY o.created_on;'],
    ['Automation coverage', 'SELECT module,\n       COUNT(*) FILTER (WHERE automated) AS automated,\n       COUNT(*) AS total\nFROM test_cases\nGROUP BY module;'],
  ];
  const MONGO_SAMPLES = [
    ['Critical bugs', "db.collection('bugs').find({ severity: 'critical' }).toArray()"],
    ['Bugs per team', "db.collection('bugs').aggregate([\n  { $group: { _id: '$reporter.team', bugs: { $sum: 1 } } },\n  { $sort: { bugs: -1 } }\n]).toArray()"],
    ['Failed runs on Firefox', "db.collection('test_runs').find({ result: 'fail', 'env.browser': 'firefox' }).toArray()"],
    ['Order with items', "db.collection('orders').findOne({ _id: 'O-107' })"],
  ];

  function serviceGate(id, label) {
    const s = App.service(id);
    if (s.state === 'ready') return '';
    return `<div class="notice ${s.state === 'error' ? 'bad' : ''}">${s.state === 'starting' ? '<span class="spinner tiny"></span>' : icon('triangle-alert', 18)}
      <span><b>${label}</b> is ${s.state === 'starting' ? 'starting…' : `not running (${esc(s.state)})`}. ${esc(s.state === 'error' ? s.detail : '')}</span>
      <a class="btn btn-small btn-primary" href="#/settings">Fix in Settings</a></div>`;
  }

  function tableHtml(t) {
    if (!t.fields.length) return `<p class="muted">${esc(t.command || 'OK')}${t.rowCount != null ? `: ${t.rowCount} row(s) affected` : ''}</p>`;
    return `<div class="table-wrap"><table><thead><tr>${t.fields.map((f) => `<th>${esc(f)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((v) => `<td>${v === null ? '<i class="null">NULL</i>' : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><small class="muted">${t.rows.length} row(s)${t.truncated ? ' (first 1000 shown)' : ''}</small>`;
  }

  async function sqlTab(host) {
    host.innerHTML = `${serviceGate('postgres', 'PostgreSQL')}
      <div class="pg-layout">
        <aside class="card schema-tree" id="schema"><h4>${badge('database', 'blue', 14)} qa_shop</h4><div class="muted">Loading schema…</div></aside>
        <div class="pg-main">
          <div class="card editor-card">
            <div class="ed-toolbar"><select id="sql-sample"><option value="">Sample queries…</option>${SQL_SAMPLES.map((s, i) => `<option value="${i}">${esc(s[0])}</option>`).join('')}</select>
              <span class="grow"></span><button class="btn btn-ghost btn-small" id="sql-reset" title="Restore the original sample data">${icon('rotate-ccw', 14)} Reset data</button>
              <button class="btn btn-primary" id="sql-run">${icon('play', 16)} Run <kbd>Ctrl ↵</kbd></button></div>
            <div id="sql-editor" class="pg-editor"></div>
          </div>
          <div class="card" id="sql-out"><p class="muted">Results appear here.</p></div>
        </div>
      </div>`;
    const cm = createEditor($('#sql-editor', host), { value: SQL_SAMPLES[0][1], lang: 'sql', onRun: run, height: 220 });
    async function run() {
      const out = $('#sql-out', host);
      out.innerHTML = '<div class="spinner"></div>';
      try {
        const r = await App.api('sql:query', cm.getValue());
        out.innerHTML = r.ok ? r.results.map(tableHtml).join('<hr>') + `<small class="muted"> · ${r.ms} ms</small>` : `<pre class="err-block">${esc(r.error)}</pre>`;
      } catch (err) { out.innerHTML = `<pre class="err-block">${esc(err.message)}</pre>`; }
    }
    $('#sql-run', host).addEventListener('click', run);
    $('#sql-sample', host).addEventListener('change', (e) => { if (e.target.value !== '') cm.setValue(SQL_SAMPLES[e.target.value][1]); });
    $('#sql-reset', host).addEventListener('click', async () => {
      if (!(await confirmDialog('Reset sample data?', 'All tables in qa_shop are re-created with the original data.', 'Reset'))) return;
      await App.api('services:action', { id: 'postgres', action: 'reseed' }); toast('Sample data restored', 'success');
    });
    try {
      const schema = await App.api('sql:schema');
      $('#schema', host).innerHTML = `<h4>${icon('database', 16)} qa_shop</h4>${Object.entries(schema).map(([t, cols]) => `
        <details><summary>${icon('file-text', 14)} ${esc(t)}</summary><ul>${cols.map((c) => `<li><span>${esc(c.name)}</span><small>${esc(c.type)}</small></li>`).join('')}</ul></details>`).join('')}`;
      $('#schema', host).addEventListener('dblclick', (e) => { const s = e.target.closest('summary'); if (s) cm.replaceSelection(s.textContent.trim()); });
    } catch (err) { $('#schema', host).innerHTML = `<h4>Schema</h4><p class="muted">${esc(err.message)}</p>`; }
    setTimeout(() => cm.refresh(), 20);
  }

  async function mongoTab(host) {
    host.innerHTML = `${serviceGate('mongo', 'MongoDB')}
      <div class="pg-layout">
        <aside class="card schema-tree" id="colls"><h4>${badge('leaf', 'green', 14)} qa_shop</h4><div class="muted">Loading…</div></aside>
        <div class="pg-main">
          <div class="card editor-card">
            <div class="ed-toolbar"><select id="m-sample"><option value="">Sample queries…</option>${MONGO_SAMPLES.map((s, i) => `<option value="${i}">${esc(s[0])}</option>`).join('')}</select>
              <span class="grow"></span><button class="btn btn-ghost btn-small" id="m-reset">${icon('rotate-ccw', 14)} Reset data</button>
              <button class="btn btn-primary" id="m-run">${icon('play', 16)} Run <kbd>Ctrl ↵</kbd></button></div>
            <div id="m-editor" class="pg-editor"></div>
          </div>
          <div class="card" id="m-out"><p class="muted">Results appear here. Write an expression or use <code>return</code>.</p></div>
        </div>
      </div>`;
    const cm = createEditor($('#m-editor', host), { value: MONGO_SAMPLES[0][1], lang: 'mongodb', onRun: run, height: 220 });
    async function run() {
      const out = $('#m-out', host);
      out.innerHTML = '<div class="spinner"></div>';
      try {
        const r = await App.api('mongo:run', cm.getValue());
        if (r.ok) {
          const n = Array.isArray(r.value) ? `${r.value.length} document(s) · ` : '';
          out.innerHTML = `<small class="muted">${n}${r.ms} ms</small><pre class="json">${esc(JSON.stringify(r.value, null, 2))}</pre>`;
        } else out.innerHTML = `<pre class="err-block">${esc(r.error)}</pre>`;
      } catch (err) { out.innerHTML = `<pre class="err-block">${esc(err.message)}</pre>`; }
    }
    $('#m-run', host).addEventListener('click', run);
    $('#m-sample', host).addEventListener('change', (e) => { if (e.target.value !== '') cm.setValue(MONGO_SAMPLES[e.target.value][1]); });
    $('#m-reset', host).addEventListener('click', async () => {
      if (!(await confirmDialog('Reset sample data?', 'The qa_shop database is re-created with the original documents.', 'Reset'))) return;
      await App.api('services:action', { id: 'mongo', action: 'reseed' }); toast('Sample data restored', 'success');
    });
    try {
      const list = await App.api('mongo:collections');
      $('#colls', host).innerHTML = `<h4>${icon('leaf', 16)} qa_shop</h4><ul class="coll-list">${list.map((c) => `<li data-c="${esc(c.name)}">${icon('folder-open', 14)} ${esc(c.name)}<small>${c.count}</small></li>`).join('')}</ul>`;
      $('#colls', host).addEventListener('click', (e) => { const li = e.target.closest('[data-c]'); if (li) { cm.setValue(`db.collection('${li.dataset.c}').find({}).limit(20).toArray()`); run(); } });
    } catch (err) { $('#colls', host).innerHTML = `<h4>Collections</h4><p class="muted">${esc(err.message)}</p>`; }
    setTimeout(() => cm.refresh(), 20);
  }

  async function shopTab(host) {
    const info = await App.api('demo:info');
    const bugs = Object.entries(info.variants).filter(([k]) => k !== 'ok');
    host.innerHTML = `<div class="shop-grid">
      <section class="card shop-hero">
        ${badge('shopping-bag', 'pink', 40)}
        <div><h2>QA Swag Shop</h2><p>A small web shop running on your computer. It's the app under test for the Playwright track, and a safe place to practise <b>exploratory testing</b>.</p>
          <div class="kv"><span>URL</span><code>${esc(info.url)}</code><button class="icon-btn" data-copy="${esc(info.url)}" title="Copy">${icon('copy', 15)}</button></div>
          <div class="kv"><span>Login</span><code>${esc(info.user)} / ${esc(info.password)}</code></div>
          <div class="kv"><span>API</span><code>GET ${esc(info.url)}/api/products</code></div>
          <div class="btn-row"><button class="btn btn-primary" data-open="${esc(info.url)}/__variant/ok">${icon('external-link', 16)} Open the shop in your browser</button></div>
        </div>
      </section>
      <section class="card">
        <h3>${badge('bug', 'red')} Mystery bug challenges</h3>
        <p class="muted">Each button opens a version of the shop with <b>one hidden bug</b>. Explore it like a tester: try normal, unusual and wrong inputs. Write a bug report (title, steps, expected, actual), then reveal the answer.</p>
        <div class="mystery">${bugs.map(([k, desc], i) => `<div class="mystery-item">
          <button class="btn btn-ghost" data-open="${esc(info.url)}/__variant/${k}">${icon('search', 15)} Mystery #${i + 1}</button>
          <details><summary>Reveal</summary><span>${esc(desc)}</span></details></div>`).join('')}</div>
        <p class="muted small">Tip: after a mystery session, open the normal shop again with the first button so the bug is switched off.</p>
      </section>
    </div>`;
    host.addEventListener('click', (e) => {
      const o = e.target.closest('[data-open]');
      if (o) App.api('shell:open', o.dataset.open).catch((err) => toast(err.message, 'error'));
      const c = e.target.closest('[data-copy]');
      if (c) App.api('clipboard:write', c.dataset.copy).then(() => toast('Copied', 'success', 1500));
    });
  }

  Views.playground = {
    async render(el, { tab }) {
      el.innerHTML = `<div class="container">
        <header class="page-head"><div><h1>${badge('flask-conical', 'pink', 24)} Playground</h1><p class="muted">Experiment freely: query the sample data or explore the demo shop.</p></div></header>
        <nav class="tabs pill-tabs">
          <a href="#/playground/sql" class="${tab === 'sql' ? 'on' : ''}">${logo('postgresql', 18)} SQL</a>
          <a href="#/playground/mongo" class="${tab === 'mongo' ? 'on' : ''}">${logo('mongodb', 18)} MongoDB</a>
          <a href="#/playground/shop" class="${tab === 'shop' ? 'on' : ''}">${icon('globe', 18)} Demo shop</a>
        </nav>
        <div id="pg-host"></div>
      </div>`;
      const host = $('#pg-host', el);
      if (tab === 'mongo') await mongoTab(host);
      else if (tab === 'shop') await shopTab(host);
      else await sqlTab(host);
    },
  };
}());
