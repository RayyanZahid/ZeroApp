export function imageResizeSkeleton(params: Record<string, unknown>): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Image Resize</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #0a0a0a; color: #fafafa;
      font-family: system-ui, -apple-system, sans-serif;
      height: 100vh; display: flex; flex-direction: column; overflow: hidden;
    }
    .toolbar {
      background: #111; border-bottom: 1px solid #1e1e1e;
      padding: 12px 20px; display: flex; align-items: center; gap: 16px;
      flex-shrink: 0; padding-right: 100px;
    }
    label { font-size: 12px; color: #888; }
    .field { display: flex; align-items: center; gap: 6px; }
    input[type="number"] {
      width: 80px; background: #1a1a1a; border: 1px solid #2a2a2a; color: #fafafa;
      padding: 6px 10px; border-radius: 6px; font-size: 13px; font-family: inherit;
    }
    input[type="number"]:focus { outline: none; border-color: #6366f1; }
    .link-btn {
      width: 32px; height: 32px; background: #6366f1; border: none; border-radius: 6px;
      color: #fff; font-size: 16px; cursor: pointer; display: flex;
      align-items: center; justify-content: center; transition: opacity 0.15s;
    }
    .link-btn.off { background: #1a1a1a; color: #555; }
    .apply-btn {
      background: #6366f1; border: none; color: #fff; padding: 7px 20px;
      border-radius: 8px; font-size: 13px; cursor: pointer; font-family: inherit;
      transition: background 0.15s;
    }
    .apply-btn:hover { background: #4f46e5; }
    .canvas-area {
      flex: 1; display: flex; align-items: center; justify-content: center;
      overflow: auto; padding: 20px;
    }
    canvas {
      max-width: 100%; max-height: 100%; border-radius: 6px;
      box-shadow: 0 8px 40px rgba(0,0,0,0.5);
    }
    .dims { font-size: 11px; color: #444; margin-left: auto; }
    .no-image { color: #333; font-size: 14px; }
  </style>
</head>
<body>
  <button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>

  <div class="toolbar">
    <div class="field">
      <label>W</label>
      <input type="number" id="wInput" min="1" max="8000" />
    </div>
    <button class="link-btn" id="linkBtn" title="Lock aspect ratio">&#x1f517;</button>
    <div class="field">
      <label>H</label>
      <input type="number" id="hInput" min="1" max="8000" />
    </div>
    <button class="apply-btn" id="applyBtn">Resize</button>
    <div class="dims" id="dims"></div>
  </div>

  <div class="canvas-area">
    <canvas id="canvas"></canvas>
    <div class="no-image" id="noImage">No image in context</div>
  </div>

  <script>
    const canvas = document.getElementById('canvas');
    const ctx2d = canvas.getContext('2d');
    const wInput = document.getElementById('wInput');
    const hInput = document.getElementById('hInput');
    const linkBtn = document.getElementById('linkBtn');
    const applyBtn = document.getElementById('applyBtn');
    const dims = document.getElementById('dims');
    const noImage = document.getElementById('noImage');

    let origImg = null;
    let linked = true;
    let aspect = 1;

    linkBtn.addEventListener('click', () => {
      linked = !linked;
      linkBtn.classList.toggle('off', !linked);
    });

    wInput.addEventListener('input', () => {
      if (linked && origImg) {
        hInput.value = Math.round(parseInt(wInput.value) / aspect) || 1;
      }
    });
    hInput.addEventListener('input', () => {
      if (linked && origImg) {
        wInput.value = Math.round(parseInt(hInput.value) * aspect) || 1;
      }
    });

    applyBtn.addEventListener('click', () => {
      if (!origImg) return;
      const w = parseInt(wInput.value) || origImg.naturalWidth;
      const h = parseInt(hInput.value) || origImg.naturalHeight;
      canvas.width = w; canvas.height = h;
      ctx2d.drawImage(origImg, 0, 0, w, h);
      dims.textContent = w + ' x ' + h;
      window.parent.postMessage({ type: 'context', data: { imageData: canvas.toDataURL('image/png') } }, '*');
    });

    function loadFromData(dataUrl) {
      const img = new Image();
      img.onload = () => {
        origImg = img;
        aspect = img.naturalWidth / img.naturalHeight;
        wInput.value = img.naturalWidth;
        hInput.value = img.naturalHeight;
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx2d.drawImage(img, 0, 0);
        dims.textContent = img.naturalWidth + ' x ' + img.naturalHeight + ' (original)';
        noImage.style.display = 'none';
        canvas.style.display = 'block';
      };
      img.src = dataUrl;
    }

    canvas.style.display = 'none';
    const zctx = window.__ZERO_CONTEXT__;
    if (zctx?.imageData) {
      loadFromData(zctx.imageData);
    }
    // Also listen for async context delivery
    window.addEventListener('zero-context-ready', (e) => {
      if (e.detail?.imageData) loadFromData(e.detail.imageData);
    });
  </script>
</body>
</html>`;
}
