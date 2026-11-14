const CP_API = 'http://localhost:5000/api';

function cpEscape(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cpToken() {
  return localStorage.getItem('customerToken');
}

function cpUser() {
  try {
    return JSON.parse(localStorage.getItem('customerUser') || 'null');
  } catch (error) {
    return null;
  }
}

function cpAuthHeaders(extra) {
  const headers = Object.assign({ 'Content-Type': 'application/json' }, extra || {});
  const token = cpToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  return headers;
}

function cpCartCount() {
  try {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    return cart.reduce((sum, item) => sum + (item.qty || item.quantity || 1), 0);
  } catch (error) {
    return 0;
  }
}

function cpWishlistCount() {
  try {
    const list = JSON.parse(localStorage.getItem('wishlist') || '[]');
    return Array.isArray(list) ? list.length : 0;
  } catch (error) {
    return 0;
  }
}

function cpShowAlert(id, type, message) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = 'cp-alert show ' + (type || 'info');
  el.textContent = message;
  if (type === 'success') {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function cpFormData(form) {
  const data = {};
  new FormData(form).forEach(function (value, key) {
    data[key] = typeof value === 'string' ? value.trim() : value;
  });
  return data;
}

function cpFormatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function cpUpdateHeader() {
  const token = cpToken();
  const user = cpUser();

  const loginLink = document.getElementById('cp-login-link');
  const accountLink = document.getElementById('cp-account-link');
  const userName = document.getElementById('cp-user-name');
  const ordersLink = document.getElementById('cp-orders-link');

  if (token && user) {
    if (loginLink) loginLink.style.display = 'none';
    if (accountLink) accountLink.style.display = 'inline-flex';
    if (userName) userName.style.display = 'none';
    if (typeof wlApplyTopAvatar === 'function') wlApplyTopAvatar(user);
    if (ordersLink) ordersLink.style.display = 'inline-flex';
  } else {
    if (loginLink) loginLink.style.display = 'inline-flex';
    if (accountLink) accountLink.style.display = 'none';
    if (ordersLink) ordersLink.style.display = 'none';
  }

  const cartCount = document.getElementById('cp-cart-count');
  if (cartCount) cartCount.textContent = cpCartCount();

  const wishCount = document.getElementById('cp-wishlist-count');
  if (wishCount) wishCount.textContent = cpWishlistCount();
}

function cpToast(message, type) {
  let el = document.getElementById('cp-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'cp-toast';
    el.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:9999;padding:12px 22px;border-radius:30px;font-size:14px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,0.18);transition:opacity .3s;';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.style.background = type === 'error' ? '#b12704' : (type === 'info' ? '#1c3d8f' : '#067d62');
  el.style.color = '#fff';
  el.style.opacity = '1';
  clearTimeout(el._timer);
  el._timer = setTimeout(() => { el.style.opacity = '0'; }, 3200);
}

function subscribeNewsletter(event) {
  if (event) event.preventDefault();
  const form = event ? event.target : null;
  const input = form ? form.querySelector('input[type="email"]') : null;
  if (input && input.value) {
    cpToast('Thanks! You are subscribed with ' + input.value, 'success');
    input.value = '';
  }
}

function cpLoadFooter() {
  fetch(CP_API + '/settings/public')
    .then(response => response.json())
    .then(settings => {
      const set = (id, value) => {
        const el = document.getElementById(id);
        if (el && value) el.textContent = value;
      };
      set('footer-store-name', settings.storeName);
      set('footer-tagline', settings.storeTagline);
      set('footer-address', settings.storeAddress);
      set('footer-phone', settings.storePhone);
      set('footer-email', settings.storeEmail);
      set('footer-company', settings.storeName);
    })
    .catch(() => {});
}

document.addEventListener('DOMContentLoaded', function () {
  cpUpdateHeader();
  cpLoadFooter();

  const year = document.getElementById('footer-year');
  if (year) year.textContent = new Date().getFullYear();

  window.addEventListener('storage', cpUpdateHeader);
});
