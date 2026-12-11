/* Tracks list and track pages, in the style of Exercism. */
(function () {
  'use strict';

  const GROUPS = {
    all: () => true,
    'qa skills': (t) => ['fundamentals', 'reading-specs', 'qa-practice'].includes(t.id),
    languages: (t) => ['python', 'javascript', 'typescript'].includes(t.id),
    databases: (t) => ['sql', 'mongodb'].includes(t.id),
    automation: (t) => t.id === 'playwright',
  };

  function ring(pct, size = 46) {
    const r = (size - 6) / 2; const c = 2 * Math.PI * r;
    return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-bg"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}"/></svg>`;
  }

  function trackCard(t) {
    const joined = App.progress.joined.includes(t.id);
    const p = App.trackProgress(t.id);
    const d = t.difficulty;
    const start = !joined && (App.config.languages || [])[0] === t.id;
    return `<a class="track-card" href="#/tracks/${t.id}" style="--accent:${t.color}">
      <div class="tc-top">${logo(t.logo, 56)}
        <div class="tc-title"><h3>${esc(t.title)}</h3>
        ${joined ? `<span class="chip joined">${icon('check', 12)} Joined</span>` : start ? `<span class="chip start">${icon('star', 12)} Start here</span>` : ''}</div>
      </div>
      <p>${esc(t.blurb)}</p>
      <div class="tc-meta">
        <span>${icon('list-checks', 15)} ${t.exerciseCount} exercises</span>
        <span>${icon('lightbulb', 15)} ${t.conceptCount} concepts</span>
        <span class="diff-bars" title="${d.easy} Beginner, ${d.medium} Intermediate, ${d.hard} Advanced"><i class="e" style="flex:${d.easy || 0.01}"></i><i class="m" style="flex:${d.medium || 0.01}"></i><i class="h" style="flex:${d.hard || 0.01}"></i></span>
      </div>
      ${joined ? `<div class="tc-progress"><div class="progress thin"><span style="width:${p.pct}%"></span></div><small>${p.done}/${p.total} completed</small></div>` : ''}
    </a>`;
  }

  Views.tracks = {
    async render(el) {
      await App.refreshProgress();
      let group = 'all';
      let query = '';
      el.innerHTML = `<div class="container">
        <header class="page-head">
          <div><h1>${badge('library', 'purple', 24)} Tracks</h1><p class="muted">Hands-on learning paths from Beginner to Advanced. Exercises unlock one by one, and every one is checked by real tests on your machine.</p></div>
        </header>
        <div class="toolbar">
          <label class="search-box">${icon('search', 16)}<input id="track-q" placeholder="Search tracks…"></label>
          <div class="seg" id="track-groups">
            ${Object.keys(GROUPS).map((g) => `<button data-g="${g}" class="${g === 'all' ? 'on' : ''}">${g[0].toUpperCase() + g.slice(1)}</button>`).join('')}
          </div>
        </div>
        <div class="track-grid" id="track-grid"></div>
      </div>`;
      const draw = () => {
        const list = App.tracks.filter(GROUPS[group]).filter((t) => !query || `${t.title} ${t.blurb}`.toLowerCase().includes(query));
        $('#track-grid', el).innerHTML = list.map(trackCard).join('') || '<p class="muted">No track matches your search.</p>';
      };
      draw();
      $('#track-q', el).addEventListener('input', (e) => { query = e.target.value.toLowerCase().trim(); draw(); });
      $('#track-groups', el).addEventListener('click', (e) => {
        const b = e.target.closest('[data-g]'); if (!b) return;
        group = b.dataset.g; $$('#track-groups button', el).forEach((x) => x.classList.toggle('on', x === b)); draw();
      });
    },
  };

  function exerciseRow(track, e, n, nextId) {
    const st = App.exState(track.id, e.id);
    const lock = App.lockInfo(track.id, track.exercises, e.id);
    const stIcon = st === 'completed' ? `<span class="ex-st done">${icon('circle-check', 22)}</span>`
      : lock.locked ? `<span class="ex-st locked">${icon('lock', 20)}</span>`
        : st === 'started' ? `<span class="ex-st started">${icon('circle-dot', 22)}</span>` : `<span class="ex-st">${icon('circle', 22)}</span>`;
    const isNext = e.id === nextId && st !== 'completed' && !lock.locked;
    const inner = `${stIcon}<span class="ex-num">${n}</span>
      <div class="ex-main"><h4>${esc(e.title)} ${isNext ? `<span class="chip up-next">${icon('play', 11)} Up next</span>` : ''}</h4>
        <p>${lock.locked ? `Finish “${esc(lock.blocker.title)}” to unlock.` : esc(e.blurb)}</p></div>
      <div class="ex-tags">${kindChip(e.kind)}</div>
      ${icon(lock.locked ? 'lock' : 'chevron-right', 18, 'muted')}`;
    return lock.locked
      ? `<div class="ex-row locked" data-locked="${esc(lock.blocker.id)}" title="Locked">${inner}</div>`
      : `<a class="ex-row ${isNext ? 'next' : ''}" href="#/tracks/${track.id}/exercises/${e.id}">${inner}</a>`;
  }

  /** Exercises grouped Beginner → Intermediate → Advanced, numbered in unlock order. */
  function levelSections(track) {
    const nextId = App.nextExercise(track.id, track.exercises).id;
    let n = 0;
    return LEVELS.map((lv) => {
      const list = track.exercises.filter((e) => e.difficulty === lv.id);
      if (!list.length) return '';
      const done = list.filter((e) => App.exState(track.id, e.id) === 'completed').length;
      const firstLock = App.lockInfo(track.id, track.exercises, list[0].id);
      const rows = list.map((e) => { n += 1; return exerciseRow(track, e, n, nextId); }).join('');
      return `<section class="level-block ${firstLock.locked ? 'is-locked' : ''}">
        <header class="level-head">${badge(firstLock.locked ? 'lock' : lv.icon, firstLock.locked ? 'purple' : lv.tone, 18)}
          <div><h3>${lv.name} ${firstLock.locked ? '<small>Locked</small>' : ''}</h3><p>${lv.text}</p></div>
          <span class="level-count">${done}/${list.length} done</span></header>
        <div class="ex-list card">${rows}</div></section>`;
    }).join('');
  }

  Views.track = {
    async render(el, { id, tab }) {
      await App.refreshProgress();
      const t = await App.api('content:track', id);
      const p = App.trackProgress(id);
      const joined = App.progress.joined.includes(id);
      const next = App.nextExercise(id, t.exercises);
      const byConcept = (cid) => t.exercises.filter((e) => e.concept === cid);

      const overview = `<div class="track-overview">
        <section class="card md-card"><div class="md">${md(t.about)}</div></section>
        <section class="card"><h3>What you'll learn</h3><div class="concept-chips">${t.concepts.map((c) => `<span class="concept-chip">${icon('lightbulb', 14)} ${esc(c.title)}</span>`).join('')}</div>
        <div class="cta-row"><a class="btn btn-primary" href="#/tracks/${id}/exercises/${next.id}">${icon('play', 16)} ${p.done ? 'Continue' : 'Start'} with “${esc(next.title)}”</a></div></section>
      </div>`;

      const concepts = `<div class="concept-map">${t.concepts.map((c, i) => {
        const exs = byConcept(c.id);
        const done = exs.filter((e) => App.exState(id, e.id) === 'completed').length;
        const pct = exs.length ? Math.round((done / exs.length) * 100) : 0;
        return `<div class="concept-node ${pct === 100 ? 'complete' : ''}">
          <div class="cn-ring">${ring(pct, 64)}<span class="cn-num">${i + 1}</span></div>
          <div class="cn-body"><h4>${esc(c.title)}</h4><p>${esc(c.blurb)}</p>
            <div class="cn-ex">${exs.map((e) => (App.lockInfo(id, t.exercises, e.id).locked
              ? `<span class="mini-ex locked" data-locked="${esc(App.lockInfo(id, t.exercises, e.id).blocker.id)}">${icon('lock', 12)}${esc(e.title)}</span>`
              : `<a href="#/tracks/${id}/exercises/${e.id}" class="mini-ex ${App.exState(id, e.id)}">${App.exState(id, e.id) === 'completed' ? icon('check', 12) : ''}${esc(e.title)}</a>`)).join('')}</div>
          </div></div>`;
      }).join('<div class="cn-link"></div>')}</div>`;

      const exercises = `<div class="levels">${levelSections(t)}</div>`;

      el.innerHTML = `<div class="track-hero" style="--accent:${t.color}">
        <div class="container th-inner">
          ${logo(t.logo, 96)}
          <div class="th-text">
            <a href="#/tracks" class="back-link">${icon('arrow-left', 14)} All tracks</a>
            <h1>${esc(t.title)}</h1><p>${esc(t.blurb)}</p>
            <div class="th-meta"><span>${icon('list-checks', 15)} ${t.exerciseCount} exercises</span><span>${icon('lightbulb', 15)} ${t.conceptCount} concepts</span>${t.langs.length > 1 ? `<span>${icon('code', 15)} ${t.langs.join(' · ')}</span>` : ''}</div>
          </div>
          <div class="th-progress">${ring(p.pct, 92)}<div><b>${p.pct}%</b><small>${p.done}/${p.total} done</small></div>
            ${joined ? '' : '<button class="btn btn-primary" id="join-btn">Join track</button>'}</div>
        </div>
        <nav class="container tabs">
          <a href="#/tracks/${id}/overview" class="${tab === 'overview' ? 'on' : ''}">${icon('book-open', 16)} Overview</a>
          <a href="#/tracks/${id}/concepts" class="${tab === 'concepts' ? 'on' : ''}">${icon('lightbulb', 16)} Concepts</a>
          <a href="#/tracks/${id}/exercises" class="${tab === 'exercises' ? 'on' : ''}">${icon('list-checks', 16)} Exercises</a>
        </nav>
      </div>
      <div class="container track-body">${tab === 'concepts' ? concepts : tab === 'exercises' ? exercises : overview}</div>`;
      highlightBlocks(el);
      el.addEventListener('click', (e) => {
        const l = e.target.closest('[data-locked]');
        if (!l) return;
        const b = t.exercises.find((x) => x.id === l.dataset.locked);
        toast(`Locked. Finish “${b ? b.title : 'the previous exercise'}” first.`, 'info');
      });
      const jb = $('#join-btn', el);
      if (jb) jb.addEventListener('click', async () => { App.progress = await App.api('progress:join', id); toast(`Joined ${t.title}. Have fun!`, 'success');
        const target = `#/tracks/${id}/exercises`;
        if (location.hash === target) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = target;
      });
    },
  };
}());
