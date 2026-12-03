/**
 * SVG-атрибутика квеста: флаг, корабль, компас, медальоны, локации, понеглифы, карта.
 * Всё рисуется кодом — внешние файлы не нужны.
 * Если положить свои картинки в assets/img/... и включить meta.useCustomArt,
 * они подхватятся вместо SVG (см. Art.hydrate).
 */
window.Art = (function () {
  'use strict';

  const C = {
    gold: '#f7c948',
    goldDark: '#b58a12',
    ink: '#0a0a0a',
    paper: '#f4f1ea',
    red: '#e0312b',
    redDark: '#7a1512',
    sea: '#1a1a1c',
    seaDark: '#0a0a0a',
    sky: '#141416',
    bronze: '#b98b4a'
  };

  function wrap(inner, viewBox, cls, extra) {
    return '<svg class="' + (cls || 'art') + '" viewBox="' + viewBox + '" xmlns="http://www.w3.org/2000/svg" ' +
      (extra || '') + ' aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  /* ───────────────────────── Флаг ───────────────────────── */

  function flag(options) {
    const hat = options && options.strawHat;
    const skull = [
      '<g stroke="' + C.paper + '" stroke-width="7" stroke-linecap="round">',
        '<line x1="20" y1="22" x2="80" y2="82"/>',
        '<line x1="80" y1="22" x2="20" y2="82"/>',
      '</g>',
      '<g fill="' + C.paper + '">',
        '<circle cx="16" cy="18" r="7"/><circle cx="84" cy="18" r="7"/>',
        '<circle cx="16" cy="86" r="7"/><circle cx="84" cy="86" r="7"/>',
      '</g>',
      '<path d="M50 30c-15 0-26 11-26 25 0 9 4 15 10 19v9c0 3 2 5 5 5h22c3 0 5-2 5-5v-9c6-4 10-10 10-19 0-14-11-25-26-25z" fill="' + C.paper + '"/>',
      '<g fill="' + C.ink + '">',
        '<ellipse cx="40" cy="54" rx="6.5" ry="8.5"/>',
        '<ellipse cx="60" cy="54" rx="6.5" ry="8.5"/>',
        '<path d="M50 63l-4.5 7h9z"/>',
        '<rect x="43" y="75" width="14" height="4" rx="1"/>',
      '</g>'
    ].join('');

    const straw = hat
      ? '<ellipse cx="50" cy="30" rx="34" ry="7" fill="' + C.gold + '"/>' +
        '<path d="M32 29c0-11 8-18 18-18s18 7 18 18z" fill="' + C.gold + '"/>' +
        '<path d="M32 27h36" stroke="' + C.red + '" stroke-width="4"/>'
      : '';

    return wrap(straw + skull, '0 0 100 100', 'art art--flag');
  }

  /* ───────────────────────── Корабль ───────────────────────── */

  function ship() {
    return wrap(
      '<defs><linearGradient id="sail" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#f7f1e2"/><stop offset="100%" stop-color="#cfc0a0"/></linearGradient></defs>' +
      '<path d="M8 76h104l-12 16H22z" fill="' + C.bronze + '"/>' +
      '<path d="M18 76h84l-4 6H22z" fill="#8a5a2b"/>' +
      '<rect x="58" y="16" width="4" height="62" fill="#7a5230"/>' +
      '<path d="M62 22c16 6 24 16 24 26H62z" fill="url(#sail)" stroke="#b9a884" stroke-width="1.5"/>' +
      '<path d="M58 26c-14 6-21 14-21 23h21z" fill="url(#sail)" stroke="#b9a884" stroke-width="1.5"/>' +
      '<path d="M58 16l12 6-12 6z" fill="' + C.red + '"/>' +
      '<circle cx="34" cy="84" r="3" fill="' + C.ink + '"/><circle cx="52" cy="84" r="3" fill="' + C.ink + '"/>' +
      '<circle cx="70" cy="84" r="3" fill="' + C.ink + '"/><circle cx="88" cy="84" r="3" fill="' + C.ink + '"/>',
      '0 0 120 100', 'art art--ship');
  }

  /* ───────────────────────── Компас ───────────────────────── */

  function compass() {
    return wrap(
      '<circle cx="50" cy="50" r="42" fill="none" stroke="' + C.gold + '" stroke-width="3"/>' +
      '<circle cx="50" cy="50" r="34" fill="none" stroke="' + C.gold + '" stroke-width="1" opacity=".6"/>' +
      '<g stroke="' + C.gold + '" stroke-width="2" opacity=".8">' +
        '<line x1="50" y1="10" x2="50" y2="20"/><line x1="50" y1="80" x2="50" y2="90"/>' +
        '<line x1="10" y1="50" x2="20" y2="50"/><line x1="80" y1="50" x2="90" y2="50"/>' +
      '</g>' +
      '<path d="M50 18l9 32H41z" fill="' + C.red + '"/>' +
      '<path d="M50 82l-9-32h18z" fill="' + C.paper + '" opacity=".85"/>' +
      '<circle cx="50" cy="50" r="5" fill="' + C.gold + '"/>',
      '0 0 100 100', 'art art--compass');
  }

  /* ───────────────────────── Иконки героев ───────────────────────── */

  function crewIcon(kind) {
    switch (kind) {
      case 'sword':
        return '<g stroke="' + C.paper + '" stroke-width="4" stroke-linecap="round" fill="none">' +
          '<path d="M14 46L42 18"/><path d="M30 48L58 20"/>' +
          '<path d="M10 50l8-8"/><path d="M54 54l8-8"/></g>' +
          '<g stroke="' + C.gold + '" stroke-width="5" stroke-linecap="round">' +
          '<path d="M12 36l10 10"/><path d="M26 44l10 10"/></g>';
      case 'tangerine':
        return '<circle cx="34" cy="34" r="18" fill="' + C.gold + '"/>' +
          '<path d="M34 16c2-6 8-8 12-8-1 6-5 9-12 8z" fill="#4f8a3d"/>' +
          '<g stroke="#c98f1f" stroke-width="1.4" opacity=".7">' +
          '<path d="M34 18v32"/><path d="M18 34h32"/><path d="M22 22l24 24"/><path d="M46 22L22 46"/></g>';
      case 'cross':
        return '<circle cx="34" cy="34" r="19" fill="none" stroke="' + C.paper + '" stroke-width="3"/>' +
          '<path d="M34 18v32M18 34h32" stroke="' + C.red + '" stroke-width="9" stroke-linecap="round"/>';
      case 'book':
        return '<path d="M14 22c8-4 14-4 20 0v28c-6-4-12-4-20 0z" fill="' + C.paper + '"/>' +
          '<path d="M54 22c-8-4-14-4-20 0v28c6-4 12-4 20 0z" fill="#d8c9a8"/>' +
          '<g stroke="' + C.ink + '" stroke-width="1.4" opacity=".45"><path d="M20 28h10M20 34h10M38 28h10M38 34h10"/></g>';
      case 'wrench':
        return '<path d="M44 12a13 13 0 0 0-9 22l-2 4-14 14a6 6 0 0 0 8 8l14-14 4-2A13 13 0 0 0 44 12z" ' +
          'fill="' + C.paper + '"/><circle cx="42" cy="24" r="5" fill="' + C.ink + '"/>';
      case 'sling':
        return '<path d="M20 50l6-30M48 50l-6-30" stroke="' + C.bronze + '" stroke-width="6" stroke-linecap="round"/>' +
          '<path d="M26 20c6-4 10-4 16 0" stroke="' + C.paper + '" stroke-width="2.5" fill="none"/>' +
          '<circle cx="34" cy="34" r="6" fill="' + C.gold + '"/>' +
          '<path d="M34 40v14" stroke="' + C.bronze + '" stroke-width="5" stroke-linecap="round"/>';
      case 'anchor':
        return '<g stroke="' + C.paper + '" stroke-width="4" fill="none" stroke-linecap="round">' +
          '<circle cx="34" cy="16" r="5"/><path d="M34 21v30"/><path d="M20 30h28"/>' +
          '<path d="M18 42c0 10 7 16 16 16s16-6 16-16"/></g>' +
          '<path d="M18 42l-5 4 6 3zM50 42l5 4-6 3z" fill="' + C.paper + '"/>';
      default:
        return '<circle cx="34" cy="34" r="16" fill="none" stroke="' + C.paper + '" stroke-width="3"/>' +
          '<path d="M34 24v20M24 34h20" stroke="' + C.paper + '" stroke-width="3" stroke-linecap="round"/>';
    }
  }

  function medallion(kind, options) {
    const o = options || {};
    const done = o.done !== false;
    const color = o.color || C.gold;
    const inner = done
      ? crewIcon(kind)
      : '<text x="34" y="44" text-anchor="middle" font-size="24" font-family="Georgia,serif" fill="#9a9a9a">?</text>';

    return wrap(
      '<defs><radialGradient id="med-' + kind + (done ? '' : '-off') + '" cx="35%" cy="30%" r="75%">' +
        '<stop offset="0%" stop-color="' + (done ? color : '#26262a') + '"/>' +
        '<stop offset="100%" stop-color="' + (done ? C.ink : '#141416') + '"/></radialGradient></defs>' +
      '<circle cx="34" cy="34" r="32" fill="url(#med-' + kind + (done ? '' : '-off') + ')" ' +
        'stroke="' + (done ? C.gold : '#3a3a3e') + '" stroke-width="2"/>' +
      '<circle cx="34" cy="34" r="26" fill="none" ' +
        'stroke="' + (done ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.08)') + '" stroke-width="1"/>' +
      inner,
      '0 0 68 68', 'art art--medallion' + (done ? ' is-done' : ' is-locked'));
  }

  /* ───────────────────────── Локации ───────────────────────── */

  const LOCATIONS = {
    shebby: {
      sky: ['#1a1a1c', '#0a0a0a'],
      sun: '#e8c97a',
      back: '<g fill="#1e1e21"><rect x="18" y="52" width="34" height="86" rx="3"/><rect x="348" y="46" width="34" height="92" rx="3"/></g>' +
            '<g stroke="#34343a" stroke-width="2" fill="none"><rect x="26" y="60" width="18" height="70" rx="2"/><rect x="356" y="54" width="18" height="76" rx="2"/></g>' +
            '<g fill="#f7c948"><circle cx="62" cy="86" r="7" opacity=".9"/></g>' +
            '<g stroke="#f7c948" stroke-width="2" opacity=".5"><path d="M62 86v26"/></g>' +
            '<g stroke="#2a2a2e" stroke-width="3"><path d="M0 138h400"/></g>' +
            '<g fill="#141416" opacity=".55"><rect x="120" y="112" width="160" height="26" rx="4"/></g>'
    },
    arlong: {
      sky: ['#1a1a1c', '#0a0a0a'],
      sun: '#f0c05f',
      back: '<g fill="#1e1e21"><rect x="0" y="96" width="400" height="44"/></g>' +
            '<g fill="#2a2a2e"><rect x="24" y="104" width="120" height="36" rx="4"/></g>' +
            '<g stroke="#1e88d2" stroke-width="3" fill="none"><ellipse cx="84" cy="112" rx="30" ry="9"/></g>' +
            '<g fill="#f7c948"><circle cx="196" cy="112" r="12"/><circle cx="222" cy="118" r="9"/><circle cx="240" cy="110" r="7"/></g>' +
            '<g fill="#4f8a3d"><path d="M196 100c2-6 7-8 11-8-1 6-5 9-11 8z"/></g>' +
            '<g stroke="#34343a" stroke-width="2"><path d="M300 60v84M300 60h70"/></g>' +
            '<g fill="#2a2a2e"><rect x="296" y="60" width="78" height="8" rx="2"/></g>' +
            '<g fill="#141416" opacity=".5"><rect x="268" y="118" width="120" height="22" rx="4"/></g>'
    },
    drum: {
      sky: ['#1a1a1c', '#080808'],
      sun: '#dceaf5',
      back: '<g fill="#1e1e21"><path d="M0 140l70-54 54 40 46-30 66 48 60-38 58 42 46-26v30H0z"/></g>' +
            '<g fill="#f2f2f2" opacity=".85"><path d="M52 100l18-14 18 14z"/><path d="M170 108l16-12 16 12z"/><path d="M300 106l16-12 16 12z"/></g>' +
            '<g stroke="#1e88d2" stroke-width="1.5" opacity=".6"><path d="M20 60l6 6M60 44l5 5M120 52l6 6M220 40l6 6M300 54l5 5M360 44l6 6"/></g>' +
            '<g fill="#222226"><rect x="140" y="102" width="120" height="40" rx="4"/></g>' +
            '<g fill="#e6e6e6" opacity=".9"><rect x="150" y="112" width="44" height="16" rx="6"/></g>'
    }
  };

  Object.assign(LOCATIONS, {
    ohara: {
      sky: ['#1a1a1c', '#0a0a0a'],
      sun: '#e8c97a',
      back: '<g fill="#1e1e21"><rect x="26" y="40" width="348" height="100" rx="4"/></g>' +
            '<g fill="#2a2a2e"><rect x="42" y="52" width="316" height="8" rx="2"/><rect x="42" y="86" width="316" height="8" rx="2"/></g>' +
            '<g fill="#8a6b3c"><rect x="52" y="60" width="14" height="26" rx="2"/><rect x="70" y="62" width="12" height="24" rx="2"/>' +
            '<rect x="120" y="60" width="16" height="26" rx="2"/><rect x="140" y="63" width="10" height="23" rx="2"/>' +
            '<rect x="250" y="94" width="14" height="26" rx="2"/><rect x="268" y="92" width="18" height="28" rx="2"/>' +
            '<rect x="300" y="94" width="12" height="26" rx="2"/></g>' +
            '<g fill="#d8c9a8"><rect x="80" y="98" width="22" height="30" rx="2" transform="rotate(-8 91 113)"/></g>' +
            '<g stroke="#f7c948" stroke-width="2" opacity=".8"><path d="M350 46v34"/></g>' +
            '<g fill="#f7c948" opacity=".85"><circle cx="350" cy="86" r="9"/></g>' +
            '<g fill="#141416"><rect x="96" y="118" width="208" height="24" rx="4"/></g>'
    },
    water7: {
      sky: ['#1a1a1c', '#080808'],
      sun: '#f2d68a',
      back: '<g fill="#1e1e21"><rect x="0" y="112" width="400" height="28"/></g>' +
            '<g fill="#25252a"><rect x="20" y="62" width="52" height="52" rx="3"/><rect x="86" y="48" width="40" height="66" rx="3"/>' +
            '<rect x="270" y="54" width="46" height="60" rx="3"/><rect x="330" y="66" width="50" height="48" rx="3"/></g>' +
            '<g fill="#8a5a2b"><path d="M16 62l30-14 30 14z"/><path d="M82 48l24-12 24 12z"/><path d="M266 54l26-13 26 13z"/><path d="M326 66l28-14 28 14z"/></g>' +
            '<g stroke="#4f8a3d" stroke-width="3" opacity=".8"><path d="M150 130c0 12 10 18 22 18s22-6 22-18"/></g>' +
            '<g stroke="#1e88d2" stroke-width="2" opacity=".6"><path d="M0 128c24-8 48 8 72 0s48 8 72 0 48 8 72 0 48 8 72 0 48 8 72 0"/></g>' +
            '<g fill="#141416" opacity=".45"><rect x="150" y="98" width="110" height="16" rx="3"/></g>'
    },
    syrup: {
      sky: ['#1a1a1c', '#0a0a0a'],
      sun: '#f3d07a',
      back: '<g fill="#1e1e21"><rect x="0" y="118" width="400" height="30"/></g>' +
            '<g stroke="#34343a" stroke-width="5" stroke-linecap="round"><path d="M40 74v56M44 74v56M48 74v56M52 74v56"/></g>' +
            '<g fill="#4f8a3d"><ellipse cx="120" cy="112" rx="26" ry="16"/><ellipse cx="150" cy="120" rx="22" ry="13"/></g>' +
            '<g fill="#f7c948"><circle cx="240" cy="108" r="6"/><circle cx="256" cy="116" r="5"/><circle cx="226" cy="118" r="4"/></g>' +
            '<g stroke="#8a6b3c" stroke-width="4"><path d="M60 122h300M80 122v18M330 122v18"/></g>' +
            '<g fill="#1e88d2" opacity=".45"><path d="M0 138c30-10 60 10 90 0s60 10 90 0 60 10 90 0 60 10 90 0v8H0z"/></g>'
    }
  });

  function location(id) {
    const loc = LOCATIONS[id] || LOCATIONS.shebby;
    const gradId = 'loc-' + id;
    return wrap(
      '<defs><linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="' + loc.sky[0] + '"/><stop offset="100%" stop-color="' + loc.sky[1] + '"/></linearGradient></defs>' +
      '<rect width="400" height="160" fill="url(#' + gradId + ')"/>' +
      '<circle cx="320" cy="36" r="22" fill="' + loc.sun + '" opacity=".55"/>' +
      '<circle cx="320" cy="36" r="34" fill="' + loc.sun + '" opacity=".12"/>' +
      '<g fill="#ffffff" opacity=".06"><ellipse cx="90" cy="34" rx="46" ry="10"/><ellipse cx="150" cy="24" rx="30" ry="8"/></g>' +
      loc.back,
      '0 0 400 160', 'art art--location', 'preserveAspectRatio="xMidYMid slice"');
  }

  /* ───────────────────────── Понеглиф ───────────────────────── */

  function glyph(options) {
    const red = options && options.red;
    const key = red ? 'r' : 'n';
    const edge = red ? C.red : '#6f7f8b';
    const glow = red ? C.red : C.gold;
    const stoneA = red ? '#3a1a18' : '#26333c';
    const stoneB = red ? '#150a0a' : '#0e171d';

    return wrap(
      '<defs>' +
        '<linearGradient id="stone-' + key + '" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="' + stoneA + '"/><stop offset="100%" stop-color="' + stoneB + '"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect x="6" y="6" width="108" height="148" rx="12" fill="url(#stone-' + key + ')" ' +
        'stroke="' + edge + '" stroke-width="2.5"/>' +
      '<rect x="13" y="13" width="94" height="134" rx="8" fill="none" stroke="' + glow + '" stroke-width="1" opacity=".35"/>' +
      '<g stroke="' + edge + '" stroke-width="1.2" opacity=".55" fill="none">' +
        '<path d="M20 30l10 6-4 9"/><path d="M96 44l-8 8 5 7"/><path d="M26 128l8-6 6 8"/>' +
      '</g>' +
      '<g stroke="' + glow + '" stroke-width="2" stroke-linecap="round" opacity=".9">' +
        '<path d="M40 52h40"/><path d="M60 42v44"/><path d="M44 96c8 10 24 10 32 0"/>' +
        '<circle cx="60" cy="72" r="6" fill="none"/>' +
      '</g>' +
      (red
        ? '<g fill="' + C.red + '" opacity=".85"><circle cx="28" cy="22" r="2.5"/><circle cx="92" cy="22" r="2.5"/>' +
          '<circle cx="28" cy="138" r="2.5"/><circle cx="92" cy="138" r="2.5"/></g>'
        : '<g fill="' + C.gold + '" opacity=".5"><circle cx="28" cy="22" r="2"/><circle cx="92" cy="138" r="2"/></g>'),
      '0 0 120 160', 'art art--glyph' + (red ? ' art--glyph-red' : ''));
  }

  /* ───────────────────────── Карта ───────────────────────── */

  function map() {
    return wrap(
      '<defs><linearGradient id="parch" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#f4e8cd"/><stop offset="100%" stop-color="#dcc79b"/></linearGradient></defs>' +
      '<path d="M12 26c40-10 80 6 120-4s80-8 120 2 68-4 136 6v182c-56-10-92 6-140-2S240 196 196 204 84 190 12 200z" ' +
        'fill="url(#parch)" stroke="#b39a6a" stroke-width="2"/>' +
      '<g stroke="#8a6b3c" stroke-width="1.6" fill="none" opacity=".55">' +
        '<path d="M40 70c30-18 56 14 86-4s58 6 84-8"/>' +
        '<path d="M50 150c36 12 62-16 92 2s62-2 90 8"/>' +
      '</g>' +
      '<path d="M70 168c26-16 30-44 58-54s36-34 66-30" stroke="' + C.redDark + '" stroke-width="3" ' +
        'stroke-dasharray="7 8" fill="none" stroke-linecap="round"/>' +
      '<g transform="translate(300 108)">' +
        '<circle cx="0" cy="0" r="22" fill="none" stroke="' + C.redDark + '" stroke-width="2"/>' +
        '<path d="M-30 0h60M0-30v60M-21-21l42 42M21-21l-42 42" stroke="' + C.redDark + '" stroke-width="1.4" opacity=".8"/>' +
        '<circle cx="0" cy="0" r="6" fill="' + C.redDark + '"/>' +
      '</g>' +
      '<g transform="translate(196 116)">' +
        '<path d="M-14 14L14-14" stroke="' + C.redDark + '" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M-14-14L14 14" stroke="' + C.redDark + '" stroke-width="6" stroke-linecap="round"/>' +
      '</g>' +
      '<g fill="#8a6b3c" opacity=".45"><circle cx="60" cy="52" r="3"/><circle cx="120" cy="188" r="3"/><circle cx="330" cy="176" r="3"/></g>',
      '0 0 400 240', 'art art--map');
  }

  /* ───────────────────────── Сундук ───────────────────────── */

  function chest() {
    return wrap(
      '<defs><linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#9a6a33"/><stop offset="100%" stop-color="#5d3c1b"/></linearGradient></defs>' +
      '<ellipse cx="100" cy="150" rx="78" ry="10" fill="#000" opacity=".35"/>' +
      '<path d="M18 70h164v66a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8z" fill="url(#wood)" stroke="#3d2610" stroke-width="3"/>' +
      '<path d="M18 70c0-26 22-42 82-42s82 16 82 42z" fill="#8a5c2a" stroke="#3d2610" stroke-width="3"/>' +
      '<path d="M18 70h164" stroke="#3d2610" stroke-width="3"/>' +
      '<g stroke="#f7c948" stroke-width="5"><path d="M54 30v112M146 30v112"/></g>' +
      '<rect x="84" y="60" width="32" height="34" rx="5" fill="#f7c948" stroke="#8a6b1f" stroke-width="2"/>' +
      '<circle cx="100" cy="74" r="5" fill="#3d2610"/>' +
      '<g fill="#f6dfa2"><circle cx="60" cy="60" r="4"/><circle cx="72" cy="54" r="3"/><circle cx="134" cy="58" r="4"/><circle cx="126" cy="66" r="3"/></g>',
      '0 0 200 170', 'art art--chest');
  }

  return {
    flag: flag,
    ship: ship,
    compass: compass,
    crewIcon: crewIcon,
    medallion: medallion,
    location: location,
    glyph: glyph,
    map: map,
    chest: chest
  };
})();
