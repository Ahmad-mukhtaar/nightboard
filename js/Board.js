import { Tile } from './Tile.js';
import { STAGGER_DELAY } from './constants.js';

export const columns = 26;

export function cells(text, width, align = 'left') {
  const chars = Array.from(text.toUpperCase()).slice(0, width);
  const space = width - chars.length;
  const left = align === 'right' ? space : align === 'center' ? Math.floor(space / 2) : 0;
  return [...Array(left).fill(' '), ...chars, ...Array(space - left).fill(' ')];
}

export function paint(element, chars) {
  if (!element.flaps) {
    element.flaps = chars.map(() => {
      const tile = new Tile();
      element.append(tile.el);
      return tile;
    });
  }
  let changed = 0;
  chars.forEach((char, i) => {
    if (element.previous?.[i] === char) return;
    element.flaps[i].scrambleTo(char, Math.min(210, changed++ * STAGGER_DELAY));
  });
  element.previous = chars;
  return changed;
}

export class Board {
  constructor(element, soundEngine) {
    this.element = element;
    this.sound = soundEngine;
  }

  show(value, audible = false) {
    if (value === this.value) return;
    if (value.length !== this.value?.length) {
      this.element.replaceChildren();
      this.element.flaps = this.element.previous = null;
      this.element.dataset.size = value.length;
      // The centre digits each occupy three rows. Keep the surrounding
      // blank flaps aligned with the two information rows.
      const span = value.length === 8 ? 20 : value.length === 6 ? 18 : 14;
      for (const side of ['before', 'after']) {
        const panel = document.getElementById(side);
        panel.replaceChildren();
        paint(panel, Array(3 * (columns - span) / 2).fill(' '));
      }
    }
    const changes = paint(this.element, Array.from(value));
    this.value = value;
    this.element.setAttribute('aria-label', value);
    if (audible && changes) this.sound.playFlapSequence(changes, STAGGER_DELAY);
  }

  line(id, chars, label) {
    const row = document.getElementById(id);
    if (row.getAttribute('aria-label') === label) return;
    row.setAttribute('aria-label', label);
    row.title = label;
    paint(row, chars);
  }
}
