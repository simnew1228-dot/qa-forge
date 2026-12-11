/* Guided projects: test a realistic product end to end, following the real QA
   workflow (plan, design, execute, report). The project page draws that
   workflow visually and fills in the test plan, test-case board, bug list and
   summary report as the learner completes steps. */
(function () {
  'use strict';

  const STAGE_TONE = { plan: 'pink', design: 'purple', execute: 'blue', report: 'green' };
  const OUTPUT = { plan: 'Test plan', design: 'Test cases', execute: 'Results and bug reports', report: 'Summary report' };
  const SEV_ORDER = ['Critical', 'Major', 'Minor', 'Trivial'];
  const SEV_COLOR = { Critical: '#E5484D', Major: '#F59E0B', Minor: '#3B82F6', Trivial: '#9CA3AF' };

  const projProgress = (p) => {
    const done = p.exercises ? p.exercises.filter((e) => App.exState(p.id, e.id) === 'completed').length
      : Object.keys(App.progress.exercises).filter((k) => k.startsWith(`${p.id}/`) && App.progress.exercises[k].status === 'completed').length;
    const total = p.exerciseCount;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  };

  /** The QA workflow as a picture: four stages, what happens and what you produce. */
  function flowDiagram(stages, current) {
    return `<div class="qa-flow">${stages.map((s, i) => `
      <div class="qf-stage ${current === s.id ? 'on' : ''} t-${STAGE_TONE[s.id]}">
        <div class="qf-num">${i + 1}</div>
        ${badge(s.icon, STAGE_TONE[s.id], 22)}
        <h4>${esc(s.title)}</h4>
        <p>${esc(s.text)}</p>
        <span class="qf-out">${icon('file-text', 13)} ${OUTPUT[s.id]}</span>
      </div>${i < stages.length - 1 ? `<div class="qf-arrow">${icon('arrow-right', 20)}</div>` : ''}`).join('')}</div>`;
  }

  function donut(parts, size = 132) {
    const total = parts.reduce((n, p) => n + p.value, 0) || 1;
    const r = 48; const c = 2 * Math.PI * r;
    let offset = 0;
    const arcs = parts.filter((p) => p.value).map((p) => {
      const len = (p.value / total) * c;
      const a = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${p.color}" stroke-width="16" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 60 60)"/>`;
      offset += len; return a;
    }).join('');
    return `<svg width="${size}" height="${size}" viewBox="0 0 120 120"><circle cx="60" cy="60" r="${r}" fill="none" stroke="#EEEDF6" stroke-width="16"/>${arcs}</svg>`;
  }

  Views.projects = {
    async render(el) {
      await App.refreshProgress();
      const { stages, projects } = await App.api('content:projects');
      el.innerHTML = `<div class="container">
        <header class="page-head"><div><h1>${badge('briefcase', 'purple', 24)} Projects</h1>
          <p class="muted">Test a realistic product from start to finish, the way QA teams work. Each project uses both PostgreSQL and MongoDB.</p></div></header>
        <section class="card flow-card">
          <h3>How QA works on a real project</h3>
          <p class="muted">Every project walks you through these four stages in order. What you produce at each stage builds up into the documents a real QA engineer delivers.</p>
          ${flowDiagram(stages)}
        </section>
        <div class="project-grid">${projects.map((p, i) => {
          const pr = projProgress(p);
          return `<a class="project-card" href="#/projects/${p.id}" style="--accent:${p.color}">
            <div class="pc-top">${logo(p.logo, 52)}<div><span class="pc-kind">${esc(p.kindLabel)}</span><h3>${esc(p.product.name)}</h3></div>
              <span class="chip level-${esc(String(p.level).toLowerCase())}">${esc(p.level)}</span></div>
            <p>${esc(p.product.tagline)}</p>
            <div class="pc-meta"><span>${icon('list-checks', 14)} ${p.exerciseCount} steps</span><span>${icon('database', 14)} PostgreSQL + MongoDB</span><span class="muted">Project ${i + 1}</span></div>
            <div class="progress thin"><span style="width:${pr.pct}%"></span></div>
            <small class="muted">${pr.done ? `${pr.done}/${pr.total} steps done` : 'Not started'}</small>
          </a>`;
        }).join('')}</div>
      </div>`;
    },
  };

  Views.project = {
    async render(el, { id, tab }) {
      await App.refreshProgress();
      const p = await App.api('content:project', id);
      const done = (e) => App.exState(id, e.id) === 'completed';
      const pr = projProgress(p);
      const next = App.nextExercise(id, p.exercises);
      const curStage = pr.done === pr.total ? 'report' : next.stage;
      const art = (e) => (done(e) ? p.artifacts[e.id] : null);

      // ---- collected artifacts
      const planSections = p.exercises.filter((e) => e.stage === 'plan');
      const reportSections = p.exercises.filter((e) => e.stage === 'report');
      const cases = [];
      p.exercises.filter((e) => e.stage === 'design').forEach((e) => ((art(e) || {}).testCases || []).forEach((c) => cases.push({ ...c, status: 'not-run' })));
      const bugs = [];
      p.exercises.filter((e) => e.stage === 'execute').forEach((e) => {
        const a = art(e); if (!a) return;
        (a.results || []).forEach((r) => { const c = cases.find((x) => x.id === r.id); if (c) { c.status = r.status; if (r.bug) c.bug = r.bug; } });
        (a.bugs || []).forEach((b) => bugs.push(b));
      });
      const count = (s) => cases.filter((c) => c.status === s).length;

      const stepRow = (e, n) => {
        const lock = App.lockInfo(id, p.exercises, e.id);
        const st = done(e) ? 'done' : lock.locked ? 'locked' : e.id === next.id ? 'next' : 'open';
        const inner = `<span class="ps-dot">${st === 'done' ? icon('check', 13) : st === 'locked' ? icon('lock', 12) : n}</span>
          <div class="ps-main"><b>${esc(e.title)}</b><small>${lock.locked ? `Finish “${esc(lock.blocker.title)}” first` : esc(e.blurb)}</small></div>
          ${kindChip(e.kind)}${st === 'next' ? `<span class="chip up-next">${icon('play', 11)} Up next</span>` : ''}`;
        return st === 'locked' ? `<div class="p-step locked" data-locked="${esc(lock.blocker.id)}">${inner}</div>`
          : `<a class="p-step ${st}" href="#/tracks/${id}/exercises/${e.id}">${inner}</a>`;
      };

      let n = 0;
      const journey = `${flowDiagram(p.stages, curStage)}
        <div class="stage-cols">${p.stages.map((s) => {
          const steps = p.exercises.filter((e) => e.stage === s.id);
          const d = steps.filter(done).length;
          return `<section class="stage-col t-${STAGE_TONE[s.id]}"><header>${badge(s.icon, STAGE_TONE[s.id], 16)}<b>${esc(s.title)}</b><small>${d}/${steps.length}</small></header>
            ${steps.map((e) => { n += 1; return stepRow(e, n); }).join('')}</section>`;
        }).join('')}</div>`;

      const brief = `<div class="brief-grid">
        <section class="card"><h3>${badge('target', 'purple', 16)} ${esc(p.product.name)}</h3><p class="muted">${esc(p.product.tagline)}${p.product.platform ? ` · ${esc(p.product.platform)}` : ''}</p>
          <div class="md">${md(p.product.description || '')}</div>
          ${(p.product.features || []).length ? `<h4>Features</h4><ul class="feat-list">${p.product.features.map((f) => `<li>${icon('circle-check', 15, 'c-ok')} ${esc(f)}</li>`).join('')}</ul>` : ''}</section>
        <aside class="card"><h3>${badge('database', 'blue', 16)} Data you will test</h3>
          <p class="muted small">PostgreSQL tables</p><div class="chip-row">${p.data.tables.map((t) => `<span class="chip">${icon('database', 12)} ${esc(t)}</span>`).join('')}</div>
          <p class="muted small">MongoDB collections</p><div class="chip-row">${p.data.collections.map((t) => `<span class="chip">${icon('leaf', 12)} ${esc(t)}</span>`).join('')}</div></aside>
      </div>
      ${(p.product.userStories || []).length ? `<h3 class="sec-title">User stories</h3><div class="story-grid">${p.product.userStories.map((s) => `<article class="story">
        <p><b>As</b> ${esc(s.as)}, <b>I want</b> ${esc(s.want)}${s.so ? `, <b>so that</b> ${esc(s.so)}` : ''}.</p>
        ${(s.acceptance || []).length ? `<small>Acceptance criteria</small><ul>${s.acceptance.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}</article>`).join('')}</div>` : ''}`;

      // Source documents: read the real thing, then see it restated in plain words and turned into test ideas.
      const docsTab = (p.docs || []).length ? `<p class="muted docs-intro">Real QA work starts with reading. For each document: read it, say what it means in one plain sentence per rule, then list what you would test. The plain-words version unlocks when you finish the step that practises it, so try it yourself first.</p>
        <div class="docs-list">${p.docs.map((d) => {
          const open = !d.unlockedBy || App.exState(id, d.unlockedBy) === 'completed';
          const by = p.exercises.find((e) => e.id === d.unlockedBy);
          return `<article class="src-doc">
            <header><span class="doc-type">${esc(d.type)}</span><h3>${esc(d.title)}</h3></header>
            <div class="src-cols"><div class="paper md">${md(d.md)}</div>
              <aside class="plain ${open ? '' : 'locked'}">
                <h4>${icon('lightbulb', 15)} In plain words</h4>
                ${open ? `<ul>${d.plain.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h4>${icon('list-checks', 15)} What to test</h4><ul class="tests">${d.tests.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
                  : `<p>${icon('lock', 14)} Try it yourself first: read the document and write down what each rule means and what you would test. Unlocks after <a href="#/tracks/${id}/exercises/${esc(by ? by.id : '')}">${esc(by ? by.title : 'the planning step')}</a>.</p>`}
              </aside></div></article>`;
        }).join('')}</div>` : `<div class="empty">${icon('file-text', 32)}<p>No documents for this project yet.</p></div>`;

      const docSections = (list, empty) => list.map((e) => {
        const a = art(e);
        return a ? `<section class="doc-sec"><h3>${esc(a.section || e.title)}</h3><div class="md">${md(a.md || '')}</div></section>`
          : `<section class="doc-sec pending"><h3>${icon('lock', 14)} ${esc(e.title)}</h3><p class="muted">${empty} <a href="#/tracks/${id}/exercises/${e.id}">${esc(e.title)}</a>.</p></section>`;
      }).join('');

      const plan = `<article class="card doc"><header class="doc-head">${badge('clipboard-check', 'pink', 20)}<div><h2>Test plan: ${esc(p.product.name)}</h2><small>Written step by step as you complete the planning stage.</small></div></header>
        ${docSections(planSections, 'This section is written when you complete')}</article>`;

      const STATUS = { pass: ['Passed', 'circle-check', 'ok'], fail: ['Failed', 'circle-x', 'bad'], blocked: ['Blocked', 'circle-dot', 'warn'], 'not-run': ['Not run', 'circle', 'muted'] };
      const board = cases.length ? `<div class="case-stats">
          <span class="cs ok">${count('pass')} passed</span><span class="cs bad">${count('fail')} failed</span><span class="cs muted">${count('not-run')} not run</span></div>
        <div class="card table-card"><table class="case-table"><thead><tr><th>ID</th><th>Test case</th><th>Type</th><th>Priority</th><th>Status</th></tr></thead><tbody>
        ${cases.map((c) => { const [l, ic, cls] = STATUS[c.status] || STATUS['not-run']; return `<tr><td><code>${esc(c.id)}</code></td><td>${esc(c.title)}</td><td>${esc(c.type || '')}</td><td>${esc(c.priority || '')}</td><td><span class="st ${cls}">${icon(ic, 14)} ${l}${c.bug ? ` · ${esc(c.bug)}` : ''}</span></td></tr>`; }).join('')}
        </tbody></table></div>` : `<div class="empty">${icon('list-checks', 32)}<p>Your test cases appear here when you complete the <b>Test design</b> steps.</p></div>`;

      const bugList = bugs.length ? `<div class="bug-grid">${bugs.map((b) => `<article class="bug-card" style="--sev:${SEV_COLOR[b.severity] || '#9CA3AF'}">
          <header><code>${esc(b.id)}</code><span class="sev">${esc(b.severity || '')}</span>${b.priority ? `<span class="chip">Priority: ${esc(b.priority)}</span>` : ''}</header>
          <h4>${esc(b.title)}</h4>
          ${b.steps ? `<p><b>Steps:</b> ${esc(b.steps)}</p>` : ''}${b.expected ? `<p><b>Expected:</b> ${esc(b.expected)}</p>` : ''}${b.actual ? `<p><b>Actual:</b> ${esc(b.actual)}</p>` : ''}
        </article>`).join('')}</div>` : `<div class="empty">${icon('bug', 32)}<p>Bugs you find during <b>Test execution</b> are logged here.</p></div>`;

      const sevCounts = SEV_ORDER.map((s) => ({ s, n: bugs.filter((b) => b.severity === s).length }));
      const maxSev = Math.max(1, ...sevCounts.map((x) => x.n));
      const report = `<div class="report-grid">
        <section class="card chart-card"><h3>Test execution</h3><div class="donut-wrap">${donut([{ value: count('pass'), color: '#2BB673' }, { value: count('fail'), color: '#E5484D' }, { value: count('not-run'), color: '#C9C6DA' }])}
          <div class="donut-legend"><span><i style="background:#2BB673"></i>${count('pass')} passed</span><span><i style="background:#E5484D"></i>${count('fail')} failed</span><span><i style="background:#C9C6DA"></i>${count('not-run')} not run</span></div></div></section>
        <section class="card chart-card"><h3>Bugs by severity</h3><div class="bars">${sevCounts.map((x) => `<div class="bar-row"><span>${x.s}</span><div class="bar"><i style="width:${(x.n / maxSev) * 100}%;background:${SEV_COLOR[x.s]}"></i></div><b>${x.n}</b></div>`).join('')}</div></section>
        <section class="card chart-card"><h3>Progress</h3><div class="big-num">${pr.pct}<small>%</small></div><p class="muted">${pr.done} of ${pr.total} steps done</p></section>
      </div>
      <article class="card doc"><header class="doc-head">${badge('file-text', 'green', 20)}<div><h2>Test summary report</h2><small>Written when you complete the reporting stage.</small></div></header>
        ${docSections(reportSections, 'This section is written when you complete')}</article>`;

      const TABS = [['journey', 'map', 'Journey'], ['brief', 'target', 'Product brief'], ['docs', 'file-text', `Documents${(p.docs || []).length ? ` (${p.docs.length})` : ''}`], ['plan', 'clipboard-check', 'Test plan'], ['cases', 'list-checks', `Test cases${cases.length ? ` (${cases.length})` : ''}`], ['bugs', 'bug', `Bugs${bugs.length ? ` (${bugs.length})` : ''}`], ['report', 'file-text', 'Report']];
      const body = { journey, brief, docs: docsTab, plan, cases: board, bugs: bugList, report }[tab] || journey;

      el.innerHTML = `<div class="track-hero project-hero" style="--accent:${p.color}">
        <div class="container th-inner">
          ${logo(p.logo, 96)}
          <div class="th-text">
            <a href="#/projects" class="back-link">${icon('arrow-left', 14)} All projects</a>
            <h1>${esc(p.product.name)} <span class="chip">${esc(p.kindLabel)}</span> <span class="chip level-${esc(String(p.level).toLowerCase())}">${esc(p.level)}</span></h1>
            <p>${esc(p.blurb)}</p>
          </div>
          <div class="th-progress"><div><b>${pr.pct}%</b><small>${pr.done}/${pr.total} steps</small></div>
            <a class="btn btn-primary" href="#/tracks/${id}/exercises/${next.id}">${icon('play', 16)} ${pr.done ? (pr.done === pr.total ? 'Review' : 'Continue') : 'Start project'}</a></div>
        </div>
        <nav class="container tabs">${TABS.map(([t, ic, label]) => `<a href="#/projects/${id}/${t}" class="${tab === t ? 'on' : ''}">${icon(ic, 16)} ${label}</a>`).join('')}</nav>
      </div>
      <div class="container track-body">${body}</div>`;
      highlightBlocks(el);
      el.addEventListener('click', (e) => {
        const l = e.target.closest('[data-locked]'); if (!l) return;
        const b = p.exercises.find((x) => x.id === l.dataset.locked);
        toast(`Locked. Finish “${b ? b.title : 'the previous step'}” first.`, 'info');
      });
    },
  };
}());
