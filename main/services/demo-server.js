'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');

/**
 * "QA Swag Shop": a tiny local web app + REST API used by the Playwright
 * track. Bugs can be switched on per browser context with the
 * `qaf_variant` cookie or the `x-qaforge-variant` header, so the same test can
 * be run against the correct app and against deliberately broken versions.
 */
const VARIANTS = {
  ok: 'Correct application',
  'title-bug': 'Typo in the page title and main heading',
  'login-bug': 'Login accepts any password',
  'search-bug': 'Search is case-sensitive',
  'cart-bug': 'Cart total ignores quantity',
  'checkout-bug': 'Order confirmation is missing the order number',
  'validation-bug': 'Checkout accepts an empty form',
  'api-bug': 'API returns a product with a negative price',
  'tagline-bug': 'The tagline under the main heading is wrong',
  'nav-bug': 'The Login link in the menu opens the wrong page',
  'badge-bug': 'The cart badge does not update when you add a product',
  'welcome-bug': 'The welcome message greets the wrong user',
  'filter-bug': 'Search does not hide products that do not match',
  'empty-state-bug': 'The "No products match" message never appears',
  'category-bug': 'The category filter hides the last matching product',
  'clear-cart-bug': 'Clear cart only removes the first product',
  'email-bug': 'Checkout accepts an invalid email address',
  'whitespace-bug': 'Checkout accepts a name made only of spaces',
  'cart-kept-bug': 'The cart is not emptied after an order is placed',
  'price-bug': 'Product cards show prices rounded down to whole dollars',
  'api-product-bug': 'GET /api/products/:id returns the wrong product',
  'username-case-bug': 'Login accepts the username in any letter case',
  'required-bug': 'Login does not tell you that both fields are required',
};

/**
 * Bugs of the GovImage REST API (/api/gov/..., used by the "GovImage" project).
 * They are API-only, so they are added as non-enumerable keys: lookups such as
 * VARIANTS[v] (variant switch, runner, content checks) see them, but the
 * playground's list of "mystery" shop bugs (Object.entries) does not.
 */
const GOV_VARIANTS = {
  'gov-size-bug': 'GovImage accepts files up to 5 MB instead of 2 MB',
  'gov-dimension-bug': 'GovImage accepts a photo 1201 px wide or high',
  'gov-format-bug': 'GovImage accepts GIF and BMP files',
  'gov-created-bug': 'GovImage answers 200 instead of 201 when an image is created',
  'gov-required-bug': 'GovImage answers 200 instead of 400 when a required field is missing',
  'gov-auth-bug': 'GovImage serves requests without a token (no 401)',
  'gov-owner-bug': "A citizen can read another citizen's image",
  'gov-role-bug': 'A citizen can change the status of their own image',
  'gov-mask-bug': 'GovImage returns the full, unmasked national ID',
  'gov-transition-bug': 'An image can jump from received straight to approved',
  'gov-reason-bug': 'An image can be rejected without a reason',
  'gov-audit-bug': 'Status changes are not written to the audit trail',
};
for (const [k, v] of Object.entries(GOV_VARIANTS)) Object.defineProperty(VARIANTS, k, { value: v, enumerable: false });

const PRODUCTS = [
  { id: 1, name: 'Rubber Duck', price: 7.5, icon: 'bird', color: '#F5B400', category: 'debugging' },
  { id: 2, name: 'Bug Spray', price: 4.99, icon: 'spray-can', color: '#1FA37A', category: 'debugging' },
  { id: 3, name: 'Works On My Machine Mug', price: 12, icon: 'coffee', color: '#B5651D', category: 'office' },
  { id: 4, name: 'Sticker Pack', price: 3.25, icon: 'sticker', color: '#E84D93', category: 'office' },
  { id: 5, name: 'Mechanical Keyboard', price: 89.99, icon: 'keyboard', color: '#3B8DF0', category: 'hardware' },
  { id: 6, name: 'Test Plan Notebook', price: 9.95, icon: 'notebook-pen', color: '#8E6BFF', category: 'office' },
];

