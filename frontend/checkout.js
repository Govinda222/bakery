// checkout.js
// Usage: include this file on the cart page. It exposes proceedToCheckout()
// and automatically hooks a button with id="checkoutBtn" if present.

(function () {
  // ----- Helpers -----
  function getAuthToken() {
    // try different keys we used in the project
    try {
      const w = JSON.parse(localStorage.getItem('wisk_user') || 'null');
      if (w && w.token) return w.token;
    } catch (e) {}
    if (localStorage.getItem('token')) return localStorage.getItem('token');
    // older demo token key fallback
    try {
      const alt = JSON.parse(localStorage.getItem('user') || 'null');
      if (alt && alt.token) return alt.token;
    } catch (e) {}
    return null;
  }

  function isLoggedIn() {
    return !!getAuthToken();
  }

  function openLoginForCheckout() {
    // call global modal opener; pass returnTo so user returns to cart after login
    if (typeof window.openLoginModal === 'function') {
      // open as customer by default
      // ensure the page returns to itself (so proceed can retry)
      const returnTo = window.location.pathname + window.location.search;
      // Some modal opener may ignore return param — we still rely on localStorage token
      window.openLoginModal('customer');
      // nothing else to do — the user must login and then click Checkout again
      // Alternatively you could poll localStorage to auto-retry (doing below)
      pollForTokenThenCheckout();
    } else {
      alert('Login modal not available. Please sign in first.');
    }
  }

  // Polls for token for up to 10s and if found will call proceedToCheckout(true)
  function pollForTokenThenCheckout() {
    const start = Date.now();
    const interval = setInterval(() => {
      if (isLoggedIn()) {
        clearInterval(interval);
        // automatically continue checkout
        proceedToCheckout(true);
      } else if (Date.now() - start > 10000) {
        clearInterval(interval);
      }
    }, 500);
  }

  function getCartItemsFromStorage() {
    // try common keys
    const possibleKeys = ['wisk_cart','cart','cart_items','myCart'];
    for (const k of possibleKeys) {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        // ignore parse errors
      }
    }
    // fallback: try to build from DOM (if your cart renders JS objects on page)
    // As last resort return empty
    return [];
  }

  function normalizeItemsForApi(items) {
    // Expect each item to contain either product_id OR data_product_id, quantity
    // if your items are stored differently, tweak this function accordingly.
    return items.map(it => {
      // possible shapes:
      // { id, product_id, data_product_id, qty, quantity, price }
      const product_id = it.product_id || it.id || null;
      const data_product_id = it.data_product_id || it.dataProductId || it.data_product || null;
      const quantity = it.quantity || it.qty || it.count || 1;
      return product_id ? { product_id, quantity } : { data_product_id, quantity };
    });
  }

  function showToast(msg, isError=false) {
    // Minimal toast: if you have a UI component replace it.
    const el = document.createElement('div');
    el.textContent = msg;
    el.style.position = 'fixed';
    el.style.right = '20px';
    el.style.bottom = '20px';
    el.style.padding = '10px 14px';
    el.style.borderRadius = '8px';
    el.style.zIndex = 9999;
    el.style.background = isError ? '#ffdddd' : '#ddffdd';
    el.style.color = '#222';
    el.style.boxShadow = '0 4px 14px rgba(0,0,0,0.12)';
    document.body.appendChild(el);
    setTimeout(()=> el.remove(), 3500);
  }

  // ----- Core: proceedToCheckout -----
  async function proceedToCheckout(autoRetry=false) {
    const items = getCartItemsFromStorage();
    if (!items || items.length === 0) {
      showToast('Your cart is empty', true);
      return;
    }

    const token = getAuthToken();
    if (!token) {
      if (!autoRetry) {
        openLoginForCheckout();
        showToast('Please sign in to continue checkout');
      }
      return;
    }

    const payload = {
      items: normalizeItemsForApi(items)
    };

    // basic validation: ensure every item has product_id or data_product_id
    for (const it of payload.items) {
      if (!it.product_id && !it.data_product_id) {
        showToast('Cart item missing product id — cannot proceed', true);
        return;
      }
    }

    try {
      const resp = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify(payload)
      });

      if (resp.ok) {
        const data = await resp.json();
        showToast('Order placed ✓ Order id: ' + (data.order_id || '—'));
        // Clear cart from storage (only if order created successfully)
        ['wisk_cart','cart','cart_items','myCart'].forEach(k => localStorage.removeItem(k));
        // emit event so UI can update
        window.dispatchEvent(new CustomEvent('cart:cleared'));
        // optional: redirect to order history page after 1s
        setTimeout(() => {
          window.location.href = '/orders.html';
        }, 900);
      } else {
        const err = await resp.json().catch(()=>({}));
        const msg = err.msg || err.message || `Order failed (${resp.status})`;
        showToast(msg, true);
        // if 401, token might be invalid; remove and ask login
        if (resp.status === 401 || resp.status === 403) {
          localStorage.removeItem('wisk_user');
          localStorage.removeItem('token');
          showToast('Please login again', true);
          openLoginForCheckout();
        }
      }
    } catch (e) {
      console.error(e);
      showToast('Network/server error while placing order', true);
    }
  }

  // ----- Auto hook button with id checkoutBtn if exists -----
  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('checkoutBtn') || document.getElementById('proceedToCheckoutBtn') || document.querySelector('[data-action="checkout"]');
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        proceedToCheckout();
      });
    }
  });

  // expose globally
  window.proceedToCheckout = proceedToCheckout;
})();
