const API_BASE = 'http://localhost:5000/api';
let currentUser = null;
let authToken = localStorage.getItem('token');
let productUploadedImages = [];
let editingColorValue = null;
let editingOption = null;

document.addEventListener('DOMContentLoaded', function () {
  checkAuth();

  document.getElementById('login-form')?.addEventListener('submit', handleLogin);
  document.getElementById('productForm')?.addEventListener('submit', handleProductSubmit);
  document.getElementById('productImageFiles')?.addEventListener('change', handleProductImageFiles);
  document.getElementById('productCategory')?.addEventListener('change', toggleClothingOptions);
  document.getElementById('productSizeType')?.addEventListener('change', toggleSizeType);
  document.getElementById('productAddPickedColor')?.addEventListener('click', addPickedColor);
  document.getElementById('productCancelColorEdit')?.addEventListener('click', resetColorEditor);
  document.querySelectorAll('.option-cancel-btn[data-cancel-option]').forEach(btn => {
    btn.addEventListener('click', resetOptionEditor);
  });
  document.getElementById('clothingOptions')?.addEventListener('click', handleClothingOptionAction);
  document.getElementById('productColorName')?.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addPickedColor();
    }
  });
  document.querySelectorAll('.option-add-btn[data-option-input]').forEach(btn => {
    btn.addEventListener('click', function() {
      addManualOptions(this.dataset.optionInput, this.dataset.optionGroup, this.dataset.optionClass);
    });
  });
  document.querySelectorAll('.option-custom-input').forEach(input => {
    input.addEventListener('keydown', function(e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const btn = this.closest('.option-add-row')?.querySelector('.option-add-btn');
      if (btn) btn.click();
    });
  });
  document.getElementById('settings-form')?.addEventListener('submit', handleSettingsSubmit);
  document.getElementById('account-form')?.addEventListener('submit', handleAccountSubmit);
  document.getElementById('userForm')?.addEventListener('submit', handleUserSubmit);
});

async function checkAuth() {
  if (authToken) {
    try {
      const response = await fetch(`${API_BASE}/auth/me`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (response.ok) {
        currentUser = await response.json();
        showAdminPanel();
        return;
      }
    } catch (error) {
      console.error('Auth check failed:', error);
    }
  }
  showLogin();
}

function showLogin() {
  document.getElementById('login-overlay').classList.add('active');
  document.getElementById('user-profile').style.display = 'none';
}

function showAdminPanel() {
  document.getElementById('login-overlay').classList.remove('active');
  document.getElementById('user-profile').style.display = 'flex';
  document.getElementById('user-name').textContent = currentUser.name || currentUser.username;

  if (currentUser.role === 'admin') {
    document.getElementById('nav-users').style.display = 'block';
  }

  setupNavigation();
  loadDashboard();
  loadAdminNotifications();
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');

  try {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (response.ok) {
      authToken = data.token;
      currentUser = data.user;
      localStorage.setItem('token', authToken);
      errorEl.textContent = '';
      showAdminPanel();
    } else {
      errorEl.textContent = data.message || 'Login failed';
    }
  } catch (error) {
    errorEl.textContent = 'Connection error';
  }
}

function logout() {
  localStorage.removeItem('token');
  authToken = null;
  currentUser = null;
  document.getElementById('nav-users').style.display = 'none';
  showLogin();
  document.getElementById('login-form').reset();
}

// ==================== NAVIGATION ====================
function setupNavigation() {
  const navLinks = document.querySelectorAll('.admin-nav a[data-section]');
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const section = link.dataset.section;
      if (section === 'users' && currentUser?.role !== 'admin') {
        alert('Admin access required');
        return;
      }
      switchSection(section);
    });
  });
}

function switchSection(section) {
  document.querySelectorAll('.admin-nav a').forEach(a => a.classList.remove('active'));
  document.querySelector(`.admin-nav a[data-section="${section}"]`)?.classList.add('active');

  document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
  document.getElementById(section)?.classList.add('active');

  const titles = {
    dashboard: 'Dashboard',
    products: 'Product Management',
    orders: 'Order Management',
    customers: 'Customer Management',
    messages: 'Customer Messages',
    suppliers: 'Supplier Applications',
    categories: 'Category Management',
    analytics: 'Analytics',
    users: 'User Management',
    account: 'My Account',
    settings: 'Store Settings'
  };
  document.getElementById('page-title').textContent = titles[section] || 'Dashboard';

  switch (section) {
    case 'dashboard': loadDashboard(); break;
    case 'products': loadProducts(); break;
    case 'orders': loadOrders(); break;
    case 'customers': loadCustomers(); break;
    case 'messages': loadMessages(); break;
    case 'suppliers': loadSuppliers(); break;
    case 'categories': loadCategories(); break;
    case 'analytics': loadAnalytics(); break;
    case 'users': loadUsers(); break;
    case 'account': loadAccount(); break;
    case 'settings': loadSettings(); break;
  }
}

// ==================== API HELPERS ====================
async function authFetch(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${authToken}`
    }
  });
  if (response.status === 401) {
    logout();
    throw new Error('Session expired');
  }
  return response;
}

// ==================== DASHBOARD ====================
async function loadDashboard() {
  try {
    const [statsRes, ordersRes, productsRes] = await Promise.all([
      authFetch(`${API_BASE}/admin/stats`),
      authFetch(`${API_BASE}/admin/orders`),
      authFetch(`${API_BASE}/products`)
    ]);

    const stats = await statsRes.json();
    const orders = await ordersRes.json();
    const products = await productsRes.json();

    updateStatsCards(stats);
    displayOrdersTable(orders.slice(0, 5), 'dashboard-orders-table');
    displayProductPhotos(products.slice(0, 8));
  } catch (error) {
    console.error('Error loading dashboard:', error);
  }
}

function displayProductPhotos(products) {
  const container = document.getElementById('dashboard-product-photos');
  if (!container) return;

  container.innerHTML = products.map(product => `
    <div class="product-photo-card">
      <img src="${product.images?.[0] || 'images/1.jpg'}" alt="${product.name}">
      <div class="product-photo-info">
        <h4>${product.name}</h4>
        <p>Stock: ${product.stock}</p>
      </div>
    </div>
  `).join('');
}

function updateStatsCards(stats) {
  const statNumbers = document.querySelectorAll('#dashboard .stat-number');
  if (statNumbers[0]) statNumbers[0].textContent = `$${(stats.monthlySales || 0).toLocaleString()}`;
  if (statNumbers[1]) statNumbers[1].textContent = (stats.totalCustomers || 0).toLocaleString();
  if (statNumbers[2]) statNumbers[2].textContent = (stats.totalProducts || 0).toLocaleString();
  if (statNumbers[3]) statNumbers[3].textContent = `$${(stats.totalValue || 0).toLocaleString()}`;
  if (document.getElementById('pending-orders')) {
    document.getElementById('pending-orders').textContent = stats.pendingOrders || 0;
  }
  if (document.getElementById('delivered-orders')) {
    document.getElementById('delivered-orders').textContent = stats.deliveredOrders || 0;
  }
}

// ==================== PRODUCTS ====================
async function loadProducts() {
  try {
    const response = await authFetch(`${API_BASE}/products`);
    const products = await response.json();
    displayProductsTable(products);
  } catch (error) {
    console.error('Error loading products:', error);
  }
}

function displayProductsTable(products) {
  const table = document.getElementById('products-table');
  if (!table) return;

  table.innerHTML = '';

  products.forEach(product => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${product._id?.substring(0, 8)}</td>
      <td>${product.name}</td>
      <td><span class="category-badge ${product.category}">${product.category}</span></td>
      <td>$${product.price.toFixed(2)}</td>
      <td>${product.stock}</td>
      <td>
        <span class="status ${getStockStatus(product.stock)}">
          ${getStockStatusText(product.stock)}
        </span>
      </td>
      <td>
        <button class="btn-action btn-edit" onclick="editProduct('${product._id}')">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn-action btn-delete" onclick="deleteProduct('${product._id}')">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    `;
    table.appendChild(row);
  });
}

