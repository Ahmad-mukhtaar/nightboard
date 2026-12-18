import { FLIP_DURATION } from './constants.js';

export class Tile {
  constructor(row, col) {
    this.row = row;
    this.col = col;
    this.currentChar = ' ';
    this.isAnimating = false;
    this._scrambleTimer = null;

    // Build DOM
    this.el = document.createElement('div');
    this.el.className = 'tile';

    this.innerEl = document.createElement('div');
    this.innerEl.className = 'tile-inner';

    this.frontEl = document.createElement('div');
    this.frontEl.className = 'tile-front';
    this.frontSpan = document.createElement('span');
    this.frontEl.appendChild(this.frontSpan);

    this.backEl = document.createElement('div');
    this.backEl.className = 'tile-back';
    this.backSpan = document.createElement('span');
    this.backEl.appendChild(this.backSpan);

    this.innerEl.appendChild(this.frontEl);
    this.innerEl.appendChild(this.backEl);
    this.el.appendChild(this.innerEl);
  }

  setChar(char) {
    clearTimeout(this._scrambleTimer);
    this.innerEl.classList.remove('flipping');
    this.isAnimating = false;
    this.currentChar = char;
    this.frontSpan.textContent = char === ' ' ? '' : char;
    this.backSpan.textContent = '';
  }

  scrambleTo(targetChar, delay) {
    this.setChar(this.currentChar);
    if (targetChar === this.currentChar) return;
    if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.setChar(targetChar);
      return;
    }
    this.isAnimating = true;

    this._scrambleTimer = setTimeout(() => {
      this._scrambleTimer = null;
      this.backSpan.textContent = targetChar === ' ' ? '' : targetChar;
      this.innerEl.style.setProperty('--flip-duration', `${FLIP_DURATION}ms`);
      this.innerEl.classList.add('flipping');

      this._scrambleTimer = setTimeout(() => this.setChar(targetChar), FLIP_DURATION);
    }, delay);
  }
}
