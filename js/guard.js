/**
 * Route guard
 * - روی صفحه ثبت‌نام: اگر کاربر از قبل لاگین است → مستقیم برو فروشگاه
 * - روی صفحه فروشگاه: اگر لاگین نیست → برگرد به ثبت‌نام
 */
const path = window.location.pathname;

const TOKEN_KEYS = ['token', 'authToken', 'accessToken', 'jwt', 'kafsh_token'];

function getStoredToken() {
  for (const key of TOKEN_KEYS) {
    const value = localStorage.getItem(key);
    if (value) return value;
  }
  return null;
}

async function checkAuth() {
  try {
    const token = getStoredToken();

    const res = await fetch('https://aradjahani720-stack.github.io/kafshjomjome/', {
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!res.ok) return null;

    const data = await res.json().catch(() => ({}));

    // اگر سرور صریحاً لاگین‌نشده اعلام کرد
    if (data.authenticated === false || data.success === false) return null;

    // شکل‌های مختلف پاسخ سرور
    return data.user || data;
  } catch {
    return null;
  }
}

(async () => {
  const user = await checkAuth();

  const isShop = path.endsWith('/shop.html');
  const isAuthPage =
    path.endsWith('/') ||
    path.endsWith('/index.html') ||
    path.endsWith('/signup.html');

  if (isAuthPage && user) {
    window.location.replace(new URL('./shop.html', window.location.href));
    return;
  }

  if (isShop && !user) {
    window.location.replace(new URL('./index.html', window.location.href));
    return;
  }

  // کاربر معتبر است (یا صفحه‌ی عمومی) → صفحه را نشان بده
  document.documentElement.classList.add('auth-ready');
})();