function getStockStatus(stock) {
  if (stock > 20) return "active";
  if (stock > 0) return "low";
  return "out";
}

function getStockStatusText(stock) {
  if (stock > 20) return "In Stock";
  if (stock > 0) return "Low Stock";
  return "Out of Stock";
}

function renderProductImagePreview() {
  const container = document.getElementById('productImagePreview');
  if (!container) return;

  if (!productUploadedImages.length) {
    container.innerHTML = '';
    container.classList.remove('has-images');
    return;
  }

  container.classList.add('has-images');
  container.innerHTML = productUploadedImages.map((src, index) => `
    <div class="product-image-preview-item">
      <img src="${src}" alt="Product photo ${index + 1}">
      <button type="button" class="product-image-remove" onclick="removeProductUploadedImage(${index})" aria-label="Remove photo">&times;</button>
    </div>
  `).join('');
}

function removeProductUploadedImage(index) {
  productUploadedImages.splice(index, 1);
  renderProductImagePreview();
}

function handleProductImageFiles(event) {
  const input = event.target;
  const files = Array.from(input.files || []);
  if (!files.length) return;

  const maxUploaded = 20;
  const slots = Math.max(0, maxUploaded - productUploadedImages.length);
  if (slots === 0) {
    alert('You can upload up to ' + maxUploaded + ' photos per product.');
    input.value = '';
    return;
  }
  if (files.length > slots) {
    alert('Only ' + slots + ' more photo' + (slots === 1 ? '' : 's') + ' can be added.');
  }

  files.slice(0, slots).forEach(file => {
    if (!file.type || !file.type.startsWith('image/')) {
      alert(file.name + ' is not an image');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      alert(file.name + ' is too large (max 15MB)');
      return;
    }

    const reader = new FileReader();
    reader.onload = function(loadEvent) {
      const img = new Image();
      img.onload = function() {
        const max = 1000;
        let width = img.width;
        let height = img.height;
        if (width > max || height > max) {
          const scale = Math.min(max / width, max / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        productUploadedImages.push(canvas.toDataURL('image/jpeg', 0.82));
        renderProductImagePreview();
      };
      img.onerror = function() {
        alert('Could not read ' + file.name);
      };
      img.src = loadEvent.target.result;
    };
    reader.onerror = function() {
      alert('Could not read ' + file.name);
    };
    reader.readAsDataURL(file);
  });

  input.value = '';
}

function setCheckboxGroup(selector, values) {
  const selected = new Set((Array.isArray(values) ? values : []).map(value => String(value).toLowerCase()));
  document.querySelectorAll(selector).forEach(cb => {
    cb.checked = selected.has(String(cb.value).toLowerCase());
  });
}

function getCheckboxValues(selector) {
  return Array.from(document.querySelectorAll(selector)).map(cb => cb.value);
}

function parseOptionList(value) {
  return String(value || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

function mergeOptionLists() {
  const seen = new Set();
  const merged = [];
  Array.from(arguments).forEach(list => {
    (Array.isArray(list) ? list : []).forEach(value => {
      const text = String(value || '').trim();
      const key = text.toLowerCase();
      if (text && !seen.has(key)) {
        seen.add(key);
        merged.push(text);
      }
    });
  });
  return merged;
}

const ADMIN_COLOR_HEX = {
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

function adminColorName(value) {
  return String(value || '').split('|')[0].trim() || String(value || '').trim();
}

function adminColorHex(value) {
  const raw = String(value || '').trim();
  if (/^#[0-9a-f]{3,8}$/i.test(raw)) return raw;
  const explicit = String(value || '').split('|')[1];
  if (explicit && /^#[0-9a-f]{3,8}$/i.test(explicit.trim())) return explicit.trim();
  return ADMIN_COLOR_HEX[adminColorName(value).toLowerCase()] || '#cccccc';
}

function buildOptionCheckbox(className, value) {
  const label = document.createElement('label');
  label.className = 'size-label manual-option-label';
  label.dataset.optionValue = value;
  label.dataset.optionClass = className;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = className;
  checkbox.value = value;
  checkbox.checked = true;
  label.appendChild(checkbox);

  if (className === 'color-checkbox') {
    const swatch = document.createElement('span');
    swatch.className = 'color-swatch';
    swatch.style.background = adminColorHex(value);
    label.appendChild(swatch);
  }

  const text = document.createElement('span');
  text.className = 'manual-option-text';
  text.textContent = className === 'color-checkbox' ? adminColorName(value) : value;
  label.appendChild(text);

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'option-chip-btn option-edit-btn';
  editBtn.title = className === 'color-checkbox' ? 'Edit color' : 'Edit option';
  editBtn.setAttribute('aria-label', editBtn.title);
  editBtn.innerHTML = '<i class="fas fa-pen"></i>';
  label.appendChild(editBtn);

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'option-chip-btn option-remove-btn';
  removeBtn.title = 'Remove option';
  removeBtn.setAttribute('aria-label', 'Remove option');
  removeBtn.innerHTML = '<i class="fas fa-times"></i>';
  label.appendChild(removeBtn);

  return label;
}

function addOptionCheckbox(groupId, className, value) {
  const group = document.getElementById(groupId);
  const text = String(value || '').trim();
  if (!group || !text) return false;
  const key = (className === 'color-checkbox' ? adminColorName(text) : text).toLowerCase();
  const exists = Array.from(group.querySelectorAll('.' + className)).some(cb => {
    const existing = className === 'color-checkbox' ? adminColorName(cb.value) : String(cb.value);
    return existing.toLowerCase() === key;
  });
  if (exists) return false;
  group.appendChild(buildOptionCheckbox(className, text));
  return true;
}

function getTargetGroupId(className, value, fallbackGroupId) {
  if (className === 'size-checkbox') return /^\d+$/.test(String(value).trim()) ? 'numericSizesGroup' : 'letterSizesGroup';
  if (className === 'color-checkbox') return 'colorOptionsGroup';
  if (className === 'fit-checkbox') return 'fitOptionsGroup';
  if (className === 'length-checkbox') return 'lengthOptionsGroup';
  return fallbackGroupId;
}

function addManualOptionValue(value, className, groupId) {
  return addOptionCheckbox(getTargetGroupId(className, value, groupId), className, value);
}

function updateManualOptionLabel(label, className, newValue) {
  if (!label) return false;
  const text = String(newValue || '').trim();
  if (!text) return false;
  const fallbackGroupId = label.parent ? label.parent.id : '';
  const targetGroupId = getTargetGroupId(className, text, fallbackGroupId);
  const targetGroup = document.getElementById(targetGroupId);
  if (!targetGroup) return false;
  const key = (className === 'color-checkbox' ? adminColorName(text) : text).toLowerCase();
  const duplicate = Array.from(targetGroup.querySelectorAll('.' + className)).some(cb => {
    if (label.contains(cb)) return false;
    const existing = className === 'color-checkbox' ? adminColorName(cb.value) : String(cb.value);
    return existing.toLowerCase() === key;
  });
  if (duplicate) {
    alert('This option is already added.');
    return false;
  }
  const oldCheckbox = label.querySelector('.' + className);
  const wasChecked = oldCheckbox ? oldCheckbox.checked : true;
  label.remove();
  if (!addOptionCheckbox(targetGroupId, className, text)) return false;
  const newLabel = Array.from(targetGroup.querySelectorAll('.manual-option-label')).find(item => item.dataset.optionValue === text);
  if (newLabel) {
    const newCheckbox = newLabel.querySelector('.' + className);
    if (newCheckbox) newCheckbox.checked = wasChecked;
  }
  return true;
}

function addManualOptions(inputId, groupId, className) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const values = parseOptionList(input.value);
  if (!values.length) {
    input.focus();
    return;
  }

  if (editingOption && editingOption.inputId === inputId) {
    const [first, ...rest] = values;
    if (first && !updateManualOptionLabel(editingOption.label, className, first)) return;
    rest.forEach(value => addManualOptionValue(value, className, groupId));
    resetOptionEditor();
    return;
  }

  values.forEach(value => addManualOptionValue(value, className, groupId));
  input.value = '';
}

function getOptionAddButton(inputId) {
  return Array.from(document.querySelectorAll('.option-add-btn')).find(btn => btn.dataset.optionInput === inputId) || null;
}

function getOptionCancelButton(inputId) {
  return Array.from(document.querySelectorAll('.option-cancel-btn')).find(btn => btn.dataset.cancelOption === inputId) || null;
}

function resetOptionEditor() {
  const inputId = editingOption ? editingOption.inputId : null;
  editingOption = null;
  document.querySelectorAll('.option-add-btn').forEach(btn => {
    if (btn.dataset.optionInput) btn.textContent = 'Add';
  });
  document.querySelectorAll('.option-cancel-btn').forEach(btn => {
    if (btn.dataset.cancelOption) btn.style.display = 'none';
  });
  document.querySelectorAll('.manual-option-label.option-editing').forEach(label => {
    label.classList.remove('option-editing');
  });
  if (inputId) {
    const input = document.getElementById(inputId);
    if (input) input.value = '';
  }
}

function startEditManualOption(label) {
  if (!label) return;
  const className = label.dataset.optionClass;
  const inputId = {
    'size-checkbox': 'productCustomSizes',
    'fit-checkbox': 'productCustomFits',
    'length-checkbox': 'productCustomLengths'
  }[className];
  if (!inputId) return;
  resetColorEditor();
  resetOptionEditor();
  editingOption = { label, inputId, className };
  const input = document.getElementById(inputId);
  if (input) {
    input.value = label.dataset.optionValue || '';
    input.focus();
  }
  const addBtn = getOptionAddButton(inputId);
  if (addBtn) addBtn.textContent = 'Update';
  const cancelBtn = getOptionCancelButton(inputId);
  if (cancelBtn) cancelBtn.style.display = 'inline-flex';
  label.classList.add('option-editing');
}

function findManualColorLabel(value) {
  const group = document.getElementById('colorOptionsGroup');
  if (!group) return null;
  return Array.from(group.querySelectorAll('.manual-option-label')).find(label => label.dataset.optionValue === value) || null;
}

function startEditManualColor(label) {
  if (!label) return;
  resetOptionEditor();
  const value = label.dataset.optionValue || '';
  editingColorValue = value;
  const nameInput = document.getElementById('productColorName');
  const picker = document.getElementById('productColorPicker');
  if (nameInput) nameInput.value = adminColorName(value);
  if (picker) picker.value = adminColorHex(value);
  const addBtn = document.getElementById('productAddPickedColor');
  if (addBtn) addBtn.textContent = 'Update Color';
  const cancelBtn = document.getElementById('productCancelColorEdit');
  if (cancelBtn) cancelBtn.style.display = 'inline-flex';
  document.querySelectorAll('.manual-option-label.color-editing').forEach(item => item.classList.remove('color-editing'));
  label.classList.add('color-editing');
  if (nameInput) nameInput.focus();
}

function resetColorEditor() {
  editingColorValue = null;
  const addBtn = document.getElementById('productAddPickedColor');
  if (addBtn) addBtn.textContent = 'Add Color';
  const cancelBtn = document.getElementById('productCancelColorEdit');
  if (cancelBtn) cancelBtn.style.display = 'none';
  const nameInput = document.getElementById('productColorName');
  if (nameInput) nameInput.value = '';
  const picker = document.getElementById('productColorPicker');
  if (picker) picker.value = '#000000';
  document.querySelectorAll('.manual-option-label.color-editing').forEach(label => label.classList.remove('color-editing'));
}

function handleClothingOptionAction(e) {
  const editBtn = e.target.closest('.option-edit-btn');
  if (editBtn) {
    e.preventDefault();
    e.stopPropagation();
    const label = editBtn.closest('.manual-option-label');
    if (!label) return;
    if (label.dataset.optionClass === 'color-checkbox') startEditManualColor(label);
    else startEditManualOption(label);
    return;
  }
  const removeBtn = e.target.closest('.option-remove-btn');
  if (removeBtn) {
    e.preventDefault();
    e.stopPropagation();
    const label = removeBtn.closest('.manual-option-label');
    if (!label) return;
    if (editingColorValue && label.dataset.optionValue === editingColorValue) resetColorEditor();
    if (editingOption && editingOption.label === label) resetOptionEditor();
    label.remove();
  }
}

function addPickedColor() {
  const nameInput = document.getElementById('productColorName');
  const picker = document.getElementById('productColorPicker');
  if (!nameInput || !picker) return;
  const hex = picker.value || '#000000';
  const name = nameInput.value.trim() || hex;
  const value = name + '|' + hex;

  if (editingColorValue) {
    const label = findManualColorLabel(editingColorValue);
    if (label) {
      const group = document.getElementById('colorOptionsGroup');
      const key = name.toLowerCase();
      const duplicate = Array.from(group.querySelectorAll('.color-checkbox')).some(cb => {
        if (label.contains(cb)) return false;
        return adminColorName(cb.value).toLowerCase() === key;
      });
      if (duplicate) {
        alert('This color is already added.');
        return;
      }
      const oldCheckbox = label.querySelector('.color-checkbox');
      const wasChecked = oldCheckbox ? oldCheckbox.checked : true;
      const newLabel = buildOptionCheckbox('color-checkbox', value);
      const newCheckbox = newLabel.querySelector('.color-checkbox');
      if (newCheckbox) newCheckbox.checked = wasChecked;
      label.replaceWith(newLabel);
      resetColorEditor();
      return;
    }
  }

  if (!addOptionCheckbox('colorOptionsGroup', 'color-checkbox', value)) {
    alert('This color is already added.');
    return;
  }
  resetColorEditor();
}

function ensureSizeCheckboxes(values) {
  (Array.isArray(values) ? values : []).forEach(value => {
    const targetGroup = /^\d+$/.test(String(value).trim()) ? 'numericSizesGroup' : 'letterSizesGroup';
    addOptionCheckbox(targetGroup, 'size-checkbox', value);
  });
}

function ensureOptionCheckboxes(groupId, className, values) {
  (Array.isArray(values) ? values : []).forEach(value => addOptionCheckbox(groupId, className, value));
}

function clearManualOptionCheckboxes() {
  resetColorEditor();
  resetOptionEditor();
  document.querySelectorAll('.manual-option-label').forEach(label => label.remove());
}

function inferSizeType(values) {
  const list = Array.isArray(values) ? values.map(value => String(value).trim()).filter(Boolean) : [];
  if (!list.length) return 'both';
  let hasLetters = false;
  let hasNumbers = false;
  list.forEach(value => {
    if (/^\d+$/.test(value)) hasNumbers = true;
    else hasLetters = true;
  });
  if (hasLetters && hasNumbers) return 'both';
  if (hasNumbers) return 'numbers';
  return 'letters';
}

function toggleSizeType() {
  const type = document.getElementById('productSizeType')?.value || 'both';
  const letter = document.getElementById('letterSizesWrapper');
  const numeric = document.getElementById('numericSizesWrapper');
  if (letter) {
    const hide = type === 'numbers';
    letter.style.display = hide ? 'none' : 'block';
    if (hide) letter.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = false; });
  }
  if (numeric) {
    const hide = type === 'letters';
    numeric.style.display = hide ? 'none' : 'block';
    if (hide) numeric.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = false; });
  }
}

function setCustomOptions(inputId, values, defaultValues) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const defaults = new Set((defaultValues || []).map(value => String(value).toLowerCase()));
  const custom = (Array.isArray(values) ? values : []).filter(value => !defaults.has(String(value).toLowerCase()));
  input.value = custom.join(', ');
}

function toggleClothingOptions() {
  const container = document.getElementById('clothingOptions');
  const category = document.getElementById('productCategory')?.value;
  if (!container) return;
  const show = category === 'men' || category === 'women';
  container.style.display = show ? 'block' : 'none';
  if (!show) {
    container.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.checked = false;
    });
    clearManualOptionCheckboxes();
    const sizeType = document.getElementById('productSizeType');
    if (sizeType) sizeType.value = 'both';
    toggleSizeType();
    ['productCustomSizes', 'productCustomColors', 'productCustomFits', 'productCustomLengths'].forEach(id => {
      const input = document.getElementById(id);
      if (input) input.value = '';
    });
  }
}

