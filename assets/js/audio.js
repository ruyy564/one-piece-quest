/**
 * Простые звуки без файлов: WebAudio-осцилляторы.
 * Работают только после первого касания экрана (политика браузеров).
 */
window.Sound = (function () {
  'use strict';

  const KEY = 'opq.sound';
  let ctx = null;
  let enabled = localStorage.getItem(KEY) !== 'off';

  function audio() {
    if (!enabled) return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try { ctx = new Ctor(); } catch (err) { return null; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, duration, type, gainValue) {
    const ac = audio();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime + start);
    gain.gain.setValueAtTime(0.0001, ac.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(gainValue || 0.12, ac.currentTime + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(ac.currentTime + start);
    osc.stop(ac.currentTime + start + duration + 0.02);
  }

  return {
    get enabled() { return enabled; },

    unlock: function () { audio(); },

    click: function () {
      tone(520, 0, 0.07, 'triangle', 0.05);
    },

    success: function () {
      tone(523.25, 0, 0.16, 'sine', 0.09);
      tone(659.25, 0.10, 0.18, 'sine', 0.09);
      tone(783.99, 0.20, 0.30, 'sine', 0.10);
    },

    epic: function () {
      tone(196, 0, 0.5, 'sawtooth', 0.06);
      tone(261.63, 0.12, 0.5, 'triangle', 0.07);
      tone(392, 0.24, 0.7, 'sine', 0.09);
      tone(523.25, 0.36, 0.9, 'sine', 0.08);
    },

    error: function () {
      tone(180, 0, 0.18, 'square', 0.05);
      tone(140, 0.12, 0.22, 'square', 0.05);
    },

    toggle: function () {
      enabled = !enabled;
      localStorage.setItem(KEY, enabled ? 'on' : 'off');
      if (enabled) audio();
      return enabled;
    }
  };
})();
