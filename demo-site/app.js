/* QA Swag Shop - deliberately small app for practicing UI automation.
   Bugs are toggled by window.__VARIANT__ (set by the QA Forge demo server). */
(function () {
  'use strict';
  var VARIANT = window.__VARIANT__ || 'ok';
  function bug(name) { return VARIANT === name; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function money(n) { return '$' + n.toFixed(2); }

  var CART_KEY = 'qaf_cart';
  function getCart() { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; } }
  function saveCart(c) { localStorage.setItem(CART_KEY, JSON.stringify(c)); renderCart(); }
  function cartTotal(c) {
    return c.reduce(function (sum, item) { return sum + (bug('cart-bug') ? item.price : item.price * item.qty); }, 0);
  }

  function renderCart() {
    var cart = getCart();
    var count = cart.reduce(function (n, i) { return n + i.qty; }, 0);
    $all('[data-testid="cart-count"]').forEach(function (el) { el.textContent = bug('badge-bug') ? '0' : String(count); });
    $all('[data-testid="cart-items"]').forEach(function (ul) {
      ul.innerHTML = '';
      if (!cart.length) { ul.innerHTML = '<li class="muted">Your cart is empty</li>'; }
      cart.forEach(function (item) {
        var li = document.createElement('li');
        li.setAttribute('data-testid', 'cart-item');
        li.innerHTML = '<span></span><span class="qty"></span>';
        li.firstChild.textContent = item.name;
        li.lastChild.textContent = 'x' + item.qty + ' · ' + money(item.price * item.qty);
        ul.appendChild(li);
      });
    });
    $all('[data-testid="cart-total"]').forEach(function (el) { el.textContent = 'Total: ' + money(cartTotal(cart)); });
  }

  function renderUser() {
    var user = localStorage.getItem('qaf_user');
    var hello = $('[data-testid="hello"]');
    if (hello) hello.textContent = user ? 'Hi, ' + user : '';
  }

  // ---------- home ----------
  function initHome() {
    if (bug('title-bug')) {
      document.title = 'QA Swg Shop';
      $('#title').textContent = 'QA Swg Shop';
    }
    if (bug('tagline-bug')) $('[data-testid="tagline"]').textContent = 'Merch for people who never break anything.';
    var products = [];
    var list = $('[data-testid="product-list"]');
    var input = $('[data-testid="search"]');
    var empty = $('[data-testid="no-results"]');
    var category = $('[data-testid="category"]');

    function matches(p, q) {
      if (!q || bug('filter-bug')) return true;
      return bug('search-bug') ? p.name.indexOf(q) >= 0 : p.name.toLowerCase().indexOf(q.toLowerCase()) >= 0;
    }
    function render() {
      var q = input.value.trim();
      var cat = category.value;
      var shown = products.filter(function (p) { return matches(p, q) && (!cat || p.category === cat); });
      if (cat && bug('category-bug')) shown = shown.slice(0, -1);
      list.innerHTML = '';
      shown.forEach(function (p) {
        var card = document.createElement('article');
        card.className = 'product-card';
        card.setAttribute('data-testid', 'product-card');
        card.innerHTML = '<div class="p-icon" aria-hidden="true"></div><h3 data-testid="product-name"></h3><p class="price"></p><button type="button">Add to cart</button>';
        const pi = card.querySelector('.p-icon');
        pi.style.setProperty('--c', p.color || '#ff5c8a');
        pi.innerHTML = `<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(window.SHOP_ICONS || {})[p.icon] || ''}</svg>`;
        card.querySelector('h3').textContent = p.name;
        card.querySelector('.price').textContent = money(bug('price-bug') ? Math.floor(p.price) : p.price);
        card.querySelector('button').setAttribute('aria-label', 'Add ' + p.name + ' to cart');
        card.querySelector('button').addEventListener('click', function () {
          var cart = getCart();
          var line = cart.find(function (i) { return i.id === p.id; });
          if (line) line.qty += 1; else cart.push({ id: p.id, name: p.name, price: p.price, qty: 1 });
          saveCart(cart);
        });
        list.appendChild(card);
      });
      empty.hidden = shown.length > 0 || bug('empty-state-bug');
    }
    input.addEventListener('input', render);
    category.addEventListener('change', render);
    $('[data-testid="clear-cart"]').addEventListener('click', function () { saveCart(bug('clear-cart-bug') ? getCart().slice(1) : []); });

    fetch('/api/products', { headers: { 'x-qaforge-variant': VARIANT } })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        // Products arrive a little late on purpose: practice Playwright's auto-waiting.
        setTimeout(function () {
          products = data;
          $('[data-testid="loading"]').hidden = true;
          render();
        }, 400);
      });
  }

  // ---------- login ----------
  function initLogin() {
    var form = $('#login-form');
    var err = $('[data-testid="login-error"]');
    var welcome = $('[data-testid="welcome"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      err.hidden = true;
      var username = $('#username').value.trim();
      var password = $('#password').value;
      if ((!username || !password) && !bug('required-bug')) {
        err.textContent = 'Username and password are required.';
        err.hidden = false;
        return;
      }
      fetch('/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-qaforge-variant': VARIANT },
        body: JSON.stringify({ username: username, password: password }),
      }).then(function (r) {
        if (!r.ok) throw new Error('bad');
        return r.json();
      }).then(function (data) {
        localStorage.setItem('qaf_user', data.user.username);
        form.hidden = true;
        welcome.textContent = 'Welcome back, ' + (bug('welcome-bug') ? 'guest' : data.user.username) + '!';
        welcome.hidden = false;
        renderUser();
      }).catch(function () {
        err.textContent = 'Invalid username or password.';
        err.hidden = false;
      });
    });
  }

  // ---------- checkout ----------
  function initCheckout() {
    var form = $('#checkout-form');
    var err = $('[data-testid="checkout-error"]');
    var placing = $('[data-testid="placing"]');
    var done = $('[data-testid="order-confirmation"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      err.hidden = true;
      var name = bug('whitespace-bug') ? $('#fullname').value : $('#fullname').value.trim();
      var email = $('#email').value.trim();
      var address = $('#address').value.trim();
      if (!bug('validation-bug')) {
        if (!name || !email || !address) {
          err.textContent = 'Please fill in all fields.';
          err.hidden = false;
          return;
        }
        if (!bug('email-bug') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
          err.textContent = 'Please enter a valid email address.';
          err.hidden = false;
          return;
        }
      }
      form.hidden = true;
      placing.hidden = false;
      // Slow on purpose: the confirmation appears after ~1.2s.
      setTimeout(function () {
        var number = 'QA-' + Math.floor(10000 + Math.random() * 89999);
        placing.hidden = true;
        done.textContent = 'Thank you, ' + (name || 'customer') + '! Your order number is ' +
          (bug('checkout-bug') ? 'undefined' : number) + '.';
        done.hidden = false;
        if (!bug('cart-kept-bug')) saveCart([]);
      }, 1200);
    });
  }

  if (bug('nav-bug')) $all('[data-testid="nav-login"]').forEach(function (a) { a.setAttribute('href', '/checkout.html'); });
  renderCart();
  renderUser();
  var page = document.body.getAttribute('data-page');
  if (page === 'home') initHome();
  if (page === 'login') initLogin();
  if (page === 'checkout') initCheckout();
}());
