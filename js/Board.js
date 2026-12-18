import { Tile } from './Tile.js';
import { STAGGER_DELAY } from './constants.js';

export class Board {
  constructor(element, soundEngine) {
    this.element = element;
    this.sound = soundEngine;
    this.value = '';
  }

  show(value, audible = false) {
    if (value === this.value) return;
    if (value.length !== this.value.length) {
      this.element.replaceChildren();
      this.element.dataset.size = value.length;
      this.tiles = [...value].map((char, index) => {
        if (char === ':') {
          const colon = document.createElement('span');
          colon.className = 'colon';
          this.element.append(colon);
          return null;
        }
        const tile = new Tile(0, index);
        this.element.append(tile.el);
        return tile;
      });
      this.value = '';
    }
    let changes = 0;
    this.tiles.forEach((tile, i) => {
      if (!tile || value[i] === this.value[i]) return;
      tile.scrambleTo(value[i], changes++ * STAGGER_DELAY);
    });
    this.value = value;
    this.element.setAttribute('aria-label', value);
    if (audible && changes) this.sound.playFlapSequence(changes, STAGGER_DELAY);
  }
}
