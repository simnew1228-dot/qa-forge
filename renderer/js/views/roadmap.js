/* Roadmap view in the style of roadmap.sh: a central path of topics with
   subtopics branching left and right, a progress bar, and a side drawer. */
(function () {
  'use strict';

  const STATUS = {
    pending: { label: 'Pending', key: '' },
    learning: { label: 'In Progress', key: 'L' },
    done: { label: 'Done', key: 'D' },
    skip: { label: 'Skip', key: 'S' },
  };
  const RES_LABEL = { official: 'Official', article: 'Article', video: 'Video', course: 'Course', tool: 'Tool' };

  function findNode(id) {
    for (const n of App.roadmap.nodes) {
      if (n.id === id) return { node: n, main: true };
      const s = n.left.concat(n.right).find((x) => x.id === id);
      if (s) return { node: s, main: false, parent: n };
    }
    return null;
  }

  function cls(id) { const s = App.progress.roadmap[id]; return s ? `st-${s}` : ''; }

  function progressBar() {
    const c = App.roadmapCounts();
    const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
    return `<div class="rm-progress">
      <span class="rm-pct">${pct}% Done</span>
      <span class="rm-count"><b>${c.done}</b> of <b>${c.total}</b> Done</span>
      <span class="rm-sep"></span>
      <span class="rm-count">${c.learning} in progress</span>
      <span class="rm-count">${c.skip} skipped</span>
      <div class="rm-bar"><span style="width:${pct}%"></span></div>
    </div>`;
  }

  function sideNodes(list, side) {
    return `<div class="rm-side rm-${side}">${list.map((s) => `<button class="rm-sub ${cls(s.id)}" data-node="${s.id}"><span>${esc(s.title)}</span></button>`).join('')}</div>`;
  }

  function drawLines(canvas) {
    const svg = $('.rm-lines', canvas);
    if (!svg) return;
    const box = canvas.getBoundingClientRect();
    svg.setAttribute('width', box.width);
    svg.setAttribute('height', box.height);
    const rel = (r) => ({ x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height });
    let paths = '';
    const mains = $$('.rm-main', canvas).map((m) => rel(m.getBoundingClientRect()));
    for (let i = 0; i < mains.length - 1; i++) {
      const a = mains[i]; const b = mains[i + 1];
      paths += `<line class="spine" x1="${a.x + a.w / 2}" y1="${a.y + a.h}" x2="${b.x + b.w / 2}" y2="${b.y}"/>`;
    }
    $$('.rm-row', canvas).forEach((row) => {
      const m = rel($('.rm-main', row).getBoundingClientRect());
      $$('.rm-left .rm-sub', row).forEach((s) => {
        const r = rel(s.getBoundingClientRect());
        const x1 = m.x; const y1 = m.y + m.h / 2; const x2 = r.x + r.w; const y2 = r.y + r.h / 2;
        const mx = (x1 + x2) / 2;
        paths += `<path class="branch" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}"/>`;
      });
      $$('.rm-right .rm-sub', row).forEach((s) => {
        const r = rel(s.getBoundingClientRect());
        const x1 = m.x + m.w; const y1 = m.y + m.h / 2; const x2 = r.x; const y2 = r.y + r.h / 2;
        const mx = (x1 + x2) / 2;
        paths += `<path class="branch" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}"/>`;
      });
    });
    svg.innerHTML = paths;
  }

  function practiceLinks(list) {
    if (!list || !list.length) return '';
    return `<h4 class="drawer-h">${badge('target', 'green', 14)} Practice in QA Forge</h4><div class="practice-list">${list.map((p) => {
      const t = App.tracks.find((x) => x.id === p.track);
      const st = App.exState(p.track, p.exercise);
      return `<a class="practice-item" href="#/tracks/${p.track}/exercises/${p.exercise}">${logo(t ? t.logo : 'python', 22)}<span>${esc(t ? t.title : p.track)} · <b>${esc(p.exercise.replace(/-/g, ' '))}</b></span>${st === 'completed' ? `<span class="ok">${icon('circle-check', 16)}</span>` : icon('chevron-right', 16, 'muted')}</a>`;
    }).join('')}</div>`;
  }

  function resources(list) {
    if (!list || !list.length) return '';
    return `<h4 class="drawer-h">${badge('book-open', 'blue', 14)} Free Resources</h4><ul class="res-list">${list.map((r) => `
      <li><span class="res-badge res-${r.type}">${RES_LABEL[r.type] || r.type}</span><a class="ext" data-ext="${esc(r.url)}" href="${esc(r.url)}">${esc(r.title)}</a></li>`).join('')}</ul>`;
  }

  let closeCurrent = null;

  function openDrawer(id, rerender) {
    const found = findNode(id);
    if (!found) return;
    if (closeCurrent) closeCurrent(true);
    const n = found.node;
    const status = App.progress.roadmap[id] || 'pending';
    const wrap = document.createElement('div');
    wrap.className = 'drawer-wrap';
    wrap.innerHTML = `<aside class="drawer" role="dialog" aria-label="${esc(n.title)}">
      <div class="drawer-top">
        <div class="status-menu">
          <button class="status-btn st-${status}" data-toggle>${statusLabel(status)} ${icon('chevron-down', 14)}</button>
          <div class="status-pop" hidden>
            ${Object.entries(STATUS).map(([k, v]) => `<button data-set="${k}" class="${k === status ? 'on' : ''}"><span class="sw st-${k}"></span>${v.label}<kbd>${v.key}</kbd></button>`).join('')}
          </div>
        </div>
        <button class="icon-btn" data-close aria-label="Close">${icon('x', 20)}</button>
      </div>
      <div class="drawer-body">
        ${found.parent ? `<div class="crumb">${esc(found.parent.title)} ${icon('chevron-right', 12)}</div>` : ''}
        <h2>${esc(n.title)}</h2>
        <div class="md">${md(n.content)}</div>
        ${practiceLinks(n.practice)}
        ${resources(n.resources)}
      </div>
    </aside>`;
    document.body.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('open'));
    highlightBlocks(wrap);
    if (location.hash !== `#/roadmap/${id}`) history.replaceState(null, '', `#/roadmap/${id}`);

    const close = (silent) => {
      if (closeCurrent === close) closeCurrent = null;
      wrap.classList.remove('open');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => wrap.remove(), 220);
      if (!silent) history.replaceState(null, '', '#/roadmap');
    };
    closeCurrent = close;
    const set = async (s) => {
      App.progress = await App.api('progress:roadmap', { id, status: s });
      close();
      rerender();
    };
    const onKey = (e) => {
      if (e.target.closest && e.target.closest('input, textarea')) return;
      if (e.key === 'Escape') close();
      const k = e.key.toUpperCase();
      if (k === 'D') set('done'); if (k === 'L') set('learning'); if (k === 'S') set('skip');
    };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap || e.target.closest('[data-close]')) return close();
      if (e.target.closest('[data-toggle]')) { const pop = $('.status-pop', wrap); pop.hidden = !pop.hidden; return undefined; }
      const b = e.target.closest('[data-set]');
      if (b) return set(b.dataset.set);
      if (e.target.closest('.practice-item')) close(true);
      return undefined;
    });
  }

  function statusLabel(s) { return (STATUS[s] || STATUS.pending).label === 'Pending' ? 'Update Status' : STATUS[s].label; }

  Views.roadmap = {
    async render(el, params) {
      await App.refreshProgress();
      const rm = App.roadmap;
      const draw = () => {
        el.innerHTML = `<div class="rm-page">
          <header class="rm-header">
            <h1>${esc(rm.title)}</h1>
            <p>${esc(rm.subtitle)}</p>
            ${progressBar()}
            <div class="rm-legend">
              <span><i class="sw st-done"></i>Done</span><span><i class="sw st-learning"></i>In progress</span>
              <span><i class="sw st-skip"></i>Skipped</span><span class="muted">Click a topic to learn and track it · keys D / L / S</span>
            </div>
          </header>
          <div class="rm-canvas">
            <svg class="rm-lines"></svg>
            <div class="rm-start"><span>Start here</span></div>
            ${rm.nodes.map((n, i) => `<div class="rm-row">
              ${sideNodes(n.left, 'left')}
              <button class="rm-main ${cls(n.id)}" data-node="${n.id}"><span class="rm-num">${i + 1}</span><span>${esc(n.title)}</span></button>
              ${sideNodes(n.right, 'right')}
            </div>`).join('')}
            <div class="rm-end">${icon('trophy', 22)}<span>Keep learning: you're job-ready!</span></div>
          </div>
        </div>`;
        const canvas = $('.rm-canvas', el);
        requestAnimationFrame(() => drawLines(canvas));
      };
      draw();
      const onResize = debounce(() => { const c = $('.rm-canvas', el); if (c) drawLines(c); }, 60);
      window.addEventListener('resize', onResize);
      const rerender = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
      const onClick = (e) => {
        const b = e.target.closest('[data-node]');
        if (b) openDrawer(b.dataset.node, rerender);
      };
      el.addEventListener('click', onClick);
      if (params.node) setTimeout(() => openDrawer(params.node, rerender), 50);
      // Fonts load asynchronously and change node sizes: redraw connectors once ready.
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const c = $('.rm-canvas', el); if (c) drawLines(c); });
      return () => {
        window.removeEventListener('resize', onResize);
        el.removeEventListener('click', onClick);
        if (closeCurrent) closeCurrent(true);
        $$('.drawer-wrap').forEach((d) => d.remove());
      };
    },
  };
}());
