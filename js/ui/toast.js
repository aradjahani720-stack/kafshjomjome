/** Toast notifications. Uses textContent (never innerHTML) for the message → XSS-safe. */
const container = document.getElementById('toasts');

export function showToast(message, type = 'info', duration = 4500) {
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const text = document.createElement('span');
  text.className = 'toast__text';
  text.textContent = message;

  const close = document.createElement('button');
  close.className = 'toast__close';
  close.type = 'button';
  close.setAttribute('aria-label', 'بستن پیام');
  close.textContent = '×';

  toast.append(text, close);
  container.append(toast);

  const dismiss = () => {
    toast.classList.add('is-leaving');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  };
  close.addEventListener('click', dismiss);
  setTimeout(dismiss, duration);
}
