/**
 * Состояние квеста: прогресс, коды, сохранение в localStorage.
 */
window.Store = (function () {
  'use strict';

  const KEY = 'opq.progress.v1';

  const scenes = window.STORY.scenes.slice().sort(function (a, b) {
    const ao = a.order == null ? 99 : a.order;
    const bo = b.order == null ? 99 : b.order;
    return ao - bo;
  });
  const stations = scenes.filter(function (s) { return s.kind === 'station'; });
  const finaleIndex = scenes.findIndex(function (s) { return s.kind === 'finale'; });

  function fresh() {
    return {
      v: 1,
      sceneIndex: 0,
      stage: 'intro',
      collected: [],
      codes: [],
      watched: [],
      // сюжетный слой
      bounty: 0,
      rank: 'Пират без команды',
      keywords: [],
      coords: [],
      ship: false,
      trust: 0,
      choice: -1,
      puzzleIndex: 0,
      puzzleSolved: 0,
      penalties: 0,
      startedAt: Date.now(),
      finished: false
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return fresh();
      const saved = JSON.parse(raw);
      if (!saved || saved.v !== 1) return fresh();
      const data = Object.assign(fresh(), saved);
      migrate(data);
      addMissingCoords(data);
      return data;
    } catch (err) {
      return fresh();
    }
  }

  /**
   * Мягкая миграция при изменении списка сцен (например, добавили главу с кораблём):
   * если текущая сцена уже пройдена — сдвигаемся к первой непройденной.
   * Стадию «награда» не трогаем: иначе игрок не увидит экран награды после перезагрузки.
   */
  function migrate(data) {
    if (data.stage === 'reward') return;
    const collected = data.collected || [];

    function passed(scene) {
      if (!scene) return false;
      if (scene.kind === 'station') return collected.indexOf(scene.id) !== -1;
      if (scene.kind === 'ship') {
        return scenes.some(function (x) {
          return x.kind === 'station' && x.order > scene.order && collected.indexOf(x.id) !== -1;
        });
      }
      return false;
    }

    let idx = Math.min(Number(data.sceneIndex) || 0, scenes.length - 1);
    let guard = 0;
    while (idx < scenes.length - 1 && guard++ < scenes.length && passed(scenes[idx])) idx++;
    data.sceneIndex = idx;
  }

  /**
   * Досыпает руны за уже собранные красные понеглифы.
   * Нужно для старых сохранений (когда за станцию давали одну руну) и для пропущенных станций.
   */
  function addMissingCoords(target) {
    const stations = (window.QUEST && window.QUEST.stations) || {};
    let changed = false;
    (target.collected || []).forEach(function (id) {
      const q = stations[id];
      if (!q || !q.puzzle) return;
      [q.puzzle.fragment, q.puzzle.extra, q.puzzle.extra2].forEach(function (rune) {
        if (rune && target.coords.indexOf(rune) === -1) {
          target.coords.push(rune);
          changed = true;
        }
      });
    });
    return changed;
  }

  let data = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (err) {
      /* приватный режим — просто играем без сохранения */
    }
  }

  /* ───────────── коды ───────────── */

  function normalize(raw) {
    return String(raw == null ? '' : raw)
      .toUpperCase()
      .replace(/[–—_]/g, '-')
      .replace(/\s+/g, '')
      .trim();
  }

  /** Достаёт код из чего угодно: OPQ:CODE, https://site/?code=CODE, "код CODE" */
  function extract(raw) {
    const text = String(raw == null ? '' : raw).trim();
    if (!text) return '';

    const byParam = text.match(/[?&]code=([^&\s]+)/i);
    if (byParam) return normalize(decodeURIComponent(byParam[1]));

    const prefix = window.STORY.meta.codePrefix;
    const byPrefix = text.match(new RegExp(prefix + '\\s*[:\\-]\\s*([A-ZА-Я0-9\\-]+)', 'i'));
    if (byPrefix) return normalize(byPrefix[1]);

    return normalize(text);
  }

  function findSceneByCode(code) {
    return stations.filter(function (s) { return normalize(s.qr.code) === code; })[0] || null;
  }

  function isCollected(id) {
    return data.collected.indexOf(id) !== -1;
  }

  function isWatched(id) {
    return data.watched.indexOf(id) !== -1;
  }

  function markWatched(id) {
    if (!id || isWatched(id)) return;
    data.watched.push(id);
    save();
  }

  /** Сохранить поля сюжета: награда, доверие, выбор, прогресс загадки. */
  function patch(fields) {
    Object.keys(fields || {}).forEach(function (key) { data[key] = fields[key]; });
    save();
  }

  function addKeyword(word) {
    if (!word) return;
    if (data.keywords.indexOf(word) === -1) data.keywords.push(word);
    save();
  }

  function setBounty(amount, rank) {
    if (typeof amount === 'number' && amount > data.bounty) data.bounty = amount;
    if (rank) data.rank = rank;
    save();
  }

  function addPenalty() {
    data.penalties = (data.penalties || 0) + 1;
    save();
  }

  function addCoord(letter) {
    if (!letter) return;
    if (data.coords.indexOf(letter) === -1) data.coords.push(letter);
    save();
  }

  /**
   * Какая стадия должна открыться для сцены:
   * intro — есть видео (речь Роджера / опенинг арки), story — пролог без видео, meet — обычная сцена.
   */
  function stageFor(scene) {
    if (!scene) return 'meet';
    if (!window.STORY.meta.videoEnabled) return scene.kind === 'prologue' ? 'story' : 'meet';

    if (scene.kind === 'prologue') {
      const list = scene.videos || [];
      return list.some(function (v) { return !isWatched(v.id); }) ? 'intro' : 'story';
    }
    if (scene.kind === 'station' && scene.opening && !isWatched(scene.opening.id)) {
      return 'intro';
    }
    return 'meet';
  }

  function currentScene() {
    return scenes[data.sceneIndex] || scenes[scenes.length - 1];
  }

  function lastScene() {
    return data.sceneIndex >= scenes.length - 1;
  }

  /* ───────────── прогресс ───────────── */

  function progress() {
    const collected = data.collected.length;
    const red = stations.filter(function (s) {
      return s.glyph && s.glyph.kind === 'red' && isCollected(s.id);
    }).length;
    const remaining = stations.filter(function (s) { return !isCollected(s.id); }).length;
    const scene = currentScene();
    return {
      friends: collected,
      totalFriends: stations.length,
      glyphs: collected,
      totalGlyphs: stations.length,
      red: red,
      totalRed: 4,
      remaining: remaining,
      locationLabel: scene ? scene.locationLabel : '—',
      chaptersLeft: Math.max(0, finaleIndex - data.sceneIndex)
    };
  }

  /* ───────────── действия ───────────── */

  /**
   * Проверяет код и, если он от текущей станции, завершает её.
   * @returns {{ok:boolean, reason?:string, scene?:object}}
   */
  function submitCode(raw) {
    const code = extract(raw);
    if (!code) return { ok: false, reason: 'empty' };

    const scene = findSceneByCode(code);
    if (!scene) return { ok: false, reason: 'unknown' };
    if (isCollected(scene.id)) return { ok: false, reason: 'done', scene: scene };

    const current = currentScene();
    if (!current || current.id !== scene.id) {
      return { ok: false, reason: 'ahead', scene: scene };
    }

    data.collected.push(scene.id);
    if (data.codes.indexOf(code) === -1) data.codes.push(code);
    addMissingCoords(data);
    data.stage = 'reward';
    save();
    return { ok: true, scene: scene, code: code };
  }

  function setStage(stage) {
    data.stage = stage;
    save();
  }

  function next() {
    if (data.sceneIndex < scenes.length - 1) {
      data.sceneIndex += 1;
      data.stage = stageFor(currentScene());
      data.choice = -1;
      data.puzzleIndex = 0;
      data.puzzleSolved = 0;
      if (lastScene()) data.finished = true;
      save();
    }
    return currentScene();
  }

  /** Пропуск текущей станции (для организатора / отладки). Награда начисляется. */
  function skipCurrent() {
    const current = currentScene();
    if (!current) return currentScene();
    if (current.kind === 'station' && !isCollected(current.id)) {
      data.collected.push(current.id);
      if (data.codes.indexOf(normalize(current.qr.code)) === -1) {
        data.codes.push(normalize(current.qr.code));
      }
      const quest = (window.QUEST && window.QUEST.stations && window.QUEST.stations[current.id]) || null;
      if (quest) {
        setBounty(quest.bounty, quest.rank);
        if (quest.puzzle && quest.puzzle.fragment) addCoord(quest.puzzle.fragment);
        if (quest.puzzle && quest.puzzle.extra) addCoord(quest.puzzle.extra);
        if (quest.puzzle && quest.puzzle.extra2) addCoord(quest.puzzle.extra2);
      }
    }
    return next();
  }

  function reset() {
    data = fresh();
    save();
    return currentScene();
  }

  /** Подхватывает ?code=... из адреса (если QR вёл на полный URL). */
  function codeFromUrl() {
    if (!window.location.search) return '';
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('code') || '';
    } catch (err) {
      return '';
    }
  }

  return {
    get state() { return data; },
    currentScene: currentScene,
    lastScene: lastScene,
    progress: progress,
    submitCode: submitCode,
    extract: extract,
    normalize: normalize,
    findSceneByCode: findSceneByCode,
    isCollected: isCollected,
    isWatched: isWatched,
    markWatched: markWatched,
    patch: patch,
    addKeyword: addKeyword,
    addCoord: addCoord,
    setBounty: setBounty,
    addPenalty: addPenalty,
    stageFor: stageFor,
    setStage: setStage,
    next: next,
    skipCurrent: skipCurrent,
    reset: reset,
    codeFromUrl: codeFromUrl,
    stations: stations,
    scenes: scenes
  };
})();
