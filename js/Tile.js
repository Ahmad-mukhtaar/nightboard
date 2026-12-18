import { FLIP_DURATION } from './constants.js';

export class Tile {
  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'tile';
    this.innerEl = document.createElement('div');
    this.innerEl.className = 'tile-inner';
    this.el.appendChild(this.innerEl);

    // Behind the hinge sit the incoming top and the outgoing bottom.
    const leaf = classes => {
      const face = document.createElement('div');
      face.className = classes;
      const glyph = document.createElement('span');
      face.appendChild(glyph);
      this.innerEl.appendChild(face);
      return glyph;
    };
    this.top = leaf('upper');
    this.bottom = leaf('lower');
    this.frontSpan = leaf('upper falling');
    this.backSpan = leaf('lower landing');
    this.setChar(' ');
  }

  setChar(char) {
    clearTimeout(this.timer);
    this.innerEl.classList.remove('flipping');
    this.isAnimating = false;
    this.currentChar = char;
    this.top.textContent = this.bottom.textContent = this.frontSpan.textContent = char.trim();
    this.backSpan.textContent = '';
  }

  scrambleTo(targetChar, delay) {
    if (this.isAnimating) this.setChar(this.currentChar);
    if (targetChar === this.currentChar) return;
    if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.setChar(targetChar);
      return;
    }
    this.isAnimating = true;
    this.timer = setTimeout(() => {
      this.top.textContent = this.backSpan.textContent = targetChar.trim();
      this.innerEl.style.setProperty('--flip-duration', FLIP_DURATION + 'ms');
      this.innerEl.classList.add('flipping');
      this.timer = setTimeout(() => this.setChar(targetChar), FLIP_DURATION);
    }, delay);
  }
}
