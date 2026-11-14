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
  ['wishlist-count', 'cp-wishlist-count', 'wl-count'].forEach(id => {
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
