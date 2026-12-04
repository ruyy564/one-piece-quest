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

  /* ──────────────────────────── арт-хелперы ──────────────────────────── */

  function artCrew(scene, done) {
    if (window.STORY.meta.useCustomArt) {
      return '<img class="art art--portrait" src="assets/img/crew/' + esc(scene.id) + '.png" ' +
        'alt="' + esc(scene.crew.anime) + '" loading="lazy" />';
    }
    return window.Art.medallion(scene.crew.icon, { color: scene.crew.color, done: done !== false });
  }

  function artLocation(scene) {
    const map = window.STORY.meta.art || {};
    const src = scene.art ? map[scene.art] : '';
    if (src) {
      return (
        '<img class="loc-banner__bg" src="' + esc(src) + '" alt="" aria-hidden="true" loading="lazy" />' +
        '<img class="loc-banner__img" src="' + esc(src) + '" alt="' + esc(scene.island) + '" loading="lazy" />'
      );
    }
    return window.Art.location(scene.art || 'shebby');
  }

  function artGlyph(scene) {
    const red = scene.glyph && scene.glyph.kind === 'red';
    if (window.STORY.meta.useCustomArt) {
      const name = red ? 'red' : 'normal';
      return '<img class="art art--glyph-img" src="assets/img/glyph/' + name + '.png" ' +
        'alt="' + esc(scene.glyph.title) + '" loading="lazy" />';
    }
    return window.Art.glyph({ red: red });
  }

  function artFlag() {
    if (window.STORY.meta.useCustomArt) {
      return '<img class="art art--flag-img" src="assets/img/flag.png" alt="Пиратский флаг" />';
    }
    return window.Art.flag({ strawHat: true });
  }

  /** Логотип из assets/img (или нарисованный флаг, если файла нет). */
  function artLogo() {
    const src = window.STORY.meta.logo;
    if (!src) return artFlag();
    return '<img class="art art--logo" src="' + esc(src) + '" alt="' + esc(window.STORY.meta.title) + '" data-logo="1" />';
  }

  function hydrateBanner() {
    els.screen.querySelectorAll('.loc-banner__img').forEach(function (img) {
      const apply = function () {
        const pic = img.closest('.loc-banner__pic');
        if (!pic) return;
        pic.classList.toggle('is-portrait', img.naturalHeight > img.naturalWidth * 1.05);
      };
      img.addEventListener('load', apply);
      if (img.complete && img.naturalWidth) apply();
    });
  }

  function hydrateLogo() {
    els.screen.querySelectorAll('img[data-logo]').forEach(function (img) {
      const swap = function () {
        const holder = document.createElement('span');
        holder.innerHTML = artFlag();
        const node = holder.firstElementChild;
        if (node && img.parentNode) img.parentNode.replaceChild(node, img);
      };
      img.addEventListener('error', swap);
      if (img.complete && img.naturalWidth === 0) swap();
    });
  }

  /* ───────────────────────── WANTED-постер ───────────────────────── */

  function wantedConf() {
    return window.STORY.meta.wanted || {};
  }

  function wantedIndex(scene) {
    const order = wantedConf().order || [];
    return order.indexOf(scene.id);
  }

  /** Позиция куска постера в inline-стиле: сетка cols × rows или точные ячейки cells. */
  function wantedStyle(index) {
    const w = wantedConf();
    const cells = w.cells || null;

    if (cells && cells[index]) {
      const cell = cells[index];
      const cw = Number(cell.w) || 100;
      const ch = Number(cell.h) || 100;
      return "background-image:url('" + w.src + "');" +
        'background-size:' + (10000 / cw) + '% ' + (10000 / ch) + '%;' +
        'background-position:' + (-(Number(cell.x) || 0) / cw * 100) + '% ' + (-(Number(cell.y) || 0) / ch * 100) + '%';
    }

    const cols = Math.max(1, w.cols || 3);
    const rows = Math.max(1, w.rows || 2);
    const col = index % cols;
    const row = Math.floor(index / cols);
    const posX = cols > 1 ? (col / (cols - 1)) * 100 : 0;
    const posY = rows > 1 ? (row / (rows - 1)) * 100 : 0;
    return "background-image:url('" + w.src + "');background-size:" + (cols * 100) + '% ' + (rows * 100) +
      '%;background-position:' + posX + '% ' + posY + '%';
  }

  function wantedPiece(scene, done) {
    const w = wantedConf();
    const idx = wantedIndex(scene);
    if (!w.src || idx < 0) return artCrew(scene, done);
    return '<span class="wanted-piece' + (done ? '' : ' is-locked') + '" style="' + wantedStyle(idx) +
      '" aria-hidden="true"></span>';
  }

  /** Крупный портрет в рамке WANTED для сцены встречи. */
  function wantedFrame(scene) {
    const idx = wantedIndex(scene);
    if (idx < 0) {
      return '<div class="wanted wanted--svg"><div class="wanted__pic">' + artCrew(scene, true) + '</div></div>';
    }
    return (
      '<figure class="wanted">' +
        '<span class="wanted__label">WANTED</span>' +
        '<span class="wanted__pic" style="' + wantedStyle(idx) + '" aria-hidden="true"></span>' +
      '</figure>'
    );
  }

  function finaleImage() {
    const src = (window.STORY.meta.art || {}).laughtale;
    if (!src) return '';
    return '<img class="finale-picture__img" src="' + esc(src) + '" alt="Лаф Тейл" loading="lazy" />';
  }

  function birthdayBlock() {
    const b = window.STORY.meta.birthday;
    if (!b) return '';
    const img = b.image
      ? '<img class="birthday__img" src="' + esc(b.image) + '" alt="' + esc(b.title || 'С днём рождения') + '" loading="lazy" />'
      : '';
    const title = b.title ? '<b class="birthday__title">' + esc(b.title) + '</b>' : '';
    const text = b.text ? '<p class="birthday__text">' + esc(b.text) + '</p>' : '';
    if (!img && !title && !text) return '';
    return '<div class="birthday">' + img + '<div class="birthday__body">' + title + text + '</div></div>';
  }

  function locationBanner(scene) {
    if (!scene.art) return '';
    return (
      '<figure class="loc-banner">' +
        '<div class="loc-banner__pic">' + artLocation(scene) + '</div>' +
        '<figcaption class="loc-banner__cap">' +
          '<span class="loc-banner__chapter">' + esc(scene.chapter) + '</span>' +
          '<b class="loc-banner__name">' + esc(scene.island) + '</b>' +
          '<span class="loc-banner__place">' + esc(scene.place) + '</span>' +
        '</figcaption>' +
      '</figure>'
    );
  }

  /* ───────────────────────────────── HUD ───────────────────────────────── */

  function renderHud() {
    const p = Store.progress();
    const scene = Store.currentScene();
    const hide = !scene || scene.kind === 'prologue';

    els.hud.hidden = !!hide;
    document.body.classList.toggle('no-hud', !!hide);
    if (hide) return;

    els.crew.innerHTML = Store.stations.map(function (s) {
      const done = Store.isCollected(s.id);
      return (
        '<span class="hud__medal' + (done ? ' is-done' : '') + '" title="' +
          esc(s.crew.anime) + ' · ' + esc(s.crew.friend) + (done ? ' — в команде' : ' — ещё не найден') + '">' +
          wantedPiece(s, done) +
        '</span>'
      );
    }).join('');
    els.crewCount.textContent = p.friends + '/' + p.totalFriends;

    els.glyphs.innerHTML = '🗿 <b>' + p.glyphs + '/' + p.totalGlyphs + '</b>';
    els.red.innerHTML = red + ' <b>' + p.red + '/' + p.totalRed + '</b>';
    els.location.innerHTML = '📍 <b class="hud__loc-full">' + esc(p.locationLabel) + '</b>' +
      '<b class="hud__loc-short">' + esc(scene.island) + '</b>';
    els.distance.innerHTML = '⛵ <b>' + (p.remaining ? p.remaining + ' до Ван Писа' : 'Ван Пис рядом') + '</b>';
    els.bar.style.width = Math.round((p.friends / Math.max(1, p.totalFriends)) * 100) + '%';
    els.red.classList.toggle('is-full', p.red === p.totalRed);
  }

  /* ─────────────────────────────── экраны ─────────────────────────────── */

  function prologue(scene) {
    return (
      '<article class="scene scene--prologue">' +
        chapterHead(scene) +
        '<div class="hero-logo">' + artLogo() + '</div>' +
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
        '<div class="brief-art">' +
          '<div class="brief-art__ship">' + window.Art.ship() + '</div>' +
          '<div class="brief-art__compass">' + window.Art.compass() + '</div>' +
        '</div>' +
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

  function crewHero(scene) {
    const crew = scene.crew;
    return (
      '<div class="crew-hero">' +
        '<div class="crew-hero__wanted">' + wantedFrame(scene) + '</div>' +
        '<div class="crew-hero__text">' +
          '<span class="crew-hero__who">играет ' + esc(crew.friend) + '</span>' +
          '<b class="crew-hero__anime">' + esc(crew.anime) + '</b>' +
          '<span class="crew-hero__role">' + esc(crew.role) + '</span>' +
        '</div>' +
      '</div>'
    );
  }

  function stationMeet(scene) {
    return (
      '<article class="scene scene--station">' +
        locationBanner(scene) +
        crewHero(scene) +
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
        '<div class="glyph__stone">' + artGlyph(scene) + '</div>' +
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
    return (
      '<article class="scene scene--reward">' +
        chapterHead(scene) +
        '<h1 class="scene__title">' + esc(scene.reward.title) + '</h1>' +
        glyphCard(scene) +
        '<div class="scene__text">' + paragraphs(scene.reward.paragraphs) + '</div>' +
        (scene.reward.line ? '<p class="scene__line">' + esc(scene.reward.line) + '</p>' : '') +
        '<div class="crew-card">' +
          '<span class="crew-card__medal">' + wantedPiece(scene, true) + '</span>' +
          '<div class="crew-card__text">' +
            '<b class="crew-card__name">' + esc(scene.crew.anime) + '</b>' +
            '<span class="crew-card__sub">' + esc(scene.crew.role) + ' · играет ' + esc(scene.crew.friend) + '</span>' +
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
      const picture = finaleImage();
      return (
        '<article class="scene scene--finale scene--finale-done">' +
          chapterHead(scene) +
          '<div class="finale-logo">' + artLogo() + '</div>' +
          (picture
            ? '<figure class="finale-picture">' + picture + '</figure>'
            : '<div class="finale-treasure">' +
                '<div class="finale-treasure__map">' + window.Art.map() + '</div>' +
                '<div class="finale-treasure__chest">' + window.Art.chest() + '</div>' +
              '</div>') +
          '<h1 class="scene__title">' + esc(scene.after.title) + '</h1>' +
          '<div class="scene__text">' + paragraphs(scene.after.paragraphs) + '</div>' +
          '<div class="laugh-tale">' +
            '<span class="laugh-tale__label">' + esc(scene.notePlaceLabel) + '</span>' +
            '<b class="laugh-tale__place">' + esc(STORY.meta.laughTalePlace) + '</b>' +
          '</div>' +
          '<div class="scene__text"><p>А теперь — за подарком. И не забудь забрать команду с собой.</p></div>' +
          birthdayBlock() +
          '<div class="scene__actions">' +
            '<button class="btn btn--ghost" data-action="open-menu" type="button">Меню организатора</button>' +
          '</div>' +
        '</article>'
      );
    }

    return (
      '<article class="scene scene--finale">' +
        chapterHead(scene) +
        '<div class="finale-map">' + window.Art.map() + '</div>' +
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
    pendingCinema = null;
    const scene = Store.currentScene();
    const stage = Store.state.stage;
    if (!scene) return '';

    if (stage === 'intro') {
      const list = introPlaylist(scene);
      if (list.length) {
        pendingCinema = { list: list, afterStage: scene.kind === 'prologue' ? 'story' : 'meet' };
        return cinemaScreen(scene, list);
      }
    }

    if (scene.kind === 'finale' && stage === 'cinema' && scene.video) {
      pendingCinema = { list: [scene.video], afterStage: 'reward' };
      return cinemaScreen(scene, [scene.video]);
    }

    if (scene.kind === 'prologue') return prologue(scene);
    if (scene.kind === 'brief') return brief(scene);
    if (scene.kind === 'finale') return finale(scene, stage === 'reward' ? 'reward' : 'meet');
    if (stage === 'task') return stationTask(scene);
    if (stage === 'reward') return stationReward(scene);
    return stationMeet(scene);
  }

  function render() {
    els.screen.innerHTML = renderScene();
    hydrateLogo();
    hydrateBanner();
    renderHud();
    document.body.dataset.scene = (Store.currentScene() || {}).kind || '';
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (pendingCinema) {
      const pending = pendingCinema;
      pendingCinema = null;
      Cinema.mount(pending.list, pending.afterStage);
    }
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

  /* ─────────────────────────────── кинотеатр ─────────────────────────────── */

  let pendingCinema = null;

  function introPlaylist(scene) {
    if (!window.STORY.meta.videoEnabled) return [];
    if (scene.kind === 'prologue') {
      return (scene.videos || []).filter(function (v) { return !Store.isWatched(v.id); });
    }
    if (scene.kind === 'station' && scene.opening) {
      return [scene.opening];
    }
    return [];
  }

  function videoSrc(item) {
    if (!item) return '';
    return item.src || ('assets/video/' + item.id + '.mp4');
  }

  function cinemaScreen(scene, list) {
    const first = list[0] || {};
    return (
      '<article class="scene scene--cinema">' +
        chapterHead(scene) +
        '<div class="cinema" id="cinema">' +
          '<div class="cinema__screen">' +
            '<video id="cinema-video" class="cinema__video" playsinline preload="metadata"></video>' +
            '<div class="cinema__fallback" id="cinema-fallback" hidden>' +
              '<div class="cinema__fallback-art">' + window.Art.ship() + '</div>' +
              '<p class="cinema__fallback-title">Видео пока не добавлено</p>' +
              '<code class="cinema__path" id="cinema-path">' + esc(videoSrc(first)) + '</code>' +
              '<p class="cinema__fallback-hint">Положи файл по этому пути — и он появится здесь.</p>' +
            '</div>' +
            '<button class="cinema__play" id="cinema-play" type="button">▶ Смотреть</button>' +
          '</div>' +
          '<div class="cinema__meta">' +
            '<span class="cinema__step" id="cinema-step">1 / ' + list.length + '</span>' +
            '<b class="cinema__title" id="cinema-title">' + esc(first.title || '') + '</b>' +
            '<span class="cinema__sub" id="cinema-sub">' + esc(first.subtitle || '') + '</span>' +
          '</div>' +
          '<div class="cinema__actions">' +
            '<button class="btn btn--primary" data-action="cinema-next" type="button">Продолжить</button>' +
            '<button class="btn btn--ghost" data-action="cinema-skip" type="button">Пропустить видео</button>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  const Cinema = (function () {
    let list = [];
    let index = 0;
    let afterStage = 'story';
    let video = null;
    let playBtn = null;
    let fallback = null;

    function item() {
      return list[index] || null;
    }

    function setMeta() {
      const current = item() || {};
      const title = document.getElementById('cinema-title');
      const sub = document.getElementById('cinema-sub');
      const step = document.getElementById('cinema-step');
      const path = document.getElementById('cinema-path');
      if (title) title.textContent = current.title || '';
      if (sub) sub.textContent = current.subtitle || '';
      if (step) step.textContent = (index + 1) + ' / ' + list.length;
      if (path) path.textContent = videoSrc(current);
    }

    function showFallback() {
      if (fallback) fallback.hidden = false;
      if (video) video.classList.add('is-hidden');
      if (playBtn) playBtn.hidden = true;
    }

    function hideFallback() {
      if (fallback) fallback.hidden = true;
      if (video) video.classList.remove('is-hidden');
    }

    let loadToken = 0;

    function load() {
      const current = item();
      if (!current || !video) return;
      const token = ++loadToken;
      hideFallback();
      setMeta();
      if (playBtn) playBtn.hidden = false;

      // Грузим напрямую: работает и по http://, и при открытии файла с диска (file://),
      // где fetch/HEAD запрещён. Если файла нет — сработает обработчик 'error'.
      video.src = videoSrc(current);
      video.load();

      const attempt = video.play();
      if (attempt && attempt.catch) {
        attempt.catch(function () {
          if (token !== loadToken) return;
          if (playBtn) playBtn.hidden = false;
        });
      }
    }

    function next() {
      if (index < list.length - 1) {
        index += 1;
        load();
      } else {
        finish();
      }
    }

    function finish() {
      list.forEach(function (v) { Store.markWatched(v.id); });
      Store.setStage(afterStage);
      try { window.Sound.success(); } catch (err) {}
      render();
    }

    function loadNext() {
      if (index < list.length - 1) {
        index += 1;
        load();
        return true;
      }
      return false;
    }

    function mount(items, stageAfter) {
      list = items || [];
      index = 0;
      afterStage = stageAfter || 'story';
      video = document.getElementById('cinema-video');
      playBtn = document.getElementById('cinema-play');
      fallback = document.getElementById('cinema-fallback');
      if (!video || !list.length) return;

      video.addEventListener('ended', function () {
        if (!loadNext()) finish();
      });
      video.addEventListener('error', showFallback);
      video.addEventListener('playing', function () {
        if (playBtn) playBtn.hidden = true;
      });

      if (playBtn) {
        playBtn.addEventListener('click', function () {
          hideFallback();
          const attempt = video.play();
          if (attempt && attempt.catch) attempt.catch(showFallback);
        });
      }

      // клик по самому экрану тоже запускает видео (удобно с пульта/мыши)
      const screen = video.parentElement;
      if (screen) {
        screen.addEventListener('click', function () {
          if (!video.paused) return;
          hideFallback();
          const attempt = video.play();
          if (attempt && attempt.catch) attempt.catch(showFallback);
        });
      }

      load();
    }

    return {
      mount: mount,
      nextVideo: function () { next(); },
      skip: function () { finish(); },
      get mounted() { return !!video; }
    };
  })();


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
      logo: document.getElementById('hud-logo'),
      crew: document.getElementById('hud-crew'),
      crewCount: document.getElementById('hud-crew-count'),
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

    if (els.logo) {
      if (window.STORY.meta.logo) {
        els.logo.src = window.STORY.meta.logo;
        els.logo.hidden = false;
      } else {
        els.logo.hidden = true;
      }
    }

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
    cinemaNext: function () { Cinema.nextVideo(); },
    cinemaSkip: function () { Cinema.skip(); },
    setCodeHandler: function (fn) { codeHandler = fn; }
  };
})();


