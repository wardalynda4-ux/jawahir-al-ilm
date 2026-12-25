/**
 * network.js — شبكة العلاقات بين المصطلحات
 * تطبيق علوم الحديث — المرحلة 2
 */

const Network = (() => {
  'use strict';

  let networkData = null;
  let termsIndex = {};
  let svg = null;
  let container = null;

  async function load() {
    try {
      const [netRes, termsRes] = await Promise.all([
        fetch('data/network.json'),
        fetch('data/terms.json')
      ]);
      networkData = await netRes.json();
      const termsData = await termsRes.json();
      termsIndex = {};
      (termsData.terms || []).forEach(t => { termsIndex[t.id] = t; });
      return networkData;
    } catch (e) {
      console.error('Network: فشل التحميل', e);
      networkData = { nodes: [], edges: [] };
      return networkData;
    }
  }

  function render(containerEl, options = {}) {
    container = containerEl;
    if (!container || !networkData) return;

    const width = container.clientWidth || 800;
    const height = options.height || 600;

    container.innerHTML = `
      <div class="network-header">
        <h2>🕸️ شبكة العلاقات</h2>
        <p class="network-hint">انقري على أي عقدة لعرض تفاصيل المصطلح</p>
      </div>
      <div class="network-canvas" id="network-canvas"></div>
      <div class="network-legend" id="network-legend"></div>
    `;

    const canvas = container.querySelector('#network-canvas');
    canvas.style.height = height + 'px';

    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', height);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.classList.add('network-svg');
    canvas.appendChild(svg);

    const nodes = networkData.nodes || [];
    const edges = networkData.edges || [];
    const cx = width / 2;
    const cy = height / 2;
    const r = Math.min(width, height) * 0.38;

    const positions = {};
    nodes.forEach((n, i) => {
      const angle = (i / nodes.length) * 2 * Math.PI - Math.PI / 2;
      positions[n.id] = {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle)
      };
    });

    edges.forEach(e => {
      const from = positions[e.source];
      const to = positions[e.target];
      if (!from || !to) return;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', from.x);
      line.setAttribute('y1', from.y);
      line.setAttribute('x2', to.x);
      line.setAttribute('y2', to.y);
      line.setAttribute('class', `network-edge network-edge--${e.type || 'related'}`);
      svg.appendChild(line);
    });

    nodes.forEach(n => {
      const pos = positions[n.id];
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'network-node');
      g.setAttribute('transform', `translate(${pos.x},${pos.y})`);
      g.dataset.termId = n.id;

      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('r', n.size || 22);
      circle.setAttribute('class', `network-node-circle network-node-circle--${n.category || 'default'}`);
      g.appendChild(circle);

      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('dy', '0.35em');
      label.setAttribute('class', 'network-node-label');
      label.textContent = n.label || n.id;
      g.appendChild(label);

      g.addEventListener('click', () => {
        if (window.Dictionary) window.Dictionary.showTermDetails(n.id);
      });

      svg.appendChild(g);
    });

    const legend = container.querySelector('#network-legend');
    const categories = [...new Set(nodes.map(n => n.category).filter(Boolean))];
    legend.innerHTML = categories.map(c => `
      <span class="legend-item">
        <span class="legend-dot legend-dot--${c}"></span>
        ${c}
      </span>
    `).join('');
  }

  function filterByCategory(category) {
    if (!svg) return;
    svg.querySelectorAll('.network-node').forEach(node => {
      const id = node.dataset.termId;
      const term = termsIndex[id];
      node.style.opacity = (category === 'all' || (term && term.category === category)) ? '1' : '0.15';
    });
  }

  function getNetwork() { return networkData; }

  return { load, render, filterByCategory, getNetwork };
})();

window.Network = Network;