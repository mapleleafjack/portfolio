// Left-hand control panel: transformation pickers, relationship legend and
// display toggles. Always visible, independent of the selection shown in the
// right-hand inspector.

import { el, clear, sheetGrabber } from './dom.js';
import { actions } from '../state/appState.js';

const MOBILE_QUERY = '(max-width: 780px), (max-height: 500px)';

function isMobileLayout() {
  return typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches;
}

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

// Collapsible reference: closed by default on mobile so the interactive
// controls fit the sheet without scrolling.
function legendSection(open, onToggle) {
  return el(
    'details',
    { class: 'section legend-details', open, onToggle },
    el('summary', { class: 'section__title legend-details__summary' }, 'Relationship styles'),
    legend(),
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

function hexagramLabel(hex) {
  return `#${hex.id} ${hex.name} · ${hex.chinese}`;
}

function matchesQuery(hex, query) {
  return `#${hex.id}`.includes(query) || hex.name.toLowerCase().includes(query) || hex.chinese.includes(query);
}

// Search field + dropdown: the search filters the dropdown, Enter picks the first match.
function hexagramPicker({ label, model, valueId, placeholder, disabled, onSelect }) {
  const current = valueId == null ? null : model.byId.get(valueId) ?? null;
  const search = el('input', {
    class: 'picker__search',
    type: 'search',
    placeholder: 'Search # or name…',
    'aria-label': `Search ${label.toLowerCase()} hexagram`,
    disabled,
  });
  const select = el('select', {
    class: 'picker__select',
    'aria-label': label,
    disabled,
    onChange: () => {
      if (select.value !== '') onSelect(Number(select.value));
    },
  });

  function populate() {
    const query = search.value.trim().toLowerCase();
    const matches = model.hexagrams.filter((hex) => matchesQuery(hex, query));
    // Keep the current value available in the dropdown while a filter is active.
    if (current && !matches.includes(current)) matches.unshift(current);
    const options = matches.map((hex) => el('option', { value: String(hex.id) }, hexagramLabel(hex)));
    if (!current) options.unshift(el('option', { value: '' }, placeholder));
    select.replaceChildren(...options);
    select.value = current ? String(current.id) : '';
  }

  search.addEventListener('input', populate);
  search.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const query = search.value.trim().toLowerCase();
    if (!query) return;
    const first = model.hexagrams.find((hex) => matchesQuery(hex, query));
    if (first) onSelect(first.id);
  });
  populate();

  return el(
    'div',
    { class: 'picker' },
    el('span', { class: 'picker__label' }, label),
    disabled ? null : search,
    select,
  );
}

function compactButton(dispatch) {
  return el(
    'button',
    {
      class: 'controls-compact',
      type: 'button',
      'aria-expanded': 'false',
      'aria-label': 'Expand controls · Transformation, relationship styles and display toggles',
      onClick: () => dispatch(actions.toggleControlsMinimized()),
    },
    el('span', { class: 'controls-compact__title' }, 'Controls'),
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

export function createControls({ container, model, dispatch, resetCamera }) {
  let lastKey = null;
  let legendOpen = null;

  function render(vm, state) {
    const key = [
      state.showAllEdges ? 1 : 0,
      state.showNeighbours ? 1 : 0,
      state.showGuides ? 1 : 0,
      state.showLabels ? 1 : 0,
      state.autoRotate ? 1 : 0,
      state.selectedId ?? '',
      state.lineMask,
      state.viewMode,
      state.controlsMinimized ? 1 : 0,
    ].join('|');
    if (key === lastKey) return;
    lastKey = key;
    if (legendOpen == null) legendOpen = !isMobileLayout();

    const minimized = Boolean(state.controlsMinimized);
    const previousScroll = container.querySelector('.controls__body')?.scrollTop ?? 0;
    container.classList.toggle('is-minimized', minimized);
    clear(container);
    if (minimized) {
      container.append(compactButton(dispatch));
      return;
    }
    const selected = state.selectedId == null ? null : model.byId.get(state.selectedId) ?? null;
    // Header stays fixed while only the body scrolls, so the collapse button is
    // always reachable on the mobile bottom sheet (and long desktop panels).
    const body = el(
      'div',
      { class: 'controls__body' },
      section(
        'Transformation',
        hexagramPicker({
          label: 'From',
          model,
          valueId: selected?.id ?? null,
          placeholder: 'Select a hexagram',
          onSelect: (id) => dispatch(actions.select(id)),
        }),
        hexagramPicker({
          label: 'To',
          model,
          valueId: vm.target?.id ?? null,
          placeholder: selected ? 'Select a destination' : 'Select From first',
          disabled: !selected,
          onSelect: (id) => dispatch(actions.pickTarget(selected.key ^ model.byId.get(id).key)),
        }),
        toggleRow('Show 6 nearest mutations', state.showNeighbours, () => dispatch(actions.toggleShowNeighbours())),
      ),
      legendSection(legendOpen, (open) => {
        legendOpen = open;
      }),
      section(
        'Display',
        toggleRow('Show all 192 mutation edges', state.showAllEdges, () => dispatch(actions.toggleShowAllEdges())),
        toggleRow('Show level guides', state.showGuides, () => dispatch(actions.toggleShowGuides())),
        toggleRow('Show labels', state.showLabels, () => dispatch(actions.toggleShowLabels())),
        state.viewMode === '3d' ? toggleRow('Auto-rotate', state.autoRotate, () => dispatch(actions.toggleAutoRotate())) : null,
        state.viewMode === '3d' ? el('button', { class: 'btn btn--ghost btn--small', type: 'button', onClick: resetCamera }, 'Reset camera') : null,
      ),
    );
    container.append(
      sheetGrabber('Collapse controls', () => dispatch(actions.toggleControlsMinimized())),
      el(
        'div',
        { class: 'section__head' },
        el('h3', { class: 'section__title' }, 'View controls'),
        minimizeButton(dispatch),
      ),
      body,
    );
    body.scrollTop = previousScroll;
  }

  return { render };
}
