import { selectRoles } from '../state/selectors.js';
import { COLORS, levelColor } from './theme.js';

const NS = 'http://www.w3.org/2000/svg';
const CENTER_X = 450;
const CENTER_Y = 430;
const HORIZONTAL_RADIUS = 360;
const VERTICAL_RADIUS = 330;
const RING_DEPTH = 100;
const EQUATOR_DEPTH = 165;
const VIEW_LONGITUDE = 240 * Math.PI / 180;
const LEFT_ASSOCIATED = new Set([60, 18, 55, 56, 17, 59]);
const INTERNAL_OFFSETS = {
  58: [-22, -12], 57: [22, -12], 30: [0, 28],
  63: [-22, 0], 64: [22, 0],
  29: [0, -28], 51: [-22, 12], 52: [22, 12],
};

// A front-facing schematic projection; coincident groups are spread for selection.
export function layoutFlatNodes(model) {
  const positions = new Map();
  for (const hex of model.hexagrams) {
    if (hex.placement === 'north-pole' || hex.placement === 'south-pole') {
      positions.set(hex.id, { x: CENTER_X, y: hex.yangCount === 6 ? 35 : 825 });
      continue;
    }

    const levelY = CENTER_Y - VERTICAL_RADIUS * Math.sin(hex.latitudeDeg * Math.PI / 180);
    if (hex.isInternal) {
      const [x, y] = INTERNAL_OFFSETS[hex.id];
      positions.set(hex.id, { x: CENTER_X + x, y: levelY + y });
      continue;
    }

    const angle = hex.longitudeDeg * Math.PI / 180 - VIEW_LONGITUDE;
    const radius = Math.hypot(hex.conceptual.x, hex.conceptual.z);
    const depth = hex.placement === 'outer-equator' ? EQUATOR_DEPTH : RING_DEPTH;
    let x = CENTER_X + HORIZONTAL_RADIUS * radius * Math.cos(angle);
    const y = levelY + depth * radius * Math.sin(angle);
    if (hex.placement === 'outer-equator') {
      x += LEFT_ASSOCIATED.has(hex.id) ? -21 : 21;
    }
    positions.set(hex.id, { x, y });
  }
  return positions;
}

