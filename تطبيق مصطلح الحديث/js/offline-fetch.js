/**
 * offline-fetch.js — عند فتح التطبيق من الجهاز مباشرة (file://) يمنع المتصفح fetch()،
 * فنقدّم ملفات data/*.json من data/bundle.js بدلًا منه.
 */
(function () {
  'use strict';
  const bundle = window.__DATA_BUNDLE__;
  if (!bundle || location.protocol !== 'file:') return;
  const realFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const key = decodeURI(url.split(/[?#]/)[0]).replace(/^\.\//, '');
    if (Object.prototype.hasOwnProperty.call(bundle, key)) {
      return Promise.resolve(new Response(JSON.stringify(bundle[key]), {
        status: 200, headers: { 'Content-Type': 'application/json' }
      }));
    }
    if (key.startsWith('data/')) {
      return Promise.resolve(new Response('', { status: 404, statusText: 'Not Found' }));
    }
    return realFetch ? realFetch(input, init) : Promise.reject(new TypeError('fetch unavailable'));
  };
})();
