const WISHLIST_KEY = 'wishlist';

function wlGet() {
  try {
    const list = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (error) {
    return [];
  }
}

function wlSave(list) {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(list));
  wlUpdateBadge();
  document.dispatchEvent(new CustomEvent('wishlist:changed', { detail: list }));
}

function wlIsIn(id) {
  return wlGet().some(item => String(item.id) === String(id));
}

function wlToggle(product) {
  const list = wlGet();
  const index = list.findIndex(item => String(item.id) === String(product.id));
  let added;
  if (index >= 0) {
    list.splice(index, 1);
    added = false;
  } else {
    list.push({
      id: product.id,
      name: product.name || 'Product',
      price: Number(product.price) || 0,
      image: product.image || 'images/1.jpg'
    });
    added = true;
  }
  wlSave(list);
  return added;
}

function wlRemove(id) {
  wlSave(wlGet().filter(item => String(item.id) !== String(id)));
}

function wlUpdateBadge() {
  const count = wlGet().length;
  ['wishlist-count', 'cp-wishlist-count', 'wl-count', 'mobile-header-wishlist-count'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = count;
      el.style.display = count ? '' : 'none';
    }
  });
  document.querySelectorAll('.wishlist-badge').forEach(el => {
    el.textContent = count;
    el.style.display = count ? '' : 'none';
  });
}

function wlCartCount() {
  try {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    return cart.reduce((sum, item) => sum + (item.qty || item.quantity || 1), 0);
  } catch (error) {
    return 0;
  }
}

function wlRefreshCartBadges() {
  const count = wlCartCount();
  ['cart-count', 'cp-cart-count'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = count;
  });
  const mobileCount = document.getElementById('mobile-header-cart-count');
  if (mobileCount) {
    mobileCount.textContent = count;
    mobileCount.style.display = count ? '' : 'none';
  }
}

function wlUpdateMobileHeaderUser() {
  const link = document.getElementById('mobile-header-user');
  if (!link) return;
  const user = wlHeaderUser();
  link.href = user ? '/profile' : 'cart-login.html';
  link.setAttribute('aria-label', user ? 'My account' : 'Login');
  const icon = link.querySelector('i');
  if (icon) icon.className = user ? 'fas fa-user-circle' : 'fas fa-user';
}

