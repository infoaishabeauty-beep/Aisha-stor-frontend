const API_BASE = 'http://localhost:5000/api';

function normalizeCategoryValue(value) {
  return String(value == null ? '' : value)
    .toLowerCase()
    .trim()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ');
}

function productMatchesCategory(product, category) {
  if (!category || category === 'all') return true;
  const aliases = {
    men: ['men', "men's fashion", "men's", 'male', "men's clothing", 'men clothing'],
    women: ['women', "women's fashion", "women's", 'female', "women's clothing", 'women clothing'],
    kids: ['kids', 'kids fashion', 'children', 'child', "kids' fashion", 'kids clothing'],
    accessories: ['accessories', 'accessory', 'jewelry', 'jewellery', 'jewelry & accessories'],
    perfumes: ['perfumes', 'perfume', 'fragrance', 'fragrances']
  };
  const normalizedCategory = normalizeCategoryValue(category);
  const productCategory = normalizeCategoryValue(product && product.category);
  if (!productCategory) return false;
  let validCategories = [normalizedCategory];
  Object.keys(aliases).forEach(key => {
    const group = aliases[key].map(normalizeCategoryValue);
    if (group.indexOf(normalizedCategory) !== -1) validCategories = group;
  });
  return validCategories.some(alias => productCategory === normalizeCategoryValue(alias));
}
let currentUser = null;
let authToken = localStorage.getItem('customerToken');
let cart = JSON.parse(localStorage.getItem('cart')) || [];

function showToast(message) {
  let toast = document.getElementById('toast-notification');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast-notification';
    toast.className = 'toast';
    toast.innerHTML = `
      <div class="toast-icon"><i class="fas fa-check"></i></div>
      <div class="toast-message"></div>
    `;
    document.body.appendChild(toast);
  }
  toast.querySelector('.toast-message').textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

  function isHomePage() {
    const page = window.location.pathname.split('/').pop();
    return page === '' || page === 'index.html';
  }

  document.addEventListener('DOMContentLoaded', function () {
    checkAuth();
    if (isHomePage()) {
      loadProducts();
      loadFlashSaleProducts();
    }
    updateCartCount();
  });

  document.addEventListener('click', async function(e) {
    const btn = e.target.closest('.add-to-cart');
    if (!btn || !isHomePage()) return;
    e.preventDefault();

    const id = btn.dataset.id;
    const name = btn.dataset.name;
    const price = parseFloat(btn.dataset.price);
    const image = btn.dataset.image;
    const product = await findHomeProduct(id);

    if (!product || !homeProductHasOptions(product)) {
      addToCart(id, name, price, image);
      return;
    }

    openHomeOptionsModal(product, price, image);
  });

  document.addEventListener('click', function(e) {
    if (e.target && e.target.id === 'product-options-modal') closeHomeOptionsModal();
  });

  document.addEventListener('keydown', function(e) {
    const modal = document.getElementById('product-options-modal');
    if (e.key === 'Escape' && modal && modal.classList.contains('show')) closeHomeOptionsModal();
  });

  document.addEventListener('click', function(e) {
    if (e.target.closest('button, a, input, select, textarea')) return;

    const card = e.target.closest('.product-card');
    if (card) {
      const btn = card.querySelector('.add-to-cart');
      const id = btn && btn.dataset.id;
      if (id) window.location.href = 'product.html?id=' + encodeURIComponent(id);
      return;
    }

    const wishlistItem = e.target.closest('.wishlist-item');
    if (wishlistItem && wishlistItem.dataset.id) {
      window.location.href = 'product.html?id=' + encodeURIComponent(wishlistItem.dataset.id);
    }
  });

function checkAuth() {
  if (authToken) {
    try {
      const storedUser = localStorage.getItem('customerUser');
      if (storedUser) {
        currentUser = JSON.parse(storedUser);
        showLoggedInState();
      }
    } catch (e) {
      console.error('Auth error:', e);
    }
  }
}