const USER = { username: 'qa_student', password: 'forge123' };

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json',
};

function variantOf(req) {
  const h = req.headers['x-qaforge-variant'];
  const m = /(?:^|;\s*)qaf_variant=([a-z-]+)/.exec(req.headers.cookie || '');
  const v = String(h || (m && m[1]) || 'ok');
  return VARIANTS[v] ? v : 'ok';
}

function json(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 1e5) req.destroy(); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch { resolve(null); } });
    req.on('error', () => resolve(null));
  });
}

// ---------------------------------------------------------------- GovImage API
/**
 * GovImage: a government service where citizens upload ID / passport photos and
 * document scans, officers review them and other agencies read them. Only the
 * metadata is sent (no image bytes). State lives in memory; every test creates
 * its own images, so parallel runs against different variants do not interfere.
 */
const GOV = {
  maxBytes: 2 * 1024 * 1024,
  minPx: 600,
  maxPx: 1200,
  formats: ['jpeg', 'png'],
  docTypes: ['id-photo', 'passport-photo', 'document-scan'],
  photoTypes: ['id-photo', 'passport-photo'],
  rateLimit: 600, // requests per minute per token
  transitions: { received: ['validated', 'rejected'], validated: ['approved', 'rejected'], approved: [], rejected: [] },
};
const GOV_TOKENS = {
  'citizen-anna': { id: 'CIT-1', role: 'citizen', name: 'Anna Novak', nationalId: '85041212345' },
  'citizen-ben': { id: 'CIT-2', role: 'citizen', name: 'Ben Okafor', nationalId: '90111554321' },
  'officer-olga': { id: 'OFF-7', role: 'officer', name: 'Olga Berg' },
  'agency-border': { id: 'AGY-3', role: 'agency', name: 'Border Police' },
};
// National population register: who may have images.
const GOV_CITIZENS = { 85041212345: 'CIT-1', 90111554321: 'CIT-2', 77030398765: 'CIT-3' };
const govImages = new Map();
const govAudit = new Map();
const govRate = new Map();
let govSeq = 2000;

function govSeed() {
  const at = '2026-11-02T09:00:00.000Z';
  for (const img of [
    { id: 'IMG-1001', nationalId: '85041212345', docType: 'passport-photo', format: 'jpeg', sizeBytes: 845000, width: 900, height: 900, status: 'approved', reason: null },
    { id: 'IMG-1002', nationalId: '90111554321', docType: 'id-photo', format: 'png', sizeBytes: 1290000, width: 800, height: 800, status: 'rejected', reason: 'Face is not clearly visible' },
  ]) {
    govImages.set(img.id, { ...img, createdAt: at, updatedAt: at });
    govAudit.set(img.id, [{ at, actor: 'OFF-7', role: 'officer', action: 'status-change', from: 'validated', to: img.status, reason: img.reason }]);
  }
}
govSeed();

const maskId = (nid) => `${'*'.repeat(Math.max(0, String(nid).length - 4))}${String(nid).slice(-4)}`;

function govView(img, variant) {
  return {
    id: img.id,
    citizenId: variant === 'gov-mask-bug' ? img.nationalId : maskId(img.nationalId),
    docType: img.docType, format: img.format, sizeBytes: img.sizeBytes, width: img.width, height: img.height,
    status: img.status, reason: img.reason, createdAt: img.createdAt, updatedAt: img.updatedAt,
  };
}

function govLog(id, entry) {
  const list = govAudit.get(id) || [];
  list.push({ at: new Date().toISOString(), ...entry });
  if (list.length > 200) list.splice(1, list.length - 200);
  govAudit.set(id, list);
}

function govSave(img) {
  govImages.set(img.id, img);
  if (govImages.size > 5000) {
    for (const k of govImages.keys()) {
      if (k !== 'IMG-1001' && k !== 'IMG-1002') { govImages.delete(k); govAudit.delete(k); break; }
    }
  }
}