function wlInitMobileHeader() {
  if (document.getElementById('mobileHeader')) return;
  if (!document.querySelector('.main-header') && !document.querySelector('.top-header')) return;

  const wrapper = document.createElement('div');
  wrapper.id = 'mobileHeader';
  wrapper.className = 'mobile-header';
  wrapper.innerHTML = `
    <div class="mobile-topbar">
      <div class="mobile-topbar-group">
        <a href="cart-login.html" id="mobile-header-user" class="mobile-topbar-icon" aria-label="Login">
          <i class="fas fa-user"></i>
        </a>
        <a href="/wishlist" class="mobile-topbar-icon" aria-label="Wishlist">
          <i class="fas fa-heart"></i>
          <span id="mobile-header-wishlist-count" class="mobile-topbar-badge" style="display:none;">0</span>
        </a>
      </div>
      <a href="/" class="mobile-topbar-logo" aria-label="Aisha Beauty home">
        <img src="images/LOGO.png" alt="Aisha Beauty">
      </a>
      <div class="mobile-topbar-group mobile-topbar-group-right">
        <button type="button" id="mobile-header-search-toggle" class="mobile-topbar-icon" aria-label="Search" aria-expanded="false">
          <i class="fas fa-search"></i>
        </button>
        <a href="/cart-products.html" class="mobile-topbar-icon" aria-label="Cart">
          <i class="fas fa-shopping-cart"></i>
          <span id="mobile-header-cart-count" class="mobile-topbar-badge" style="display:none;">0</span>
        </a>
      </div>
    </div>
    <nav class="mobile-category-strip" aria-label="Shop by category">
      <a href="/shop.html?category=men" class="mobile-category-chip"><i class="fas fa-male"></i><span data-i18n="mensFashion">Men</span></a>
      <a href="/shop.html?category=women" class="mobile-category-chip"><i class="fas fa-female"></i><span data-i18n="womensFashion">Women</span></a>
      <a href="/shop.html?category=kids" class="mobile-category-chip"><i class="fas fa-child"></i><span data-i18n="kidsFashion">Kids</span></a>
      <a href="/shop.html?category=accessories" class="mobile-category-chip"><i class="fas fa-gem"></i><span data-i18n="accessories">Accessories</span></a>
      <a href="/shop.html?category=perfumes" class="mobile-category-chip"><i class="fas fa-spray-can"></i><span data-i18n="perfumes">Perfumes</span></a>
    </nav>
    <div class="mobile-search-panel" id="mobile-header-search-panel">
      <form class="mobile-search-form" id="mobile-header-search-form">
        <input type="search" id="mobile-header-search-input" placeholder="Search products..." autocomplete="off">
        <button type="submit" aria-label="Search"><i class="fas fa-search"></i></button>
        <button type="button" id="mobile-header-search-close" aria-label="Close search"><i class="fas fa-times"></i></button>
      </form>
    </div>
  `;
  document.body.insertBefore(wrapper, document.body.firstChild);

  const toggle = document.getElementById('mobile-header-search-toggle');
  const panel = document.getElementById('mobile-header-search-panel');
  const form = document.getElementById('mobile-header-search-form');
  const input = document.getElementById('mobile-header-search-input');
  const close = document.getElementById('mobile-header-search-close');

  function openSearch() {
    if (!panel || !input || !toggle) return;
    panel.classList.add('show');
    toggle.setAttribute('aria-expanded', 'true');
    input.focus();
  }

  function closeSearch() {
    if (!panel || !toggle) return;
    panel.classList.remove('show');
    toggle.setAttribute('aria-expanded', 'false');
  }

  function submitSearch() {
    const query = input ? input.value.trim() : '';
    window.location.href = query ? `/shop.html?search=${encodeURIComponent(query)}` : '/shop.html';
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      if (panel && panel.classList.contains('show')) closeSearch();
      else openSearch();
    });
  }
  if (close) close.addEventListener('click', closeSearch);
  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      submitSearch();
    });
  }
  if (input) {
    input.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeSearch();
    });
  }

  if (typeof translatePage === 'function') translatePage();
  wlUpdateMobileHeaderUser();
  wlUpdateBadge();
  wlRefreshCartBadges();
}

function wlAddToCart(product) {
  let cart = [];
  try {
    cart = JSON.parse(localStorage.getItem('cart') || '[]');
  } catch (error) {
    cart = [];
  }
  const existing = cart.find(item => String(item.id) === String(product.id));
  if (existing) {
    existing.qty = (existing.qty || 1) + 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price) || 0,
      image: product.image || 'images/1.jpg',
      qty: 1
    });
  }
  localStorage.setItem('cart', JSON.stringify(cart));
  wlRefreshCartBadges();
}

function wlProductFromButton(btn) {
  return {
    id: btn.dataset.id,
    name: btn.dataset.name,
    price: parseFloat(btn.dataset.price) || 0,
    image: btn.dataset.image
  };
}

function wlStyleButton(btn, active) {
  btn.classList.toggle('active', active);
  btn.innerHTML = '<i class="' + (active ? 'fas' : 'far') + ' fa-heart"></i>';
  btn.setAttribute('aria-label', active ? 'Remove from wishlist' : 'Add to wishlist');
  btn.title = active ? 'Remove from wishlist' : 'Add to wishlist';
}

function wlEnhanceCard(card) {
  if (card.dataset.wlEnhanced === '1') {
    const existing = card.querySelector('.wishlist-btn');
    if (existing) {
      const source = card.querySelector('.add-to-cart');
      if (source) wlStyleButton(existing, wlIsIn(source.dataset.id));
    }
    return;
  }

  const source = card.querySelector('.add-to-cart');
  if (!source || !source.dataset.id) return;

  const item = wlProductFromButton(source);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'wishlist-btn';
  btn.dataset.id = item.id;
  wlStyleButton(btn, wlIsIn(item.id));
  card.appendChild(btn);
  card.dataset.wlEnhanced = '1';
}

function wlEnhanceAll(root) {
  (root || document).querySelectorAll('.product-card').forEach(wlEnhanceCard);
}