function openProductModal(product = null) {
  const modal = document.getElementById('productModal');
  const title = document.getElementById('modal-title');
  const submitBtn = document.getElementById('product-submit-btn');
  const form = document.getElementById('productForm');

  form.reset();
  document.getElementById('productId').value = '';

  if (product) {
    title.textContent = 'Edit Product';
    submitBtn.textContent = 'Update Product';
    document.getElementById('productId').value = product._id;
    document.getElementById('productName').value = product.name;
    document.getElementById('productDescription').value = product.description || '';
    document.getElementById('productPrice').value = product.price;
    document.getElementById('productStock').value = product.stock;
    document.getElementById('productCategory').value = product.category;
    const existingImages = Array.isArray(product.images) ? product.images : [];
    const imageUrls = existingImages.filter(image => !String(image).startsWith('data:'));
    productUploadedImages = existingImages.filter(image => String(image).startsWith('data:'));
    document.getElementById('productImages').value = imageUrls.join('\n');
    renderProductImagePreview();
    document.getElementById('productFeatured').checked = product.featured || false;
    document.getElementById('productNewArrival').checked = product.newArrival || false;
    document.getElementById('productOnSale').checked = product.onSale || false;
    document.getElementById('productDiscount').value = product.discount || 0;
    clearManualOptionCheckboxes();
    const sizeType = document.getElementById('productSizeType');
    if (sizeType) sizeType.value = inferSizeType(product.sizes);
    toggleSizeType();
    ensureSizeCheckboxes(product.sizes);
    ensureOptionCheckboxes('colorOptionsGroup', 'color-checkbox', product.colors);
    ensureOptionCheckboxes('fitOptionsGroup', 'fit-checkbox', product.fits);
    ensureOptionCheckboxes('lengthOptionsGroup', 'length-checkbox', product.lengths);
    setCheckboxGroup('.size-checkbox', product.sizes);
    setCheckboxGroup('.color-checkbox', product.colors);
    setCheckboxGroup('.fit-checkbox', product.fits);
    setCheckboxGroup('.length-checkbox', product.lengths);
    setCustomOptions('productCustomSizes', product.sizes, getCheckboxValues('.size-checkbox'));
    setCustomOptions('productCustomColors', product.colors, getCheckboxValues('.color-checkbox'));
    setCustomOptions('productCustomFits', product.fits, getCheckboxValues('.fit-checkbox'));
    setCustomOptions('productCustomLengths', product.lengths, getCheckboxValues('.length-checkbox'));
    toggleClothingOptions();
  } else {
    title.textContent = 'Add New Product';
    submitBtn.textContent = 'Add Product';
    productUploadedImages = [];
    renderProductImagePreview();
    document.getElementById('productFeatured').checked = false;
    document.getElementById('productNewArrival').checked = true;
    document.getElementById('productOnSale').checked = false;
    document.getElementById('productDiscount').value = 0;
    clearManualOptionCheckboxes();
    const sizeType = document.getElementById('productSizeType');
    if (sizeType) sizeType.value = 'both';
    toggleSizeType();
    document.getElementById('productColorName').value = '';
    document.getElementById('productColorPicker').value = '#000000';
    ['productCustomSizes', 'productCustomColors', 'productCustomFits', 'productCustomLengths'].forEach(id => {
      const input = document.getElementById(id);
      if (input) input.value = '';
    });
    toggleClothingOptions();
  }

  modal.style.display = 'flex';
}