function showLoggedInState() {
  const userIcon = document.getElementById('user-icon');
  const userMenu = document.getElementById('user-menu');
  if (userIcon) userIcon.style.display = 'none';
  if (userMenu) userMenu.style.display = 'inline-block';
  
  const userIconTop = document.getElementById('user-icon-top');
  const userMenuTop = document.getElementById('user-menu-top');
  const userNameTop = document.getElementById('user-name-top');
  if (userIconTop) userIconTop.style.display = 'none';
  if (userMenuTop) {
    userMenuTop.style.display = 'inline-block';
    if (userNameTop) userNameTop.style.display = 'none';
    if (typeof wlApplyTopAvatar === 'function') wlApplyTopAvatar(currentUser);
  }

  const navOrders = document.getElementById('nav-orders');
  if (navOrders) navOrders.style.display = 'inline-block';
  if (typeof wlUpdateMobileHeaderUser === 'function') wlUpdateMobileHeaderUser();
}

function showLoggedOutState() {
  const userIcon = document.getElementById('user-icon');
  const userMenu = document.getElementById('user-menu');
  if (userIcon) userIcon.style.display = 'inline-block';
  if (userMenu) userMenu.style.display = 'none';
  
  const userIconTop = document.getElementById('user-icon-top');
  const userMenuTop = document.getElementById('user-menu-top');
  if (userIconTop) userIconTop.style.display = 'flex';
  if (userMenuTop) userMenuTop.style.display = 'none';

  const navOrders = document.getElementById('nav-orders');
  if (navOrders) navOrders.style.display = 'none';
  if (typeof wlUpdateMobileHeaderUser === 'function') wlUpdateMobileHeaderUser();
}

// ==================== AUTH ====================
function openAuthModal() {
  const authModal = document.getElementById('auth-modal');
  if (!authModal) return;
  authModal.classList.add('show');
  showLogin();
}

function showLogin() {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const loginTab = document.getElementById('loginTab');
  const registerTab = document.getElementById('registerTab');

  const styles = getComputedStyle(document.documentElement);
  const primary = styles.getPropertyValue('--primary').trim();
  const black = styles.getPropertyValue('--black').trim();

  if (loginForm) loginForm.classList.remove('hidden');
  if (registerForm) registerForm.classList.add('hidden');
  
  if (loginTab) {
    loginTab.classList.remove('inactive');
    loginTab.style.backgroundColor = primary;
    loginTab.style.color = black;
  }
  if (registerTab) {
    registerTab.classList.add('inactive');
    registerTab.style.backgroundColor = black;
    registerTab.style.color = primary;
  }
}

function showRegister() {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const loginTab = document.getElementById('loginTab');
  const registerTab = document.getElementById('registerTab');

  const styles = getComputedStyle(document.documentElement);
  const primary = styles.getPropertyValue('--primary').trim();
  const black = styles.getPropertyValue('--black').trim();

  if (registerForm) registerForm.classList.remove('hidden');
  if (loginForm) loginForm.classList.add('hidden');

  if (registerTab) {
    registerTab.classList.remove('inactive');
    registerTab.style.backgroundColor = primary;
    registerTab.style.color = black;
  }
  if (loginTab) {
    loginTab.classList.add('inactive');
    loginTab.style.backgroundColor = black;
    loginTab.style.color = primary;
  }
}

function closeAuthModal() {
  const authModal = document.getElementById('auth-modal');
  if (!authModal) return;
  authModal.classList.remove('show');
}

