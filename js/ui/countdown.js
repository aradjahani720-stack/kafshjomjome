/**
 * Countdown based on a DEADLINE timestamp, not on "subtract 1 every second".
 * Browsers throttle timers in background tabs; recomputing from Date.now() keeps the clock correct
 * when the user comes back after switching apps (very common on mobile while reading the SMS!).
 */
export class Countdown {
  #deadline = 0;
  #timer = null;
  #lastShown = -1;

  /**
   * @param {{ onTick: (secondsLeft:number)=>void, onComplete: ()=>void }} handlers
   */
  constructor({ onTick, onComplete }) {
    this.onTick = onTick;
    this.onComplete = onComplete;
  }

  start(seconds) {
    this.stop();
    this.#deadline = Date.now() + seconds * 1000;
    this.#lastShown = -1;
    this.#tick();
    this.#timer = setInterval(() => this.#tick(), 250);
  }

  stop() {
    clearInterval(this.#timer);
    this.#timer = null;
  }

  #tick() {
    const left = Math.max(0, Math.ceil((this.#deadline - Date.now()) / 1000));
    if (left !== this.#lastShown) {
      this.#lastShown = left;
      this.onTick(left);
    }
    if (left === 0) {
      this.stop();
      this.onComplete();
    }
  }
}
