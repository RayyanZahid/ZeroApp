export function imageCropSkeleton(params: Record<string, unknown>): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Image Crop</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #0a0a0a; color: #fafafa;
      font-family: system-ui, -apple-system, sans-serif;
      height: 100vh; display: flex; flex-direction: column; overflow: hidden;
    }
    .toolbar {
      background: #111; border-bottom: 1px solid #1e1e1e;
      padding: 10px 20px; display: flex; align-items: center; gap: 14px;
      flex-shrink: 0; padding-right: 100px;
    }
    .apply-btn {
      background: #6366f1; border: none; color: #fff; padding: 7px 20px;
      border-radius: 8px; font-size: 13px; cursor: pointer; font-family: inherit;
    }
    .apply-btn:hover { background: #4f46e5; }
    .reset-btn {
      background: #1a1a1a; border: 1px solid #2a2a2a; color: #888;
      padding: 7px 16px; border-radius: 8px; font-size: 13px; cursor: pointer; font-family: inherit;
    }
    .reset-btn:hover { border-color: #6366f1; color: #6366f1; }
    .info { font-size: 12px; color: #555; margin-left: auto; }
    .canvas-area {
      flex: 1; display: flex; align-items: center; justify-content: center;
      overflow: auto; padding: 20px; position: relative;
    }
    #wrapper { position: relative; display: inline-block; }
    canvas { border-radius: 4px; display: block; max-width: 100%; }
    #overlay {
      position: absolute; top: 0; left: 0; width: 100%; height: 100%;
      cursor: crosshair;
    }
    #selection {
      position: absolute; border: 2px solid #6366f1; display: none;
      pointer-events: none; box-shadow: 0 0 0 9999px rgba(0,0,0,0.55);
    }
    .no-image { color: #333; font-size: 14px; }
  </style>
</head>
<body>
  <button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>

  <div class="toolbar">
    <button class="apply-btn" id="applyBtn">Apply Crop</button>
    <button class="reset-btn" id="resetBtn">Reset</button>
    <div class="info" id="info">Drag to select crop area</div>
  </div>

  <div class="canvas-area">
    <div id="wrapper">
      <canvas id="canvas"></canvas>
      <div id="overlay"></div>
      <div id="selection"></div>
    </div>
    <div class="no-image" id="noImage">No image in context</div>
  </div>

  <script>
    const canvas = document.getElementById('canvas');
    const ctx2d = canvas.getContext('2d');
    const overlay = document.getElementById('overlay');
    const selection = document.getElementById('selection');
    const wrapper = document.getElementById('wrapper');
    const infoEl = document.getElementById('info');
    const noImage = document.getElementById('noImage');

    let origImg = null;
    let scaleX = 1, scaleY = 1;
    let startX = 0, startY = 0, dragging = false;
    let sel = { x: 0, y: 0, w: 0, h: 0 };

    overlay.addEventListener('mousedown', (e) => {
      const rect = overlay.getBoundingClientRect();
      startX = e.clientX - rect.left; startY = e.clientY - rect.top;
      dragging = true; selection.style.display = 'block';
    });
    overlay.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const rect = overlay.getBoundingClientRect();
      const cx = Math.min(Math.max(e.clientX - rect.left, 0), rect.width);
      const cy = Math.min(Math.max(e.clientY - rect.top, 0), rect.height);
      const x = Math.min(startX, cx), y = Math.min(startY, cy);
      const w = Math.abs(cx - startX), h = Math.abs(cy - startY);
      sel = { x, y, w, h };
      Object.assign(selection.style, { left: x+'px', top: y+'px', width: w+'px', height: h+'px' });
      infoEl.textContent = Math.round(w * scaleX) + ' x ' + Math.round(h * scaleY);
    });
    window.addEventListener('mouseup', () => { dragging = false; });
    document.getElementById('resetBtn').addEventListener('click', () => {
      selection.style.display = 'none'; sel = { x:0, y:0, w:0, h:0 };
      infoEl.textContent = 'Drag to select crop area';
      if (origImg) { canvas.width = origImg.naturalWidth; canvas.height = origImg.naturalHeight; ctx2d.drawImage(origImg, 0, 0); }
    });
    document.getElementById('applyBtn').addEventListener('click', () => {
      if (!origImg || sel.w < 2 || sel.h < 2) return;
      const sx = sel.x*scaleX, sy = sel.y*scaleY, sw = sel.w*scaleX, sh = sel.h*scaleY;
      const tmp = document.createElement('canvas');
      tmp.width = Math.round(sw); tmp.height = Math.round(sh);
      tmp.getContext('2d').drawImage(origImg, sx, sy, sw, sh, 0, 0, tmp.width, tmp.height);
      const cropped = new Image();
      cropped.onload = () => {
        origImg = cropped; canvas.width = cropped.naturalWidth; canvas.height = cropped.naturalHeight;
        ctx2d.drawImage(cropped, 0, 0); selection.style.display = 'none'; sel = { x:0, y:0, w:0, h:0 };
        updateScale(); infoEl.textContent = cropped.naturalWidth + ' x ' + cropped.naturalHeight;
        window.parent.postMessage({ type:'context', data:{ imageData: canvas.toDataURL('image/png') } }, '*');
      };
      cropped.src = tmp.toDataURL('image/png');
    });
    function updateScale() { const r = canvas.getBoundingClientRect(); scaleX = canvas.width/r.width; scaleY = canvas.height/r.height; }
    function loadFromData(dataUrl) {
      const img = new Image();
      img.onload = () => {
        origImg = img; canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
        ctx2d.drawImage(img, 0, 0); noImage.style.display = 'none'; wrapper.style.display = 'inline-block';
        requestAnimationFrame(updateScale);
      };
      img.src = dataUrl;
    }
    wrapper.style.display = 'none';
    const zctx = window.__ZERO_CONTEXT__;
    if (zctx?.imageData) loadFromData(zctx.imageData);
    window.addEventListener('resize', updateScale);
    window.addEventListener('zero-context-ready', (e) => { if (e.detail?.imageData) loadFromData(e.detail.imageData); });
  </script>
</body>
</html>`;
}