function handleLogin() {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  
  if (!email || !password) {
    alert('Please fill in all fields');
    return;
  }

  fetch(`${API_BASE}/auth/customer-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  .then(res => res.json())
  .then(data => {
    if (data.token) {
      authToken = data.token;
      currentUser = data.user;
      localStorage.setItem('customerToken', authToken);
      localStorage.setItem('customerUser', JSON.stringify(currentUser));
      closeAuthModal();
      showLoggedInState();
    } else {
      alert(data.message || 'Login failed');
    }
  })
  .catch(err => {
    alert('Connection error. Please try again.');
  });
}

function handleSignup() {
  const email = document.getElementById('signup-email').value;
  const name = document.getElementById('signup-name').value;
  const phone = document.getElementById('signup-phone').value;
  const password = document.getElementById('signup-password').value;
  
  if (!email || !name || !phone || !password) {
    alert('Please fill in all fields');
    return;
  }

  fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, name, phone, password })
  })
  .then(res => res.json())
  .then(data => {
    if (data.token) {
      authToken = data.token;
      currentUser = data.user;
      localStorage.setItem('customerToken', authToken);
      localStorage.setItem('customerUser', JSON.stringify(currentUser));
      closeAuthModal();
      showLoggedInState();
      alert('Account created successfully!');
    } else {
      alert(data.message || 'Registration failed');
    }
  })
  .catch(err => {
    alert('Connection error. Please try again.');
  });
}

function showForgotPassword() {
  closeAuthModal();
  const modal = document.getElementById('forgot-password-modal');
  if (modal) {
    modal.classList.add('show');
    document.getElementById('forgot-form').style.display = 'block';
    document.getElementById('forgot-success').style.display = 'none';
    document.getElementById('forgot-email').value = '';
  }
}

function closeForgotPassword() {
  const modal = document.getElementById('forgot-password-modal');
  if (modal) modal.classList.remove('show');
  const successEl = document.getElementById('forgot-success');
  const formEl = document.getElementById('forgot-form');
  if (successEl) successEl.style.display = 'none';
  if (formEl) formEl.style.display = 'block';
}

function handleForgotPassword() {
  const email = document.getElementById('forgot-email').value;
  const btn = document.getElementById('forgot-btn');
  
  if (!email) {
    alert('Please enter your email');
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';

  fetch(`${API_BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      document.getElementById('forgot-form').style.display = 'none';
      document.getElementById('forgot-success').style.display = 'block';
    } else {
      alert(data.message || 'Failed to send reset link');
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Reset Link';
    }
  })
  .catch(err => {
    alert('Connection error. Please try again.');
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Reset Link';
  });
}

function logout() {
  localStorage.removeItem('customerToken');
  localStorage.removeItem('customerUser');
  authToken = null;
  currentUser = null;
  showLoggedOutState();
}

function viewOrders() {
  if (!currentUser) {
    window.location.href = 'cart-login.html';
    return;
  }
  window.location.href = '/admin.html';
}

// ==================== PRODUCTS ====================
let allHomeProducts = [];

async function loadProducts() {
  try {
    const response = await fetch(`${API_BASE}/products`);
    const products = await response.json();
    allHomeProducts = products;
    displayProducts(products);
  } catch (error) {
    console.error('Error loading products:', error);
  }
}