const isPosInt = (n) => Number.isInteger(n) && n > 0;

async function govApi(req, res, url, variant) {
  const route = url.pathname.replace(/^\/api\/gov/, '');
  const headers = {};
  const send = (status, body) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
    res.end(JSON.stringify(body));
  };

  // Authentication: Authorization: Bearer <token>
  const auth = String(req.headers.authorization || '');
  const m = /^Bearer\s+(\S+)$/i.exec(auth.trim());
  let user = m ? GOV_TOKENS[m[1]] : null;
  if (!auth && variant === 'gov-auth-bug') user = GOV_TOKENS['officer-olga'];
  if (!user) {
    headers['www-authenticate'] = 'Bearer realm="govimage"';
    return send(401, { error: auth ? 'Invalid token' : 'Missing bearer token' });
  }

  // Rate limiting per token (and per variant, so test runs stay independent).
  const key = `${m ? m[1] : 'anonymous'}|${variant}`;
  const now = Date.now();
  let bucket = govRate.get(key);
  if (!bucket || now - bucket.start >= 60000) { bucket = { start: now, count: 0 }; govRate.set(key, bucket); }
  bucket.count += 1;
  headers['x-ratelimit-limit'] = String(GOV.rateLimit);
  headers['x-ratelimit-remaining'] = String(Math.max(0, GOV.rateLimit - bucket.count));
  if (bucket.count > GOV.rateLimit) {
    headers['retry-after'] = String(Math.ceil((bucket.start + 60000 - now) / 1000));
    return send(429, { error: 'Too many requests' });
  }

  // POST /images: upload image metadata
  if (route === '/images' && req.method === 'POST') {
    if (user.role === 'agency') return send(403, { error: 'Agencies cannot upload images' });
    const body = await readBody(req);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return send(400, { error: 'Body must be a JSON object' });
    const bad = (status, error, field) => send(status === 400 && variant === 'gov-required-bug' ? 200 : status, { error, field });
    for (const f of ['citizenId', 'docType', 'format', 'sizeBytes', 'width', 'height']) {
      if (body[f] === undefined || body[f] === null || body[f] === '') return bad(400, `${f} is required`, f);
    }
    if (!/^\d{11}$/.test(String(body.citizenId))) return bad(400, 'citizenId must be an 11-digit national ID', 'citizenId');
    if (!GOV.docTypes.includes(body.docType)) return bad(400, `docType must be one of ${GOV.docTypes.join(', ')}`, 'docType');
    for (const f of ['sizeBytes', 'width', 'height']) {
      if (!isPosInt(body[f])) return bad(400, `${f} must be a positive whole number`, f);
    }
    const nationalId = String(body.citizenId);
    if (user.role === 'citizen' && nationalId !== user.nationalId) return send(403, { error: 'Citizens can only upload their own images' });
    if (!GOV_CITIZENS[nationalId]) return send(422, { error: 'Unknown citizen', field: 'citizenId' });
    const format = String(body.format).toLowerCase();
    const formats = variant === 'gov-format-bug' ? [...GOV.formats, 'gif', 'bmp'] : GOV.formats;
    if (!formats.includes(format)) return send(415, { error: 'Only JPEG and PNG images are accepted', field: 'format' });
    const maxBytes = variant === 'gov-size-bug' ? 5 * 1024 * 1024 : GOV.maxBytes;
    if (body.sizeBytes > maxBytes) return send(413, { error: 'Image is larger than 2 MB', field: 'sizeBytes' });
    if (GOV.photoTypes.includes(body.docType)) {
      const maxPx = variant === 'gov-dimension-bug' ? GOV.maxPx + 1 : GOV.maxPx;
      for (const f of ['width', 'height']) {
        if (body[f] < GOV.minPx || body[f] > maxPx) return send(422, { error: `Photo ${f} must be between 600 and 1200 px`, field: f });
      }
    }
    govSeq += 1;
    const at = new Date().toISOString();
    const img = {
      id: `IMG-${govSeq}`, nationalId, docType: body.docType, format, sizeBytes: body.sizeBytes,
      width: body.width, height: body.height, status: 'received', reason: null, createdAt: at, updatedAt: at,
    };
    govSave(img);
    govLog(img.id, { actor: user.id, role: user.role, action: 'upload' });
    headers.location = `/api/gov/images/${img.id}`;
    return send(variant === 'gov-created-bug' ? 200 : 201, govView(img, variant));
  }

  const one = /^\/images\/(IMG-\d+)(\/status|\/audit)?$/.exec(route);
  if (!one) return send(404, { error: 'Not found' });
  const img = govImages.get(one[1]);
  const sub = one[2] || '';

  // GET /images/:id
  if (!sub && req.method === 'GET') {
    if (!img) return send(404, { error: 'Image not found' });
    if (user.role === 'citizen' && img.nationalId !== user.nationalId && variant !== 'gov-owner-bug') {
      return send(403, { error: 'You can only read your own images' });
    }
    const purpose = String(req.headers['x-purpose'] || '').trim();
    if (user.role === 'agency' && !purpose) return send(400, { error: 'Agencies must send an X-Purpose header' });
    govLog(img.id, { actor: user.id, role: user.role, action: 'read', ...(purpose ? { purpose } : {}) });
    return send(200, govView(img, variant));
  }

  // PATCH /images/:id/status (officers only)
  if (sub === '/status' && req.method === 'PATCH') {
    const citizenAllowed = variant === 'gov-role-bug' && user.role === 'citizen';
    if (user.role !== 'officer' && !citizenAllowed) return send(403, { error: 'Only officers can change the status' });
    if (!img) return send(404, { error: 'Image not found' });
    if (citizenAllowed && img.nationalId !== user.nationalId) return send(403, { error: 'Only officers can change the status' });
    const body = await readBody(req);
    if (!body || typeof body !== 'object') return send(400, { error: 'Body must be a JSON object' });
    const to = body.status;
    if (!['validated', 'approved', 'rejected'].includes(to)) return send(400, { error: 'status must be validated, approved or rejected', field: 'status' });
    const allowed = [...GOV.transitions[img.status]];
    if (variant === 'gov-transition-bug' && img.status === 'received') allowed.push('approved');
    if (!allowed.includes(to)) return send(409, { error: `Cannot change status from ${img.status} to ${to}` });
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (to === 'rejected' && !reason && variant !== 'gov-reason-bug') return send(400, { error: 'A reason is required to reject an image', field: 'reason' });
    const from = img.status;
    const updated = { ...img, status: to, reason: to === 'rejected' ? (reason || null) : null, updatedAt: new Date().toISOString() };
    govSave(updated);
    if (variant !== 'gov-audit-bug') govLog(img.id, { actor: user.id, role: user.role, action: 'status-change', from, to, reason: updated.reason });
    return send(200, govView(updated, variant));
  }

  // GET /images/:id/audit (officers only)
  if (sub === '/audit' && req.method === 'GET') {
    if (user.role !== 'officer') return send(403, { error: 'Only officers can read the audit trail' });
    if (!img) return send(404, { error: 'Image not found' });
    const entries = structuredClone(govAudit.get(img.id) || []);
    govLog(img.id, { actor: user.id, role: user.role, action: 'read-audit' });
    return send(200, { imageId: img.id, entries });
  }

  return send(405, { error: 'Method not allowed' });
}

