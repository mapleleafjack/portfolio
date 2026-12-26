// Right-hand inspector: overview when nothing is selected, full details +
// transformation explorer when a hexagram is selected. Pure DOM, rebuilt from
// the view model (React port: this file's render functions become components).

import { el, clear, glyphElement, lineElement } from './dom.js';
import { actions } from '../state/appState.js';
import { COLORS, levelColor } from '../view/theme.js';

const RELATION_META = [
  { key: 'complement', title: 'Complementary', color: COLORS.complement, hint: 'all six lines inverted · antipodal' },
  { key: 'reversed', title: 'Reversed', color: COLORS.reversed, hint: 'line order reversed' },
  { key: 'nuclear', title: 'Nuclear', color: COLORS.nuclear, hint: 'lines 2–4 over 3–5' },
];

function formatLatitude(lat) {
  if (lat > 0) return `+${lat}°`;
  if (lat < 0) return `−${Math.abs(lat)}°`;
  return '0°';
}

function placementLabel(hex) {
  switch (hex.placement) {
    case 'north-pole':
      return 'North pole · +90° · pure Yang';
    case 'south-pole':
      return 'South pole · −90° · pure Yin';
    case 'internal-axis': {
      const group = hex.latitudeDeg === 30 ? 'upper group (+30°)' : hex.latitudeDeg === -30 ? 'lower group (−30°)' : 'centre (0°)';
      return `Central axis · internal ${group}`;
    }
    case 'inner-equator-ring':
      return `Equator · inner ring · group ${hex.equatorialGroup} primary`;
    case 'outer-equator':
      return `Equator · outer ring · group ${hex.equatorialGroup} associated`;
    default:
      return `Surface · ${formatLatitude(hex.latitudeDeg)} latitude`;
  }
}

function displayOffsetApplied(hex) {
  return Math.hypot(hex.display.x - hex.conceptual.x, hex.display.y - hex.conceptual.y, hex.display.z - hex.conceptual.z) > 1e-6;
}

function section(title, ...children) {
  return el('section', { class: 'section' }, el('h3', { class: 'section__title' }, title), children);
}

function sectionWithAction(title, action, ...children) {
  return el(
    'section',
    { class: 'section' },
    el('div', { class: 'section__head' }, el('h3', { class: 'section__title' }, title), action),
    children,
  );
}

function minimizeButton(dispatch) {
  return el(
    'button',
    {
      class: 'icon-btn inspector__minimize',
      type: 'button',
      title: 'Minimize inspector',
      'aria-label': 'Minimize inspector',
      'aria-expanded': 'true',
      onClick: () => dispatch(actions.toggleInspectorMinimized()),
    },
    '▾',
  );
}

function factRow(label, value) {
  return el('div', { class: 'fact' }, el('span', { class: 'fact__label' }, label), el('span', { class: 'fact__value' }, value));
}

function renderOverview(state, dispatch) {
  return [
    el(
      'div',
      { class: 'section__head' },
      el('h3', { class: 'section__title' }, 'Hexagram inspector'),
      minimizeButton(dispatch),
    ),
    el('p', { class: 'hint-inline' }, 'Select a hexagram in the visualization to inspect it and transform it by toggling its lines.'),
  ];
}

function renderRelationships(vm, model, dispatch) {
  const selected = vm.selected;
  return el(
    'div',
    { class: 'relations' },
    RELATION_META.map(({ key, title, color }) => {
      const targetId = vm.relationIds[key];
      const target = model.byId.get(targetId);
      const isSelf = targetId === selected.id;
      return el(
        'button',
        {
          class: 'relation',
          type: 'button',
          disabled: isSelf,
          style: `--role-color:${color}`,
          title: isSelf ? `${title} of this hexagram is itself` : `Select #${target.id} ${target.name}`,
          onClick: () => dispatch(actions.select(target.id)),
        },
        el('span', { class: 'relation__dot', 'aria-hidden': 'true' }),
        el('span', { class: 'relation__kind' }, title),
        el('span', { class: 'relation__target' }, isSelf ? `#${target.id} · itself` : `#${target.id} ${target.name}`),
        el('span', { class: 'relation__cn' }, target.chinese),
      );
    }),
  );
}

