/**
 * Логика приложения: связывает сценарий, состояние и интерфейс.
 */
(function () {
  'use strict';

  function click() {
    try { window.Sound.click(); } catch (err) {}
  }

  function fail() {
    try { window.Sound.error(); } catch (err) {}
  }

  /** Приём кода от сканера, ручного ввода или ссылки. */
  function handleCode(raw, options) {
    const silent = options && options.silent;
    const result = window.Store.submitCode(raw);

    if (result.ok) {
      try { window.Sound.success(); } catch (err) {}
      window.UI.render();
      const isRed = result.scene.glyph && result.scene.glyph.kind === 'red';
      window.UI.toast(isRed ? '🔴 Красный понеглиф получен!' : 'Друг в команде!', 'success');
      return true;
    }

    if (silent) return false;

    const messages = {
      empty: 'Пустой код — попробуй ещё раз',
      unknown: 'Такого кода нет. Посмотри на карточку внимательнее.',
      done: 'Этот понеглиф уже у тебя',
      ahead: 'Этот код ещё не твой — сначала найди друга на текущем острове'
    };
    fail();
    window.UI.toast(messages[result.reason] || 'Код не подошёл', 'error');
    return false;
  }

  function advance() {
    click();
    const before = window.Store.currentScene();
    const scene = window.Store.next();
    window.UI.render();
    if (before && scene && scene.kind === 'finale' && scene.id !== before.id) {
      try { window.Sound.epic(); } catch (err) {}
    }
  }

  const actions = {
    'advance': function () {
      advance();
    },

    'to-task': function () {
      click();
      window.Store.setStage('task');
      window.UI.render();
    },

    'open-scan': function (el) {
      click();
      window.UI.openScanner(el.dataset.mode || 'camera');
    },

    'scan-camera': function () {
      click();
      window.UI.openScanner('camera');
    },

    'finale-open': function () {
      click();
      const scene = window.Store.currentScene();
      if (scene && scene.video && window.STORY.meta.videoEnabled) {
        window.Store.setStage('cinema');
        window.UI.render();
        return;
      }
      window.Store.setStage('reward');
      window.UI.render();
      window.UI.confetti();
      try { window.Sound.epic(); } catch (err) {}
    },

    'cinema-next': function () {
      click();
      window.UI.cinemaNext();
    },

    'cinema-skip': function () {
      click();
      window.UI.cinemaSkip();
    },

    'open-menu': function () {
      click();
      window.UI.openMenu();
    },

    'close-modal': function () {
      window.UI.closeModal();
    },

    'toggle-sound': function () {
      window.Sound.toggle();
      window.UI.openMenu();
    },

    'copy-code': function (el) {
      click();
      const code = el.dataset.code || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () {
          window.UI.toast('Код скопирован: ' + code, 'success');
        }).catch(function () {
          window.UI.toast('Код: ' + code, 'info');
        });
      } else {
        window.UI.toast('Код: ' + code, 'info');
      }
    },

    'skip-station': function () {
      if (!window.confirm('Пропустить текущую станцию и засчитать её как пройденную?')) return;
      window.Store.skipCurrent();
      window.UI.closeModal();
      window.UI.render();
      window.UI.toast('Станция пропущена (режим организатора)', 'info');
    },

    'reset-progress': function () {
      if (!window.confirm('Сбросить весь прогресс квеста? Это нельзя отменить.')) return;
      window.Store.reset();
      window.UI.closeModal();
      window.UI.render();
      window.UI.toast('Прогресс сброшен. Плавание начинается заново.', 'info');
    }
  };

  function onClick(event) {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = actions[el.dataset.action];
    if (!action) return;
    event.preventDefault();
    action(el);
  }

  function onKeydown(event) {
    if (event.key === 'Escape' && !document.getElementById('modal').hidden) {
      window.UI.closeModal();
    }
  }

  /** Фон сайта из assets/img (путь задаётся в story.js → meta.background). */
  function applyTheme() {
    const bg = window.STORY.meta.background;
    if (!bg) return;
    let url = bg;
    try {
      url = new URL(bg, window.location.href).href;
    } catch (err) {
      /* оставляем как есть */
    }
    document.documentElement.style.setProperty('--site-bg', 'url("' + url + '")');
  }

  function start() {
    applyTheme();
    window.UI.init();
    window.UI.setCodeHandler(handleCode);

    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('pointerdown', function () { window.Sound.unlock(); }, { once: true });

    // Если QR вёл на полный URL со ?code=… — сразу применяем код.
    const code = window.Store.codeFromUrl();
    if (code) {
      handleCode(code, { silent: true });
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('code');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      } catch (err) {}
    }

    window.App = {
      handleCode: handleCode,
      advance: advance,
      actions: actions
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