async function api(req, res, url, variant) {
  const route = url.pathname.replace(/^\/api/, '');
  if (route === '/gov' || route.startsWith('/gov/')) return govApi(req, res, url, variant);
  if (route === '/health') return json(res, 200, { status: 'ok', variant });
  if (route === '/products' && req.method === 'GET') {
    let list = structuredClone(PRODUCTS);
    if (variant === 'api-bug') list[3].price = -3.25;
    const q = (url.searchParams.get('q') || '').toLowerCase();
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q));
    return json(res, 200, list);
  }
  const one = /^\/products\/(\d+)$/.exec(route);
  if (one && req.method === 'GET') {
    const id = Number(one[1]) + (variant === 'api-product-bug' ? 1 : 0);
    const p = PRODUCTS.find((x) => x.id === id);
    return p ? json(res, 200, p) : json(res, 404, { error: 'Product not found' });
  }
  if (route === '/login' && req.method === 'POST') {
    const body = await readBody(req);
    if (!body || typeof body !== 'object') return json(res, 400, { error: 'Body must be JSON' });
    if (!body.username || !body.password) return json(res, 400, { error: 'username and password are required' });
    const okPassword = body.password === USER.password || variant === 'login-bug';
    const okUser = variant === 'username-case-bug'
      ? String(body.username).toLowerCase() === USER.username : body.username === USER.username;
    if (okUser && okPassword) {
      return json(res, 200, { token: 'demo-token-123', user: { username: USER.username } });
    }
    return json(res, 401, { error: 'Invalid username or password' });
  }
  if (route === '/orders' && req.method === 'POST') {
    const body = await readBody(req);
    if (!body || !Array.isArray(body.items) || !body.items.length) return json(res, 422, { error: 'items must be a non-empty array' });
    return json(res, 201, { orderNumber: `QA-${Math.floor(10000 + Math.random() * 89999)}` });
  }
  return json(res, 404, { error: 'Not found' });
}

