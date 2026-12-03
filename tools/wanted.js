/**
 * Предпросмотр нарезки WANTED-постера на иконки героев.
 */
(function () {
  'use strict';

  const conf = (window.STORY.meta && window.STORY.meta.wanted) || {};
  const order = conf.order || [];
  const byId = {};
  window.STORY.scenes.forEach(function (scene) { byId[scene.id] = scene; });

  // персонажи, которые есть на постере, но не являются этапами квеста
  const extraNames = { luffy: 'Луфи', sanji: 'Санджи' };

  const colsEl = document.getElementById('cols');
  const rowsEl = document.getElementById('rows');
  const gridEl = document.getElementById('grid');
  const gridToggle = document.getElementById('show-grid');
  const cellsEl = document.getElementById('cells');
  const codeEl = document.getElementById('code');
  const posterEl = document.getElementById('poster');

  colsEl.value = conf.cols || 3;
  rowsEl.value = conf.rows || 2;
  posterEl.src = conf.src
    ? new URL(conf.src, window.location.origin + '/').href
    : new URL('../assets/img/wanted.jpg', window.location.href).href;

  function styleFor(index, cols, rows) {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const posX = cols > 1 ? (col / (cols - 1)) * 100 : 0;
    const posY = rows > 1 ? (row / (rows - 1)) * 100 : 0;
    return "background-image:url('" + posterEl.src + "');" +
      'background-size:' + (cols * 100) + '% ' + (rows * 100) + '%;' +
      'background-position:' + posX + '% ' + posY + '%';
  }

  function render() {
    const cols = Math.max(1, Number(colsEl.value) || 3);
    const rows = Math.max(1, Number(rowsEl.value) || 2);

    gridEl.style.backgroundImage =
      'linear-gradient(to right, rgba(226,87,76,.85) 1px, transparent 1px),' +
      'linear-gradient(to bottom, rgba(226,87,76,.85) 1px, transparent 1px)';
    gridEl.style.backgroundSize = (100 / cols) + '% ' + (100 / rows) + '%';

    cellsEl.innerHTML = order.map(function (id, index) {
      const scene = byId[id];
      const name = (scene && scene.crew.anime) || extraNames[id] || id;
      const sub = scene
        ? (scene.crew.friend + (scene.chapter ? ' · ' + scene.chapter : ''))
        : 'на постере, не этап квеста';
      return (
        '<figure class="cell">' +
          '<div class="cell__pic" style="' + styleFor(index, cols, rows) + '"></div>' +
          '<span class="cell__idx">#' + (index + 1) + '</span>' +
          '<span class="cell__name">' + name + '</span>' +
          '<span class="cell__sub">' + sub + '</span>' +
        '</figure>'
      );
    }).join('');

    codeEl.innerHTML = 'Для story.js: <code>wanted: { cols: ' + cols + ', rows: ' + rows + ' }</code>' +
      (order.length !== cols * rows ? ' — <span style="color:#e2574c">ячеек ' + (cols * rows) + ', а героев ' + order.length + '</span>' : '');
  }

  document.getElementById('apply').addEventListener('click', render);
  colsEl.addEventListener('input', render);
  rowsEl.addEventListener('input', render);
  gridToggle.addEventListener('change', function () {
    gridEl.classList.toggle('off', !gridToggle.checked);
  });

  render();
})();
