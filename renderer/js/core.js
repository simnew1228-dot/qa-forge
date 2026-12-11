/* QA Forge renderer core: state, IPC, small UI helpers, markdown, editor. */
(function () {
  'use strict';

  const App = {
    info: null, config: null, progress: null, services: [], updater: { state: 'idle' },
    tracks: [], roadmap: null, listeners: new Set(),
  };
  window.App = App;
  window.Views = {};

  // ------------------------------------------------------------- IPC
  App.api = (channel, ...args) => window.qa.invoke(channel, ...args);
  App.emit = (what) => App.listeners.forEach((fn) => { try { fn(what); } catch (e) { console.error(e); } });
  App.subscribe = (fn) => { App.listeners.add(fn); return () => App.listeners.delete(fn); };

  // ------------------------------------------------------------- html helpers
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
  window.esc = esc;
  window.$ = (sel, root) => (root || document).querySelector(sel);
  window.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  window.icon = (name, size = 18, cls = '') => {
    const body = (window.ICON_PATHS || {})[name] || window.ICON_PATHS.circle;
    return `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  };
  /** Colorful icon tile (Lucide icon on a gradient), used for section headings. */
  window.badge = (name, tone = 'purple', size = 18) => `<span class="cbadge t-${tone}">${icon(name, size)}</span>`;
  // Tracks without a technology logo use "icon:<lucide name>" on a colourful tile.
  const ICON_LOGO = {
    'clipboard-check': 'linear-gradient(135deg,#FF8FB1,#E8457C)', globe: 'linear-gradient(135deg,#7DD3FC,#0EA5E9)',
    'shopping-bag': 'linear-gradient(135deg,#A99BFF,#604FCD)', smartphone: 'linear-gradient(135deg,#6EE7B7,#2E8C70)',
    landmark: 'linear-gradient(135deg,#FDA4C4,#E8457C)', 'file-text': 'linear-gradient(135deg,#C4B5FD,#7C3AED)', calendar: 'linear-gradient(135deg,#FCD34D,#F59E0B)', database: 'linear-gradient(135deg,#7DD3FC,#0284C7)',
  };
  window.logo = (key, size = 40) => {
    if (String(key).startsWith('icon:')) {
      const name = key.slice(5);
      return `<span class="logo logo-ic" style="width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.26)}px;background:${ICON_LOGO[name] || 'linear-gradient(135deg,#8B7CF6,#604FCD)'}">${icon(name, Math.round(size * 0.56))}</span>`;
    }
    return `<span class="logo" style="width:${size}px;height:${size}px">${(window.LOGOS || {})[key] || icon('code', size)}</span>`;
  };

  // Each mark needs its own gradient id: a gradient defined inside a hidden <svg>
  // (e.g. the nav bar while the setup wizard is open) does not paint elsewhere.
  let brandSeq = 0;
  window.brandMark = (size = 34) => { const gid = `bm${++brandSeq}`; return `
    <svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7B6CF0"/><stop offset="1" stop-color="#4A3AB5"/></linearGradient></defs>
      <path d="M24 2 43 13v22L24 46 5 35V13z" fill="url(#${gid})"/>
      <path d="M16 24.5l5.5 5.5L33 18.5" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`; };

  // Exercise levels. The content keeps easy/medium/hard; learners see these names.
  window.LEVELS = [
    { id: 'easy', name: 'Beginner', icon: 'sprout', tone: 'green', text: 'First steps: one small idea at a time.' },
    { id: 'medium', name: 'Intermediate', icon: 'flame', tone: 'orange', text: 'Everyday QA work: real data, real bugs.' },
    { id: 'hard', name: 'Advanced', icon: 'trophy', tone: 'pink', text: 'Think like a senior QA engineer.' },
  ];
  const DIFF = Object.fromEntries(LEVELS.map((l) => [l.id, l.name]));
  window.diffChip = (d) => `<span class="chip diff-${d}">${DIFF[d] || d}</span>`;
  const KIND = {
    implement: ['Learn', 'book-open'], 'write-tests': ['Write tests', 'bug'], playwright: ['Automation', 'mouse-pointer-click'],
    sql: ['Query', 'database'], mongo: ['Query', 'leaf'], quiz: ['Scenarios', 'circle-help'],
  };
  window.kindChip = (k) => { const [label, ic] = KIND[k] || [k, 'code']; return `<span class="chip kind">${icon(ic, 13)} ${label}</span>`; };

  window.timeAgo = (iso) => {
    if (!iso) return '';
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    return `${Math.floor(s / 86400)} d ago`;
  };
  window.fmtBytes = (n) => {
    if (!n && n !== 0) return '';
    const u = ['B', 'KB', 'MB', 'GB']; let i = 0;
    while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
    return `${n.toFixed(i ? 1 : 0)} ${u[i]}`;
  };

  // ------------------------------------------------------------- toasts & modal
  window.toast = (message, type = 'info', ms = 4200) => {
    const root = $('#toasts');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    const ic = { info: 'info', success: 'circle-check', error: 'triangle-alert' }[type] || 'info';
    el.innerHTML = `${icon(ic, 18)}<span>${esc(message)}</span>`;
    root.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, ms);
  };

  window.modal = ({ title, body, actions = [], wide = false, onClose }) => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${title || ''}</h3><button class="icon-btn" data-close aria-label="Close">${icon('x', 18)}</button></div>
      <div class="modal-body">${body || ''}</div>
      ${actions.length ? `<div class="modal-foot">${actions.map((a, i) => `<button class="btn ${a.kind || 'btn-ghost'}" data-act="${i}">${a.label}</button>`).join('')}</div>` : ''}
    </div>`;
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); if (onClose) onClose(); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap || e.target.closest('[data-close]')) close();
      const b = e.target.closest('[data-act]');
      if (b) { const a = actions[Number(b.dataset.act)]; if (!a.onClick || a.onClick() !== false) close(); }
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(wrap);
    return { el: wrap, close };
  };

  window.confirmDialog = (title, text, okLabel = 'Confirm', danger = false) => new Promise((resolve) => {
    let done = false;
    modal({
      title, body: `<p>${text}</p>`,
      actions: [
        { label: 'Cancel', onClick: () => { done = true; resolve(false); } },
        { label: okLabel, kind: danger ? 'btn-danger' : 'btn-primary', onClick: () => { done = true; resolve(true); } },
      ],
      onClose: () => { if (!done) resolve(false); },
    });
  });

  // ------------------------------------------------------------- markdown (small, safe subset)
  function inline(s) {
    let out = esc(s);
    out = out.replace(/`([^`]+)`/g, (_, c) => `<code>${c}</code>`);
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" class="ext" data-ext="$2">$1</a>');
    return out;
  }
  window.md = (src) => {
    const lines = String(src || '').replace(/\r/g, '').split('\n');
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const fence = /^```(\w*)/.exec(line);
      if (fence) {
        const buf = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        out.push(`<pre class="code-block" data-lang="${esc(fence[1])}"><code>${esc(buf.join('\n'))}</code></pre>`);
        continue;
      }
      const h = /^(#{1,4})\s+(.*)/.exec(line);
      if (h) { out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); i++; continue; }
      if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        const row = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        const head = row(line); i += 2;
        const body = [];
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) body.push(row(lines[i++]));
        out.push(`<div class="table-wrap"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }
      if (/^\s*[-*]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
        const ordered = /^\s*\d+\./.test(line);
        const items = [];
        while (i < lines.length && (/^\s*[-*]\s+/.test(lines[i]) || /^\s*\d+\.\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
          if (/^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+\.)\s+/.test(lines[i])) items[items.length - 1] += ` ${lines[i].trim()}`;
          else items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ''));
          i++;
        }
        out.push(`<${ordered ? 'ol' : 'ul'}>${items.map((it) => `<li>${inline(it)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`);
        continue;
      }
      if (/^>\s?/.test(line)) {
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
        out.push(`<blockquote>${inline(buf.join(' '))}</blockquote>`);
        continue;
      }
      if (/^---+$/.test(line.trim())) { out.push('<hr>'); i++; continue; }
      if (!line.trim()) { i++; continue; }
      const buf = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>|\s*[-*]\s|\s*\d+\.\s|\s*\|)/.test(lines[i])) buf.push(lines[i++]);
      if (!buf.length) { buf.push(lines[i++]); }
      out.push(`<p>${inline(buf.join(' '))}</p>`);
    }
    return out.join('\n');
  };

  /** Syntax-highlight fenced code blocks inside an element (CodeMirror runMode). */
  window.highlightBlocks = (root) => {
    if (!window.CodeMirror || !CodeMirror.runMode) return;
    $$('pre.code-block', root).forEach((pre) => {
      const lang = pre.dataset.lang;
      const mode = { py: 'python', python: 'python', js: 'javascript', javascript: 'javascript', ts: 'text/typescript', typescript: 'text/typescript', sql: 'text/x-pgsql' }[lang];
      if (!mode) return;
      const code = pre.querySelector('code');
      const text = code.textContent;
      code.textContent = '';
      code.classList.add('cm-s-qaforge');
      CodeMirror.runMode(text, mode, code);
    });
  };

  // External links anywhere in the app open in the system browser.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-ext], a.ext');
    if (a) { e.preventDefault(); App.api('shell:open', a.dataset.ext || a.getAttribute('href')).catch((err) => toast(err.message, 'error')); }
  });

  // ------------------------------------------------------------- editor
  const MODES = { python: 'python', javascript: 'javascript', typescript: 'text/typescript', sql: 'text/x-pgsql', mongodb: 'javascript' };
  window.createEditor = (el, { value, lang, onChange, onRun, readOnly = false, height }) => {
    const indent = lang === 'python' ? 4 : 2;
    const cm = CodeMirror(el, {
      value: value || '',
      mode: MODES[lang] || 'javascript',
      theme: 'qaforge',
      lineNumbers: true,
      matchBrackets: true,
      autoCloseBrackets: true,
      styleActiveLine: true,
      indentUnit: indent,
      tabSize: indent,
      indentWithTabs: false,
      readOnly,
      viewportMargin: Infinity,
      extraKeys: {
        Tab: (c) => (c.somethingSelected() ? c.indentSelection('add') : c.replaceSelection(' '.repeat(indent), 'end')),
        'Shift-Tab': (c) => c.indentSelection('subtract'),
        'Ctrl-Enter': () => onRun && onRun(),
        'Cmd-Enter': () => onRun && onRun(),
        'Ctrl-/': (c) => c.toggleComment && c.toggleComment(),
        'Ctrl-S': () => {},
      },
    });
    if (height) cm.setSize(null, height);
    if (onChange) cm.on('change', () => onChange(cm.getValue()));
    return cm;
  };

  window.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  // ------------------------------------------------------------- progress helpers
  App.exState = (track, ex) => {
    const p = App.progress && App.progress.exercises[`${track}/${ex}`];
    return p ? p.status : 'available';
  };
  /**
   * Exercises unlock one by one: an exercise opens when every exercise before it
   * in the track is completed (unless "Unlock all exercises" is on in Settings).
   * `list` is the ordered exercise list from content:track.
   */
  App.lockInfo = (track, list, exId) => {
    const i = list.findIndex((e) => e.id === exId);
    if (i <= 0 || (App.config.ui || {}).unlockAll || App.exState(track, exId) === 'completed') return { locked: false };
    const blocker = list.slice(0, i).find((e) => App.exState(track, e.id) !== 'completed');
    return blocker ? { locked: true, blocker } : { locked: false };
  };
  /** The lesson a learner should do next in a track: the first one not completed yet. */
  App.nextExercise = (track, list) => list.find((e) => App.exState(track, e.id) !== 'completed') || list[list.length - 1];
  /** Where "Start learning" goes: the next lesson of the learner's first language track. */
  App.firstLessonHash = async () => {
    const track = (App.config.languages || [])[0] || 'python';
    try {
      const t = await App.api('content:track', track);
      if (!App.progress.joined.includes(track)) App.progress = await App.api('progress:join', track);
      return `#/tracks/${track}/exercises/${App.nextExercise(track, t.exercises).id}`;
    } catch { return '#/tracks'; }
  };
  App.trackProgress = (track) => {
    const t = App.tracks.find((x) => x.id === track);
    if (!t) return { done: 0, total: 0, pct: 0 };
    const keys = Object.keys(App.progress.exercises).filter((k) => k.startsWith(`${track}/`) && App.progress.exercises[k].status === 'completed');
    const done = keys.length;
    return { done, total: t.exerciseCount, pct: t.exerciseCount ? Math.round((done / t.exerciseCount) * 100) : 0 };
  };
  App.roadmapCounts = () => {
    if (!App.roadmap) return { done: 0, total: 0, learning: 0, skip: 0 };
    const ids = App.roadmap.nodes.flatMap((n) => [n.id, ...n.left.map((s) => s.id), ...n.right.map((s) => s.id)]);
    const st = App.progress.roadmap;
    return {
      total: ids.length,
      done: ids.filter((id) => st[id] === 'done').length,
      learning: ids.filter((id) => st[id] === 'learning').length,
      skip: ids.filter((id) => st[id] === 'skip').length,
    };
  };
  App.streak = () => {
    const days = new Set((App.progress && App.progress.activity) || []);
    let n = 0;
    const d = new Date();
    if (!days.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
    while (days.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  };
  App.refreshProgress = async () => { App.progress = await App.api('progress:get'); App.emit('progress'); };

  App.service = (id) => App.services.find((s) => s.id === id) || { state: 'unknown' };
  window.statusDot = (state) => `<span class="dot dot-${state}" title="${esc(state)}"></span>`;
}());
