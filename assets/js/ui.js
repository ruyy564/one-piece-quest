/**
 * Отрисовка экранов визуальной новеллы + модалки, тосты, сканер.
 */
window.UI = (function () {
  'use strict';

  let els = {};
  let codeHandler = null;
  let scanActive = false;

  const red = '🔴';

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function paragraphs(list) {
    return (list || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
  }

  function quoteBlock(quote, author) {
    if (!quote) return '';
    const text = typeof quote === 'string' ? quote : quote.text;
    const who = author || (typeof quote === 'object' ? quote.author : '');
    return (
      '<blockquote class="quote">' +
        '<p class="quote__text">«' + esc(text) + '»</p>' +
        (who ? '<cite class="quote__author">— ' + esc(who) + '</cite>' : '') +
      '</blockquote>'
    );
  }

  function organizerBlock(scene) {
    const org = scene.organizer;
    if (!org) return '';
    return (
      '<details class="organizer">' +
        '<summary class="organizer__summary">🎬 Организатору (не подглядывать капитану)</summary>' +
        '<div class="organizer__body">' +
          (org.need && org.need.length
            ? '<p class="organizer__label">Подготовить:</p><ul class="organizer__list">' +
              org.need.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>'
            : '') +
          (org.note ? '<p class="organizer__note">' + esc(org.note) + '</p>' : '') +
        '</div>' +
      '</details>'
    );
  }

  function chapterHead(scene, extraClass) {
    return (
      '<header class="chapter ' + (extraClass || '') + '">' +
        '<span class="chapter__label">' + esc(scene.chapter) + '</span>' +
        '<span class="chapter__island">' + esc(scene.island) + '</span>' +
      '</header>'
    );
  }

  /* ───────────────────────────────── HUD ───────────────────────────────── */

  function renderHud() {
    const p = Store.progress();
    const scene = Store.currentScene();
    const hide = scene && scene.kind === 'prologue';

    els.hud.hidden = !!hide;
    document.body.classList.toggle('no-hud', !!hide);
    if (hide) return;

    els.friends.innerHTML = '👥 <b>' + p.friends + '/' + p.totalFriends + '</b>';
    els.glyphs.innerHTML = '🗿 <b>' + p.glyphs + '/' + p.totalGlyphs + '</b>';
    els.red.innerHTML = red + ' <b>' + p.red + '/' + p.totalRed + '</b>';
    els.location.innerHTML = '📍 <b>' + esc(p.locationLabel) + '</b>';
    els.distance.innerHTML = '⛵ <b>' + (p.remaining ? p.remaining + ' до Ван Писа' : 'Ван Пис рядом') + '</b>';
    els.bar.style.width = Math.round((p.friends / Math.max(1, p.totalFriends)) * 100) + '%';
    els.red.classList.toggle('is-full', p.red === p.totalRed);
  }

  /* ─────────────────────────────── экраны ─────────────────────────────── */

  function prologue(scene) {
    return (
      '<article class="scene scene--prologue">' +
        chapterHead(scene) +
        '<h1 class="scene__title">' + esc(scene.title) + '</h1>' +
        '<p class="scene__lead">' + esc(scene.lead) + '</p>' +
        quoteBlock(scene.quote) +
        '<div class="scene__text">' + paragraphs(scene.paragraphs) + '</div>' +
        (scene.objective
          ? '<ul class="objectives">' + scene.objective.map(function (o) {
              return '<li>' + esc(o) + '</li>';
            }).join('') + '</ul>'
          : '') +
        '<div class="scene__actions">' +
          '<button class="btn btn--primary" data-action="advance" type="button">' + esc(scene.cta || 'Дальше') + '</button>' +
        '</div>' +
      '</article>'
    );
  }

  function brief(scene) {
    return (
      '<article class="scene scene--brief">' +
        chapterHead(scene) +
        '<h1 class="scene__title">' + esc(scene.title) + '</h1>' +
        '<p class="scene__lead">' + esc(scene.lead) + '</p>' +
        '<div class="scene__text">' + paragraphs(scene.paragraphs) + '</div>' +
        '<ul class="rules">' + (scene.rules || []).map(function (r) {
          return (
            '<li class="rule">' +
              '<span class="rule__icon">' + esc(r.icon) + '</span>' +
              '<div class="rule__body"><b class="rule__title">' + esc(r.title) + '</b>' +
              '<span class="rule__text">' + esc(r.text) + '</span></div>' +
            '</li>'
          );
        }).join('') + '</ul>' +
        '<div class="scene__actions">' +
          '<button class="btn btn--primary" data-action="advance" type="button">' + esc(scene.cta || 'Дальше') + '</button>' +
        '</div>' +
      '</article>'
    );
  }

  function stationMeet(scene) {
    const crew = scene.crew;
    return (
      '<article class="scene scene--station">' +
        chapterHead(scene) +
        '<div class="crew-badge">' +
          '<span class="crew-badge__emoji">' + esc(crew.emoji) + '</span>' +
          '<span class="crew-badge__who">' + esc(crew.friend) + '</span>' +
          '<span class="crew-badge__role">' + esc(crew.anime) + ' · ' + esc(crew.role) + '</span>' +
        '</div>' +
        '<h1 class="scene__title">' + esc(scene.meet.title) + '</h1>' +
        '<div class="scene__text">' + paragraphs(scene.meet.paragraphs) + '</div>' +
        quoteBlock(scene.meet.quote, scene.meet.quoteAuthor) +
        '<p class="scene__place">Ты здесь: <b>' + esc(scene.place) + '</b></p>' +
        '<div class="scene__actions">' +
          '<button class="btn btn--primary" data-action="to-task" type="button">Принять вызов</button>' +
        '</div>' +
      '</article>'
    );
  }

  function stationTask(scene) {
    const task = scene.task;
    return (
      '<article class="scene scene--station">' +
        chapterHead(scene) +
        '<h1 class="scene__title">' + esc(task.title) + '</h1>' +
        '<p class="scene__goal">' + esc(task.goal) + '</p>' +
        '<ol class="steps">' + (task.steps || []).map(function (s) {
          return '<li>' + esc(s) + '</li>';
        }).join('') + '</ol>' +
        (task.note ? '<p class="scene__note">' + esc(task.note) + '</p>' : '') +
        '<div class="scene__actions">' +
          '<button class="btn btn--primary" data-action="open-scan" type="button">📷 Сканировать QR</button>' +
          '<button class="btn btn--ghost" data-action="open-scan" data-mode="manual" type="button">Ввести код вручную</button>' +
        '</div>' +
        organizerBlock(scene) +
      '</article>'
    );
  }

  function glyphCard(scene) {
    const glyph = scene.glyph || {};
    const isRed = glyph.kind === 'red';
    return (
      '<div class="glyph ' + (isRed ? 'glyph--red' : 'glyph--normal') + '">' +
        '<div class="glyph__stone">' + (isRed ? '🔴' : '🗿') + '</div>' +
        '<div class="glyph__info">' +
          '<span class="glyph__label">Понеглиф получен</span>' +
          '<b class="glyph__title">' + esc(glyph.title || 'Понеглиф') + '</b>' +
          (isRed
            ? '<span class="glyph__hint">Красный · №' + esc(glyph.number) + ' из 4</span>'
            : '<span class="glyph__hint">Обычный</span>') +
        '</div>' +
      '</div>'
    );
  }

  function stationReward(scene) {
    const crew = scene.crew;
    return (
      '<article class="scene scene--reward">' +
        chapterHead(scene) +
        '<h1 class="scene__title">' + esc(scene.reward.title) + '</h1>' +
        glyphCard(scene) +
        '<div class="scene__text">' + paragraphs(scene.reward.paragraphs) + '</div>' +
        (scene.reward.line ? '<p class="scene__line">' + esc(scene.reward.line) + '</p>' : '') +
        '<div class="crew-card">' +
          '<span class="crew-card__emoji">' + esc(crew.emoji) + '</span>' +
          '<div class="crew-card__text">' +
            '<b class="crew-card__name">' + esc(crew.anime) + '</b>' +
            '<span class="crew-card__sub">' + esc(crew.role) + ' · играет ' + esc(crew.friend) + '</span>' +
          '</div>' +
          '<span class="crew-card__check">в команде</span>' +
        '</div>' +
        '<div class="scene__actions">' +
          '<button class="btn btn--primary" data-action="advance" type="button">Продолжить плавание →</button>' +
        '</div>' +
      '</article>'
    );
  }

  function finale(scene, stage) {
    if (stage === 'reward') {
      return (
        '<article class="scene scene--finale scene--finale-done">' +
          chapterHead(scene) +
          '<h1 class="scene__title">' + esc(scene.after.title) + '</h1>' +
          '<div class="scene__text">' + paragraphs(scene.after.paragraphs) + '</div>' +
          '<div class="laugh-tale">' +
            '<span class="laugh-tale__label">' + esc(scene.notePlaceLabel) + '</span>' +
            '<b class="laugh-tale__place">' + esc(STORY.meta.laughTalePlace) + '</b>' +
          '</div>' +
          '<div class="scene__text"><p>А теперь — за подарком. И не забудь забрать команду с собой.</p></div>' +
          '<div class="scene__actions">' +
            '<button class="btn btn--ghost" data-action="open-menu" type="button">Меню организатора</button>' +
          '</div>' +
        '</article>'
      );
    }

    return (
      '<article class="scene scene--finale">' +
        chapterHead(scene) +
        '<h1 class="scene__title">' + esc(scene.title) + '</h1>' +
        '<p class="scene__lead">' + esc(scene.lead) + '</p>' +
        '<div class="scene__text">' + paragraphs(scene.paragraphs) + '</div>' +
        '<div class="letter">' +
          '<span class="letter__seal">☠</span>' +
          '<p class="letter__text">«' + esc(scene.letter.text) + '»</p>' +
          '<cite class="letter__author">— ' + esc(scene.letter.author) + '</cite>' +
        '</div>' +
        '<div class="scene__actions">' +
          '<button class="btn btn--primary" data-action="finale-open" type="button">' + esc(scene.cta) + '</button>' +
        '</div>' +
      '</article>'
    );
  }

  function renderScene() {
    const scene = Store.currentScene();
    const stage = Store.state.stage;
    if (!scene) return '';
    if (scene.kind === 'prologue') return prologue(scene);
    if (scene.kind === 'brief') return brief(scene);
    if (scene.kind === 'finale') return finale(scene, stage === 'reward' ? 'reward' : 'meet');
    if (stage === 'task') return stationTask(scene);
    if (stage === 'reward') return stationReward(scene);
    return stationMeet(scene);
  }

  function render() {
    els.screen.innerHTML = renderScene();
    renderHud();
    document.body.dataset.scene = (Store.currentScene() || {}).kind || '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ───────────────────────────── модалки/тосты ───────────────────────────── */

  function openModal(html, options) {
    els.modalBody.innerHTML = html;
    els.modal.hidden = false;
    document.body.classList.add('is-locked');
    if (options && options.onOpen) options.onOpen(els.modalBody);
  }

  function closeModal() {
    stopScanner();
    els.modal.hidden = true;
    els.modalBody.innerHTML = '';
    document.body.classList.remove('is-locked');
  }

  let toastTimer = 0;

  function toast(text, type) {
    els.toast.textContent = text;
    els.toast.className = 'toast toast--' + (type || 'info');
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.hidden = true; }, 3200);
  }

  function confetti() {
    const colors = ['#e0b657', '#e2574c', '#3fa34d', '#4a90d9', '#f5f0e1'];
    for (let i = 0; i < 60; i++) {
      const piece = document.createElement('i');
      piece.className = 'confetti';
      piece.style.left = Math.random() * 100 + 'vw';
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = (Math.random() * 0.9).toFixed(2) + 's';
      piece.style.transform = 'rotate(' + Math.round(Math.random() * 360) + 'deg)';
      document.body.appendChild(piece);
      setTimeout(function () { piece.remove(); }, 5000);
    }
  }

  /* ─────────────────────────────── сканер ─────────────────────────────── */

  function stopScanner() {
    if (scanActive) {
      window.QrScanner.stop();
      scanActive = false;
    }
  }

  function scannerMarkup(manualOnly) {
    return (
      '<div class="scan">' +
        '<h2 class="scan__title">QR-код друга</h2>' +
        '<div class="scan__viewport" id="scan-viewport"' + (manualOnly ? ' hidden' : '') + '>' +
          '<video id="scan-video" playsinline muted></video>' +
          '<div class="scan__reticle" aria-hidden="true"></div>' +
        '</div>' +
        '<p class="scan__hint" id="scan-hint">' +
          (manualOnly ? 'Введи код, который написан на карточке' : 'Наведи камеру на QR-код') +
        '</p>' +
        '<form class="scan__form" id="scan-form">' +
          '<input class="scan__input" id="scan-code" name="code" type="text" inputmode="text" ' +
            'autocapitalize="characters" autocomplete="off" spellcheck="false" ' +
            'placeholder="например, ZORO-SHEBBY" aria-label="Код с QR" />' +
          '<button class="btn btn--primary" type="submit">Проверить</button>' +
        '</form>' +
        '<div class="scan__extra">' +
          '<label class="btn btn--ghost scan__file">🖼 Фото QR' +
            '<input type="file" accept="image/*" id="scan-file" hidden />' +
          '</label>' +
          '<button class="btn btn--ghost" type="button" data-action="scan-camera">📷 Включить камеру</button>' +
        '</div>' +
        '<p class="scan__note">Код принимается в любом виде: <b>ZORO-SHEBBY</b>, <b>OPQ:ZORO-SHEBBY</b> или ссылка с <b>?code=…</b></p>' +
      '</div>'
    );
  }

  function startScanner() {
    const video = document.getElementById('scan-video');
    const hint = document.getElementById('scan-hint');
    const viewport = document.getElementById('scan-viewport');
    if (!video) return;

    viewport.hidden = false;
    scanActive = true;

    window.QrScanner.start({
      video: video,
      onResult: function (raw) {
        scanActive = false;
        closeModal();
        if (codeHandler) codeHandler(raw);
      },
      onError: function (reason) {
        scanActive = false;
        viewport.hidden = true;
        const messages = {
          'no-camera': 'Камера недоступна — введи код вручную.',
          'denied': 'Нет доступа к камере — введи код вручную.',
          'no-decoder': 'Не удалось включить распознавание (нет интернета?) — введи код вручную.'
        };
        if (hint) hint.textContent = messages[reason] || 'Камера не включилась — введи код вручную.';
      }
    });
  }

  function openScanner(mode) {
    const manualOnly = mode === 'manual';
    openModal(scannerMarkup(manualOnly), {
      onOpen: function (body) {
        const form = body.querySelector('#scan-form');
        const input = body.querySelector('#scan-code');
        const file = body.querySelector('#scan-file');

        form.addEventListener('submit', function (event) {
          event.preventDefault();
          const value = (input.value || '').trim();
          if (!value) {
            toast('Введи код', 'error');
            return;
          }
          closeModal();
          if (codeHandler) codeHandler(value);
        });

        file.addEventListener('change', function () {
          const chosen = file.files && file.files[0];
          if (!chosen) return;
          toast('Читаю QR…', 'info');
          window.QrScanner.scanImage(chosen).then(function (raw) {
            if (raw) {
              closeModal();
              if (codeHandler) codeHandler(raw);
            } else {
              toast('QR не распознан. Попробуй ещё раз или введи код вручную.', 'error');
            }
          }).catch(function () {
            toast('Не удалось открыть фото', 'error');
          });
        });

        if (!manualOnly) startScanner();
        else if (input) input.focus();
      }
    });
  }

  /* ─────────────────────────── меню организатора ─────────────────────────── */

  function openMenu() {
    const scene = Store.currentScene();
    const p = Store.progress();
    const isStation = scene && scene.kind === 'station';
    const code = isStation && scene.qr ? scene.qr.code : '';

    const list = Store.stations.map(function (s) {
      const done = Store.isCollected(s.id);
      return (
        '<li class="menu__code' + (done ? ' is-done' : '') + '">' +
          '<span class="menu__code-value">' + esc(s.qr.code) + '</span>' +
          '<span class="menu__code-who">' + esc(s.crew.anime) + ' · ' + esc(s.crew.friend) + '</span>' +
          '<span class="menu__code-mark">' + (done ? '✅' : (s.glyph.kind === 'red' ? '🔴' : '•')) + '</span>' +
        '</li>'
      );
    }).join('');

    openModal(
      '<div class="menu">' +
        '<h2 class="menu__title">Меню организатора</h2>' +
        '<p class="menu__hint">Луфи сюда лучше не смотреть: здесь все коды.</p>' +
        '<div class="menu__stats">' +
          '<span>👥 ' + p.friends + '/' + p.totalFriends + '</span>' +
          '<span>🔴 ' + p.red + '/' + p.totalRed + '</span>' +
          '<span>📍 ' + esc(p.locationLabel) + '</span>' +
        '</div>' +
        (code
          ? '<div class="menu__current">' +
              '<span class="menu__current-label">Сейчас: ' + esc(scene.chapter) + ' · ' + esc(scene.island) + '</span>' +
              '<b class="menu__current-code">' + esc(code) + '</b>' +
              '<button class="btn btn--ghost btn--small" type="button" data-action="copy-code" data-code="' + esc(code) + '">Скопировать</button>' +
            '</div>'
          : '') +
        '<div class="menu__actions">' +
          '<button class="btn btn--ghost btn--small" type="button" data-action="toggle-sound">' +
            (Sound.enabled ? '🔊 Звук включён' : '🔇 Звук выключен') + '</button>' +
          (Store.state.sceneIndex < Store.scenes.length - 1
            ? '<button class="btn btn--ghost btn--small" type="button" data-action="skip-station">⏭ Пропустить станцию</button>'
            : '') +
          '<button class="btn btn--danger btn--small" type="button" data-action="reset-progress">↺ Сбросить прогресс</button>' +
        '</div>' +
        '<details class="menu__details">' +
          '<summary>Все коды и подсказки</summary>' +
          '<ul class="menu__codes">' + list + '</ul>' +
          '<p class="menu__hint">Печать QR-карточек: открой <b>tools/qr-print.html</b></p>' +
        '</details>' +
      '</div>'
    );
  }

  /* ─────────────────────────────── запуск ─────────────────────────────── */

  function init() {
    els = {
      hud: document.getElementById('hud'),
      friends: document.getElementById('hud-friends'),
      glyphs: document.getElementById('hud-glyphs'),
      red: document.getElementById('hud-red'),
      location: document.getElementById('hud-location'),
      distance: document.getElementById('hud-distance'),
      bar: document.getElementById('hud-progress'),
      screen: document.getElementById('screen'),
      modal: document.getElementById('modal'),
      modalBody: document.getElementById('modal-body'),
      toast: document.getElementById('toast')
    };
    render();
  }

  return {
    init: init,
    render: render,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    openScanner: openScanner,
    openMenu: openMenu,
    stopScanner: stopScanner,
    confetti: confetti,
    setCodeHandler: function (fn) { codeHandler = fn; }
  };
})();


