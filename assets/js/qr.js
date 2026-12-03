/**
 * Сканер QR: сначала пробуем нативный BarcodeDetector (работает офлайн),
 * затем — jsQR с CDN (нужен интернет), плюс распознавание по фото.
 */
window.QrScanner = (function () {
  'use strict';

  const CDN = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';

  let stream = null;
  let rafId = 0;
  let videoEl = null;
  let canvas = null;
  let detector = null;
  let jsqrPromise = null;
  let running = false;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('script')); };
      document.head.appendChild(s);
    });
  }

  function loadJsQr() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    if (!jsqrPromise) {
      jsqrPromise = loadScript(CDN).then(function () { return window.jsQR || null; }).catch(function () { return null; });
    }
    return jsqrPromise;
  }

  async function getNativeDetector() {
    if (detector) return detector;
    if (!('BarcodeDetector' in window)) return null;
    try {
      const formats = await window.BarcodeDetector.getSupportedFormats();
      if (formats.indexOf('qr_code') === -1) return null;
      detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      return detector;
    } catch (err) {
      return null;
    }
  }

  function drawVideoFrame() {
    if (!canvas) canvas = document.createElement('canvas');
    const w = videoEl.videoWidth || 0;
    const h = videoEl.videoHeight || 0;
    if (!w || !h) return null;
    const scale = Math.min(1, 640 / Math.max(w, h));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }

  async function tick(onResult, onError) {
    if (!running) return;
    try {
      let text = null;
      if (detector) {
        const codes = await detector.detect(videoEl);
        if (codes && codes.length) text = codes[0].rawValue;
      }
      if (!text) {
        const jsqr = await loadJsQr();
        if (!jsqr) {
          stop();
          onError('no-decoder');
          return;
        }
        const frame = drawVideoFrame();
        if (frame) {
          const found = jsqr(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' });
          if (found && found.data) text = found.data;
        }
      }
      if (text) {
        stop();
        onResult(text);
        return;
      }
    } catch (err) {
      /* кадр не распознан — продолжаем */
    }
    rafId = requestAnimationFrame(function () { tick(onResult, onError); });
  }

  async function start(options) {
    stop();
    videoEl = options.video;
    const onResult = options.onResult || function () {};
    const onError = options.onError || function () {};

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onError('no-camera');
      return;
    }

    detector = await getNativeDetector();

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
    } catch (err) {
      onError(err && err.name === 'NotAllowedError' ? 'denied' : 'no-camera');
      return;
    }

    videoEl.srcObject = stream;
    videoEl.setAttribute('playsinline', '');
    videoEl.muted = true;
    try { await videoEl.play(); } catch (err) { /* iOS иногда требует тап */ }

    running = true;
    rafId = requestAnimationFrame(function () { tick(onResult, onError); });
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    if (stream) {
      stream.getTracks().forEach(function (t) { t.stop(); });
      stream = null;
    }
    if (videoEl) {
      try { videoEl.pause(); } catch (err) {}
      videoEl.srcObject = null;
    }
  }

  /** Распознать QR с картинки-файла (скриншот, фото). */
  async function scanImage(file) {
    const image = await new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });

    const native = await getNativeDetector();
    if (native) {
      try {
        const codes = await native.detect(image);
        if (codes && codes.length) return codes[0].rawValue;
      } catch (err) { /* пробуем jsQR */ }
    }

    const jsqr = await loadJsQr();
    if (!jsqr) return null;

    const c = document.createElement('canvas');
    const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
    c.width = Math.round(image.width * scale);
    c.height = Math.round(image.height * scale);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0, c.width, c.height);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    const found = jsqr(data.data, data.width, data.height, { inversionAttempts: 'attemptBoth' });
    return found && found.data ? found.data : null;
  }

  return {
    start: start,
    stop: stop,
    scanImage: scanImage,
    get nativeAvailable() { return 'BarcodeDetector' in window; }
  };
})();
