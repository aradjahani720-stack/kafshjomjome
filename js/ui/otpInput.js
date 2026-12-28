/**
 * Boxed OTP input (6 single-digit <input>s that behave like one field).
 *
 * Supported interactions
 *  - typing a digit            → fills the box and auto-focuses the next one
 *  - Backspace on empty box    → jumps to the previous box and clears it
 *  - ←/→ arrow keys            → move between boxes
 *  - paste "123456"            → distributes digits across the boxes
 *  - SMS autofill (iOS/Android)→ the first box has autocomplete="one-time-code"; the whole code may land
 *                                in box #1, so the input handler also treats multi-digit values as a paste
 *  - Persian/Arabic digits     → converted to Latin
 *
 * Events are handled with ONE delegated listener per type on the container (cheaper than 6×).
 */
import { digitsOnly } from '../utils/text.js';

export class OtpInput {
  #inputs = [];
  #length;
  #onChange;
  #onComplete;

  constructor(container, { length = 6, onChange = () => {}, onComplete = () => {} } = {}) {
    this.container = container;
    this.#length = length;
    this.#onChange = onChange;
    this.#onComplete = onComplete;
    this.#render();
    this.#bind();
  }

  /* ---------- public API ---------- */
  get value() {
    return this.#inputs.map((i) => i.value).join('');
  }
  get isComplete() {
    return this.value.length === this.#length;
  }
  focus(index = 0) {
    this.#inputs[index]?.focus();
  }
  clear() {
    this.#inputs.forEach((i) => {
      i.value = '';
      i.classList.remove('is-filled');
    });
    this.setInvalid(false);
    this.#onChange(this.value);
  }
  setDisabled(disabled) {
    this.#inputs.forEach((i) => (i.disabled = disabled));
  }
  setInvalid(invalid) {
    this.container.classList.remove('is-invalid');
    if (invalid) {
      void this.container.offsetWidth; // restart the shake animation
      this.container.classList.add('is-invalid');
    }
    this.#inputs.forEach((i) => i.setAttribute('aria-invalid', String(invalid)));
  }

  /* ---------- internals ---------- */
  #render() {
    this.container.replaceChildren();
    for (let i = 0; i < this.#length; i++) {
      const input = document.createElement('input');
      input.className = 'otp__box';
      input.type = 'text';
      input.inputMode = 'numeric';
      input.autocomplete = i === 0 ? 'one-time-code' : 'off';
      input.setAttribute('aria-label', `رقم ${i + 1} از ${this.#length}`);
      this.#inputs.push(input);
      this.container.append(input);
    }
  }

  #indexOf(el) {
    return this.#inputs.indexOf(el);
  }

  /** Write `digits` into the boxes starting at `start`, then move focus and fire callbacks. */
  #fill(start, digits) {
    const chars = digits.slice(0, this.#length - start).split('');
    chars.forEach((ch, k) => {
      const box = this.#inputs[start + k];
      box.value = ch;
      box.classList.add('is-filled');
    });
    this.setInvalid(false);
    this.focus(Math.min(start + chars.length, this.#length - 1));
    this.#onChange(this.value);
    if (this.isComplete) this.#onComplete(this.value);
  }

  #bind() {
    // 1) typing / autofill
    this.container.addEventListener('input', (e) => {
      const idx = this.#indexOf(e.target);
      if (idx < 0) return;
      const digits = digitsOnly(e.target.value);
      if (!digits) {
        e.target.value = '';
        e.target.classList.remove('is-filled');
        this.#onChange(this.value);
        return;
      }
      // A single digit typed over a filled box, or several digits autofilled → distribute.
      this.#fill(idx, digits.length > 1 ? digits : digits.slice(-1));
    });

    // 2) navigation keys
    this.container.addEventListener('keydown', (e) => {
      const idx = this.#indexOf(e.target);
      if (idx < 0) return;

      if (e.key === 'Backspace' && !e.target.value && idx > 0) {
        e.preventDefault();
        const prev = this.#inputs[idx - 1];
        prev.value = '';
        prev.classList.remove('is-filled');
        prev.focus();
        this.#onChange(this.value);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.target.classList.remove('is-filled'); // the browser clears the value itself
      } else if (e.key === 'ArrowLeft' && idx > 0) {       // boxes are laid out left→right
        e.preventDefault();
        this.focus(idx - 1);
      } else if (e.key === 'ArrowRight' && idx < this.#length - 1) {
        e.preventDefault();
        this.focus(idx + 1);
      }
    });

    // 3) paste
    this.container.addEventListener('paste', (e) => {
      const idx = this.#indexOf(e.target);
      if (idx < 0) return;
      e.preventDefault();
      const digits = digitsOnly(e.clipboardData?.getData('text') ?? '');
      if (!digits) return;
      // A full code always starts from the first box; a partial one from the current box.
      this.#fill(digits.length >= this.#length ? 0 : idx, digits);
    });

    // 4) select the content on focus so typing replaces it
    this.container.addEventListener('focusin', (e) => {
      if (this.#indexOf(e.target) >= 0) e.target.select();
    });
  }
}