function homeFilterByCategory(category, btn) {
  document.querySelectorAll('.home-filter-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  applyHomeFilters();
}

function homeSearchProducts() {
  applyHomeFilters();
}

function applyHomeFilters() {
  const searchInput = document.getElementById('home-search-input');
  const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : '';
  const activeBtn = document.querySelector('.home-filter-btn.active');
  const category = activeBtn ? activeBtn.dataset.category : 'all';

  let filtered = allHomeProducts;
  if (category !== 'all') {
    filtered = filtered.filter(p => productMatchesCategory(p, category));
  }
  if (searchTerm) {
    filtered = filtered.filter(p => p.name.toLowerCase().includes(searchTerm));
  }
  displayProducts(filtered);
}

async function loadFlashSaleProducts() {
  try {
    const response = await fetch(`${API_BASE}/products`);
    const products = await response.json();
    const saleProducts = products.filter(p => p.onSale === true && p.discount > 0);
    displayFlashSaleProducts(saleProducts);
  } catch (error) {
    console.error('Error loading flash sale products:', error);
  }
}

function displayFlashSaleProducts(products) {
  const container = document.getElementById('flash-sale-container');
  if (!container) return;

  container.innerHTML = '';

  if (products.length === 0) {
    const flashSection = document.querySelector('.flash-sale');
    if (flashSection) flashSection.style.display = 'none';
    return;
  }

  products.forEach(product => {
    const discount = product.discount || 0;
    const originalPrice = product.price;
    const salePrice = discount > 0 ? originalPrice * (1 - discount / 100) : originalPrice;

    const card = document.createElement('div');
    card.className = 'product-card sale-product-card';
    const imgUrl = product.images && product.images[0] ? product.images[0] : 'images/1.jpg';
    const newIcon = product.newArrival ? '<span class="home-new-icon" title="New Arrival"><i class="fas fa-star"></i></span>' : '';
    card.innerHTML = `
      <img src="${imgUrl}" alt="${product.name}" class="product-img">
      ${newIcon}
      <div class="sale-badge">-${discount}%</div>
      <div class="product-info">
        <h3>${product.name}</h3>
        <p>${product.description || ''}</p>
        <div class="price-container">
          <span class="original-price">$${originalPrice.toFixed(2)}</span>
          <span class="sale-price">$${salePrice.toFixed(2)}</span>
        </div>
        <button class="btn add-to-cart" data-id="${product._id}" data-name="${product.name}" data-price="${salePrice}" data-image="${imgUrl}">
          ${t('addToCart')}
        </button>
      </div>
    `;
    container.appendChild(card);
  });
}

function displayProducts(products) {
  const container = document.getElementById('products-container');
  if (!container) return;

  container.innerHTML = '';

  if (products.length === 0) {
    container.innerHTML = '<div class="no-products-msg">No products found</div>';
    return;
  }

  products.forEach(product => {
    const card = document.createElement('div');
    card.className = 'product-card';
    let stockStatus, stockClass;
    if (product.stock > 5) {
      stockStatus = `${product.stock} ${t('inStock')}`;
      stockClass = 'in-stock';
    } else if (product.stock > 0) {
      stockStatus = `${product.stock} ${t('lowStock')}`;
      stockClass = 'low-stock';
    } else {
      stockStatus = t('outOfStock');
      stockClass = 'out-of-stock';
    }
    const imgUrl = product.images && product.images[0] ? product.images[0] : 'images/1.jpg';
    const newIcon = product.newArrival ? '<span class="home-new-icon" title="New Arrival"><i class="fas fa-star"></i></span>' : '';

    if (product.onSale && product.discount > 0) {
      const discount = product.discount || 0;
      const originalPrice = product.price;
      const salePrice = originalPrice * (1 - discount / 100);
      card.className = 'product-card sale-product-card';
      card.innerHTML = `
        <img src="${imgUrl}" alt="${product.name}" class="product-img">
        ${newIcon}
        <div class="sale-badge">-${discount}%</div>
        <div class="product-info">
          <h3>${product.name}</h3>
          <p>${product.description || ''}</p>
          <div class="price-container">
            <span class="original-price">$${originalPrice.toFixed(2)}</span>
            <span class="sale-price">$${salePrice.toFixed(2)}</span>
          </div>
          <p class="stock-info ${stockClass}">${stockStatus}</p>
          <button class="btn add-to-cart" data-id="${product._id}" data-name="${product.name}" data-price="${salePrice}" data-image="${imgUrl}">
            ${t('addToCart')}
          </button>
        </div>
      `;
    } else {
      card.innerHTML = `
        <img src="${imgUrl}" alt="${product.name}" class="product-img">
        ${newIcon}
        <div class="product-info">
          <h3>${product.name}</h3>
          <p>${product.description || ''}</p>
          <div class="price">$${product.price.toFixed(2)}</div>
          <p class="stock-info ${stockClass}">${stockStatus}</p>
          <button class="btn add-to-cart" data-id="${product._id}" data-name="${product.name}" data-price="${product.price}" data-image="${imgUrl}">
            ${t('addToCart')}
          </button>
        </div>
      `;
    }
    container.appendChild(card);
  });
}

// ==================== CART ====================
function openCart() {
  document.getElementById('cart-modal').classList.add('show');
  displayCart();
}

function closeCart() {
  document.getElementById('cart-modal').classList.remove('show');
}

const HOME_COLOR_HEX = {
  black: '#000000',
  'bright blue': '#007bff',
  'charcoal grey': '#36454f',
  'navy blue': '#001f3f',
  white: '#ffffff',
  red: '#ff0000',
  blue: '#0000ff',
  green: '#008000',
  grey: '#808080',
  gray: '#808080',
  brown: '#8b4513',
  beige: '#f5f5dc',
  pink: '#ffc0cb',
  purple: '#800080',
  yellow: '#ffff00',
  orange: '#ffa500',
  olive: '#808000',
  maroon: '#800000',
  teal: '#008080'
};

function homeColorName(value) {
  return String(value || '').split('|')[0].trim() || String(value || '').trim();
}

function homeColorHex(value) {
  const raw = String(value || '').trim();
  if (/^#[0-9a-f]{3,8}$/i.test(raw)) return raw;
  const explicit = String(value || '').split('|')[1];
  if (explicit && /^#[0-9a-f]{3,8}$/i.test(explicit.trim())) return explicit.trim();
  return HOME_COLOR_HEX[homeColorName(value).toLowerCase()] || '#cccccc';
}

function homeEscape(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function findHomeProduct(id) {
  let product = allHomeProducts.find(item => String(item._id) === String(id));
  if (product) return product;
  try {
    const response = await fetch(`${API_BASE}/products/${encodeURIComponent(id)}`);
    if (response.ok) return await response.json();
  } catch (error) {}
  return null;
}

function homeProductHasOptions(product) {
  return ['sizes', 'colors', 'fits', 'lengths'].some(key => Array.isArray(product[key]) && product[key].length > 0);
}

let pendingCartProduct = null;
let pendingCartOptions = null;
let pendingCartGroups = [];

function openHomeOptionsModal(product, price, image) {
  pendingCartProduct = { product, price, image };
  pendingCartOptions = { size: '', color: '', fit: '', length: '' };
  pendingCartGroups = [
    { key: 'size', label: 'Size', values: product.sizes },
    { key: 'color', label: 'Color', values: product.colors },
    { key: 'fit', label: 'Fit', values: product.fits },
    { key: 'length', label: 'Length', values: product.lengths }
  ].filter(group => Array.isArray(group.values) && group.values.length > 0);

  const body = document.getElementById('product-options-body');
  const nameEl = document.getElementById('product-options-product-name');
  const modal = document.getElementById('product-options-modal');
  if (!body || !modal) return;

  if (nameEl) nameEl.textContent = product.name || '';
  body.innerHTML = pendingCartGroups.map(group => `
    <div class="po-group" data-po-group="${group.key}">
      <div class="po-label">${homeEscape(group.label)}</div>
      <div class="po-options">
        ${group.values.map(value => {
          if (group.key === 'color') {
            return `<button type="button" class="po-option po-color-option" data-value="${homeEscape(value)}" data-color-name="${homeEscape(homeColorName(value))}"><span class="po-color-swatch" style="background:${homeEscape(homeColorHex(value))}"></span>${homeEscape(homeColorName(value))}</button>`;
          }
          return `<button type="button" class="po-option" data-value="${homeEscape(value)}">${homeEscape(value)}</button>`;
        }).join('')}
      </div>
    </div>
  `).join('');

  body.querySelectorAll('.po-option').forEach(button => {
    button.addEventListener('click', function() {
      const groupEl = this.closest('.po-group');
      if (!groupEl) return;
      groupEl.querySelectorAll('.po-option').forEach(item => item.classList.remove('selected'));
      this.classList.add('selected');
      pendingCartOptions[groupEl.dataset.poGroup] = groupEl.dataset.poGroup === 'color'
        ? (this.dataset.colorName || this.dataset.value)
        : this.dataset.value;
    });
  });

  modal.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeHomeOptionsModal() {
  const modal = document.getElementById('product-options-modal');
  if (modal) modal.classList.remove('show');
  document.body.style.overflow = '';
  pendingCartProduct = null;
  pendingCartOptions = null;
  pendingCartGroups = [];
}

function confirmHomeOptions() {
  if (!pendingCartProduct || !pendingCartOptions) return;
  const missing = pendingCartGroups.find(group => !pendingCartOptions[group.key]);
  if (missing) {
    showToast('Please select a ' + missing.label.toLowerCase());
    return;
  }
  const product = pendingCartProduct.product;
  addToCart(
    product._id,
    product.name,
    pendingCartProduct.price,
    pendingCartProduct.image,
    pendingCartOptions.size || null,
    1,
    {
      color: pendingCartOptions.color || null,
      fit: pendingCartOptions.fit || null,
      length: pendingCartOptions.length || null
    }
  );
  closeHomeOptionsModal();
}

function addToCart(id, name, price, image, size, quantity, options) {
  const opts = options || {};
  const variantParts = [];
  if (size) variantParts.push('Size: ' + size);
  if (opts.color) variantParts.push('Color: ' + opts.color);
  if (opts.fit) variantParts.push('Fit: ' + opts.fit);
  if (opts.length) variantParts.push('Length: ' + opts.length);
  const variantLabel = variantParts.join(' \u00b7 ');
  const key = id + (variantLabel ? '_' + variantLabel : '');
  const amount = Math.max(1, parseInt(quantity, 10) || 1);
  const existingItem = cart.find(item => item.id === key);
  if (existingItem) {
    existingItem.qty += amount;
  } else {
    cart.push({
      id: key,
      name: name,
      price: price,
      image: image || 'images/1.jpg',
      qty: amount,
      size: size || '',
      color: opts.color || '',
      fit: opts.fit || '',
      length: opts.length || '',
      variantLabel: variantLabel,
      productId: id
    });
  }
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
  showToast('Item Added To Cart Successfully');
}

function cartItemToOrderItem(item) {
  return {
    productId: item.productId || item.id,
    name: item.name,
    price: item.price,
    quantity: item.qty,
    image: item.image,
    size: item.size || '',
    color: item.color || '',
    fit: item.fit || '',
    length: item.length || '',
    variantLabel: item.variantLabel || (item.size ? 'Size: ' + item.size : '')
  };
}

function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartCountEl = document.getElementById('cart-count');
  const mobileCartCountEl = document.getElementById('mobile-cart-count');
  const mobileHeaderCartCountEl = document.getElementById('mobile-header-cart-count');
  if (cartCountEl) cartCountEl.textContent = count;
  if (mobileCartCountEl) mobileCartCountEl.textContent = count;
  if (mobileHeaderCartCountEl) {
    mobileHeaderCartCountEl.textContent = count;
    mobileHeaderCartCountEl.style.display = count ? '' : 'none';
  }
}

function displayCart() {
  const container = document.getElementById('cart-items');
  if (!container) return;
  
  if (cart.length === 0) {
    container.innerHTML = '<p>Your cart is empty</p>';
    document.getElementById('cart-total').textContent = '0.00';
    return;
  }
  
  let subtotal = 0;
  container.innerHTML = cart.map(item => {
    const itemTotal = item.price * item.qty;
    subtotal += itemTotal;
    return `
      <div class="cart-item">
        <div class="cart-item-info">
          <h4>${item.name}${(item.variantLabel || item.size) ? ` <span class="cart-item-size">(${item.variantLabel || ('Size: ' + item.size)})</span>` : ''}</h4>
          <p>$${item.price.toFixed(2)}</p>
          <div class="cart-item-qty">
            <button onclick="changeQty('${item.id}', -1)">-</button>
            <span>${item.qty}</span>
            <button onclick="changeQty('${item.id}', 1)">+</button>
          </div>
        </div>
        <div class="cart-item-price">$${itemTotal.toFixed(2)}</div>
        <button class="cart-item-remove" onclick="removeFromCart('${item.id}')">&times;</button>
      </div>
    `;
  }).join('');
  
  // Fetch settings for tax/shipping display
  fetch(`${API_BASE}/settings/public`)
    .then(r => r.json())
    .then(s => {
      const taxRate = parseFloat(s.taxRate) || 0;
      const shippingCost = parseFloat(s.shippingCost) || 0;
      const freeThreshold = parseFloat(s.freeShippingThreshold) || 0;
      const tax = subtotal * (taxRate / 100);
      const shipping = subtotal >= freeThreshold && freeThreshold > 0 ? 0 : shippingCost;
      const total = subtotal + tax + shipping;
      
      const totalEl = document.getElementById('cart-total');
      if (totalEl) {
        let breakdown = `$${subtotal.toFixed(2)}`;
        if (tax > 0) breakdown += ` + tax $${tax.toFixed(2)}`;
        if (shipping > 0) breakdown += ` + shipping $${shipping.toFixed(2)}`;
        breakdown += ` = $${total.toFixed(2)}`;
        totalEl.textContent = breakdown;
      }
    })
    .catch(() => {
      document.getElementById('cart-total').textContent = '$' + subtotal.toFixed(2);
    });
}

function changeQty(id, delta) {
  const item = cart.find(item => item.id === id);
  if (item) {
    item.qty += delta;
    if (item.qty <= 0) {
      removeFromCart(id);
    } else {
      localStorage.setItem('cart', JSON.stringify(cart));
      updateCartCount();
      displayCart();
    }
  }
}

function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
  displayCart();
}

async function checkout() {
  if (cart.length === 0) {
    alert('Your cart is empty');
    return;
  }
  
  const token = localStorage.getItem('customerToken');
  if (!token) {
    alert('Please login to checkout');
    window.location.href = '/cart-login.html';
    return;
  }
  
  closeCart();
  
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  
  // Fetch store settings for tax & shipping
  let taxRate = 0, shippingCost = 0, freeShippingThreshold = 0;
  try {
    const res = await fetch(`${API_BASE}/settings/public`);
    const s = await res.json();
    taxRate = parseFloat(s.taxRate) || 0;
    shippingCost = parseFloat(s.shippingCost) || 0;
    freeShippingThreshold = parseFloat(s.freeShippingThreshold) || 0;
  } catch (e) {}
  
  const tax = subtotal * (taxRate / 100);
  const shipping = subtotal >= freeShippingThreshold && freeShippingThreshold > 0 ? 0 : shippingCost;
  const total = subtotal + tax + shipping;
  
  const orderData = {
    items: cart.map(cartItemToOrderItem),
    subtotal,
    tax,
    shipping,
    total
  };
  
  try {
    const response = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(orderData)
    });
    
    if (response.ok) {
      cart = [];
      localStorage.setItem('cart', JSON.stringify(cart));
      updateCartCount();
      alert('Order placed successfully! You can view it in your account.');
      window.location.href = '/profile.html';
    } else {
      alert('Failed to place order. Please try again.');
    }
  } catch (error) {
    console.error('Checkout error:', error);
    alert('Connection error. Please try again.');
  }
}

function viewCartProducts() {
  window.location.href = '/cart-products.html';
}

function addProductViewLinks(root) {
  const scope = root || document;
  scope.querySelectorAll('.product-card').forEach(card => {
    if (card.querySelector('.product-view-link')) return;
    const button = card.querySelector('.add-to-cart');
    const id = button && button.dataset.id;
    if (!id) return;
    const info = card.querySelector('.product-info') || card;
    const link = document.createElement('a');
    link.className = 'product-view-link';
    link.href = 'product.html?id=' + encodeURIComponent(id);
    link.textContent = 'View Details';
    info.appendChild(link);
  });
}

document.addEventListener('DOMContentLoaded', function() {
  addProductViewLinks(document);
  if (typeof MutationObserver === 'function') {
    const observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        mutation.addedNodes.forEach(function(node) {
          if (node.nodeType === 1) addProductViewLinks(node);
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
});

function goToCheckout() {
  const authToken = localStorage.getItem('customerToken');
  if (!authToken) {
    window.location.href = '/cart-login.html';
  } else {
    checkout();
  }
}

window.onclick = function(event) {
  if (event.target.classList.contains('modal')) {
    event.target.classList.remove('show');
  }
};

// Search functionality
function performSearch() {
  const searchInput = document.getElementById('search-input');
  if (searchInput && searchInput.value.trim()) {
    window.location.href = `/shop.html?search=${encodeURIComponent(searchInput.value.trim())}`;
  } else {
    window.location.href = '/shop.html';
  }
}

// Allow search on Enter key
document.addEventListener('DOMContentLoaded', function() {
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        performSearch();
      }
    });
  }
});

