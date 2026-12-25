/**
 * mindmap.js — الخرائط الذهنية التفاعلية
 * تطبيق علوم الحديث
 */

const MindMap = (() => {
  'use strict';

  let mindmaps = [];
  let currentMap = null;
  let container = null;
  let zoomLevel = 1;
  let selectedNode = null;

  async function load() {
    try {
      const res = await fetch('data/mindmaps.json');
      if (!res.ok) throw new Error('فشل تحميل mindmaps.json');
      const data = await res.json();
      mindmaps = data.mindmaps || [];
      console.log('🗺️ تم تحميل', mindmaps.length, 'خريطة ذهنية');
      return mindmaps;
    } catch (e) {
      console.error('MindMap: فشل التحميل', e);
      mindmaps = [];
      return [];
    }
  }

  function renderList(containerEl) {
    container = containerEl;
    if (!container) return;

    if (!mindmaps.length) {
      container.innerHTML = `
        <div class="mindmap-header">
          <h2>🗺️ الخرائط الذهنية</h2>
        </div>
        <div class="error-state">
          <p>⚠️ لم يتم تحميل الخرائط الذهنية.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="mindmap-header">
        <h2>🗺️ الخرائط الذهنية</h2>
        <p class="mindmap-intro">اختاري خريطة لاستكشاف المفاهيم بشكل تفاعلي.</p>
      </div>

      <div class="mindmap-grid">
        ${mindmaps.map(map => `
          <div class="mindmap-card" data-map-id="${map.id}">
            <div class="mindmap-card-icon">${map.icon || '🗺️'}</div>
            <h3>${escapeHTML(map.title)}</h3>
            <p>${escapeHTML(map.description)}</p>
            <button class="btn btn-primary" data-action="open" data-map-id="${map.id}">
              استكشفي الخريطة
            </button>
          </div>
        `).join('')}
      </div>
    `;

    container.querySelectorAll('[data-action="open"]').forEach(btn => {
      btn.addEventListener('click', () => openMap(btn.dataset.mapId));
    });
  }

  function openMap(mapId) {
    currentMap = mindmaps.find(m => m.id === mapId);
    if (!currentMap) return;
    selectedNode = null;
    zoomLevel = 1;
    renderMap();
  }

  function renderMap() {
    if (!container || !currentMap) return;

    container.innerHTML = `
      <div class="mindmap-view">
        <div class="mindmap-view-header">
          <button class="btn btn-ghost" id="mindmap-back">← عودة</button>
          <h2>${currentMap.icon || '🗺️'} ${escapeHTML(currentMap.title)}</h2>
          <div class="mindmap-controls">
            <button class="btn btn-ghost" id="mindmap-zoom-in" title="تكبير">+</button>
            <button class="btn btn-ghost" id="mindmap-zoom-out" title="تصغير">−</button>
            <button class="btn btn-ghost" id="mindmap-zoom-reset" title="إعادة">⟲</button>
          </div>
        </div>

        <p class="mindmap-description">${escapeHTML(currentMap.description)}</p>

        <div class="mindmap-canvas-wrapper">
          <div class="mindmap-canvas" id="mindmap-canvas" style="transform: scale(${zoomLevel});">
            <div class="mindmap-tree" id="mindmap-tree"></div>
          </div>
        </div>

        <div class="mindmap-detail" id="mindmap-detail" hidden>
          <button class="mindmap-detail-close" id="mindmap-detail-close">×</button>
          <h3 id="mindmap-detail-title"></h3>
          <p id="mindmap-detail-desc"></p>
        </div>

        <p class="mindmap-hint">💡 انقري على أي عقدة لعرض تفاصيلها. انقري على ▼/▶ لفتح/إغلاق الفروع.</p>
      </div>
    `;

    container.querySelector('#mindmap-back').addEventListener('click', () => renderList(container));
    container.querySelector('#mindmap-zoom-in').addEventListener('click', () => changeZoom(0.15));
    container.querySelector('#mindmap-zoom-out').addEventListener('click', () => changeZoom(-0.15));
    container.querySelector('#mindmap-zoom-reset').addEventListener('click', () => {
      zoomLevel = 1;
      updateZoom();
    });
    container.querySelector('#mindmap-detail-close').addEventListener('click', () => {
      container.querySelector('#mindmap-detail').hidden = true;
      selectedNode = null;
      document.querySelectorAll('.mindmap-node.is-selected').forEach(n => n.classList.remove('is-selected'));
    });

    renderTree(currentMap.root);
  }

  function renderTree(root) {
    const tree = container.querySelector('#mindmap-tree');
    if (!tree || !root) return;
    tree.innerHTML = buildNode(root, 0);
    attachNodeEvents();
  }

  function buildNode(node, depth) {
    const hasChildren = node.children && node.children.length > 0;
    const depthClass = `mindmap-node--depth-${Math.min(depth, 3)}`;

    return `
      <div class="mindmap-node-wrapper" data-node-id="${node.id}">
        <div class="mindmap-node ${depthClass}" data-node-id="${node.id}">
          ${hasChildren ? `
            <button class="mindmap-toggle" data-toggle="${node.id}" aria-label="فتح/إغلاق">
              <span class="toggle-icon">▼</span>
            </button>
          ` : '<span class="mindmap-toggle-placeholder"></span>'}
          <span class="mindmap-node-label">${escapeHTML(node.label)}</span>
        </div>
        ${hasChildren ? `
          <div class="mindmap-children" data-children-of="${node.id}">
            ${node.children.map(child => buildNode(child, depth + 1)).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  function attachNodeEvents() {
    if (!container) return;

    container.querySelectorAll('.mindmap-node').forEach(nodeEl => {
      nodeEl.addEventListener('click', (e) => {
        if (e.target.closest('.mindmap-toggle')) return;
        selectNode(nodeEl.dataset.nodeId);
      });
    });

    container.querySelectorAll('.mindmap-toggle').forEach(toggle => {
      toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleChildren(toggle.dataset.toggle, toggle);
      });
    });
  }

  function toggleChildren(nodeId, toggleBtn) {
    const children = container.querySelector(`[data-children-of="${nodeId}"]`);
    if (!children) return;
    const isHidden = children.classList.toggle('is-hidden');
    const icon = toggleBtn.querySelector('.toggle-icon');
    if (icon) icon.textContent = isHidden ? '▶' : '▼';
  }

  function selectNode(nodeId) {
    const node = findNode(currentMap.root, nodeId);
    if (!node) return;
    selectedNode = nodeId;

    container.querySelectorAll('.mindmap-node').forEach(n => {
      n.classList.toggle('is-selected', n.dataset.nodeId === nodeId);
    });

    const detail = container.querySelector('#mindmap-detail');
    if (!detail) return;
    detail.hidden = false;
    detail.querySelector('#mindmap-detail-title').textContent = node.label;
    detail.querySelector('#mindmap-detail-desc').textContent = node.description || 'لا يوجد وصف إضافي.';

    if (window.Progress) window.Progress.markTermViewed(`mindmap-${nodeId}`);
  }

  function findNode(node, id) {
    if (!node) return null;
    if (node.id === id) return node;
    if (node.children) {
      for (const child of node.children) {
        const found = findNode(child, id);
        if (found) return found;
      }
    }
    return null;
  }

  function changeZoom(delta) {
    zoomLevel = Math.max(0.5, Math.min(2, zoomLevel + delta));
    updateZoom();
  }

  function updateZoom() {
    const canvas = container.querySelector('#mindmap-canvas');
    if (canvas) canvas.style.transform = `scale(${zoomLevel})`;
  }

  function escapeHTML(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  return {
    load,
    renderList,
    openMap,
    getMindmaps: () => mindmaps
  };
})();

window.MindMap = MindMap;