function closeModal() {
  document.getElementById('productModal').style.display = 'none';
  document.getElementById('productForm').reset();
  document.getElementById('productId').value = '';
  document.querySelectorAll('.size-checkbox, .color-checkbox, .fit-checkbox, .length-checkbox').forEach(cb => cb.checked = false);
  clearManualOptionCheckboxes();
  const sizeType = document.getElementById('productSizeType');
  if (sizeType) sizeType.value = 'both';
  toggleSizeType();
  toggleClothingOptions();
  productUploadedImages = [];
  renderProductImagePreview();
}

async function handleProductSubmit(e) {
  e.preventDefault();

  const productId = document.getElementById('productId').value;
  const imagesText = document.getElementById('productImages').value;
  const imageUrls = imagesText ? imagesText.split('\n').map(url => url.trim()).filter(url => url) : [];
  const images = imageUrls.concat(productUploadedImages);

  const name = document.getElementById('productName').value;
  const description = document.getElementById('productDescription').value;
  const manualCategory = document.getElementById('productCategory').value;

  // Auto-detect category based on product name and description
  const category = detectCategory(name, description, manualCategory);

  const sizes = mergeOptionLists(
    getCheckboxValues('.size-checkbox:checked'),
    parseOptionList(document.getElementById('productCustomSizes')?.value)
  );
  const colors = mergeOptionLists(
    getCheckboxValues('.color-checkbox:checked'),
    parseOptionList(document.getElementById('productCustomColors')?.value)
  );
  const fits = mergeOptionLists(
    getCheckboxValues('.fit-checkbox:checked'),
    parseOptionList(document.getElementById('productCustomFits')?.value)
  );
  const lengths = mergeOptionLists(
    getCheckboxValues('.length-checkbox:checked'),
    parseOptionList(document.getElementById('productCustomLengths')?.value)
  );

  const productData = {
    name: name,
    description: description,
    price: parseFloat(document.getElementById('productPrice').value),
    stock: parseInt(document.getElementById('productStock').value),
    category: category,
    images: images,
    sizes: sizes,
    colors: colors,
    fits: fits,
    lengths: lengths,
    featured: document.getElementById('productFeatured').checked,
    newArrival: document.getElementById('productNewArrival').checked,
    onSale: document.getElementById('productOnSale').checked,
    discount: parseInt(document.getElementById('productDiscount').value) || 0
  };

  try {
    let response;
    if (productId) {
      response = await authFetch(`${API_BASE}/products/${productId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData)
      });
    } else {
      response = await authFetch(`${API_BASE}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData)
      });
    }

    if (response.ok) {
      closeModal();
      loadProducts();
      loadCategories();
      alert(productId ? 'Product updated successfully!' : 'Product added successfully!');
    } else {
      const error = await response.json();
      alert('Error: ' + (error.message || 'Failed to save product'));
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Error saving product');
  }
}

