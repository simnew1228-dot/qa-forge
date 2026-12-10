/* Landing page: shows the latest version before download and lists every
   release from GitHub with notes, date, size and its own download button. */
(function () {
  'use strict';
  const OWNER = 'simnew1228-dot';
  const REPO = 'qa-forge';
  const RELEASES = `https://github.com/${OWNER}/${REPO}/releases`;
  const API = `https://api.github.com/repos/${OWNER}/${REPO}/releases?per_page=30`;

  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;
  const date = (iso) => new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  const ver = (r) => (r.tag_name || r.name || '').replace(/^v/i, '');

  // Fallback logos if the icon CDN is unreachable.
  document.querySelectorAll('.track img').forEach((img) => {
    img.addEventListener('error', () => { const s = document.createElement('div'); s.className = 'ic g-lilac'; s.innerHTML = '<svg><use href="#i-code"/></svg>'; img.replaceWith(s); });
  });

  function installer(r) {
    return (r.assets || []).find((a) => /setup.*\.exe$/i.test(a.name)) || (r.assets || []).find((a) => /\.exe$/i.test(a.name) && !/blockmap/i.test(a.name));
  }

  /** Tiny, safe markdown for release notes: headings, bullets, bold, code, links. */
  function notes(md) {
    if (!md || !md.trim()) return '<p>No release notes.</p>';
    const inline = (s) => esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" rel="noopener" target="_blank">$1</a>');
    const out = []; let list = false;
    for (const raw of md.replace(/\r/g, '').split('\n')) {
      const line = raw.trim();
      const li = /^[-*]\s+(.*)/.exec(line);
      if (li) { if (!list) { out.push('<ul>'); list = true; } out.push(`<li>${inline(li[1])}</li>`); continue; }
      if (list) { out.push('</ul>'); list = false; }
      if (!line) continue;
      const h = /^#{1,6}\s+(.*)/.exec(line);
      out.push(h ? `<p><b>${inline(h[1])}</b></p>` : `<p>${inline(line)}</p>`);
    }
    if (list) out.push('</ul>');
    return out.join('');
  }

  function renderLatest(r) {
    const a = installer(r);
    $('#dl-meta').innerHTML = `<span class="ver-badge">v${esc(ver(r))}</span><span>Released ${esc(date(r.published_at))}</span>${a ? `<span>${mb(a.size)}</span>` : ''}`;
    $('#dl-label').textContent = `Download v${ver(r)}`;
    $('#dl-btn').href = a ? a.browser_download_url : r.html_url;
  }

  function renderList(list) {
    const host = $('#versions-list');
    host.innerHTML = list.map((r, i) => {
      const a = installer(r);
      const total = (r.assets || []).filter((x) => /\.exe$/i.test(x.name)).reduce((n, x) => n + (x.download_count || 0), 0);
      const isLatest = i === 0 && !r.prerelease;
      return `<article class="v-card ${isLatest ? 'latest' : ''}">
        <div class="v-head"><h3>v${esc(ver(r))}</h3>${isLatest ? '<span class="tag">Latest <svg class="i "><use href="#i-sparkles"/></svg></span>' : ''}${r.prerelease ? '<span class="tag pre">Pre-release</span>' : ''}</div>
        <div class="v-actions">
          ${a ? `<a class="btn btn-pink btn-sm" href="${esc(a.browser_download_url)}"><svg class="i"><use href="#i-download"/></svg> Download v${esc(ver(r))}</a>` : ''}
          <a class="btn btn-soft btn-sm" href="${esc(r.html_url)}" target="_blank" rel="noopener">View on GitHub</a>
        </div>
        <div class="v-meta"><span><svg class="i c-pink"><use href="#i-calendar"/></svg> ${esc(date(r.published_at))}</span>${a ? `<span><svg class="i c-lilac"><use href="#i-hard-drive"/></svg> ${mb(a.size)}</span>` : ''}${total ? `<span><svg class="i c-mint"><use href="#i-download"/></svg> ${total.toLocaleString()} downloads</span>` : ''}</div>
        <div class="v-notes">${i === 0 ? notes(r.body) : `<details><summary>Release notes</summary>${notes(r.body)}</details>`}</div>
      </article>`;
    }).join('');
  }

  function renderEmpty(msg) {
    $('#dl-meta').innerHTML = `<span>${esc(msg)}</span>`;
    $('#dl-label').textContent = 'Open releases page';
    $('#dl-btn').href = RELEASES;
    $('#versions-list').innerHTML = `<div class="empty-v"><div class="ic g-pink"><svg><use href="#i-gift"/></svg></div><h3>${esc(msg)}</h3><p>See all builds on the <a href="${RELEASES}" target="_blank" rel="noopener">GitHub releases page</a>.</p></div>`;
  }

  /** Several releases can share one tag (e.g. a publishing race): show them as one version. */
  function mergeSameTag(list) {
    const byTag = new Map();
    for (const r of list) {
      const prev = byTag.get(r.tag_name);
      if (!prev) { byTag.set(r.tag_name, { ...r, assets: [...(r.assets || [])] }); continue; }
      const base = installer(prev) || !installer(r) ? prev : { ...r, assets: [...(r.assets || [])] };
      const other = base === prev ? r : prev;
      base.assets = base.assets.concat((other.assets || []).filter((a) => !base.assets.some((b) => b.name === a.name)));
      if (!base.body && other.body) base.body = other.body;
      byTag.set(r.tag_name, base);
    }
    return [...byTag.values()];
  }

  async function load() {
    try {
      const cached = sessionStorage.getItem('qaf-releases');
      let list = cached ? JSON.parse(cached) : null;
      if (!list) {
        const res = await fetch(API, { headers: { Accept: 'application/vnd.github+json' } });
        if (res.status === 404) return renderEmpty('The first version is coming soon!');
        if (!res.ok) throw new Error(res.status === 403 ? 'GitHub is busy right now' : `GitHub answered ${res.status}`);
        list = (await res.json()).filter((r) => !r.draft);
        sessionStorage.setItem('qaf-releases', JSON.stringify(list));
      }
      list = mergeSameTag(list);
      if (!list.length) return renderEmpty('The first version is coming soon!');
      const stable = list.find((r) => !r.prerelease) || list[0];
      renderLatest(stable);
      renderList(list);
    } catch (err) {
      renderEmpty(`Couldn't load versions (${err.message}).`);
    }
  }
  load();
}());
