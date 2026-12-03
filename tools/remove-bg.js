/**
 * Убирает «нарисованную шахматку» (белый/светло-серый фон) из PNG, делая её прозрачной.
 * Белые участки самого рисунка (без серых квадратов) сохраняются.
 *
 * Запуск: node tools/remove-bg.js assets/img/logo.png assets/img/logo-clean.png
 */
const fs = require('fs');
const zlib = require('zlib');

/* ───────────── CRC32 ───────────── */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

/* ───────────── чтение ───────────── */
const src = process.argv[2] || 'assets/img/logo.png';
const dst = process.argv[3] || 'assets/img/logo-clean.png';
const buf = fs.readFileSync(src);
if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('не PNG');

let off = 8;
let ihdrData = null;
const idat = [];

while (off < buf.length) {
  const len = buf.readUInt32BE(off);
  const type = buf.toString('ascii', off + 4, off + 8);
  const data = buf.subarray(off + 8, off + 8 + len);
  if (type === 'IHDR') ihdrData = data;
  else if (type === 'IDAT') idat.push(data);
  off += 12 + len;
}

const width = ihdrData.readUInt32BE(0);
const height = ihdrData.readUInt32BE(4);
const bitDepth = ihdrData[8];
const colorType = ihdrData[9];
if (bitDepth !== 8 || colorType !== 6) {
  throw new Error('ожидается PNG RGBA (colorType 6, bitDepth 8), получено ' + colorType + '/' + bitDepth);
}

const raw = zlib.inflateSync(Buffer.concat(idat));
const stride = width * 4;
const pix = Buffer.alloc(height * stride);

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

let pos = 0;
for (let y = 0; y < height; y++) {
  const filter = raw[pos++];
  const line = raw.subarray(pos, pos + stride);
  pos += stride;
  const out = pix.subarray(y * stride, (y + 1) * stride);
  for (let x = 0; x < stride; x++) {
    const a = x >= 4 ? out[x - 4] : 0;
    const b = y > 0 ? pix[(y - 1) * stride + x] : 0;
    const c = x >= 4 && y > 0 ? pix[(y - 1) * stride + x - 4] : 0;
    let v = line[x];
    if (filter === 1) v = (v + a) & 255;
    else if (filter === 2) v = (v + b) & 255;
    else if (filter === 3) v = (v + ((a + b) >> 1)) & 255;
    else if (filter === 4) v = (v + paeth(a, b, c)) & 255;
    out[x] = v;
  }
}

/* ───────────── поиск и удаление фона ───────────── */

// фоноподобный пиксель: почти серый и очень светлый
function bgLike(i) {
  const r = pix[i], g = pix[i + 1], b = pix[i + 2];
  const min = Math.min(r, g, b), max = Math.max(r, g, b);
  return min >= 236 && max - min <= 10;
}

// «серый» пиксель шахматки — отличает фон от сплошного белого рисунка
function grayish(i) {
  const r = pix[i];
  return r <= 246 && r >= 232;
}

const total = width * height;
const seen = new Uint8Array(total);
const queue = new Int32Array(total);
let cleared = 0;
let kept = 0;

for (let start = 0; start < total; start++) {
  if (seen[start] || !bgLike(start * 4)) continue;

  let head = 0, tail = 0, hasGray = false, touchesEdge = false;
  queue[tail++] = start;
  seen[start] = 1;

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;
    if (x === 0 || y === 0 || x === width - 1 || y === height - 1) touchesEdge = true;
    if (grayish(idx * 4)) hasGray = true;

    const left = x > 0 ? idx - 1 : -1;
    const right = x < width - 1 ? idx + 1 : -1;
    const up = y > 0 ? idx - width : -1;
    const down = y < height - 1 ? idx + width : -1;

    for (let n = 0; n < 4; n++) {
      const nb = [left, right, up, down][n];
      if (nb < 0 || seen[nb]) continue;
      if (!bgLike(nb * 4)) continue;
      seen[nb] = 1;
      queue[tail++] = nb;
    }
  }

  // шахматка = область с серыми квадратами или выходящая за край картинки
  if (hasGray || touchesEdge) {
    for (let i = 0; i < tail; i++) {
      pix[queue[i] * 4 + 3] = 0;
      cleared++;
    }
  } else {
    kept += tail;
  }
}

/* ───────────── убираем светлую кайму по краям ───────────── */
for (let pass = 0; pass < 2; pass++) {
  const toClear = [];
  for (let idx = 0; idx < total; idx++) {
    const p = idx * 4;
    if (pix[p + 3] === 0) continue;
    const r = pix[p], g = pix[p + 1], b = pix[p + 2];
    if (Math.min(r, g, b) < 226) continue;

    const x = idx % width;
    const y = (idx - x) / width;
    let nearTransparent = false;
    for (let dy = -1; dy <= 1 && !nearTransparent; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        if (pix[(ny * width + nx) * 4 + 3] === 0) { nearTransparent = true; break; }
      }
    }
    if (nearTransparent) toClear.push(p);
  }
  toClear.forEach(function (p) { pix[p + 3] = 0; });
}

/* ───────────── запись ───────────── */
const rowSize = stride + 1;
const outRows = Buffer.alloc(height * rowSize);
for (let y = 0; y < height; y++) {
  outRows[y * rowSize] = 0;
  pix.copy(outRows, y * rowSize + 1, y * stride, (y + 1) * stride);
}

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdrData),
  chunk('IDAT', zlib.deflateSync(outRows, { level: 9 })),
  chunk('IEND', Buffer.alloc(0))
]);

fs.writeFileSync(dst, png);
console.log('Готово:', dst);
console.log('  прозрачных пикселей:', cleared, '| сохранено белых деталей:', kept);
console.log('  размер файла:', Math.round(png.length / 1024) + ' КБ');
