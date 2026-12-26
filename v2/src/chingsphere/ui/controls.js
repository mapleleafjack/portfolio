// Left-hand control panel: relationship legend + display toggles. Always visible,
// independent of the selection shown in the right-hand inspector.

import { el, clear } from './dom.js';
import { actions } from '../state/appState.js';

const LEGEND_ITEMS = [
  ['mutation', 'Single-line mutation', 'line number shown on edge'],
  ['complement', 'Complementary', 'dashed · antipodal'],
  ['reversed', 'Reversed', 'solid arc'],
  ['nuclear', 'Nuclear', 'dotted arc'],
  ['path', 'Transformation path', 'active mutation ordering'],
];

function section(title, ...children) {
  return el('section', { class: 'section' }, el('h3', { class: 'section__title' }, title), children);
}

function legend() {
  return el(
    'div',
    { class: 'legend' },
    LEGEND_ITEMS.map(([kind, label, hint]) =>
      el(
        'div',
        { class: 'legend__row' },
        el('span', { class: `swatch swatch--${kind}`, 'aria-hidden': 'true' }),
        el('span', { class: 'legend__label' }, label),
        el('span', { class: 'legend__hint' }, hint),
      ),
    ),
  );
}

function toggleRow(label, checked, onChange) {
  return el(
    'label',
    { class: 'toggle' },
    el('input', { type: 'checkbox', checked, onChange }),
    el('span', { class: 'toggle__track', 'aria-hidden': 'true' }),
    el('span', { class: 'toggle__label' }, label),
  );
}

function compactButton(dispatch) {
  return el(
    'button',
    {
      class: 'controls-compact',
      type: 'button',
      'aria-expanded': 'false',
      'aria-label': 'Expand controls · Relationship styles and display toggles',
      onClick: () => dispatch(actions.toggleControlsMinimized()),
    },
    el('span', { class: 'controls-compact__title' }, 'Legend & display'),
    el('span', { class: 'controls-compact__chevron', 'aria-hidden': 'true' }, '▴'),
  );
}

function minimizeButton(dispatch) {
  return el(
    'button',
    {
      class: 'icon-btn',
      type: 'button',
      title: 'Minimize controls',
      'aria-label': 'Minimize controls',
      'aria-expanded': 'true',
      onClick: () => dispatch(actions.toggleControlsMinimized()),
    },
    '▾',
  );
}

export function createControls({ container, dispatch, resetCamera }) {
  let lastKey = null;

  function render(_vm, state) {
    const key = [
      state.showAllEdges ? 1 : 0,
      state.showGuides ? 1 : 0,
      state.showLabels ? 1 : 0,
      state.autoRotate ? 1 : 0,
      state.viewMode,
      state.controlsMinimized ? 1 : 0,
    ].join('|');
    if (key === lastKey) return;
    lastKey = key;

    const minimized = Boolean(state.controlsMinimized);
    container.classList.toggle('is-minimized', minimized);
    clear(container);
    if (minimized) {
      container.append(compactButton(dispatch));
      return;
    }
    container.append(
      el(
        'div',
        { class: 'section__head' },
        el('h3', { class: 'section__title' }, 'View controls'),
        minimizeButton(dispatch),
      ),
      section('Relationship styles', legend()),
      section(
        'Display',
        toggleRow('Show all 192 mutation edges', state.showAllEdges, () => dispatch(actions.toggleShowAllEdges())),
        toggleRow('Show level guides', state.showGuides, () => dispatch(actions.toggleShowGuides())),
        toggleRow('Show labels', state.showLabels, () => dispatch(actions.toggleShowLabels())),
        state.viewMode === '3d' ? toggleRow('Auto-rotate', state.autoRotate, () => dispatch(actions.toggleAutoRotate())) : null,
        state.viewMode === '3d' ? el('button', { class: 'btn btn--ghost btn--small', type: 'button', onClick: resetCamera }, 'Reset camera') : null,
      ),
    );
  }

  return { render };
}