function svg(tag, attributes = {}) {
  const element = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

export function createFlatView({ container, model, callbacks }) {
  const positions = layoutFlatNodes(model);
  const root = svg('svg', { viewBox: '0 0 900 860', class: 'flat-diagram', role: 'group', 'aria-label': 'Flat I Ching diagram' });
  const guides = svg('g', { class: 'flat-diagram__guides', 'aria-hidden': 'true' });
  guides.append(svg('ellipse', { cx: CENTER_X, cy: CENTER_Y, rx: HORIZONTAL_RADIUS, ry: VERTICAL_RADIUS }));
  guides.append(svg('line', { x1: CENTER_X, y1: 55, x2: CENTER_X, y2: 805, 'stroke-dasharray': '9 10' }));
  for (const level of model.levels.slice(1, 6)) {
    const y = CENTER_Y - VERTICAL_RADIUS * level.y;
    const rx = HORIZONTAL_RADIUS * level.radius;
    const ry = (level.yang === 3 ? EQUATOR_DEPTH : RING_DEPTH) * level.radius;
    guides.append(
      svg('path', { d: `M ${CENTER_X - rx} ${y} A ${rx} ${ry} 0 0 1 ${CENTER_X + rx} ${y}`, 'stroke-dasharray': '9 8' }),
      svg('path', { d: `M ${CENTER_X - rx} ${y} A ${rx} ${ry} 0 0 0 ${CENTER_X + rx} ${y}`, class: 'flat-diagram__front' }),
    );
    if (level.yang !== 3) {
      for (const id of level.ids) {
        const hex = model.byId.get(id);
        if (hex.isInternal) continue;
        const point = positions.get(id);
        guides.append(svg('line', { x1: CENTER_X, y1: y, x2: point.x, y2: point.y, class: 'flat-diagram__spoke' }));
      }
    }
  }
  guides.append(svg('ellipse', {
    cx: CENTER_X, cy: CENTER_Y, rx: HORIZONTAL_RADIUS * model.constants.innerEquatorRadius,
    ry: RING_DEPTH * model.constants.innerEquatorRadius, 'stroke-dasharray': '3 6',
  }));
  for (const group of model.equatorialGroups) {
    const a = positions.get(group.associated[0]);
    const b = positions.get(group.associated[1]);
    guides.append(svg('ellipse', { cx: (a.x + b.x) / 2, cy: a.y, rx: 45, ry: 33, class: 'flat-diagram__cluster' }));
  }
  for (const latitude of [30, -30]) {
    const y = CENTER_Y - VERTICAL_RADIUS * Math.sin(latitude * Math.PI / 180);
    guides.append(svg('circle', { cx: CENTER_X, cy: y, r: 54, class: 'flat-diagram__cluster' }));
  }
  guides.append(svg('ellipse', { cx: CENTER_X, cy: CENTER_Y, rx: 45, ry: 25, class: 'flat-diagram__cluster' }));
  const edges = svg('g', { class: 'flat-diagram__edges', 'aria-hidden': 'true' });
  const nodeGroup = svg('g');
  const nodes = new Map();
  root.append(guides, edges, nodeGroup);
  container.append(root);

  for (const hex of model.hexagrams) {
    const { x, y } = positions.get(hex.id);
    const node = svg('g', {
      class: 'flat-node', transform: `translate(${x} ${y})`, tabindex: 0, role: 'button',
      'aria-label': `#${hex.id} ${hex.name}, ${hex.yangCount} Yang`, 'aria-pressed': 'false',
    });
    node.style.setProperty('--node-color', levelColor(hex.yangCount));
    node.append(svg('circle', { r: 19, class: 'flat-node__ring' }));
    for (let row = 0; row < 6; row += 1) {
      const yLine = -12 + row * 3.7;
      if (hex.lines[5 - row]) node.append(svg('rect', { x: -11, y: yLine, width: 22, height: 2.4 }));
      else {
        node.append(svg('rect', { x: -11, y: yLine, width: 8.5, height: 2.4 }));
        node.append(svg('rect', { x: 2.5, y: yLine, width: 8.5, height: 2.4 }));
      }
    }
    const label = svg('text', { y: 16, 'text-anchor': 'middle', class: 'flat-node__label' });
    label.textContent = `#${hex.id}`;
    node.append(label);
    node.addEventListener('pointerenter', () => callbacks.onHover(hex.id));
    node.addEventListener('pointerleave', () => callbacks.onHover(null));
    node.addEventListener('focus', () => callbacks.onHover(hex.id));
    node.addEventListener('blur', () => callbacks.onHover(null));
    node.addEventListener('click', (event) => {
      event.stopPropagation();
      callbacks.onClick(hex.id);
    });
    node.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        callbacks.onClick(hex.id);
      }
    });
    nodes.set(hex.id, node);
    nodeGroup.append(node);
  }
  root.addEventListener('click', () => callbacks.onClick(null));

  function line(aId, bId, color, options = {}) {
    const a = positions.get(aId);
    const b = positions.get(bId);
    const shape = options.curve
      ? svg('path', { d: `M ${a.x} ${a.y} Q ${(a.x + b.x) / 2 + options.curve} ${(a.y + b.y) / 2} ${b.x} ${b.y}`, fill: 'none' })
      : svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    shape.setAttribute('stroke', color);
    shape.setAttribute('stroke-width', options.width ?? 2);
    shape.setAttribute('opacity', options.opacity ?? 0.8);
    if (options.dash) shape.setAttribute('stroke-dasharray', options.dash);
    edges.append(shape);
    if (options.badge) {
      const badge = svg('text', {
        x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 4,
        class: 'flat-diagram__badge', fill: color, 'text-anchor': 'middle',
      });
      badge.textContent = options.badge;
      edges.append(badge);
    }
  }

  const SUBCUBE_OPACITY = [0, 0.85, 0.5, 0.38, 0.28, 0.18, 0.12];

  function update(vm, state) {
    const transforming = Boolean(vm.transforming);
    const multi = Boolean(vm.multi && vm.subcube);
    guides.style.display = state.showGuides ? '' : 'none';
    root.classList.toggle('hide-labels', !state.showLabels);
    const roles = selectRoles(vm);
    for (const hex of model.hexagrams) {
      const node = nodes.get(hex.id);
      const role = roles.get(hex.id) ?? {};
      const hovered = vm.hovered?.id === hex.id;
      const important =
        role.selected || role.neighbour || role.complement || role.reversed || role.nuclear || role.target || role.path || role.intermediate;
      const dim = vm.levelFocus != null ? hex.yangCount !== vm.levelFocus : vm.selected && !important;
      const offPath = Boolean(role.intermediate && !role.path && !role.target && !role.selected);
      node.classList.toggle('is-dim', Boolean(dim && !hovered));
      node.classList.toggle('is-intermediate', offPath);
      node.classList.toggle('is-selected', Boolean(role.selected));
      node.classList.toggle('is-hovered', hovered);
      node.setAttribute('aria-pressed', role.selected ? 'true' : 'false');
      const color = role.selected ? COLORS.selected : hovered ? COLORS.hover : role.complement ? COLORS.complement :
        role.reversed ? COLORS.reversed : role.nuclear ? COLORS.nuclear : role.target ? COLORS.target :
          role.neighbour ? COLORS.mutation : role.path ? COLORS.path :
            role.intermediate ? COLORS.pathSubcube : levelColor(hex.yangCount);
      node.style.setProperty('--node-color', color);
    }

    edges.replaceChildren();
    if (state.showAllEdges && !transforming) {
      for (const edge of model.mutationEdges) line(edge.a, edge.b, COLORS.allEdges, { width: 1, opacity: 0.22 });
    }
    const focus = vm.selected ?? vm.hovered;
    if (focus && !transforming) {
      for (const neighbour of focus.mutationNeighbours) {
        line(focus.id, neighbour.id, COLORS.mutation, { opacity: vm.selected ? 0.8 : 0.4, badge: String(neighbour.line) });
      }
    }
    if (vm.selected && !transforming) {
      const selected = vm.selected;
      line(selected.id, selected.complementId, COLORS.complement, { dash: '9 6' });
      if (selected.reversedId !== selected.id) line(selected.id, selected.reversedId, COLORS.reversed, { curve: 65 });
      if (selected.nuclearId !== selected.id) line(selected.id, selected.nuclearId, COLORS.nuclear, { curve: -65, dash: '2 7' });
    }
    if (multi) {
      const opacity = SUBCUBE_OPACITY[Math.min(vm.subcube.differingLines.length, 6)];
      for (const edge of vm.subcube.edges) {
        line(edge.fromId, edge.toId, COLORS.pathSubcube, { width: 1.4, opacity });
      }
    }
    if (vm.selected && vm.path) {
      vm.path.steps.forEach((step, index) => {
        line(step.fromId, step.toId, index < vm.pathStep ? COLORS.pathActive : COLORS.path, {
          width: 3, opacity: index < vm.pathStep ? 1 : 0.75, badge: `L${step.line}`,
        });
      });
    }
  }

  return { update };
}
