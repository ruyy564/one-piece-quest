/**
 * Страница печати QR-карточек. Данные берутся из assets/js/story.js.
 */
(function () {
  'use strict';

  const cardsEl = document.getElementById('cards');
  const onlyRedEl = document.getElementById('only-red');
  const printBtn = document.getElementById('print');
  const payloadExample = document.getElementById('payload-example');

  const stations = window.STORY.scenes
    .filter(function (s) { return s.kind === 'station'; })
    .sort(function (a, b) { return (a.order || 0) - (b.order || 0); });

  function payloadFor(code) {
    const base = (window.STORY.meta.siteUrl || '').trim();
    if (base) return base.replace(/\?.*$/, '') + '?code=' + encodeURIComponent(code);
    return window.STORY.meta.codePrefix + ':' + code;
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Рисует QR: сначала встроенная библиотека qrcodejs, иначе внешний сервис. */
  function makeQr(payload) {
    if (!window.QRCode) return Promise.resolve(fallback(payload));

    return new Promise(function (resolve) {
      const holder = document.createElement('div');
      holder.style.cssText = 'position:absolute;left:-9999px;top:0;width:0;height:0;overflow:hidden';
      document.body.appendChild(holder);

      try {
        new window.QRCode(holder, {
          text: payload,
          width: 320,
          height: 320,
          colorDark: '#0b1a26',
          colorLight: '#ffffff',
          correctLevel: window.QRCode.CorrectLevel.M
        });
      } catch (err) {
        holder.remove();
        resolve(fallback(payload));
        return;
      }

      let tries = 0;
      const timer = setInterval(function () {
        const canvas = holder.querySelector('canvas');
        const img = holder.querySelector('img');
        let src = '';
        try {
          if (canvas) src = canvas.toDataURL('image/png');
          else if (img && img.src) src = img.src;
        } catch (err) {
          src = '';
        }
        if (src) {
          clearInterval(timer);
          holder.remove();
          resolve(src);
        } else if (++tries > 60) {
          clearInterval(timer);
          holder.remove();
          resolve(fallback(payload));
        }
      }, 50);
    });
  }

  function fallback(payload) {
    return 'https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=' + encodeURIComponent(payload);
  }

  function cardMarkup(scene, qrUrl) {
    const isRed = scene.glyph.kind === 'red';
    return (
      '<article class="card ' + (isRed ? 'card--red' : 'card--normal') + '">' +
        '<div class="card__head">' +
          '<span class="card__chapter">' + esc(scene.chapter) + ' · ' + esc(scene.island) + '</span>' +
          '<span class="card__badge">' + (isRed ? '🔴 №' + esc(scene.glyph.number) : '🗿 обычный') + '</span>' +
        '</div>' +
        '<div class="card__body">' +
          '<img class="card__qr" src="' + qrUrl + '" alt="QR-код ' + esc(scene.qr.code) + '" />' +
          '<div class="card__info">' +
            '<span class="card__anime">' + esc(scene.crew.emoji) + ' ' + esc(scene.crew.anime) + '</span>' +
            '<span class="card__friend">' + esc(scene.crew.friend) + ' · ' + esc(scene.crew.role) + '</span>' +
            '<span class="card__code">' + esc(scene.qr.code) + '</span>' +
            '<span class="card__place">📍 ' + esc(scene.place) + '</span>' +
          '</div>' +
        '</div>' +
        '<p class="card__hint">' + esc(scene.qr.hint) + '</p>' +
      '</article>'
    );
  }

  async function render(onlyRed) {
    const list = onlyRed
      ? stations.filter(function (s) { return s.glyph.kind === 'red'; })
      : stations;

    cardsEl.innerHTML = '<p class="bar__hint">Готовлю QR-коды…</p>';

    const html = await Promise.all(list.map(async function (scene) {
      const url = await makeQr(payloadFor(scene.qr.code));
      return cardMarkup(scene, url);
    }));

    cardsEl.innerHTML = html.join('');
  }

  const first = stations[0];
  if (first) payloadExample.textContent = payloadFor(first.qr.code);

  onlyRedEl.addEventListener('change', function () { render(onlyRedEl.checked); });
  printBtn.addEventListener('click', function () { window.print(); });

  render(false);
})();
