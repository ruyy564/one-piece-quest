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

      // сюжетный слой: награда, звание и ключевое слово главы
      const quest = (window.QUEST && window.QUEST.stations && window.QUEST.stations[result.scene.id]) || null;
      if (quest) {
        window.Store.setBounty(quest.bounty, quest.rank);
      }

      window.UI.render();
      const isRed = result.scene.glyph && result.scene.glyph.kind === 'red';
      const name = result.scene.crew ? result.scene.crew.anime : 'Друг';
      window.UI.toast((isRed ? '🔴 Красный понеглиф! ' : '') + name + ' присоединился к команде!', 'success');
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

  function penaltyModal(hint, title) {
    const list = (window.QUEST && window.QUEST.penalties) || [];
    const fant = list.length ? list[Math.floor(Math.random() * list.length)] : 'Скажи комплимент каждому в комнате.';
    window.UI.openModal(
      '<div class="penalty">' +
        '<b class="penalty__title">' + (title || 'Провал') + '</b>' +
        (hint ? '<p class="penalty__text">Подсказка: ' + hint + '</p>' : '') +
        '<p class="penalty__text"><b>Штраф:</b> ' + fant + '</p>' +
        '<div class="penalty__actions">' +
          '<button class="btn btn--primary" type="button" data-action="close-modal">Принять</button>' +
        '</div>' +
      '</div>'
    );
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

    'to-choice': function () {
      click();
      window.Store.setStage('choice');
      window.UI.render();
    },

    'ship-built': function () {
      click();
      window.Store.setStage('reward');
      window.UI.render();
      window.UI.confetti();
      try { window.Sound.epic(); } catch (err) {}
    },

    'coord-answer': function () {
      const input = document.getElementById('coord-input');
      const value = (input && input.value ? input.value : '').trim().toUpperCase().replace(/\s+/g, '');
      const coord = window.QUEST.coordinate;
      if (!coord) return;
      if (value === coord.word) {
        click();
        window.Store.patch({ coordSolved: true });
        window.UI.render();
        window.UI.confetti();
        try { window.Sound.epic(); } catch (err) {}
        window.UI.toast('Координата найдена: ' + coord.word, 'success');
      } else {
        window.Store.addPenalty();
        fail();
        window.UI.toast('Не складывается. Смотри на ключ внимательнее.', 'error');
      }
    },

    'choose': function (el) {
      click();
      const scene = window.Store.currentScene();
      const quest = (window.QUEST.stations || {})[scene.id];
      if (!quest || !quest.choice) return;
      const index = Number(el.dataset.index);
      const option = quest.choice.options[index];
      if (!option) return;

      window.Store.patch({
        choice: index,
        trust: (window.Store.state.trust || 0) + (option.trust || 0)
      });
      if (option.penalty) window.Store.addPenalty();
      window.Store.setStage('choice');
      window.UI.render();

      if ((option.trust || 0) > 0) window.UI.toast('Доверие команды выросло', 'success');
      else if ((option.trust || 0) < 0) window.UI.toast('Доверие просело — будет штраф', 'error');
    },

    'to-puzzle': function () {
      click();
      window.Store.patch({ puzzleIndex: 0, puzzleSolved: 0 });
      window.Store.setStage('puzzle');
      window.UI.render();
    },

    'answer': function (el) {
      const scene = window.Store.currentScene();
      const quest = (window.QUEST.stations || {})[scene.id];
      if (!quest || !quest.puzzle) return;
      const puzzle = quest.puzzle;
      const index = Number(window.Store.state.puzzleIndex) || 0;
      const question = puzzle.questions[index];
      const picked = Number(el.dataset.index);

      if (picked === question.answer) {
        const solved = (window.Store.state.puzzleSolved || 0) + 1;
        window.Store.patch({ puzzleSolved: solved, puzzleIndex: solved });
        if (solved >= puzzle.questions.length && puzzle.fragment) {
          window.Store.addCoord(puzzle.fragment);
          if (puzzle.extra) window.Store.addCoord(puzzle.extra);
          if (puzzle.extra2) window.Store.addCoord(puzzle.extra2);
        }
        try { window.Sound.success(); } catch (err) {}
        window.UI.render();
        if (solved >= puzzle.questions.length) {
          window.UI.toast(puzzle.fragment ? 'Руна получена: ' + puzzle.fragment : 'Понеглиф расшифрован', 'success');
        }
        return;
      }

      window.Store.addPenalty();
      if ((window.Store.state.trust || 0) < 0) window.Store.addPenalty();
      try { window.Sound.error(); } catch (err) {}
      penaltyModal(question.hint, 'Руна погасла');
    },

    'open-code': function (el) {
      click();
      const scene = window.Store.currentScene();
      const hint = scene && scene.qr ? scene.qr.hint : '';
      window.UI.openCodeEntry(hint);
    },

    'open-map': function () {
      click();
      window.UI.openMap();
    },

    'map-go': function () {
      click();
      window.UI.closeModal();
      advance();
    },

    'map-info': function () {
      window.UI.toast('Этот остров ещё впереди — сначала собери команду', 'info');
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

    'open-handouts': function () {
      click();
      window.UI.openHandouts();
    },

    'print-handouts': function () {
      click();
      window.UI.printHandouts();
    },

    'download-handouts': function () {
      click();
      window.UI.downloadHandouts();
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