// Newsletter subscription
function subscribeNewsletter(e) {
  e.preventDefault();
  const email = e.target.querySelector('input[type="email"]').value;
  if (email) {
    alert('Thank you for subscribing!');
    e.target.reset();
  }
}

// Hero page-flip slider
function initHeroSlider() {
  const slider = document.getElementById('heroSlider');
  if (!slider) return;
  const slides = Array.from(slider.querySelectorAll('.banner-slide'));
  const dots = Array.from(slider.querySelectorAll('.banner-dot'));
  if (slides.length < 2) return;

  let index = 0;
  let timer = null;
  let busy = false;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function show(nextIndex) {
    if (busy || nextIndex === index) return;
    busy = true;
    const current = slides[index];
    const next = slides[nextIndex];
    next.classList.add('active');
    current.classList.remove('active');
    current.classList.add('leaving');
    dots.forEach((dot, i) => dot.classList.toggle('active', i === nextIndex));
    index = nextIndex;
    setTimeout(function () {
      current.classList.remove('leaving');
      busy = false;
    }, reduceMotion ? 220 : 600);
  }

  function nextSlide() {
    show((index + 1) % slides.length);
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function start() {
    stop();
    if (reduceMotion) return;
    timer = setInterval(nextSlide, 5200);
  }

  dots.forEach(function (dot, i) {
    dot.addEventListener('click', function () {
      show(i);
      start();
    });
  });

  slider.addEventListener('mouseenter', stop);
  slider.addEventListener('mouseleave', start);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else start();
  });

  start();
}

