/* Dashboard: Exercism-style home with progress, continue card and tracks. */
(function () {
  'use strict';

  function envCard() {
    const rows = App.services.filter((s) => s.id !== 'demo').map((s) => `
      <li><span class="svc-name">${statusDot(s.state)} ${esc(s.label)}</span><span class="svc-detail" title="${esc(s.detail)}">${esc(s.state === 'ready' ? 'Ready' : s.state === 'starting' ? 'Starting…' : s.state === 'error' ? 'Error' : s.state === 'missing' ? 'Not installed' : s.state === 'skipped' ? 'Skipped' : s.state)}</span></li>`).join('');
    return `<section class="card env-card"><div class="card-head"><h3>${badge('server', 'blue')} Environment</h3><a href="#/settings" class="link">Manage</a></div><ul class="svc-list">${rows}</ul></section>`;
  }

  function trackCard(t) {
    const p = App.trackProgress(t.id);
    return `<a class="track-tile" href="#/tracks/${t.id}">
      ${logo(t.logo, 44)}
      <div class="tt-main"><h4>${esc(t.title)}</h4>
        <div class="progress thin"><span style="width:${p.pct}%"></span></div>
        <small>${p.done} / ${p.total} exercises</small></div>
      ${icon('chevron-right', 18, 'muted')}</a>`;
  }

  Views.dashboard = {
    async render(el) {
      await App.refreshProgress();
      const name = App.config.learnerName;
      const totalEx = App.tracks.reduce((n, t) => n + t.exerciseCount, 0);
      const trackIds = new Set(App.tracks.map((t) => t.id));
      const solved = Object.entries(App.progress.exercises).filter(([k, e]) => e.status === 'completed' && trackIds.has(k.split('/')[0])).length;
      const { projects } = await App.api('content:projects');
      const projDone = (p) => Object.entries(App.progress.exercises).filter(([k, e]) => e.status === 'completed' && k.startsWith(`${p.id}/`)).length;
      const rm = App.roadmapCounts();
      const streak = App.streak();
      const joined = App.tracks.filter((t) => App.progress.joined.includes(t.id));
      const last = App.progress.last;
      let lastEx = null;
      if (last) { try { lastEx = await App.api('content:exercise', { track: last.track, exercise: last.exercise }); } catch { lastEx = null; } }
      const returning = solved > 0 || !!lastEx;
      const startTrack = App.tracks.find((t) => t.id === ((App.config.languages || [])[0] || 'python'));
      const nextNode = App.roadmap.nodes.find((n) => App.progress.roadmap[n.id] !== 'done' && App.progress.roadmap[n.id] !== 'skip');

      el.innerHTML = `<div class="container dash">
        <section class="hero-card">
          <div class="hero-text">
            <span class="eyebrow">${icon('sparkles', 15)} Your QA journey</span>
            <h1>${returning ? `Welcome back${name ? `, ${esc(name)}` : ''}!` : `Welcome${name ? `, ${esc(name)}` : ' to QA Forge'}!`}</h1>
            <p>${returning ? 'Pick up where you left off. Every passing test is one step closer to a job-ready QA engineer.'
              : `New here? Press <b>Start your first lesson</b>. It opens a short Beginner exercise in ${esc(startTrack ? startTrack.title : 'Python')}; the next one unlocks when you finish it.`}</p>
            <div class="hero-actions">
              ${lastEx ? `<a class="btn btn-light" href="#/tracks/${lastEx.trackId}/exercises/${lastEx.id}">${icon('play', 16)} Continue: ${esc(lastEx.title)}</a>` : `<button class="btn btn-light" id="first-lesson">${icon('rocket', 16)} Start your first lesson</button>`}
              <a class="btn btn-outline-light" href="#/roadmap">${icon('map', 16)} See the learning roadmap</a>
            </div>
          </div>
          <div class="hero-stats">
            <div class="stat"><b>${solved}</b><span>of ${totalEx} exercises</span></div>
            <div class="stat"><b>${rm.done}</b><span>of ${rm.total} topics</span></div>
            <div class="stat"><b>${streak}</b><span>${icon('flame', 13)} day streak</span></div>
          </div>
        </section>

        <div class="dash-grid">
          <div class="dash-main">
            <section class="card">
              <div class="card-head"><h3>${badge('library', 'purple')} Your tracks</h3><a class="link" href="#/tracks">All tracks</a></div>
              ${joined.length ? `<div class="track-tiles">${joined.map(trackCard).join('')}</div>`
                : `<div class="empty">${icon('graduation-cap', 34)}<p>You haven't started a track yet.</p><a class="btn btn-primary" href="#/tracks">Browse tracks</a></div>`}
            </section>
            <section class="card">
              <div class="card-head"><h3>${badge('briefcase', 'pink')} Real-world projects</h3><a class="link" href="#/projects">All projects</a></div>
              <p class="muted small">Plan, design, execute and report on a realistic product, using PostgreSQL and MongoDB along the way.</p>
              <div class="proj-mini">${projects.map((p) => { const d = projDone(p); return `<a href="#/projects/${p.id}" class="proj-mini-item">${logo(p.logo, 34)}<div><b>${esc(p.product.name)}</b><small>${esc(p.kindLabel)} · ${d ? `${d}/${p.exerciseCount} steps` : esc(p.level)}</small></div></a>`; }).join('')}</div>
            </section>
            <section class="card">
              <div class="card-head"><h3>${badge('map', 'yellow')} Next on your roadmap</h3><a class="link" href="#/roadmap">Full roadmap</a></div>
              ${nextNode ? `<a class="next-node" href="#/roadmap/${nextNode.id}">
                <span class="rm-badge">${App.roadmap.nodes.indexOf(nextNode) + 1}</span>
                <div><h4>${esc(nextNode.title)}</h4><p>${esc(nextNode.content.replace(/[*`#]/g, '').split('\n')[0].slice(0, 160))}…</p></div>
                ${icon('chevron-right', 20, 'muted')}</a>` : `<p class="muted">You finished the whole roadmap. Amazing! ${icon('party-popper', 18, 'c-gold')}</p>`}
              <div class="progress"><span style="width:${rm.total ? Math.round((rm.done / rm.total) * 100) : 0}%"></span></div>
              <small class="muted">${rm.done} done · ${rm.learning} in progress · ${rm.skip} skipped</small>
            </section>
          </div>
          <aside class="dash-side">
            <div id="env-card-slot">${envCard()}</div>
            <section class="card tip-card">
              <h3>${badge('lightbulb', 'orange')} Tip of the day</h3>
              <p id="tip"></p>
            </section>
          </aside>
        </div>
      </div>`;

      const tips = [
        'Test both sides of every boundary: if 50 is the limit, test 49.99, 50 and 50.01.',
        'A good bug report has steps to reproduce, expected result and actual result.',
        'Prefer getByRole and getByLabel locators: they test the app like a real user.',
        'Never use fixed sleeps in UI tests. Use web-first assertions that wait automatically.',
        'Run the playground SQL query `SELECT * FROM bugs WHERE status = \'open\'` to warm up.',
        'One test, one behaviour. Name the test after what it proves.',
        'Flaky tests destroy trust. Fix the root cause instead of adding retries.',
      ];
      $('#tip', el).textContent = tips[new Date().getDate() % tips.length];
      const fl = $('#first-lesson', el);
      if (fl) fl.addEventListener('click', async () => { location.hash = await App.firstLessonHash(); });
      return App.subscribe((what) => { if (what === 'services') { const s = $('#env-card-slot', el); if (s) s.innerHTML = envCard(); } });
    },
  };
}());