function renderTransform(vm, state, model, dispatch, liveRef, getState) {
  const selected = vm.selected;
  const displayLines = selected.lines.map((bit, i) => bit ^ ((state.lineMask >> i) & 1));
  const lineToggles = [];
  for (let lineIndex = 5; lineIndex >= 0; lineIndex -= 1) {
    const changed = Boolean(state.lineMask & (1 << lineIndex));
    const before = selected.lines[lineIndex];
    const after = displayLines[lineIndex];
    lineToggles.push(
      el(
        'button',
        {
          class: `line-toggle${changed ? ' is-changed' : ''}`,
          type: 'button',
          'aria-pressed': changed ? 'true' : 'false',
          title: `Flip line ${lineIndex + 1} (${before ? 'Yang' : 'Yin'} → ${after ? 'Yang' : 'Yin'})`,
          onClick: () => dispatch(actions.toggleLine(lineIndex)),
        },
        el('span', { class: 'line-toggle__num' }, String(lineIndex + 1)),
        lineElement(after),
        el(
          'span',
          { class: 'line-toggle__state' },
          changed ? `${before ? 'Yang' : 'Yin'} → ${after ? 'Yang' : 'Yin'}` : after ? 'Yang' : 'Yin',
        ),
      ),
    );
  }

  const targetBlock = vm.target
    ? el(
        'div',
        { class: 'target' },
        glyphElement(displayLines, { color: levelColor(vm.target.yangCount), className: 'glyph--sm' }),
        el(
          'div',
          { class: 'target__text' },
          el(
            'div',
            { class: 'target__top' },
            el('span', { class: 'target__label' }, 'Target'),
            el('span', { class: 'target__id' }, `#${vm.target.id}`),
            el('span', { class: 'target__name' }, vm.target.name),
            el('span', { class: 'target__cn' }, vm.target.chinese),
          ),
          el(
            'div',
            { class: 'target__meta' },
            `${vm.changedLines.length} line${vm.changedLines.length === 1 ? '' : 's'} changed (${vm.changedLines.join(', ')}) · ${vm.paths.length} possible ordering${vm.paths.length === 1 ? '' : 's'}${vm.multi ? ` · ${vm.subcube.intermediateIds.length} intermediate states` : ''}`,
          ),
        ),
      )
    : el('div', { class: 'hint-inline' }, 'Toggle any line to choose a transformation target, or use “Path to…” to pick one in the visualization.');

  const pickBanner = state.pickTarget
    ? el(
        'div',
        { class: 'pick-banner' },
        el('span', {}, 'Click a hexagram in the visualization to choose the destination.'),
        el('button', { class: 'btn btn--ghost btn--small', type: 'button', onClick: () => dispatch(actions.cancelPickTarget()) }, 'Cancel'),
      )
    : null;

  const pathBlock = vm.path ? renderPathPlayer(vm, state, model, dispatch, liveRef, getState) : null;

  return section(
    'Transform by changing lines',
    el('div', { class: 'line-toggles', role: 'group', 'aria-label': 'Toggle hexagram lines' }, lineToggles),
    targetBlock,
    el(
      'div',
      { class: 'transform-actions' },
      el('button', { class: 'btn btn--ghost', type: 'button', onClick: () => dispatch(actions.startPickTarget()) }, 'Path to…'),
      state.lineMask !== 0
        ? el('button', { class: 'btn btn--ghost', type: 'button', onClick: () => dispatch(actions.resetTransform()) }, 'Reset lines')
        : null,
    ),
    pickBanner,
    pathBlock,
  );
}

