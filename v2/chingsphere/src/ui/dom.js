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