document.addEventListener('DOMContentLoaded', initHeroSlider);

// Mobile menu toggle
function toggleMobileMenu() {
  const mobileNav = document.getElementById('mobileNav');
  if (mobileNav) {
    mobileNav.classList.toggle('active');
  }
}

// Load footer from settings
function loadFooter() {
  const storeNameEl = document.getElementById('footer-store-name');
  const taglineEl = document.getElementById('footer-tagline');
  const socialContainer = document.getElementById('footer-social');
  const addressEl = document.getElementById('footer-address');
  const phoneEl = document.getElementById('footer-phone');
  const emailEl = document.getElementById('footer-email');
  const yearEl = document.getElementById('footer-year');
  const companyEl = document.getElementById('footer-company');

  if (!storeNameEl && !addressEl) return;

  fetch(`${API_BASE}/settings/public`)
    .then(r => r.json())
    .then(s => {
      if (storeNameEl) storeNameEl.textContent = s.storeName || 'Aisha Beauty';
      if (taglineEl) taglineEl.textContent = 'Your trusted destination for premium fashion and lifestyle products.';
      if (companyEl) companyEl.textContent = s.storeName || 'Aisha Beauty';
      if (yearEl) yearEl.textContent = new Date().getFullYear();
      if (addressEl) addressEl.textContent = s.storeAddress || '';
      if (phoneEl) phoneEl.textContent = s.storePhone || '';
      if (emailEl) emailEl.textContent = s.storeEmail || '';

      if (socialContainer) {
        const platforms = [
          { key: 'socialFacebook', icon: 'fab fa-facebook-f' },
          { key: 'socialTwitter', icon: 'fab fa-twitter' },
          { key: 'socialInstagram', icon: 'fab fa-instagram' },
          { key: 'socialYoutube', icon: 'fab fa-youtube' }
        ];
        const links = platforms
          .filter(p => s[p.key])
          .map(p => `<a href="${s[p.key]}" target="_blank" rel="noopener"><i class="${p.icon}"></i></a>`)
          .join('');
        if (links) {
          socialContainer.innerHTML = links;
        } else {
          socialContainer.innerHTML = `
            <a href="#"><i class="fab fa-facebook-f"></i></a>
            <a href="#"><i class="fab fa-twitter"></i></a>
            <a href="#"><i class="fab fa-instagram"></i></a>
            <a href="#"><i class="fab fa-youtube"></i></a>
          `;
        }
      }
    })
    .catch(() => {});
}

// Run on every page
document.addEventListener('DOMContentLoaded', loadFooter);