function renderPathPlayer(vm, state, model, dispatch, liveRef, getState) {
  const len = vm.path.steps.length;
  const count = vm.paths.length;
  const nodeEls = [];
  const edgeEls = [];

  const chip = (id, nodeIndex) => {
    const hex = model.byId.get(id);
    const chipEl = el('span', { class: 'path-node', title: `#${hex.id} ${hex.name}` }, `#${hex.id}`);
    nodeEls.push({ el: chipEl, nodeIndex });
    return chipEl;
  };

  const chainParts = [chip(vm.path.hexagramIds[0], 0)];
  vm.path.steps.forEach((step, index) => {
    const edgeEl = el('span', { class: 'path-edge' }, `L${step.line}`);
    edgeEls.push({ el: edgeEl, stepIndex: index });
    chainParts.push(edgeEl, chip(step.toId, index + 1));
  });

  const orderingNav = el(
    'div',
    { class: 'path-nav' },
    el(
      'button',
      {
        class: 'icon-btn',
        type: 'button',
        title: 'Previous ordering',
        'aria-label': 'Previous ordering',
        disabled: count <= 1,
        onClick: () => dispatch(actions.setPathIndex((vm.pathOrderIndex - 1 + count) % count)),
      },
      '‹',
    ),
    el('span', { class: 'path-nav__label' }, `Ordering ${vm.pathOrderIndex + 1} / ${count}`),
    el(
      'button',
      {
        class: 'icon-btn',
        type: 'button',
        title: 'Next ordering',
        'aria-label': 'Next ordering',
        disabled: count <= 1,
        onClick: () => dispatch(actions.setPathIndex((vm.pathOrderIndex + 1) % count)),
      },
      '›',
    ),
  );

  const statusEl = el('div', { class: 'path-status' });
  const playBtn = el(
    'button',
    {
      class: 'btn btn--primary',
      type: 'button',
      onClick: () => {
        const currentState = getState();
        if (currentState.pathPlaying) dispatch(actions.stopPath());
        else dispatch(actions.playPath(len));
      },
    },
    '▶ Play',
  );
  const resetBtn = el(
    'button',
    {
      class: 'btn btn--ghost',
      type: 'button',
      onClick: () => dispatch(actions.setPathStep(0, false)),
    },
    '↺ Reset path',
  );
  const playControls = el('div', { class: 'path-play' }, playBtn, resetBtn);

  function updatePath(vmNow, stateNow) {
    for (const { el: nodeEl, nodeIndex } of nodeEls) {
      nodeEl.classList.toggle('is-reached', nodeIndex <= vmNow.pathStep);
      nodeEl.classList.toggle('is-current', nodeIndex === vmNow.pathStep);
    }
    for (const { el: edgeEl, stepIndex } of edgeEls) {
      edgeEl.classList.toggle('is-traversed', stepIndex < vmNow.pathStep);
    }
    const current = vmNow.pathNode ?? vmNow.selected;
    statusEl.textContent = `Step ${vmNow.pathStep} / ${vmNow.path.steps.length} · #${current.id} ${current.name}`;
    playBtn.textContent = stateNow.pathPlaying ? '■ Stop' : '▶ Play';
    resetBtn.disabled = vmNow.pathStep === 0 && !stateNow.pathPlaying;
  }
  updatePath(vm, state);
  liveRef.path = updatePath;

  return el(
    'div',
    { class: 'path' },
    el(
      'div',
      { class: 'note' },
      count === 1
        ? 'A single-line mutation has exactly one ordering.'
        : `All ${count} orderings of the ${len} changed lines are equivalent; no chronological order is implied. Every ordering — through ${vm.subcube.intermediateIds.length} distinct intermediate hexagrams — is shown together in the ${state.viewMode === '2d' ? 'diagram' : 'sphere'}.`,
    ),
    orderingNav,
    el('div', { class: 'path-chain' }, chainParts),
    statusEl,
    playControls,
  );
}