function detectCategory(name, description, manualCategory) {
  const text = (name + ' ' + description).toLowerCase();
  
  // Keywords for each category
  const categoryKeywords = {
    men: ['men', "men's", 'man', 'male', 'groom', 'suit', 'tie', 'dress shirt', 'polo', 'briefs', 'trunks', 'vest', 'blazer', 'jeans men', 'shirt men'],
    women: ['women', "women's", 'woman', 'female', 'lady', 'dress', 'blouse', 'skirt', 'gown', 'saree', 'hijab', 'lingerie', 'bra', 'panties', 'jeans women', 'leggings', 'crop top', 'tunic'],
    kids: ['kids', 'children', 'child', 'baby', 'boy', 'girl', 'infant', 'toddler', 'youth', 'little'],
    accessories: ['accessory', 'accessories', 'jewelry', 'jewellery', 'watch', 'sunglasses', 'bag', 'purse', 'wallet', 'belt', 'hat', 'cap', 'scarf', 'ring', 'necklace', 'earring', 'bracelet', 'chain', 'pendant', 'brooch', 'hair accessory'],
    perfumes: ['perfume', 'fragrance', 'scent', 'cologne', 'eau de parfum', 'body mist']
  };

  // Check manual category first
  if (manualCategory && manualCategory !== 'other') {
    return manualCategory;
  }

  // Auto-detect based on keywords
  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    for (const keyword of keywords) {
      if (text.includes(keyword)) {
        return category;
      }
    }
  }

  // Default category
  return 'other';
}

