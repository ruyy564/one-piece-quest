/**
 * Отрисовка экранов визуальной новеллы + модалки, тосты, сканер.
 */
window.UI = (function () {
  'use strict';

  let els = {};
  let codeHandler = null;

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
    els.bounty.innerHTML = '💰 <b>' + (Store.state.bounty ? formatBounty(Store.state.bounty) : '—') + '</b>';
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
        nostalgiaBlock(scene) +
        '<p class="scene__place">Ты здесь: <b>' + esc(scene.place) + '</b></p>' +
        '<div class="scene__actions">' +
          '<button class="btn btn--primary" data-action="to-task" type="button">Принять вызов</button>' +
        '</div>' +
      '</article>'
    );
  }

  function stationTask(scene) {
    const task = scene.task;
    const figure = (scene.id === 'franky' && window.HANDOUTS && window.HANDOUTS.matches && window.HANDOUTS.matches.figure)
      ? window.HANDOUTS.matches.figure
      : null;
    return (
      '<article class="scene scene--station">' +
        chapterHead(scene) +
        '<h1 class="scene__title">' + esc(task.title) + '</h1>' +
        '<p class="scene__goal">' + esc(task.goal) + '</p>' +
        (figure
          ? '<figure class="task-figure">' +
              '<div class="task-figure__svg">' + figure.svg + '</div>' +
              '<figcaption class="task-figure__caption">' + esc(figure.name) + ' · ' + esc(figure.count) + '</figcaption>' +
              (figure.video
                ? '<a class="task-figure__link" href="' + esc(figure.video) + '" target="_blank" rel="noopener">' +
                    esc(figure.videoLabel || '▶ Видео-инструкция') + '</a>'
                : '') +
            '</figure>'
          : '') +
        '<ol class="steps">' + (task.steps || []).map(function (s) {
          return '<li>' + esc(s) + '</li>';
        }).join('') + '</ol>' +
        (task.note ? '<p class="scene__note">' + esc(task.note) + '</p>' : '') +
        '<div class="scene__actions">' +
          '<button class="btn btn--primary" data-action="to-choice" type="button">Задание выполнено →</button>' +
        '</div>' +
        scriptBlock(scene) +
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
        '<div class="crew-joined">⚓ <b>' + esc(scene.crew.anime) + '</b> присоединился к команде!</div>' +
        glyphCard(scene) +
        luffyWanted() +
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
          '<button class="btn btn--ghost" data-action="open-map" type="button">🗺 Карта</button>' +
        '</div>' +
      '</article>'
    );
  }

  function trustLine() {
    const trust = Store.state.trust || 0;
    const text = trust >= 3
      ? 'Ты ни разу не бросил своих. Команда шла за тобой не из страха — из уважения.'
      : trust <= -1
        ? 'Ты спорил с командой и получал штрафы. Но они всё равно остались. Это тоже пиратство.'
        : 'Ты держал команду рядом. Иногда ошибался, иногда угадывал — но не бросил никого.';
    return '<p class="trust-line">' + esc(text) + '</p>';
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
          luffyWanted() +
          coordinateBlock() +
          '<div class="scene__text">' + paragraphs(scene.after.paragraphs) + '</div>' +
          trustLine() +
          (Store.state.coordSolved
            ? '<div class="laugh-tale">' +
                '<span class="laugh-tale__label">' + esc(scene.notePlaceLabel) + '</span>' +
                '<b class="laugh-tale__place">' + esc(STORY.meta.laughTalePlace) + '</b>' +
              '</div>' +
              '<div class="scene__text"><p>А теперь — за подарком. И не забудь забрать команду с собой.</p></div>'
            : '<div class="laugh-tale laugh-tale--locked">' +
                '<span class="laugh-tale__label">Лаф Тейл находится</span>' +
                '<b class="laugh-tale__place">??? — сначала разгадай координату</b>' +
              '</div>') +
          (Store.state.coordSolved ? birthdayBlock() : '') +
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

  /* ───────────────────────── сюжетный слой ───────────────────────── */

  function questFor(scene) {
    const all = (window.QUEST && window.QUEST.stations) || {};
    return scene ? all[scene.id] || null : null;
  }

  function formatBounty(value) {
    if (!value) return 'награда не назначена';
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ฿';
  }

  function nostalgiaBlock(scene) {
    const q = questFor(scene);
    const n = q && q.nostalgia;
    if (!n) return '';
    return (
      '<section class="nostalgia">' +
        '<span class="nostalgia__label">Вспомни</span>' +
        '<b class="nostalgia__title">' + esc(n.title) + '</b>' +
        (n.text || []).map(function (t) { return '<p class="nostalgia__text">' + esc(t) + '</p>'; }).join('') +
        (n.quote
          ? '<blockquote class="nostalgia__quote">«' + esc(n.quote.text) + '»' +
            '<cite>— ' + esc(n.quote.author) + '</cite></blockquote>'
          : '') +
        (n.source ? '<span class="nostalgia__source">' + esc(n.source) + '</span>' : '') +
      '</section>'
    );
  }

  /** Живой WANTED Луфи: портрет из постера + растущая награда и звание. */
  function luffyWanted() {
    const wanted = window.STORY.meta.wanted || {};
    const idx = (wanted.order || []).indexOf('luffy');
    const style = wanted.src && idx >= 0 ? wantedStyle(idx) : '';
    return (
      '<div class="luffy-wanted">' +
        '<div class="luffy-wanted__poster">' +
          '<span class="luffy-wanted__label">WANTED</span>' +
          '<span class="luffy-wanted__pic" style="' + style + '"></span>' +
        '</div>' +
        '<div class="luffy-wanted__meta">' +
          '<span class="luffy-wanted__caption">Награда за голову</span>' +
          '<b class="luffy-wanted__bounty">' + esc(formatBounty(Store.state.bounty)) + '</b>' +
          '<span class="luffy-wanted__rank">' + esc(Store.state.rank || '') + '</span>' +
        '</div>' +
      '</div>'
    );
  }

  /** Координата Ван Писа: 8 рун → ключ → слово → карта. */
  function coordinateBlock() {
    const coord = window.QUEST.coordinate;
    if (!coord) return '';
    const ids = Object.keys(coord.parts || {});
    const have = Store.state.coords || [];
    const redStations = Store.stations.filter(function (s) { return s.glyph && s.glyph.kind === 'red'; });
    const allRed = redStations.length > 0 && redStations.every(function (s) { return Store.isCollected(s.id); });
    const complete = ids.every(function (id) { return have.indexOf(coord.parts[id].rune) !== -1; }) || allRed;
    const solved = !!Store.state.coordSolved;

    const shown = (coord.displayOrder || ids).filter(function (id) { return ids.indexOf(id) !== -1; });

    const runesHtml = shown.map(function (id) {
      const part = coord.parts[id];
      const on = have.indexOf(part.rune) !== -1;
      return '<span class="coords__rune' + (on ? ' is-on' : '') + '">' +
        (on ? esc(part.rune) : '?') + '</span>';
    }).join('');

    if (!complete) {
      return (
        '<div class="coords">' +
          '<span class="coords__label">Координата Ван Писа</span>' +
          '<div class="coords__runes">' + runesHtml + '</div>' +
          '<b class="coords__word">' + esc(coord.missing) + '</b>' +
        '</div>'
      );
    }

    if (solved) {
      const point = coord.mapPoint || { x: 50, y: 50 };
      return (
        '<div class="coords is-complete">' +
          '<span class="coords__label">Координата Ван Писа</span>' +
          '<div class="coords__runes">' + runesHtml + '</div>' +
          '<b class="coords__word">' + esc(coord.word) + '</b>' +
          '<div class="final-map" style="background-image:url(\'assets/img/map.jpg\')">' +
            '<span class="final-map__dot" style="left:' + point.x + '%;top:' + point.y + '%">✕</span>' +
          '</div>' +
          '<span class="coords__hint">' + esc(coord.hint) + '</span>' +
        '</div>'
      );
    }

    const key = ids.map(function (id) {
      const part = coord.parts[id];
      return '<span class="coords__key-item"><b>' + esc(part.rune) + '</b> = ' + esc(part.letter) + '</span>';
    }).join('');

    return (
      '<div class="coords">' +
        '<span class="coords__label">Координата Ван Писа</span>' +
        '<div class="coords__runes">' + runesHtml + '</div>' +
        '<div class="coords__key">' + key + '</div>' +
        '<span class="coords__hint">' + esc(coord.hint) + '</span>' +
        '<div class="coords__form">' +
          '<input id="coord-input" class="coords__input" type="text" autocapitalize="characters" ' +
            'autocomplete="off" spellcheck="false" placeholder="собери слово" aria-label="Координата" />' +
          '<button class="btn btn--primary" type="button" data-action="coord-answer">Разгадать</button>' +
        '</div>' +
      '</div>'
    );
  }

  function scriptBlock(scene) {
    const s = scene && scene.script;
    if (!s) return '';
    return (
      '<details class="script">' +
        '<summary class="script__summary">🎭 Роль друга: ' + esc(s.who || '') + '</summary>' +
        '<div class="script__body">' +
          (s.why ? '<p class="script__why"><b>Почему это испытание:</b> ' + esc(s.why) + '</p>' : '') +
          '<ul class="script__lines">' +
            (s.lines || []).map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') +
          '</ul>' +
          (s.goal ? '<p class="script__goal"><b>Цель:</b> ' + esc(s.goal) + '</p>' : '') +
        '</div>' +
      '</details>'
    );
  }

  /** Глава с кораблём: история → сборка → вручение. */
  function shipStation(scene, stage) {
    if (stage === 'task') {
      return (
        '<article class="scene scene--ship">' +
          chapterHead(scene) +
          '<span class="scene__eyebrow">Корабль</span>' +
          '<h1 class="scene__title">' + esc(scene.task.title) + '</h1>' +
          '<p class="scene__goal">' + esc(scene.task.goal) + '</p>' +
          '<ol class="steps">' + (scene.task.steps || []).map(function (s) {
            return '<li>' + esc(s) + '</li>';
          }).join('') + '</ol>' +
          (scene.task.note ? '<p class="scene__note">' + esc(scene.task.note) + '</p>' : '') +
          '<div class="scene__actions">' +
            '<button class="btn btn--primary" data-action="ship-built" type="button">Викторина пройдена →</button>' +
          '</div>' +
          organizerBlock(scene) +
          scriptBlock(scene) +
        '</article>'
      );
    }

    if (stage === 'reward') {
      return (
        '<article class="scene scene--ship">' +
          chapterHead(scene) +
          '<div class="ship-story">' +
            '<span class="ship-story__label">Первый корабль</span>' +
            '<b class="ship-story__title">' + esc(scene.title) + '</b>' +
            '<div class="ship-story__text">' + paragraphs(scene.reward.paragraphs) + '</div>' +
            (scene.reward.line ? '<p class="ship-story__note">' + esc(scene.reward.line) + '</p>' : '') +
          '</div>' +
          '<div class="scene__actions">' +
            '<button class="btn btn--primary" data-action="advance" type="button">Плыть дальше →</button>' +
            '<button class="btn btn--ghost" data-action="open-map" type="button">🗺 Карта</button>' +
          '</div>' +
        '</article>'
      );
    }

    return (
      '<article class="scene scene--ship">' +
        chapterHead(scene) +
        '<h1 class="scene__title">' + esc(scene.title) + '</h1>' +
        '<p class="scene__lead">' + esc(scene.lead) + '</p>' +
        nostalgiaBlock(scene) +
        '<div class="scene__actions">' +
          '<button class="btn btn--primary" data-action="to-task" type="button">К причалу</button>' +
        '</div>' +
      '</article>'
    );
  }

  function stationChoice(scene) {
    const q = questFor(scene);
    if (!q || !q.choice) return stationPuzzle(scene);
    const chosen = Number(Store.state.choice);
    const options = q.choice.options || [];

    if (chosen >= 0 && options[chosen]) {
      const opt = options[chosen];
      const isRed = scene.glyph && scene.glyph.kind === 'red';
      return (
        '<article class="scene scene--choice">' +
          chapterHead(scene) +
          '<span class="scene__eyebrow">Твой выбор</span>' +
          '<h1 class="scene__title">Ответ капитана</h1>' +
          '<p class="choice__reply">' + esc(opt.reply) + '</p>' +
          (opt.penalty ? '<div class="choice__penalty"><b>Провал:</b> ' + esc(opt.penalty) + '</div>' : '') +
          '<div class="scene__actions">' +
            (isRed
              ? '<button class="btn btn--primary" data-action="to-puzzle" type="button">К красному понеглифу →</button>'
              : '<button class="btn btn--primary" data-action="open-code" type="button">Друг называет код</button>') +
          '</div>' +
        '</article>'
      );
    }

    return (
      '<article class="scene scene--choice">' +
        chapterHead(scene) +
        '<span class="scene__eyebrow">Выбор</span>' +
        '<h1 class="scene__title">Что скажет капитан?</h1>' +
        '<p class="choice__question">' + esc(q.choice.question) + '</p>' +
        '<div class="choice__options">' +
          options.map(function (opt, index) {
            return (
              '<button class="choice__option" type="button" data-action="choose" data-index="' + index + '">' +
                '<span class="choice__num">' + (index + 1) + '</span>' +
                '<span class="choice__text">' + esc(opt.text) + '</span>' +
              '</button>'
            );
          }).join('') +
        '</div>' +
      '</article>'
    );
  }

  function stationPuzzle(scene) {
    const q = questFor(scene);
    if (!q || !q.puzzle) return stationReward(scene);
    const puzzle = q.puzzle;
    const total = (puzzle.questions || []).length;
    const solved = Number(Store.state.puzzleSolved) || 0;

    if (solved >= total) {
      return (
        '<article class="scene scene--puzzle">' +
          chapterHead(scene) +
          '<span class="scene__eyebrow">Понеглиф</span>' +
          '<h1 class="scene__title">Плита заговорила</h1>' +
          '<div class="glyph-decoded">' +
            '<span class="glyph-decoded__word">' + esc(puzzle.fragment || '✦') + '</span>' +
            '<span class="glyph-decoded__hint">' + esc(puzzle.done || '') + '</span>' +
            (puzzle.fragment
              ? '<span class="glyph-decoded__fragment">Руна координаты: <b>' + esc(puzzle.fragment) + '</b></span>'
              : '') +
          '</div>' +
          '<div class="scene__actions">' +
            '<button class="btn btn--primary" data-action="open-code" type="button">Друг называет код</button>' +
          '</div>' +
        '</article>'
      );
    }

    const index = Math.min(Number(Store.state.puzzleIndex) || 0, total - 1);
    const question = puzzle.questions[index];

    return (
      '<article class="scene scene--puzzle">' +
        chapterHead(scene) +
        '<span class="scene__eyebrow">Расшифровка</span>' +
        '<h1 class="scene__title">Понеглиф молчит</h1>' +
        '<p class="puzzle__intro">' + esc(puzzle.intro || '') + '</p>' +
        '<div class="puzzle__runes">' +
          puzzle.questions.map(function (_, i) {
            return '<span class="rune' + (i < solved ? ' is-lit' : '') + '">' + (i < solved ? '✦' : '•') + '</span>';
          }).join('') +
        '</div>' +
        '<p class="puzzle__step">Вопрос ' + (index + 1) + ' из ' + total + '</p>' +
        '<b class="puzzle__question">' + esc(question.q) + '</b>' +
        ((Store.state.trust || 0) > 0
          ? '<p class="puzzle__hint-team">Команда подсказывает: ' + esc(question.hint) + '</p>'
          : '') +
        '<div class="choice__options">' +
          question.options.map(function (opt, i) {
            return '<button class="choice__option" type="button" data-action="answer" data-index="' + i + '">' +
              '<span class="choice__num">' + String.fromCharCode(65 + i) + '</span>' +
              '<span class="choice__text">' + esc(opt) + '</span></button>';
          }).join('') +
        '</div>' +
      '</article>'
    );
  }

  /** Карта: перемещение между островами. */
  function openMap() {
    const points = (window.QUEST.mapPoints) || {};
    const stations = Store.stations;
    const current = Store.currentScene();
    const currentId = current ? current.id : '';
    let nextFound = false;

    const dots = stations.map(function (station) {
      const point = points[station.id] || { x: 50, y: 50, label: station.island };
      const done = Store.isCollected(station.id);
      const isCurrent = station.id === currentId;
      const isNext = !done && !isCurrent && !nextFound;
      if (isNext) nextFound = true;
      const cls = 'map__dot' + (done ? ' is-done' : '') + (isCurrent ? ' is-current' : '') + (isNext ? ' is-next' : '');
      return (
        '<button class="' + cls + '" type="button" style="left:' + point.x + '%;top:' + point.y + '%" ' +
          'data-action="' + (isNext ? 'map-go' : 'map-info') + '" data-id="' + esc(station.id) + '" ' +
          'title="' + esc(point.label) + '">' +
          '<span class="map__pin">' + (done ? '✓' : isCurrent ? '⚓' : '•') + '</span>' +
          '<span class="map__name">' + esc(point.label) + '</span>' +
        '</button>'
      );
    }).join('');

    openModal(
      '<div class="map">' +
        '<h2 class="menu__title">Карта плавания</h2>' +
        '<p class="menu__hint">Выбери следующий остров — или посмотри пройденные.</p>' +
        '<div class="map__canvas" style="background-image:url(\'assets/img/map.jpg\')">' + dots + '</div>' +
        '<div class="map__legend">' +
          '<span>✓ пройдено</span><span>⚓ ты здесь</span><span>• впереди</span>' +
        '</div>' +
      '</div>'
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
    if (scene.kind === 'ship') return shipStation(scene, stage === 'task' ? 'task' : stage === 'reward' ? 'reward' : 'meet');
    if (scene.kind === 'finale') return finale(scene, stage === 'reward' ? 'reward' : 'meet');
    if (stage === 'task') return stationTask(scene);
    if (stage === 'choice') return stationChoice(scene);
    if (stage === 'puzzle') return stationPuzzle(scene);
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

  /* ─────────────────────────────── код от друга ─────────────────────────────── */

  function openCodeEntry(hint) {
    openModal(
      '<div class="scan">' +
        '<h2 class="scan__title">Код от друга</h2>' +
        '<p class="scan__hint">' + esc(hint || 'Друг называет код — введи его сюда.') + '</p>' +
        '<form class="scan__form" id="scan-form">' +
          '<input class="scan__input" id="scan-code" name="code" type="text" ' +
            'autocomplete="off" autocapitalize="characters" spellcheck="false" ' +
            'placeholder="например, НАКАМА" aria-label="Код от друга" />' +
          '<button class="btn btn--primary" type="submit">Проверить</button>' +
        '</form>' +
        '<p class="scan__note">Друг говорит код вслух, когда решает вступить в команду. Никаких телефонов.</p>' +
      '</div>',
      {
        onOpen: function (body) {
          const form = body.querySelector('#scan-form');
          const input = body.querySelector('#scan-code');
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
          if (input) input.focus();
        }
      }
    );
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

      // финал: сразу выдаём награду Короля пиратов
      const scene = Store.currentScene();
      if (scene && scene.kind === 'finale' && window.QUEST.finale) {
        Store.setBounty(window.QUEST.finale.bounty, window.QUEST.finale.rank);
      }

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


  /* ─────────────────── материалы для печати (скрытая панель) ─────────────────── */

  function handoutCards(list, render) {
    return list.map(function (item) {
      return '<div class="handout-card">' + render(item) + '</div>';
    }).join('');
  }

  function handoutsMarkup() {
    const H = window.HANDOUTS;
    if (!H) return '<p>Материалы не найдены.</p>';
    const P = H.puzzles;

    const emojiCard = function (x) {
      return '<div class="handout-card__n">' + x.n + '</div>' +
        '<div class="handout-card__emoji">' + esc(x.emoji) + '</div>' +
        '<div class="handout-card__answer">' + esc(x.answer) + '</div>' +
        '<div class="handout-card__fact">' + esc(x.fact) + '</div>';
    };

    const locCard = function (x) {
      return '<div class="handout-card__n">' + (H.locations.items.indexOf(x) + 1) + '</div>' +
        (x.image ? '<img class="handout-card__img" src="' + esc(x.image) + '" alt="" />' : '') +
        '<p class="handout-card__clue">' + esc(x.clue) + '</p>' +
        '<ul class="handout-card__options">' +
          x.options.map(function (o, i) {
            return '<li>' + String.fromCharCode(65 + i) + ') ' + esc(o) + '</li>';
          }).join('') +
        '</ul>' +
        '<div class="handout-card__fact">✔ ' + esc(x.options[x.answer]) + ' — ' + esc(x.fact) + '</div>';
    };

    return (
      '<div class="handouts">' +
        '<h2 class="handouts__title">' + esc(H.title) + '</h2>' +
        '<p class="handouts__subtitle">' + esc(H.subtitle) + '</p>' +
        '<div class="handouts__actions">' +
          '<button class="btn btn--primary btn--small" type="button" data-action="print-handouts">🖨 Печать</button>' +
          '<button class="btn btn--ghost btn--small" type="button" data-action="download-handouts">⬇ Скачать HTML</button>' +
        '</div>' +

        '<section class="handouts__section">' +
          '<h3>' + esc(P.title) + '</h3>' +
          '<p class="handouts__intro">' + esc(P.intro) + '</p>' +
          '<h4>Персонажи</h4>' +
          '<div class="handouts__grid">' + handoutCards(P.items, emojiCard) + '</div>' +
          '<h4>Локации</h4>' +
          '<div class="handouts__grid">' + handoutCards(P.locations, emojiCard) + '</div>' +
          '<h4>Семья и второстепенные</h4>' +
          '<div class="handouts__grid">' + handoutCards(P.family, emojiCard) + '</div>' +
          '<h4>' + esc(P.keyTitle) + '</h4>' +
          '<p class="handouts__intro">' + esc(P.keyNote) + '</p>' +
          '<div class="handouts__key">' +
            P.key.map(function (k) {
              return '<span class="handouts__key-item">' + esc(k.emoji) + ' = ' + esc(k.letter) + '</span>';
            }).join('') +
          '</div>' +
          '<h4>Хардкор (с ключом)</h4>' +
          '<div class="handouts__grid">' + handoutCards(P.hardcore, emojiCard) + '</div>' +
        '</section>' +

        '<section class="handouts__section">' +
          '<h3>' + esc(H.locations.title) + '</h3>' +
          '<p class="handouts__intro">' + esc(H.locations.intro) + '</p>' +
          '<div class="handouts__grid handouts__grid--wide">' + handoutCards(H.locations.items, locCard) + '</div>' +
        '</section>' +

        '<section class="handouts__section">' +
          '<h3>' + esc(H.recipes.title) + '</h3>' +
          '<p class="handouts__intro">' + esc(H.recipes.intro) + '</p>' +
          '<div class="handouts__grid">' + handoutCards(H.recipes.items, function (r) {
            return '<b class="handout-card__name">' + esc(r.name) + '</b>' +
              '<p class="handout-card__line"><b>Состав:</b> ' + esc(r.ingredients) + '</p>' +
              (Array.isArray(r.steps)
                ? '<p class="handout-card__line"><b>Как:</b></p><ol class="handout-card__steps">' +
                  r.steps.map(function (st) { return '<li>' + esc(st) + '</li>'; }).join('') + '</ol>'
                : '<p class="handout-card__line"><b>Как:</b> ' + esc(r.steps) + '</p>') +
              '<p class="handout-card__fact">' + esc(r.secret) + '</p>';
          }) + '</div>' +
          '<p class="handouts__note">' + esc(H.recipes.sabotage) + '</p>' +
        '</section>' +

        '<section class="handouts__section">' +
          '<h3>' + esc(H.matches.title) + '</h3>' +
          '<p class="handouts__intro">' + esc(H.matches.intro) + '</p>' +
          (H.matches.figure
            ? '<div class="handouts__figure">' +
                '<div class="handouts__figure-svg">' + H.matches.figure.svg + '</div>' +
                '<div class="handouts__figure-body">' +
                  '<b class="handout-card__name">' + esc(H.matches.figure.name) + '</b>' +
                  '<p class="handout-card__line">' + esc(H.matches.figure.count) + '</p>' +
                  '<ol class="handout-card__steps">' +
                    H.matches.figure.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') +
                  '</ol>' +
                  (H.matches.figure.video
                    ? '<a class="handouts__link" href="' + esc(H.matches.figure.video) + '" target="_blank" rel="noopener">' +
                        esc(H.matches.figure.videoLabel || H.matches.figure.video) + '</a>' +
                      '<p class="handouts__link-url">' + esc(H.matches.figure.video) + '</p>'
                    : '') +
                '</div>' +
              '</div>'
            : '') +
          '<h4>Викторина</h4>' +
          '<ol class="handouts__quiz">' +
            H.matches.quiz.map(function (q) {
              return '<li>' + esc(q.q) + ' <span class="handouts__quiz-answer">— ' + esc(q.a) + '</span></li>';
            }).join('') +
          '</ol>' +
        '</section>' +

        '<section class="handouts__section">' +
          '<h3>' + esc(H.scripts.title) + '</h3>' +
          '<p class="handouts__intro">' + esc(H.scripts.intro) + '</p>' +
          '<div class="handouts__grid">' + handoutCards(H.scripts.items, function (s) {
            return '<b class="handout-card__name">' + esc(s.who) + '</b>' +
              '<p class="handout-card__line">' + esc(s.chapter) + '</p>' +
              (s.why ? '<p class="handout-card__line"><b>Почему:</b> ' + esc(s.why) + '</p>' : '') +
              '<p class="handout-card__line"><b>Начало:</b> ' + esc(s.start) + '</p>' +
              '<ul class="handout-card__steps">' +
                s.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') +
              '</ul>' +
              '<p class="handout-card__line"><b>Подводка:</b> ' + esc(s.hook) + '</p>' +
              '<p class="handout-card__line"><b>Если застрял:</b> ' + esc(s.ifStuck) + '</p>' +
              '<p class="handout-card__fact"><b>Вступление:</b> ' + esc(s.final) + '</p>';
          }) + '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function openHandouts() {
    openModal(handoutsMarkup());
  }

  function buildHandoutsHtml() {
    const styles =
      'body{font-family:Georgia,serif;margin:24px;color:#111;line-height:1.45}' +
      'h1{font-size:22px;margin:0 0 10px}h2{font-size:18px;margin:22px 0 8px}' +
      'h3{font-size:15px;margin:16px 0 6px;text-transform:uppercase;letter-spacing:.08em}' +
      '.handout-card{border:1px solid #bbb;border-radius:10px;padding:10px 12px;margin:6px 0;page-break-inside:avoid}' +
      '.handouts__grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
      '.handout-card__emoji{font-size:26px;letter-spacing:4px}.handout-card__answer{font-weight:700}' +
      '.handout-card__fact,.handout-card__line,.handout-card__clue{font-size:12px;color:#333}' +
      '.handouts__key span{display:inline-block;border:1px solid #ccc;border-radius:6px;padding:2px 6px;margin:2px;font-size:12px}' +
      'ul,ol{margin:4px 0 4px 18px;padding:0}li{margin:2px 0}' +
      '@media print{body{margin:10mm}}';
    const body = document.querySelector('.handouts');
    let inner = '';
    if (body) {
      const clone = body.cloneNode(true);
      const actions = clone.querySelector('.handouts__actions');
      if (actions) actions.remove();
      inner = clone.innerHTML;
    }
    return '<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8">' +
      '<title>Материалы для печати · Ван Пис</title><style>' + styles + '</style></head>' +
      '<body><h1>Ван Пис: Путь к Лаф Тейлу — материалы для печати</h1>' +
      inner + '</body></html>';
  }

  function downloadHandouts() {
    const blob = new Blob([buildHandoutsHtml()], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'one-piece-handouts.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast('Файл скачан: one-piece-handouts.html', 'success');
  }

  function printHandouts() {
    document.body.classList.add('printing-handouts');
    const cleanup = function () { document.body.classList.remove('printing-handouts'); };
    window.addEventListener('afterprint', cleanup, { once: true });
    setTimeout(function () {
      window.print();
      setTimeout(cleanup, 800);
    }, 60);
  }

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
          '<button class="btn btn--ghost btn--small" type="button" data-action="open-handouts">📄 Материалы для печати</button>' +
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
          '<p class="menu__hint">Коды друзья называют вслух — распечатки и телефоны не нужны.</p>' +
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
      bounty: document.getElementById('hud-bounty'),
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
    openHandouts: openHandouts,
    downloadHandouts: downloadHandouts,
    printHandouts: printHandouts,
    closeModal: closeModal,
    openCodeEntry: openCodeEntry,
    openMenu: openMenu,
    openMap: openMap,
    confetti: confetti,
    cinemaNext: function () { Cinema.nextVideo(); },
    cinemaSkip: function () { Cinema.skip(); },
    setCodeHandler: function (fn) { codeHandler = fn; }
  };
})();