function renderSelected(vm, state, model, dispatch, liveRef, getState) {
  const hex = vm.selected;
  const facts = [
    ['Upper trigram', `${hex.upperTrigram.symbol} ${hex.upperTrigram.name} · ${hex.upperTrigram.image} ${hex.upperTrigram.imageChinese}`],
    ['Lower trigram', `${hex.lowerTrigram.symbol} ${hex.lowerTrigram.name} · ${hex.lowerTrigram.image} ${hex.lowerTrigram.imageChinese}`],
    ['Lines', `${hex.yangCount} Yang · ${hex.yinCount} Yin`],
    ['Latitude', `${formatLatitude(hex.latitudeDeg)} · level ${hex.yangCount}`],
    ['Longitude', hex.longitudeDeg == null ? 'central axis' : `${Math.round(hex.longitudeDeg)}°`],
    [
      'Conceptual position',
      `x ${hex.conceptual.x.toFixed(3)} · y ${hex.conceptual.y.toFixed(3)} · z ${hex.conceptual.z.toFixed(3)}  (R = 1)`,
    ],
  ];

  return [
    el(
      'div',
      { class: 'inspector__head' },
      el('div', { class: 'inspector__id' }, `#${hex.id}`),
      el('div', { class: 'inspector__titles' }, el('h2', {}, hex.name), el('div', { class: 'inspector__cn' }, hex.chinese)),
      minimizeButton(dispatch),
      el(
        'button',
        { class: 'icon-btn icon-btn--close', type: 'button', title: 'Clear selection (Esc)', 'aria-label': 'Clear selection', onClick: () => dispatch(actions.clearSelection()) },
        '✕',
      ),
    ),
    el(
      'div',
      { class: 'identity' },
      glyphElement(hex.lines, { color: levelColor(hex.yangCount), className: 'glyph--lg' }),
      el(
        'div',
        { class: 'identity__meta' },
        el('div', { class: 'identity__placement' }, placementLabel(hex)),
        el('div', { class: 'identity__keys' }, `King Wen #${hex.id} · structural key ${hex.key}`),
        displayOffsetApplied(hex)
          ? el('div', { class: 'identity__note' }, 'Display spread applied for independent access; conceptual position unchanged.')
          : null,
      ),
    ),
    el('div', { class: 'facts' }, facts.map(([label, value]) => factRow(label, value))),
    renderTransform(vm, state, model, dispatch, liveRef, getState),
    vm.transforming ? null : section('Complementary · Reversed · Nuclear', renderRelationships(vm, model, dispatch)),
  ].filter(Boolean);
}

function renderCompact(vm, dispatch) {
  const selected = vm.selected;
  const title = selected ? `#${selected.id} · ${selected.name}` : 'Explore the sphere';
  const sub = selected
    ? `${selected.chinese} · ${selected.yangCount} Yang · ${selected.yinCount} Yin`
    : '64 hexagrams · 192 mutation edges';
  const icon = selected
    ? glyphElement(selected.lines, { color: levelColor(selected.yangCount), className: 'glyph--xs' })
    : el('span', { class: 'compact-orb', 'aria-hidden': 'true' });

  return el(
    'button',
    {
      class: 'inspector-compact',
      type: 'button',
      'aria-expanded': 'false',
      'aria-label': `Expand inspector · ${title}`,
      onClick: () => dispatch(actions.toggleInspectorMinimized()),
    },
    el('span', { class: 'inspector-compact__thumb' }, icon),
    el(
      'span',
      { class: 'inspector-compact__text' },
      el('span', { class: 'inspector-compact__title' }, title),
      el('span', { class: 'inspector-compact__sub' }, sub),
    ),
    el('span', { class: 'inspector-compact__chevron', 'aria-hidden': 'true' }, '▴'),
  );
}

export function createInspector({ container, model, dispatch, getState }) {
  let lastBaseKey = null;
  let lastLiveKey = null;
  let lastSelectedId = null;
  const liveRef = { path: null };

  function render(vm, state) {
    // Hover/level changes never affect the inspector; playback steps only patch
    // the path DOM in place so buttons stay clickable while a path is playing.
    container.classList.toggle('is-minimized', Boolean(state.inspectorMinimized));
    const baseKey = [
      state.selectedId ?? '',
      state.inspectorMinimized ? 1 : 0,
      state.lineMask,
      state.pathIndex,
      state.pickTarget ? 1 : 0,
      state.showAllEdges ? 1 : 0,
      state.showGuides ? 1 : 0,
      state.showLabels ? 1 : 0,
      state.autoRotate ? 1 : 0,
      state.viewMode,
    ].join('|');
    const liveKey = `${state.pathStep}|${state.pathPlaying ? 1 : 0}`;
    if (baseKey === lastBaseKey) {
      if (liveKey !== lastLiveKey) {
        liveRef.path?.(vm, state);
        lastLiveKey = liveKey;
      }
      return;
    }
    lastBaseKey = baseKey;
    lastLiveKey = liveKey;

    const sameSelection = state.selectedId === lastSelectedId;
    const previousScroll = sameSelection ? container.scrollTop : 0;
    lastSelectedId = state.selectedId;
    liveRef.path = null;

    clear(container);
    const content = state.inspectorMinimized
      ? [renderCompact(vm, dispatch)]
      : vm.selected
        ? renderSelected(vm, state, model, dispatch, liveRef, getState)
        : renderOverview(state, dispatch);
    container.append(...content);
    container.scrollTop = previousScroll;
  }

  return { render };
}
