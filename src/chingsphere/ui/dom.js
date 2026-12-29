// Tiny DOM helpers for the plain-HTML UI layer.
// React port: components replace these builders; no other module depends on them.

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style') {
      if (typeof value === 'string') node.style.cssText = value;
      else Object.assign(node.style, value);
    } else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'checked' || key === 'disabled' || key === 'hidden' || key === 'open') {
      node[key] = Boolean(value);
    } else {
      node.setAttribute(key, value === true ? '' : String(value));
    }
  }
  appendChildren(node, children);
  return node;
}

function appendChildren(node, children) {
  for (const child of children) {
    if (child == null || child === false) continue;
    if (Array.isArray(child)) appendChildren(node, child);
    else if (child instanceof Node) node.appendChild(child);
    else node.appendChild(document.createTextNode(String(child)));
  }
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

/** One hexagram line as DOM bars (yang = solid, yin = broken). */
export function lineElement(bit) {
  if (bit) return el('span', { class: 'line line--yang' });
  return el('span', { class: 'line line--yin' }, el('i'), el('i'));
}

/** Static hexagram glyph (line 6 at the top). */
export function glyphElement(lines, { color, className = '' } = {}) {
  const children = [];
  for (let i = lines.length - 1; i >= 0; i -= 1) children.push(lineElement(lines[i]));
  return el('div', { class: `glyph ${className}`.trim(), style: color ? `--glyph-color:${color}` : undefined }, children);
}

/**
 * Mobile bottom-sheet grabber: tap or swipe down collapses the sheet
 * (iOS sheet grabber / Material drag-handle pattern). Hidden on desktop.
 */
export function sheetGrabber(label, onCollapse) {
  let startY = null;
  let suppressClick = false;
  const grab = el(
    'button',
    {
      class: 'sheet-grab',
      type: 'button',
      'aria-label': label,
      title: label,
      onClick: () => {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        onCollapse();
      },
    },
    el('span', { class: 'sheet-grab__bar', 'aria-hidden': 'true' }),
  );
  grab.addEventListener('pointerdown', (event) => {
    startY = event.clientY;
    suppressClick = false;
    // Capture so the swipe is tracked even when the pointer leaves the handle.
    grab.setPointerCapture?.(event.pointerId);
  });
  grab.addEventListener('pointerup', (event) => {
    if (startY == null) return;
    const dy = event.clientY - startY;
    startY = null;
    if (dy > 16) {
      suppressClick = true;
      onCollapse();
    }
  });
  grab.addEventListener('pointercancel', () => {
    startY = null;
  });
  return grab;
}
