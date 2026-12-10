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
};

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

async function api(req, res, url, variant) {
  const route = url.pathname.replace(/^\/api/, '');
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
    const p = PRODUCTS.find((x) => x.id === Number(one[1]));
    return p ? json(res, 200, p) : json(res, 404, { error: 'Product not found' });
  }
  if (route === '/login' && req.method === 'POST') {
    const body = await readBody(req);
    if (!body || typeof body !== 'object') return json(res, 400, { error: 'Body must be JSON' });
    if (!body.username || !body.password) return json(res, 400, { error: 'username and password are required' });
    const okPassword = body.password === USER.password || variant === 'login-bug';
    if (body.username === USER.username && okPassword) {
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

module.exports = { DemoServer, VARIANTS, PRODUCTS, USER };
