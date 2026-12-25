/**
 * data-loader.js — طبقة تحميل البيانات
 * تطبيق علوم الحديث — المرحلة 2
 */

const DataLoader = (() => {
  'use strict';

  const cache = {};

  async function loadJSON(path) {
    if (cache[path]) return cache[path];
    try {
      const res = await fetch(path);
      if (!res.ok) throw new Error(`فشل تحميل ${path} (${res.status})`);
      const data = await res.json();
      cache[path] = data;
      return data;
    } catch (e) {
      console.error('DataLoader:', e);
      throw e;
    }
  }

  async function loadCurriculum() {
    return loadJSON('data/curriculum.json');
  }

  async function loadSources() {
    return loadJSON('data/sources.json');
  }

  async function loadTerms() {
    const data = await loadJSON('data/terms.json');
    return data.terms || [];
  }

  async function loadUnit(unitId) {
    return loadJSON(`data/units/${unitId}.json`);
  }

  async function loadAllUnits() {
    const curriculum = await loadCurriculum();
    const unitIds = (curriculum.units || []).map(u => u.id);
    const units = await Promise.all(
      unitIds.map(id => loadUnit(id).catch(() => null))
    );
    return units.filter(Boolean);
  }

  function clearCache() {
    Object.keys(cache).forEach(k => delete cache[k]);
  }

  return {
    loadJSON,
    loadCurriculum,
    loadSources,
    loadTerms,
    loadUnit,
    loadAllUnits,
    clearCache
  };
})();

window.DataLoader = DataLoader;