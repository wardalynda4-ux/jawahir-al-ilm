/**
 * sounds.js — نظام الأصوات التفاعلية
 * تطبيق علوم الحديث — المرحلة 2
 */

const Sounds = (() => {
  'use strict';

  const STORAGE_KEY = 'hadith-app-sound-enabled';
  let audioContext = null;
  let enabled = true;

  function loadPreference() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) enabled = saved === 'true';
    } catch (e) {
      enabled = true;
    }
  }

  function savePreference() {
    try {
      localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch (e) { /* تجاهل */ }
  }

  function getContext() {
    if (!audioContext) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioContext = new Ctx();
    }
    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(() => {});
    }
    return audioContext;
  }

  function playTone(frequency, duration, type = 'sine', volume = 0.08, delay = 0) {
    if (!enabled) return;
    const ctx = getContext();
    if (!ctx) return;

    try {
      const startTime = ctx.currentTime + delay;
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, startTime);

      gainNode.gain.setValueAtTime(volume, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.start(startTime);
      oscillator.stop(startTime + duration + 0.02);
    } catch (e) { /* تجاهل */ }
  }

  function click() { playTone(880, 0.06, 'sine', 0.06); }
  function softClick() { playTone(660, 0.05, 'sine', 0.04); }
  function success() {
    playTone(523.25, 0.12, 'sine', 0.09, 0);
    playTone(659.25, 0.12, 'sine', 0.09, 0.1);
    playTone(783.99, 0.18, 'sine', 0.09, 0.2);
  }
  function error() {
    playTone(320, 0.14, 'triangle', 0.07, 0);
    playTone(220, 0.22, 'triangle', 0.07, 0.12);
  }
  function navigate() {
    playTone(587.33, 0.07, 'sine', 0.05, 0);
    playTone(880, 0.08, 'sine', 0.05, 0.06);
  }
  function complete() {
    playTone(523.25, 0.1, 'sine', 0.09, 0);
    playTone(659.25, 0.1, 'sine', 0.09, 0.09);
    playTone(783.99, 0.1, 'sine', 0.09, 0.18);
    playTone(1046.5, 0.25, 'sine', 0.1, 0.27);
  }
  function flip() {
    playTone(440, 0.06, 'sine', 0.05, 0);
    playTone(660, 0.08, 'sine', 0.05, 0.05);
  }

  function toggle() {
    enabled = !enabled;
    savePreference();
    updateToggleButton();
    if (enabled) playTone(880, 0.1, 'sine', 0.07);
    return enabled;
  }

  function isEnabled() { return enabled; }

  function updateToggleButton() {
    const btn = document.getElementById('sound-toggle');
    if (!btn) return;
    btn.textContent = enabled ? '🔊' : '🔇';
    btn.classList.toggle('muted', !enabled);
    btn.title = enabled ? 'كتم الصوت' : 'تشغيل الصوت';
  }

  function attachToButtons() {
    document.addEventListener('click', (e) => {
      if (e.target.closest('input, textarea, select, a[href^="mailto"]')) return;

      const btn = e.target.closest(
        'button, .action-card, .unit-card, .dict-card, .quiz-option, ' +
        '.related-term, .lab-step-btn, .lab-card, .ex-option, .ex-order-item, ' +
        '.network-node, .nav-btn'
      );
      if (!btn) return;

      if (
        btn.classList.contains('btn-success') ||
        btn.id?.includes('complete') ||
        btn.classList.contains('lesson-complete-btn')
      ) {
        success();
      } else if (btn.classList.contains('btn-danger')) {
        error();
      } else if (btn.classList.contains('nav-btn')) {
        navigate();
      } else if (btn.classList.contains('related-term')) {
        flip();
      } else if (
        btn.classList.contains('btn-warning') ||
        btn.classList.contains('btn-ghost')
      ) {
        softClick();
      } else {
        click();
      }
    }, true);
  }

  function init() {
    loadPreference();
    attachToButtons();

    const btn = document.getElementById('sound-toggle');
    if (btn) {
      updateToggleButton();
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggle();
      });
    }

    const resume = () => {
      const ctx = getContext();
      if (ctx && ctx.state === 'suspended') ctx.resume();
      document.removeEventListener('click', resume, true);
      document.removeEventListener('touchstart', resume, true);
    };
    document.addEventListener('click', resume, true);
    document.addEventListener('touchstart', resume, true);

    setTimeout(updateToggleButton, 100);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { click, softClick, success, error, navigate, complete, flip, toggle, isEnabled, init };
})();

window.Sounds = Sounds;