function wlRenderPage() {
  const container = document.getElementById('wishlistContainer');
  if (!container) return;

  const list = wlGet();
  if (!list.length) {
    container.innerHTML = `
      <div class="cp-empty">
        <i class="far fa-heart"></i>
        <h2>Your wishlist is empty</h2>
        <p>Save your favourite pieces here and shop them later.</p>
        <a href="/shop" class="btn-gold">Continue Shopping</a>
      </div>`;
    return;
  }

  container.innerHTML = `
    <div class="wishlist-grid">
      ${list.map(item => `
        <article class="wishlist-item" data-id="${cpSafe(item.id)}">
          <img src="${cpSafe(item.image || 'images/1.jpg')}" alt="${cpSafe(item.name)}" onerror="this.src='images/1.jpg'">
          <div class="cp-wl-body">
            <h3>${cpSafe(item.name)}</h3>
            <div class="cp-wl-price">$${Number(item.price || 0).toFixed(2)}</div>
            <div class="cp-wl-actions">
              <button type="button" class="cp-wl-add" data-id="${cpSafe(item.id)}" data-name="${cpSafe(item.name)}" data-price="${Number(item.price || 0)}" data-image="${cpSafe(item.image || 'images/1.jpg')}">Add to Cart</button>
              <button type="button" class="cp-wl-remove" data-id="${cpSafe(item.id)}">Remove</button>
            </div>
            <a class="product-view-link" href="product.html?id=${encodeURIComponent(item.id)}">View Details</a>
          </div>
        </article>
      `).join('')}
    </div>`;
}

function cpSafe(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wlHeaderUser() {
  try {
    const user = JSON.parse(localStorage.getItem('customerUser') || 'null');
    const token = localStorage.getItem('customerToken');
    return (user && token) ? user : null;
  } catch (error) {
    return null;
  }
}

function wlApplyTopAvatar(user) {
  const link = document.getElementById('user-menu-top') || document.getElementById('cp-account-link');
  if (!link) return;
  const icon = link.querySelector('i');
  const name = link.querySelector('#user-name-top, #cp-user-name');
  let img = link.querySelector('img.top-avatar');
  if (user && user.avatar) {
    if (!img) {
      img = document.createElement('img');
      img.className = 'top-avatar';
      img.alt = 'Profile';
      link.insertBefore(img, link.firstChild);
    }
    img.src = user.avatar;
    if (icon) icon.style.display = 'none';
  } else {
    if (img) img.remove();
    if (icon) icon.style.display = '';
  }
  if (name) name.style.display = 'none';
}

function wlRenderHeaderProfile() {
  wlApplyTopAvatar(wlHeaderUser());
  wlUpdateMobileHeaderUser();
}

document.addEventListener('click', function (event) {
  const heart = event.target.closest('.wishlist-btn');
  if (heart) {
    event.preventDefault();
    event.stopPropagation();
    const card = heart.closest('.product-card');
    const source = card ? card.querySelector('.add-to-cart') : null;
    if (!source) return;
    const item = wlProductFromButton(source);
    const added = wlToggle(item);
    wlStyleButton(heart, added);
    if (typeof cpToast === 'function') {
      cpToast(added ? 'Added to wishlist' : 'Removed from wishlist', 'success');
    }
    return;
  }

  const addBtn = event.target.closest('.cp-wl-add');
  if (addBtn) {
    wlAddToCart(wlProductFromButton(addBtn));
    if (typeof cpToast === 'function') cpToast('Added to cart', 'success');
    return;
  }

  const removeBtn = event.target.closest('.cp-wl-remove');
  if (removeBtn) {
    wlRemove(removeBtn.dataset.id);
    wlRenderPage();
    if (typeof cpToast === 'function') cpToast('Removed from wishlist', 'success');
  }
});

document.addEventListener('DOMContentLoaded', function () {
  wlInitMobileHeader();
  wlUpdateBadge();
  wlRefreshCartBadges();
  wlRenderHeaderProfile();
  wlEnhanceAll(document);
  wlRenderPage();

  const observer = new MutationObserver(function (mutations) {
    mutations.forEach(function (mutation) {
      mutation.addedNodes.forEach(function (node) {
        if (node.nodeType === 1) {
          if (node.classList && node.classList.contains('product-card')) wlEnhanceCard(node);
          if (node.querySelectorAll) wlEnhanceAll(node);
        }
      });
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
});

document.addEventListener('wishlist:changed', function () {
  wlEnhanceAll(document);
  if (document.getElementById('wishlistContainer')) wlRenderPage();
});

window.addEventListener('storage', wlRenderHeaderProfile);
document.addEventListener('profile:updated', wlRenderHeaderProfile);
