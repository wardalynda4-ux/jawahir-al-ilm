/**
 * progress.js — نظام تتبع تقدم المتعلّمة
 * تطبيق علوم الحديث — المرحلة 2
 */

const Progress = (() => {
  'use strict';

  const STORAGE_KEY = 'hadith-app-progress-v1';

  const defaultState = {
    version: '1.0',
    startedAt: null,
    lastVisit: null,
    units: {},
    termsViewed: [],
    exercisesDone: [],
    quizResults: [],
    labSessions: [],
    streak: { current: 0, longest: 0, lastDate: null }
  };

  let state = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        state = JSON.parse(raw);
        state = Object.assign({}, defaultState, state);
      } else {
        state = JSON.parse(JSON.stringify(defaultState));
        state.startedAt = new Date().toISOString();
      }
      updateStreak();
      state.lastVisit = new Date().toISOString();
      save();
    } catch (e) {
      console.warn('Progress: فشل التحميل، إعادة التهيئة', e);
      state = JSON.parse(JSON.stringify(defaultState));
    }
    return state;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Progress: فشل الحفظ', e);
    }
  }

  function updateStreak() {
    const today = new Date().toISOString().slice(0, 10);
    const last = state.streak.lastDate;
    if (last === today) return;

    if (!last) {
      state.streak.current = 1;
    } else {
      const diff = daysBetween(last, today);
      if (diff === 1) state.streak.current += 1;
      else if (diff > 1) state.streak.current = 1;
    }
    if (state.streak.current > state.streak.longest) {
      state.streak.longest = state.streak.current;
    }
    state.streak.lastDate = today;
  }

  function daysBetween(d1, d2) {
    const a = new Date(d1);
    const b = new Date(d2);
    return Math.round((b - a) / (1000 * 60 * 60 * 24));
  }

  function markLessonComplete(unitId, lessonId) {
    if (!state.units[unitId]) {
      state.units[unitId] = { completed: false, lessons: {}, score: 0 };
    }
    state.units[unitId].lessons[lessonId] = true;
    save();
  }

  function markUnitComplete(unitId, score = 100) {
    if (!state.units[unitId]) {
      state.units[unitId] = { completed: false, lessons: {}, score: 0 };
    }
    state.units[unitId].completed = true;
    state.units[unitId].score = score;
    save();
  }

  function markTermViewed(termId) {
    if (!state.termsViewed.includes(termId)) {
      state.termsViewed.push(termId);
      save();
    }
  }

  function markExerciseDone(exerciseId) {
    if (!state.exercisesDone.includes(exerciseId)) {
      state.exercisesDone.push(exerciseId);
      save();
    }
  }

  function addQuizResult(quizId, score, total) {
    state.quizResults.push({ quizId, score, total, date: new Date().toISOString() });
    save();
  }

  function addLabSession(hadithId, result) {
    state.labSessions.push({ hadithId, result, date: new Date().toISOString() });
    save();
  }

  function getCompletionPercentage(totalUnits, totalLessons) {
    const completedUnits = Object.values(state.units).filter(u => u.completed).length;
    const completedLessons = Object.values(state.units).reduce(
      (sum, u) => sum + Object.keys(u.lessons || {}).length, 0
    );
    const unitPct = totalUnits ? (completedUnits / totalUnits) * 100 : 0;
    const lessonPct = totalLessons ? (completedLessons / totalLessons) * 100 : 0;
    return Math.round((unitPct * 0.6 + lessonPct * 0.4));
  }

  function getStats() {
    return {
      unitsCompleted: Object.values(state.units).filter(u => u.completed).length,
      lessonsCompleted: Object.values(state.units).reduce(
        (sum, u) => sum + Object.keys(u.lessons || {}).length, 0
      ),
      termsViewed: state.termsViewed.length,
      exercisesDone: state.exercisesDone.length,
      quizCount: state.quizResults.length,
      labSessions: state.labSessions.length,
      streak: state.streak
    };
  }

  function reset() {
    if (!confirm('هل أنتِ متأكدة من إعادة تعيين كل التقدم؟')) return;
    state = JSON.parse(JSON.stringify(defaultState));
    state.startedAt = new Date().toISOString();
    save();
  }

  function exportData() {
    return JSON.stringify(state, null, 2);
  }

  load();

  return {
    load, save,
    markLessonComplete, markUnitComplete,
    markTermViewed, markExerciseDone,
    addQuizResult, addLabSession,
    getCompletionPercentage, getStats,
    reset, exportData,
    getState: () => state
  };
})();

window.Progress = Progress;