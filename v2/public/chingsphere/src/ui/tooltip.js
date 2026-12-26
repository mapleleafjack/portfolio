// Cursor-following tooltip for the hovered hexagram.

import { el, clear } from './dom.js';
import { levelColor } from '../view/theme.js';

function formatLatitude(lat) {
  if (lat > 0) return `+${lat}°`;
  if (lat < 0) return `−${Math.abs(lat)}°`;
  return '0°';
}

export function createTooltip(root) {
  let x = 0;
  let y = 0;
  let visible = false;

  function place() {
    const width = root.offsetWidth || 180;
    const height = root.offsetHeight || 70;
    let left = x + 18;
    let top = y + 18;
    if (left + width > window.innerWidth - 10) left = x - width - 18;
    if (top + height > window.innerHeight - 10) top = y - height - 18;
    root.style.left = `${Math.max(10, left)}px`;
    root.style.top = `${Math.max(10, top)}px`;
  }

  return {
    show(hex, px, py) {
      x = px;
      y = py;
      visible = true;
      clear(root);
      root.append(
        el(
          'div',
          { class: 'tooltip__top' },
          el('span', { class: 'tooltip__dot', style: `--level-color:${levelColor(hex.yangCount)}` }),
          el('span', { class: 'tooltip__id' }, `#${hex.id}`),
          el('span', { class: 'tooltip__cn' }, hex.chinese),
        ),
        el('div', { class: 'tooltip__name' }, hex.name),
        el(
          'div',
          { class: 'tooltip__meta' },
          `${hex.yangCount} Yang · ${hex.yinCount} Yin · ${formatLatitude(hex.latitudeDeg)} · ${hex.placement.replace(/-/g, ' ')}`,
        ),
      );
      root.hidden = false;
      place();
    },
    move(px, py) {
      x = px;
      y = py;
      if (visible) place();
    },
    hide() {
      visible = false;
      root.hidden = true;
    },
  };
}
