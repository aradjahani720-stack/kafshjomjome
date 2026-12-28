/**
 * Shop Application
 * Handles product display, cart management, and checkout
 */

// Product data (فارسی)
const PRODUCTS = [
  {
    id: 1,
    name: 'نیم‌بوت چرم ایرانی',
    category: 'نیم‌بوت',
    price: 450000,
    emoji: '👞',
  },
  {
    id: 2,
    name: 'نیم‌بوت مردانه اسپرت',
    category: 'نیم‌بوت',
    price: 380000,
    emoji: '👞',
  },
  {
    id: 3,
    name: 'جردن اصل',
    category: 'جردن',
    price: 820000,
    image: "./images/IMG_0400.jpeg"  ,
  },
  {
    id: 4,
    name: 'جردن کپی 1:1',
    category: 'جردن',
    price: 320000,
    emoji: '👟',
  },
  {
    id: 5,
    name: 'بوت بلند زمستانی',
    category: 'بوت بلند',
    price: 650000,
    emoji: '🥾',
  },
  {
    id: 6,
    name: 'بوت بلند چرم سوخته',
    category: 'بوت بلند',
    price: 720000,
    emoji: '🥾',
  },
  {
    id: 7,
    name: 'کفش طبی ارتوپدی',
    category: 'کفش طبی',
    price: 580000,
    emoji: '👞',
  },
  {
    id: 8,
    name: 'کفش طبی پیاده‌روی',
    category: 'کفش طبی',
    price: 520000,
    emoji: '👞',
  },
  {
    id: 9,
    name: 'کتونی سفید تمیز',
    category: 'کتونی',
    price: 420000,
    emoji: '👟',
  },
  {
    id: 10,
    name: 'کتونی کلاسیک رنگ‌بندی',
    category: 'کتونی',
    price: 380000,
    emoji: '👟',
  },
];

const SIZES = ['37', '38', '39', '40'];
const API_BASE = 'https://kafshjomjome.onrender.com/api';


// State
let cart = [];
let currentUser = null;
let selectedProduct = null;

// DOM Elements
const grid = document.getElementById('grid');
const tabs = document.getElementById('tabs');
const cartFab = document.getElementById('cartFab');
const cartCount = document.getElementById('cartCount');
const sizeModal = document.getElementById('sizeModal');
const cartModal = document.getElementById('cartModal');
const toastsContainer = document.getElementById('toasts');
const userNameEl = document.getElementById('userName');
const logoutBtn = document.getElementById('logoutBtn');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await checkAuth();
  renderCategories();
  renderProducts('نیم‌بوت');
  attachEventListeners();
});

/**
 * Check if user is authenticated
 */
