/**
 * Быстрый разбор PNG без зависимостей: размеры, тип цвета, топ цветов.
 * Запуск: node tools/inspect-png.js assets/img/logo.png
 */
const fs = require('fs');
const zlib = require('zlib');

const file = process.argv[2] || 'assets/img/logo.png';
const buf = fs.readFileSync(file);

if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('не PNG');

let offset = 8;
let ihdr = null;
const idat = [];
let plte = null;
let trns = null;

while (offset < buf.length) {
  const len = buf.readUInt32BE(offset);
  const type = buf.toString('ascii', offset + 4, offset + 8);
  const data = buf.subarray(offset + 8, offset + 8 + len);
  if (type === 'IHDR') {
    ihdr = {
      width: data.readUInt32BE(0),
      height: data.readUInt32BE(4),
      bitDepth: data[8],
      colorType: data[9],
      compression: data[10],
      filter: data[11],
      interlace: data[12]
    };
  } else if (type === 'IDAT') idat.push(data);
  else if (type === 'PLTE') plte = data;
  else if (type === 'tRNS') trns = data;
  offset += 12 + len;
}

const raw = zlib.inflateSync(Buffer.concat(idat));
const { width, height, colorType, bitDepth } = ihdr;
const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
if (!channels || bitDepth !== 8) {
  console.log('PNG', ihdr, 'каналов:', channels);
  process.exit(0);
}

const stride = width * channels;
const pixels = Buffer.alloc(height * stride);
let pos = 0;

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

for (let y = 0; y < height; y++) {
  const filter = raw[pos++];
  const line = raw.subarray(pos, pos + stride);
  pos += stride;
  const out = pixels.subarray(y * stride, (y + 1) * stride);
  for (let x = 0; x < stride; x++) {
    const a = x >= channels ? out[x - channels] : 0;
    const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
    const c = x >= channels && y > 0 ? pixels[(y - 1) * stride + x - channels] : 0;
    let v = line[x];
    if (filter === 1) v = (v + a) & 255;
    else if (filter === 2) v = (v + b) & 255;
    else if (filter === 3) v = (v + ((a + b) >> 1)) & 255;
    else if (filter === 4) v = (v + paeth(a, b, c)) & 255;
    out[x] = v;
  }
}

const counts = new Map();
const step = Math.max(1, Math.floor((width * height) / 200000));
for (let i = 0; i < width * height; i += step) {
  const p = i * channels;
  let key;
  if (colorType === 3) {
    const idx = pixels[p];
    key = [plte[idx * 3], plte[idx * 3 + 1], plte[idx * 3 + 2], trns && idx < trns.length ? trns[idx] : 255].join(',');
  } else if (channels === 4) key = [pixels[p], pixels[p + 1], pixels[p + 2], pixels[p + 3]].join(',');
  else if (channels === 3) key = [pixels[p], pixels[p + 1], pixels[p + 2], 255].join(',');
  else key = [pixels[p], pixels[p], pixels[p], 255].join(',');
  counts.set(key, (counts.get(key) || 0) + 1);
}

const top = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
console.log(JSON.stringify(ihdr));
console.log('Топ цветов (r,g,b,a):');
top.forEach(([k, v]) => console.log('  ', k, v));

// проверяем угловые пиксели
function px(x, y) {
  const p = (y * width + x) * channels;
  if (colorType === 3) {
    const idx = pixels[p];
    return [plte[idx * 3], plte[idx * 3 + 1], plte[idx * 3 + 2], trns && idx < trns.length ? trns[idx] : 255];
  }
  if (channels === 4) return [pixels[p], pixels[p + 1], pixels[p + 2], pixels[p + 3]];
  if (channels === 3) return [pixels[p], pixels[p + 1], pixels[p + 2], 255];
  return [pixels[p], pixels[p], pixels[p], 255];
}
console.log('углы:', px(0, 0), px(width - 1, 0), px(0, height - 1), px(width - 1, height - 1));
console.log('центр:', px(Math.floor(width / 2), Math.floor(height / 2)));
