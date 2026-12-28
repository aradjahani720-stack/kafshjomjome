/** Toggle the loading state of a button: spinner + disabled-for-clicks + busy label. */
export function setButtonLoading(button, loading, busyLabel) {
  // Primary buttons have a .btn__label span; text-style buttons (resend) use their own text.
  const label = button.querySelector('.btn__label') ?? button;
  if (loading) {
    button.dataset.label = label.textContent;
    label.textContent = busyLabel;
  } else if (button.dataset.label) {
    label.textContent = button.dataset.label;
  }
  button.classList.toggle('is-loading', loading);
  button.setAttribute('aria-busy', String(loading));
}