async function checkAuth() {
  const token = localStorage.getItem('token');
  if (!token) {
    console.warn('توکن یافت نشد. به صفحهٔ ورود منتقل می‌شود...');
    window.location.href = '/';
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/auth/verify`, {
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'same-origin',
    });

    if (!response.ok) {
      console.error(`خطای احراز هویت: ${response.status} ${response.statusText}`);
      const errorData = await response.json().catch(() => null);
      console.error('جزئیات خطا:', errorData);
      localStorage.removeItem('token');
      window.location.href = '/';
      return;
    }

    const data = await response.json();
    console.log('تایید احراز هویت موفق:', data);
    
    if (!data.user) {
      console.error('کاربر در پاسخ یافت نشد:', data);
      localStorage.removeItem('token');
      window.location.href = '/';
      return;
    }
    
    currentUser = data.user;
    userNameEl.textContent = currentUser.phone || 'کاربر';
  } catch (error) {
    console.error('خطا در تایید احراز هویت:', error);
    localStorage.removeItem('token');
    window.location.href = '/';
  }
}

/**
 * Render category tabs
 */
function renderCategories() {
  const categories = [...new Set(PRODUCTS.map((p) => p.category))];

  tabs.innerHTML = categories
    .map(
      (category, index) => `
    <button
      class="category-btn"
      role="tab"
      aria-selected="${index === 0}"
      aria-controls="grid"
      data-category="${category}"
      type="button"
    >
      ${category}
    </button>
  `,
    )
    .join('');

  tabs.addEventListener('click', (e) => {
    if (e.target.classList.contains('category-btn')) {
      tabs.querySelectorAll('.category-btn').forEach((btn) => {
        btn.setAttribute('aria-selected', 'false');
      });
      e.target.setAttribute('aria-selected', 'true');
      renderProducts(e.target.dataset.category);
    }
  });
}

/**
 * Render products for a category
 */
function renderProducts(category) {
  const products = PRODUCTS.filter((p) => p.category === category);

  grid.innerHTML = products
    .map(
      (product) => `
    <div class="product-card" data-product-id="${product.id}">
      <div class="product-card__image">
      <img src="${product.image}" alt="${product.name}">
      </div>

      <div class="product-card__content">
        <h3 class="product-card__title">${product.name}</h3>
        <p class="product-card__price">
          ${formatPrice(product.price)}
          <span class="product-card__price-currency">تومان</span>
        </p>
        <button class="product-card__btn" type="button" data-product-id="${product.id}">
          انتخاب سایز
        </button>
      </div>
    </div>
  `,
    )
    .join('');

  grid.querySelectorAll('.product-card__btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const productId = parseInt(e.target.dataset.productId);
      openSizeModal(productId);
    });
  });
}

/**
 * Open size selection modal
 */
function openSizeModal(productId) {
  selectedProduct = PRODUCTS.find((p) => p.id === productId);
  if (!selectedProduct) return;

  document.getElementById('sizeName').textContent = selectedProduct.name;
// نمایش عکس محصول داخل مدال
let productImage = document.getElementById('sizeProductImage');
if (!productImage) {
  productImage = document.createElement('div');
  productImage.id = 'sizeProductImage';
  productImage.className = 'modal__product-image';
  document.querySelector('#sizeModal .modal__body').before(productImage);
}
if (selectedProduct.image) {
  productImage.innerHTML = `<img src="${selectedProduct.image}" alt="${selectedProduct.name}">`;
} else {
  productImage.textContent = selectedProduct.emoji || '';
}




  const sizesContainer = document.getElementById('sizes');
  sizesContainer.innerHTML = SIZES.map(
    (size) => `
    <div class="size-option">
      <input
        type="radio"
        id="size-${size}"
        name="size"
        value="${size}"
      >
      <label for="size-${size}">${size}</label>
    </div>
  `,
  ).join('');

  sizeModal.setAttribute('aria-hidden', 'false');
}

/**
 * Close size modal
 */
function closeSizeModal() {
  sizeModal.setAttribute('aria-hidden', 'true');
  document.getElementById('sizeError').textContent = '';
  document.getElementById('sizeError').classList.remove('show');
  selectedProduct = null;
}

/**
 * Confirm size and add to cart
 */
function confirmSize() {
  const selectedSize = document.querySelector('input[name="size"]:checked');
  const errorEl = document.getElementById('sizeError');

  if (!selectedSize) {
    errorEl.textContent = 'لطفاً یک سایز انتخاب کنید';
    errorEl.classList.add('show');
    return;
  }

  const cartItem = {
    id: Math.random(),
    productId: selectedProduct.id,
    name: selectedProduct.name,
    size: selectedSize.value,
    price: selectedProduct.price,
  };

  cart.push(cartItem);
  updateCartUI();
  closeSizeModal();
  showToast(`${selectedProduct.name} (سایز ${selectedSize.value}) به سبد اضافه شد`, 'success');
}

/**
 * Update cart UI
 */
function updateCartUI() {
  cartCount.textContent = cart.length;
  if (cart.length > 0) {
    cartFab.style.display = 'flex';
  }
}

/**
 * Open cart modal
 */
function openCartModal() {
  const cartList = document.getElementById('cartList');

  if (cart.length === 0) {
    cartList.innerHTML = '<div class="cart-empty">سبد خرید خالی است</div>';
  } else {
    const total = cart.reduce((sum, item) => sum + item.price, 0);
    cartList.innerHTML = `
      ${cart
        .map(
          (item, index) => `
        <div class="cart-item">
          <div class="cart-item__info">
            <p class="cart-item__name">${item.name}</p>
            <p class="cart-item__size">سایز: ${item.size}</p>
          </div>
          <div class="cart-item__price">${formatPrice(item.price)}</div>
          <button class="cart-item__remove" data-index="${index}" type="button">حذف</button>
        </div>
      `,
        )
        .join('')}
      <div class="cart-summary">
        <span>جمع کل:</span>
        <span>${formatPrice(total)} تومان</span>
      </div>
    `;

    cartList.querySelectorAll('.cart-item__remove').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const index = parseInt(e.target.dataset.index);
        cart.splice(index, 1);
        openCartModal();
        updateCartUI();
      });
    });
  }

  cartModal.setAttribute('aria-hidden', 'false');
}

/**
 * Close cart modal
 */
function closeCartModal() {
  cartModal.setAttribute('aria-hidden', 'true');
}

/**
 * Checkout
 */
async function checkout() {
  if (cart.length === 0) {
    showToast('سبد خرید خالی است', 'error');
    return;
  }

  const token = localStorage.getItem('token');
  const total = cart.reduce((sum, item) => sum + item.price, 0);

  try {
    const response = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        items: cart.map((item) => ({
          productId: item.productId,
          size: item.size,
          price: item.price,
        })),
        total,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'خرابی در ثبت سفارش');
    }

    const result = await response.json();
    cart = [];
    updateCartUI();
    closeCartModal();
    showToast('سفارش با موفقیت ثبت شد! شماره پیگیری: ' + result.orderId, 'success');
  } catch (error) {
    console.error('Checkout error:', error);
    showToast(error.message || 'خرابی در ثبت سفارش', 'error');
  }
}

/**
 * Logout
 */
async function logout() {
  try {
    await fetch(`${API_BASE}/auth/logout`, { method: 'POST', credentials: 'same-origin' });
  } catch {
    // ignore network errors – still clear client-side state
  }
  localStorage.removeItem('token');
  window.location.href = '/';
}

/**
 * Show toast notification
 */
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  toastsContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 4000);
}

/**
 * Format price
 */
function formatPrice(price) {
  return new Intl.NumberFormat('fa-IR').format(price);
}

/**
 * Attach event listeners
 */
function attachEventListeners() {
  // Size modal
  document.getElementById('closeSize').addEventListener('click', closeSizeModal);
  document.getElementById('confirmSize').addEventListener('click', confirmSize);

  sizeModal.querySelector('.modal__overlay').addEventListener('click', closeSizeModal);

  // Cart modal
  document.getElementById('closeCart').addEventListener('click', closeCartModal);
  document.getElementById('continueShopping').addEventListener('click', closeCartModal);
  document.getElementById('checkoutBtn').addEventListener('click', checkout);

  cartModal.querySelector('.modal__overlay').addEventListener('click', closeCartModal);

  // Cart FAB
  cartFab.addEventListener('click', openCartModal);

  // Logout
  logoutBtn.addEventListener('click', logout);

  // Size modal - ESC key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSizeModal();
      closeCartModal();
    }
  });
}

// Export for testing
export { PRODUCTS, SIZES, formatPrice };