async function editProduct(productId) {
  try {
    const response = await authFetch(`${API_BASE}/products/${productId}`);
    const product = await response.json();
    openProductModal(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    alert('Error loading product');
  }
}

async function deleteProduct(productId) {
  if (confirm('Are you sure you want to delete this product?')) {
    try {
      const response = await authFetch(`${API_BASE}/products/${productId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        loadProducts();
        alert('Product deleted successfully!');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error deleting product');
    }
  }
}

// ==================== ORDERS ====================
async function loadOrders() {
  try {
    const response = await authFetch(`${API_BASE}/admin/orders`);
    const orders = await response.json();
    displayOrdersTable(orders, 'orders-table');
  } catch (error) {
    console.error('Error loading orders:', error);
  }
}

function displayOrdersTable(orders, tableId) {
  const table = document.getElementById(tableId);
  if (!table) return;

  table.innerHTML = '';

  orders.forEach(order => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${order.orderId || order._id?.substring(0, 8)}</td>
      <td>${order.customer?.name || 'Unknown'}</td>
      <td>${order.customer?.email || '-'}</td>
      <td>${new Date(order.orderDate).toLocaleDateString()}</td>
      <td>$${(order.totalAmount || 0).toFixed(2)}</td>
      <td>
        <span class="status ${order.status}">
          ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}
        </span>
      </td>
      <td>
        <button class="btn-action btn-view" onclick="viewOrder('${order._id}')">
          <i class="fas fa-eye"></i>
        </button>
        <button class="btn-action btn-edit" onclick="updateOrderStatus('${order._id}')">
          <i class="fas fa-edit"></i>
        </button>
      </td>
    `;
    table.appendChild(row);
  });
}

async function viewOrder(orderId) {
  try {
    const response = await authFetch(`${API_BASE}/orders/${orderId}`);
    const order = await response.json();

    const detailsHtml = `
      <div class="order-info">
        <p><strong>Order ID:</strong> ${order.orderId || order._id}</p>
        <p><strong>Customer:</strong> ${order.customer?.name || 'Unknown'}</p>
        <p><strong>Email:</strong> ${order.customer?.email || '-'}</p>
        <p><strong>Phone:</strong> ${order.customer?.phone || '-'}</p>
        <p><strong>Address:</strong> ${order.customer?.address || '-'}</p>
        <p><strong>Total:</strong> $${order.totalAmount?.toFixed(2)}</p>
        <p><strong>Status:</strong> ${order.status}</p>
        <p><strong>Payment:</strong> ${order.paymentMethod || 'N/A'}</p>
        <p><strong>Date:</strong> ${new Date(order.orderDate).toLocaleString()}</p>
      </div>
      <h4>Items:</h4>
      <ul class="order-items">
        ${order.items?.map(item => `
          <li>${adminEsc(item.name)}${item.variantLabel ? ' - ' + adminEsc(item.variantLabel) : ''} x${item.quantity} - $${item.price}</li>
        `).join('') || '<li>No items</li>'}
      </ul>
    `;

    document.getElementById('order-details').innerHTML = detailsHtml;
    document.getElementById('orderModal').style.display = 'flex';
  } catch (error) {
    console.error('Error:', error);
    alert('Error loading order details');
  }
}

function closeOrderModal() {
  document.getElementById('orderModal').style.display = 'none';
}

async function updateOrderStatus(orderId) {
  const newStatus = prompt('Enter new status:\npending, processing, shipped, delivered, cancelled');
  if (newStatus && ['pending', 'processing', 'shipped', 'delivered', 'cancelled'].includes(newStatus.toLowerCase())) {
    try {
      const response = await authFetch(`${API_BASE}/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus.toLowerCase() })
      });

      if (response.ok) {
        loadOrders();
        loadDashboard();
        alert('Order status updated successfully!');
      } else {
        const err = await response.json();
        alert('Error: ' + (err.message || 'Failed to update status'));
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error updating order status');
    }
  } else if (newStatus) {
    alert('Invalid status');
  }
}

// ==================== CUSTOMERS ====================
async function loadCustomers() {
  try {
    const response = await authFetch(`${API_BASE}/admin/customers`);
    const customers = await response.json();
    displayCustomersTable(customers);
  } catch (error) {
    console.error('Error loading customers:', error);
  }
}

function displayCustomersTable(customers) {
  const table = document.getElementById('customers-table');
  if (!table) return;

  table.innerHTML = '';

  customers.forEach(customer => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${customer.name || 'Unknown'}</td>
      <td>${customer.email}</td>
      <td>${customer.phone || '-'}</td>
      <td>${customer.totalOrders}</td>
      <td>$${customer.totalSpent.toFixed(2)}</td>
      <td>${new Date(customer.lastOrder).toLocaleDateString()}</td>
      <td>
        <button class="btn-action btn-view" onclick="viewCustomerOrders('${customer.email}')" title="View orders">
          <i class="fas fa-history"></i>
        </button>
        <button class="btn-action btn-delete" onclick="deleteCustomer('${encodeURIComponent(customer.email)}')" title="Remove customer">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    `;
    table.appendChild(row);
  });
}

async function deleteCustomer(encodedEmail) {
  const email = decodeURIComponent(encodedEmail);
  if (!confirm(`Remove customer ${email}? This deletes their account and orders from the database.`)) {
    return;
  }

  try {
    const response = await authFetch(`${API_BASE}/admin/customers/${encodeURIComponent(email)}`, {
      method: 'DELETE'
    });
    const data = await response.json().catch(() => ({}));

    if (response.ok) {
      alert(`Customer removed. Orders deleted: ${data.deletedOrders ?? 0}`);
      loadCustomers();
      loadDashboard();
    } else {
      alert(data.message || 'Error removing customer');
    }
  } catch (error) {
    console.error('Error removing customer:', error);
    alert('Error removing customer');
  }
}

function viewCustomerOrders(email) {
  alert(`Order history for: ${email}`);
}

// ==================== MESSAGES ====================
let adminMessages = [];

function adminEsc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function loadAdminNotifications() {
  try {
    const response = await authFetch(`${API_BASE}/admin/notifications`);
    if (!response.ok) return;
    const data = await response.json();
    const msgBadge = document.getElementById('nav-msg-badge');
    const supBadge = document.getElementById('nav-sup-badge');
    const newMessages = data.counts?.newMessages || 0;
    const pendingSuppliers = data.counts?.pendingSuppliers || 0;
    if (msgBadge) {
      msgBadge.textContent = newMessages;
      msgBadge.style.display = newMessages ? 'inline-block' : 'none';
    }
    if (supBadge) {
      supBadge.textContent = pendingSuppliers;
      supBadge.style.display = pendingSuppliers ? 'inline-block' : 'none';
    }
  } catch (error) {
    console.error('Notification load failed:', error);
  }
}

async function loadMessages() {
  const tbody = document.getElementById('support-messages-table');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="7">Loading...</td></tr>';
  try {
    const response = await authFetch(`${API_BASE}/admin/messages`);
    adminMessages = await response.json();
    displayMessages(Array.isArray(adminMessages) ? adminMessages : []);
  } catch (error) {
    tbody.innerHTML = '<tr><td colspan="7">Error loading messages</td></tr>';
  }
}

function displayMessages(messages) {
  const tbody = document.getElementById('support-messages-table');
  if (!tbody) return;
  if (!messages.length) {
    tbody.innerHTML = '<tr><td colspan="7">No customer messages yet.</td></tr>';
    return;
  }
  tbody.innerHTML = messages.map(msg => `
    <tr>
      <td>${adminEsc(msg.name)}</td>
      <td>${adminEsc(msg.email)}</td>
      <td>${adminEsc(msg.subject)}</td>
      <td>${adminEsc(msg.category || 'general')}</td>
      <td><span class="status ${adminEsc(msg.status)}">${adminEsc(msg.status)}</span></td>
      <td>${new Date(msg.createdAt).toLocaleDateString()}</td>
      <td>
        <button class="btn-action btn-view" onclick="viewMessage('${msg._id}')" title="View"><i class="fas fa-eye"></i></button>
        <button class="btn-action btn-edit" onclick="replyMessage('${msg._id}')" title="Reply"><i class="fas fa-reply"></i></button>
        <button class="btn-action btn-delete" onclick="deleteMessage('${msg._id}')" title="Delete"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

async function viewMessage(id) {
  const msg = adminMessages.find(item => item._id === id);
  if (!msg) return;
  alert(`From: ${msg.name} <${msg.email}>\nTopic: ${msg.category || 'general'}\nSubject: ${msg.subject}\n\n${msg.message}${msg.reply ? `\n\nReply sent:\n${msg.reply}` : ''}`);
  if (msg.status === 'new') {
    await setMessageStatus(id, 'read');
  }
}

async function setMessageStatus(id, status) {
  try {
    const response = await authFetch(`${API_BASE}/admin/messages/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (response.ok) {
      loadMessages();
      loadAdminNotifications();
    }
  } catch (error) {
    console.error('Error updating message:', error);
  }
}

async function replyMessage(id) {
  const msg = adminMessages.find(item => item._id === id);
  if (!msg) return;
  const reply = prompt(`Reply to ${msg.name} <${msg.email}>:`, msg.reply || '');
  if (reply === null) return;
  if (!reply.trim()) {
    alert('Reply cannot be empty.');
    return;
  }
  try {
    const response = await authFetch(`${API_BASE}/admin/messages/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: reply.trim() })
    });
    if (response.ok) {
      alert('Reply saved. The customer will see it in their Messages and Notifications.');
      loadMessages();
      loadAdminNotifications();
    } else {
      const data = await response.json().catch(() => ({}));
      alert(data.message || 'Error saving reply');
    }
  } catch (error) {
    alert('Error saving reply');
  }
}

async function deleteMessage(id) {
  if (!confirm('Delete this message permanently?')) return;
  try {
    const response = await authFetch(`${API_BASE}/admin/messages/${id}`, { method: 'DELETE' });
    if (response.ok) {
      loadMessages();
      loadAdminNotifications();
    } else {
      alert('Error deleting message');
    }
  } catch (error) {
    alert('Error deleting message');
  }
}

// ==================== SUPPLIERS ====================
let adminSuppliers = [];

async function loadSuppliers() {
  const tbody = document.getElementById('suppliers-table');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="7">Loading...</td></tr>';
  try {
    const response = await authFetch(`${API_BASE}/admin/suppliers`);
    adminSuppliers = await response.json();
    displaySuppliers(Array.isArray(adminSuppliers) ? adminSuppliers : []);
  } catch (error) {
    tbody.innerHTML = '<tr><td colspan="7">Error loading applications</td></tr>';
  }
}

function displaySuppliers(suppliers) {
  const tbody = document.getElementById('suppliers-table');
  if (!tbody) return;
  if (!suppliers.length) {
    tbody.innerHTML = '<tr><td colspan="7">No supplier applications yet.</td></tr>';
    return;
  }
  tbody.innerHTML = suppliers.map(item => `
    <tr>
      <td>${adminEsc(item.businessName)}</td>
      <td>${adminEsc(item.name)}${item.phone ? `<br><small>${adminEsc(item.phone)}</small>` : ''}</td>
      <td>${adminEsc(item.email)}</td>
      <td>${adminEsc(item.category || '-')}</td>
      <td><span class="status ${adminEsc(item.status)}">${adminEsc(item.status)}</span></td>
      <td>${new Date(item.createdAt).toLocaleDateString()}</td>
      <td>
        <button class="btn-action btn-view" onclick="viewSupplier('${item._id}')" title="View"><i class="fas fa-eye"></i></button>
        <button class="btn-action btn-approve" onclick="updateSupplierStatus('${item._id}', 'approved')" title="Approve"><i class="fas fa-check"></i></button>
        <button class="btn-action btn-reject" onclick="updateSupplierStatus('${item._id}', 'rejected')" title="Reject"><i class="fas fa-xmark"></i></button>
        <button class="btn-action btn-delete" onclick="deleteSupplier('${item._id}')" title="Delete"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

function viewSupplier(id) {
  const item = adminSuppliers.find(s => s._id === id);
  if (!item) return;
  alert(`Business: ${item.businessName}\nContact: ${item.name}\nEmail: ${item.email}\nPhone: ${item.phone || '-'}\nCity: ${item.city || '-'}\nCategory: ${item.category || '-'}\nWebsite: ${item.website || '-'}\nStatus: ${item.status}\n\n${item.message || 'No additional details.'}`);
}

async function updateSupplierStatus(id, status) {
  try {
    const response = await authFetch(`${API_BASE}/admin/suppliers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (response.ok) {
      loadSuppliers();
      loadAdminNotifications();
    } else {
      alert('Error updating application');
    }
  } catch (error) {
    alert('Error updating application');
  }
}

async function deleteSupplier(id) {
  if (!confirm('Delete this supplier application permanently?')) return;
  try {
    const response = await authFetch(`${API_BASE}/admin/suppliers/${id}`, { method: 'DELETE' });
    if (response.ok) {
      loadSuppliers();
      loadAdminNotifications();
    } else {
      alert('Error deleting application');
    }
  } catch (error) {
    alert('Error deleting application');
  }
}

// ==================== CATEGORIES ====================
let categoryProducts = [];

async function loadCategories() {
  try {
    const response = await authFetch(`${API_BASE}/products`);
    categoryProducts = await response.json();
    setupCategoryTabs();
    displayCategoryProducts('all');
  } catch (error) {
    console.error('Error loading categories:', error);
  }
}

function setupCategoryTabs() {
  document.querySelectorAll('.category-tab').forEach(tab => {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
      this.classList.add('active');
      displayCategoryProducts(this.dataset.category);
    });
  });
}

function displayCategoryProducts(category) {
  const grid = document.getElementById('category-products-grid');
  const noProducts = document.getElementById('no-category-products');
  if (!grid) return;

  let products = category === 'all'
    ? categoryProducts
    : categoryProducts.filter(p => p.category === category);

  if (products.length === 0) {
    grid.innerHTML = '';
    noProducts.style.display = 'block';
    return;
  }

  noProducts.style.display = 'none';
  grid.innerHTML = products.map(product => `
    <div class="category-product-card">
      <img src="${product.images?.[0] || 'images/1.jpg'}" alt="${product.name}">
      <div class="category-product-info">
        <h4>${product.name}</h4>
        <p class="category-badge ${product.category}">${product.category}</p>
        <p class="price">$${product.price.toFixed(2)}</p>
        <p class="stock">Stock: ${product.stock}</p>
        <div class="category-product-actions">
          <button class="btn-action btn-edit" onclick="editProductFromCategory('${product._id}')">
            <i class="fas fa-edit"></i> Edit
          </button>
          <button class="btn-action btn-delete" onclick="deleteProductFromCategory('${product._id}')">
            <i class="fas fa-trash"></i> Delete
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

function editProductFromCategory(productId) {
  switchSection('products');
  const product = categoryProducts.find(p => p._id === productId);
  if (product) {
    openProductModal(product);
  }
}

async function deleteProductFromCategory(productId) {
  if (!confirm('Are you sure you want to delete this product?')) return;

  try {
    const response = await authFetch(`${API_BASE}/products/${productId}`, {
      method: 'DELETE'
    });

    if (response.ok) {
      alert('Product deleted successfully');
      loadCategories();
      loadProducts();
    } else {
      alert('Error deleting product');
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Error deleting product');
  }
}

// ==================== ANALYTICS ====================
async function loadAnalytics() {
  try {
    const response = await authFetch(`${API_BASE}/admin/analytics`);
    const data = await response.json();
    displayAnalytics(data);
  } catch (error) {
    console.error('Error loading analytics:', error);
  }
}

function displayAnalytics(data) {
  if (document.getElementById('analytics-revenue')) {
    document.getElementById('analytics-revenue').textContent = `$${data.recentRevenue?.toLocaleString() || 0}`;
  }
  if (document.getElementById('analytics-orders')) {
    document.getElementById('analytics-orders').textContent = data.totalOrders || 0;
  }

  const statusGrid = document.getElementById('status-grid');
  if (statusGrid) {
    const statusColors = {
      pending: '#ffc107', processing: '#0dcaf0', shipped: '#6f42c1', delivered: '#198754', cancelled: '#dc3545'
    };

    statusGrid.innerHTML = Object.entries(data.statusCounts || {}).map(([status, count]) => `
      <div class="status-card" style="border-left: 4px solid ${statusColors[status]}">
        <h4>${status.charAt(0).toUpperCase() + status.slice(1)}</h4>
        <p class="status-count">${count}</p>
      </div>
    `).join('');
  }

  const topProductsTable = document.getElementById('top-products-table');
  if (topProductsTable && data.topProducts) {
    topProductsTable.innerHTML = data.topProducts.map(product => `
      <tr>
        <td>${product.name}</td>
        <td><span class="category-badge ${product.category}">${product.category}</span></td>
        <td>$${product.price.toFixed(2)}</td>
        <td>${product.stock}</td>
      </tr>
    `).join('');
  }
}

// ==================== USERS (Admin Only) ====================
async function loadUsers() {
  if (currentUser?.role !== 'admin') {
    alert('Admin access required');
    switchSection('dashboard');
    return;
  }

  try {
    const response = await authFetch(`${API_BASE}/auth/users`);
    const users = await response.json();
    displayUsersTable(users);
  } catch (error) {
    console.error('Error loading users:', error);
  }
}

function displayUsersTable(users) {
  const table = document.getElementById('users-table');
  if (!table) return;

  table.innerHTML = '';

  users.forEach(user => {
    const isCurrentUser = user._id === currentUser?._id;
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${user.username}</td>
      <td>${user.name || '-'}</td>
      <td>${user.email}</td>
      <td><span class="category-badge ${user.role}">${user.role}</span></td>
      <td>
        <button class="btn-action ${user.isActive ? 'btn-active' : 'btn-inactive'}" onclick="toggleUserStatus('${user._id}', ${!user.isActive})">
          <i class="fas ${user.isActive ? 'fa-check-circle' : 'fa-times-circle'}"></i>
          ${user.isActive ? 'Active' : 'Inactive'}
        </button>
      </td>
      <td>${user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}</td>
      <td>
        <button class="btn-action btn-edit" onclick="editUser('${user._id}')">
          <i class="fas fa-edit"></i>
        </button>
        ${!isCurrentUser ? `
        <button class="btn-action btn-delete" onclick="deleteUser('${user._id}')">
          <i class="fas fa-trash"></i>
        </button>
        ` : '<span style="color:#999;font-size:12px;">You</span>'}
      </td>
    `;
    table.appendChild(row);
  });
}

async function toggleUserStatus(userId, newStatus) {
  try {
    const response = await authFetch(`${API_BASE}/auth/users/${userId}/toggle`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: newStatus })
    });

    if (response.ok) {
      loadUsers();
      alert(`User ${newStatus ? 'activated' : 'deactivated'} successfully!`);
    } else {
      alert('Error updating user status');
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Error updating user status');
  }
}

function openUserModal(user = null) {
  const modal = document.getElementById('userModal');
  const title = document.getElementById('user-modal-title');
  const submitBtn = document.getElementById('user-submit-btn');
  const form = document.getElementById('userForm');
  const passwordGroup = document.getElementById('password-group');

  form.reset();
  document.getElementById('userId').value = '';

  if (user) {
    title.textContent = 'Edit User';
    submitBtn.textContent = 'Update User';
    document.getElementById('userId').value = user._id;
    document.getElementById('userUsername').value = user.username;
    document.getElementById('userName').value = user.name || '';
    document.getElementById('userEmail').value = user.email;
    document.getElementById('userRole').value = user.role;
    passwordGroup.style.display = 'none';
  } else {
    title.textContent = 'Add User';
    submitBtn.textContent = 'Add User';
    passwordGroup.style.display = 'block';
  }

  modal.style.display = 'flex';
}

function closeUserModal() {
  document.getElementById('userModal').style.display = 'none';
  document.getElementById('userForm').reset();
  document.getElementById('password-group').style.display = 'block';
}

async function editUser(userId) {
  try {
    const response = await authFetch(`${API_BASE}/auth/users`);
    const users = await response.json();
    const user = users.find(u => u._id === userId);
    if (user) openUserModal(user);
  } catch (error) {
    console.error('Error:', error);
    alert('Error loading user');
  }
}

async function deleteUser(userId) {
  if (confirm('Are you sure you want to delete this user? This removes them from the database.')) {
    try {
      const response = await authFetch(`${API_BASE}/auth/users/${userId}`, {
        method: 'DELETE'
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        loadUsers();
        alert('User deleted successfully!');
      } else {
        alert(data.message || 'Error deleting user');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error deleting user');
    }
  }
}

async function handleUserSubmit(e) {
  e.preventDefault();

  const userId = document.getElementById('userId').value;
  const userData = {
    username: document.getElementById('userUsername').value,
    name: document.getElementById('userName').value,
    email: document.getElementById('userEmail').value,
    role: document.getElementById('userRole').value
  };

  if (!userId) {
    userData.password = document.getElementById('userPassword').value;
    if (!userData.password) {
      alert('Password is required for new users');
      return;
    }
  }

  try {
    let response;
    if (userId) {
      response = await authFetch(`${API_BASE}/auth/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
    } else {
      response = await authFetch(`${API_BASE}/auth/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
    }

    if (response.ok) {
      closeUserModal();
      loadUsers();
      alert(userId ? 'User updated successfully!' : 'User added successfully!');
    } else {
      const error = await response.json();
      alert('Error: ' + (error.message || 'Failed to save user'));
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Error saving user');
  }
}

// ==================== ACCOUNT ====================
function loadAccount() {
  document.getElementById('account-name').value = currentUser.name || '';
  document.getElementById('account-email').value = currentUser.email || '';
  document.getElementById('account-phone').value = currentUser.phone || '';
}

async function handleAccountSubmit(e) {
  e.preventDefault();

  const name = document.getElementById('account-name').value;
  const phone = document.getElementById('account-phone').value;
  const currentPassword = document.getElementById('current-password').value;
  const newPassword = document.getElementById('new-password').value;
  const confirmPassword = document.getElementById('confirm-password').value;

  if (currentPassword || newPassword || confirmPassword) {
    if (!currentPassword || !newPassword || !confirmPassword) {
      alert('Please fill in all password fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      alert('New passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      alert('Password must be at least 6 characters');
      return;
    }

    try {
      const response = await authFetch(`${API_BASE}/auth/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword })
      });

      if (response.ok) {
        alert('Password updated successfully!');
        document.getElementById('current-password').value = '';
        document.getElementById('new-password').value = '';
        document.getElementById('confirm-password').value = '';
      } else {
        const error = await response.json();
        alert('Error: ' + (error.message || 'Failed to update password'));
        return;
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error updating password');
      return;
    }
  }

  try {
    const response = await authFetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone })
    });

    if (response.ok) {
      currentUser = await response.json();
      document.getElementById('user-name').textContent = currentUser.name || currentUser.username;
      alert('Profile updated successfully!');
    } else {
      const error = await response.json();
      alert('Error: ' + (error.message || 'Failed to update profile'));
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Error updating profile');
  }
}

// ==================== SETTINGS ====================
async function loadSettings() {
  try {
    const response = await authFetch(`${API_BASE}/admin/settings`);
    const settings = await response.json();
    populateSettingsForm(settings);
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

function populateSettingsForm(settings) {
  document.getElementById('storeName').value = settings.storeName || '';
  document.getElementById('storeEmail').value = settings.storeEmail || '';
  document.getElementById('storePhone').value = settings.storePhone || '';
  document.getElementById('storeAddress').value = settings.storeAddress || '';
  document.getElementById('currency').value = settings.currency || 'USD';
  document.getElementById('taxRate').value = settings.taxRate || 0;
  document.getElementById('shippingCost').value = settings.shippingCost || 0;
  document.getElementById('freeShippingThreshold').value = settings.freeShippingThreshold || 0;
  document.getElementById('orderEmail').checked = settings.notifications?.orderEmail || false;
  document.getElementById('orderSMS').checked = settings.notifications?.orderSMS || false;
  document.getElementById('marketingEmail').checked = settings.notifications?.marketingEmail || false;
}

async function handleSettingsSubmit(e) {
  e.preventDefault();

  const settings = {
    storeName: document.getElementById('storeName').value,
    storeEmail: document.getElementById('storeEmail').value,
    storePhone: document.getElementById('storePhone').value,
    storeAddress: document.getElementById('storeAddress').value,
    currency: document.getElementById('currency').value,
    taxRate: parseFloat(document.getElementById('taxRate').value),
    shippingCost: parseFloat(document.getElementById('shippingCost').value),
    freeShippingThreshold: parseFloat(document.getElementById('freeShippingThreshold').value),
    notifications: {
      orderEmail: document.getElementById('orderEmail').checked,
      orderSMS: document.getElementById('orderSMS').checked,
      marketingEmail: document.getElementById('marketingEmail').checked
    }
  };

  try {
    const response = await authFetch(`${API_BASE}/admin/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });

    if (response.ok) {
      alert('Settings saved successfully!');
    } else {
      alert('Error saving settings');
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Error saving settings');
  }
}

// Close modals when clicking outside
window.onclick = function (event) {
  const productModal = document.getElementById('productModal');
  const orderModal = document.getElementById('orderModal');
  const userModal = document.getElementById('userModal');
  if (event.target === productModal) closeModal();
  if (event.target === orderModal) closeOrderModal();
  if (event.target === userModal) closeUserModal();
};
