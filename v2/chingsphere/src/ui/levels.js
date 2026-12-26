// Left-hand Yin–Yang level selector. Hover previews a level; click locks it.

import { el, clear } from './dom.js';
import { levelColor } from '../view/theme.js';

function formatLatitude(lat) {
  if (lat > 0) return `+${lat}°`;
  if (lat < 0) return `−${Math.abs(lat)}°`;
  return '0°';
}

export function createLevelsView({ container, model, onHoverLevel, onClickLevel }) {
  clear(container);

  const rows = new Map();
  const list = el('div', { class: 'levels__list' });
  const ordered = [...model.levels].reverse(); // north (+90°) → south (−90°)

  for (const level of ordered) {
    const dot = el('span', {
      class: 'level-chip__dot',
      style: `--level-color:${levelColor(level.yang)}`,
    });
    const chip = el(
      'button',
      {
        class: 'level-chip',
        type: 'button',
        'aria-pressed': 'false',
        title: `${formatLatitude(level.latitudeDeg)} · ${level.yang} Yang, ${level.yin} Yin lines`,
        onMouseenter: () => onHoverLevel(level.yang),
        onMouseleave: () => onHoverLevel(null),
        onFocus: () => onHoverLevel(level.yang),
        onBlur: () => onHoverLevel(null),
        onClick: () => onClickLevel(level.yang),
      },
      dot,
      el(
        'span',
        { class: 'level-chip__main' },
        el('span', { class: 'level-chip__lat' }, formatLatitude(level.latitudeDeg)),
        el('span', { class: 'level-chip__sub' }, `${level.yang} Yang · ${level.yin} Yin`),
      ),
      el('span', { class: 'level-chip__count' }, String(level.count)),
    );
    rows.set(level.yang, { chip, level });
    list.appendChild(chip);
  }

  container.append(
    el('div', { class: 'panel-heading' }, 'Yin–Yang levels'),
    el('div', { class: 'panel-hint' }, 'Hover to preview · Click to lock'),
    list,
  );

  return {
    update(state) {
      const focus = state.levelHover ?? state.levelLock;
      for (const [yang, { chip }] of rows) {
        chip.classList.toggle('is-active', focus === yang);
        chip.classList.toggle('is-locked', state.levelLock === yang);
        chip.setAttribute('aria-pressed', state.levelLock === yang ? 'true' : 'false');
      }
    },
  };
}
