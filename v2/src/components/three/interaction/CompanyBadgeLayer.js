import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

const _worldPos = new THREE.Vector3();
const _ndc = new THREE.Vector3();

function monogramFor(name) {
  const base = name.replace(/\([^)]*\)/g, '').trim();
  const words = base.split(/\s+/).filter(Boolean);
  if (words.length === 0) return '•';
  if (words.length === 1) {
    return words[0].length <= 3 ? words[0].toUpperCase() : words[0][0].toUpperCase();
  }
  return words.slice(0, 2).map((word) => word[0].toUpperCase()).join('');
}

/**
 * CompanyBadgeLayer — company logo badges anchored to the outer polyhedron
 * vertices of the achievements graph.
 *
 * Rendered through CSS2DRenderer so the portfolio's existing BRANDS favicon
 * URLs work as crisp DOM images (no CORS-tainted WebGL textures) and the
 * badges stay accessible, focusable buttons.
 */
export default class CompanyBadgeLayer {
  /**
   * @param {import('../../../data/achievements').ACHIEVEMENT_COMPANIES} companies
   * @param {import('../scene/AchievementGraph').default} graph
   * @param {{ onSelect?: (companyId: string) => void }} handlers
   */
  constructor(companies, graph, { onSelect } = {}) {
    this._graph = graph;
    this._onSelect = onSelect || null;
    this._scene = new THREE.Scene();
    this._badges = [];
    this._hoveredId = null;

    for (const company of companies) {
      this._badges.push(this._buildBadge(company));
    }
  }

  _buildBadge(company) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'company-badge';
    element.setAttribute(
      'aria-label',
      `${company.name} — ${company.count} achievement${company.count === 1 ? '' : 's'}`,
    );

    const mark = document.createElement('span');
    mark.className = 'company-badge__mark';
    const monogram = document.createElement('span');
    monogram.className = 'company-badge__monogram';
    monogram.textContent = monogramFor(company.name);
    mark.appendChild(monogram);

    if (company.logo) {
      const img = document.createElement('img');
      img.className = 'company-badge__logo';
      img.alt = '';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('load', () => {
        if (img.naturalWidth > 0) element.classList.add('has-logo');
      });
      img.addEventListener('error', () => {
        img.remove();
        element.classList.remove('has-logo');
      });
      img.src = company.logo;
      mark.appendChild(img);
    }

    const text = document.createElement('span');
    text.className = 'company-badge__text';
    const name = document.createElement('span');
    name.className = 'company-badge__name';
    name.textContent = company.name;
    const sub = document.createElement('span');
    sub.className = 'company-badge__sub';
    sub.textContent = `${company.count} achievement${company.count === 1 ? '' : 's'}${company.period ? ` · ${company.period}` : ''}`;
    text.append(name, sub);

    element.append(mark, text);

    element.addEventListener('pointerenter', () => {
      this._hoveredId = company.id;
    });
    element.addEventListener('pointerleave', () => {
      if (this._hoveredId === company.id) this._hoveredId = null;
    });
    element.addEventListener('focus', () => {
      this._hoveredId = company.id;
    });
    element.addEventListener('blur', () => {
      if (this._hoveredId === company.id) this._hoveredId = null;
    });
    element.addEventListener('click', (event) => {
      event.stopPropagation();
      this._hoveredId = null;
      this._onSelect?.(company.id);
    });

    const cssObj = new CSS2DObject(element);
    cssObj.center.set(0.5, 0.5);
    cssObj.visible = false;
    this._scene.add(cssObj);

    return { company, element, cssObj };
  }

  get hoveredId() {
    return this._hoveredId;
  }

  getScene() {
    return this._scene;
  }

  update(dt, {
    visible = false,
    activeCompanyId = null,
    dimOthers = false,
    camera = null,
  } = {}) {
    for (const badge of this._badges) {
      const node = this._graph.getCompanyNode(badge.company.id);
      badge.cssObj.visible = visible && Boolean(node);
      const active = badge.company.id === activeCompanyId;
      badge.element.classList.toggle('is-active', active);
      badge.element.classList.toggle('is-dimmed', Boolean(dimOthers && !active));
      if (!badge.cssObj.visible) continue;

      node.getWorldPosition(_worldPos);
      badge.cssObj.position.copy(_worldPos);
      if (camera) {
        _ndc.copy(_worldPos).project(camera);
        badge.element.classList.toggle('is-flip', _ndc.x > 0.32);
      }
    }
  }

  dispose() {
    for (const badge of this._badges) {
      this._scene.remove(badge.cssObj);
      badge.element.remove();
    }
    this._badges.length = 0;
    this._hoveredId = null;
  }
}