class DemoServer {
  constructor({ siteDir, port = 4780 }) {
    this.siteDir = path.resolve(siteDir);
    this.preferredPort = port;
    this.server = null;
    this.port = null;
  }

  url() { return this.port ? `http://127.0.0.1:${this.port}` : null; }

  handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const sw = /^\/__variant\/([a-z-]+)$/.exec(url.pathname);
    if (sw) {
      const v = VARIANTS[sw[1]] ? sw[1] : 'ok';
      res.writeHead(302, { 'set-cookie': `qaf_variant=${v}; Path=/`, location: '/' });
      res.end();
      return;
    }
    const variant = variantOf(req);
    if (url.pathname.startsWith('/api/')) {
      api(req, res, url, variant).catch(() => json(res, 500, { error: 'Internal error' }));
      return;
    }
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    const file = path.normalize(path.join(this.siteDir, rel));
    if (!file.startsWith(this.siteDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      res.end('<h1>404 - Page not found</h1><a href="/">Back to shop</a>');
      return;
    }
    const ext = path.extname(file).toLowerCase();
    let body = fs.readFileSync(file);
    if (ext === '.html') {
      body = body.toString('utf8').replace('<!--QAF_VARIANT-->', `<script>window.__VARIANT__=${JSON.stringify(variant)};</script>`);
    }
    res.writeHead(200, { 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  }

  async start() {
    if (this.server) return this.url();
    const tryListen = (port) => new Promise((resolve, reject) => {
      const srv = http.createServer((req, res) => {
        try { this.handle(req, res); } catch { try { json(res, 500, { error: 'Internal error' }); } catch { /* closed */ } }
      });
      srv.once('error', reject);
      srv.listen(port, '127.0.0.1', () => resolve(srv));
    });
    try {
      this.server = await tryListen(this.preferredPort);
    } catch {
      this.server = await tryListen(0);
    }
    this.port = this.server.address().port;
    return this.url();
  }

  stop() {
    return new Promise((r) => {
      const srv = this.server;
      if (!srv) { r(); return; }
      this.server = null; this.port = null;
      srv.close(() => r());
      if (srv.closeAllConnections) srv.closeAllConnections();
    });
  }
}

module.exports = { DemoServer, VARIANTS, GOV_VARIANTS, PRODUCTS, USER };
