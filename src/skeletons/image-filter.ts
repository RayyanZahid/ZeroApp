export function imageFilterSkeleton(params: Record<string, unknown>): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Image Filters</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #0a0a0a; color: #fafafa; font-family: system-ui, -apple-system, sans-serif; height: 100vh; display: flex; overflow: hidden; }
    .sidebar { width: 220px; background: #111; border-right: 1px solid #1e1e1e; padding: 18px 14px; display: flex; flex-direction: column; gap: 14px; flex-shrink: 0; overflow-y: auto; }
    .sidebar h3 { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #555; }
    .control { display: flex; flex-direction: column; gap: 5px; }
    .control-header { display: flex; justify-content: space-between; }
    .control-header span { font-size: 12px; color: #888; }
    .control-header em { font-size: 11px; color: #6366f1; font-style: normal; }
    input[type="range"] { width: 100%; accent-color: #6366f1; cursor: pointer; -webkit-appearance: none; height: 4px; border-radius: 2px; background: #2a2a2a; outline: none; }
    input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%; background: #6366f1; cursor: pointer; }
    .reset-btn { background: #1a1a1a; border: 1px solid #2a2a2a; color: #888; padding: 8px; border-radius: 8px; font-size: 12px; cursor: pointer; font-family: inherit; margin-top: auto; }
    .reset-btn:hover { border-color: #6366f1; color: #6366f1; }
    .canvas-area { flex: 1; display: flex; align-items: center; justify-content: center; overflow: auto; padding: 20px; }
    canvas { max-width: 100%; max-height: 100%; border-radius: 6px; box-shadow: 0 8px 40px rgba(0,0,0,0.5); }
    .no-image { color: #333; font-size: 14px; }
  </style>
</head>
<body>
  <button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
  <div class="sidebar">
    <h3>Adjustments</h3>
    <div class="control"><div class="control-header"><span>Brightness</span><em id="v0">100%</em></div><input type="range" id="s0" min="0" max="200" value="100" /></div>
    <div class="control"><div class="control-header"><span>Contrast</span><em id="v1">100%</em></div><input type="range" id="s1" min="0" max="200" value="100" /></div>
    <div class="control"><div class="control-header"><span>Saturation</span><em id="v2">100%</em></div><input type="range" id="s2" min="0" max="200" value="100" /></div>
    <div class="control"><div class="control-header"><span>Grayscale</span><em id="v3">0%</em></div><input type="range" id="s3" min="0" max="100" value="0" /></div>
    <div class="control"><div class="control-header"><span>Blur</span><em id="v4">0px</em></div><input type="range" id="s4" min="0" max="20" value="0" step="0.5" /></div>
    <div class="control"><div class="control-header"><span>Hue Rotate</span><em id="v5">0deg</em></div><input type="range" id="s5" min="0" max="360" value="0" /></div>
    <button class="reset-btn" id="resetBtn">Reset All</button>
  </div>
  <div class="canvas-area">
    <canvas id="canvas"></canvas>
    <div class="no-image" id="noImage">No image in context</div>
  </div>
  <script>
    const canvas = document.getElementById('canvas'), ctx2d = canvas.getContext('2d'), noImage = document.getElementById('noImage');
    let origImg = null;
    const defs = [100,100,100,0,0,0], units = ['%','%','%','%','px','deg'];
    const names = ['brightness','contrast','saturate','grayscale','blur','hue-rotate'];
    const sliders = defs.map((_,i) => document.getElementById('s'+i));
    const labels = defs.map((_,i) => document.getElementById('v'+i));
    function apply() {
      if (!origImg) return;
      sliders.forEach((s,i) => labels[i].textContent = s.value + units[i]);
      const f = sliders.map((s,i) => names[i] + '(' + s.value + units[i] + ')').join(' ');
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      ctx2d.filter = f; ctx2d.drawImage(origImg, 0, 0); ctx2d.filter = 'none';
      window.parent.postMessage({ type: 'context', data: { imageData: canvas.toDataURL('image/png') } }, '*');
    }
    sliders.forEach(s => s.addEventListener('input', apply));
    document.getElementById('resetBtn').addEventListener('click', () => {
      sliders.forEach((s,i) => { s.value = defs[i]; }); apply();
    });
    function loadFromData(dataUrl) {
      const img = new Image();
      img.onload = () => { origImg = img; canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; ctx2d.drawImage(img, 0, 0); noImage.style.display = 'none'; canvas.style.display = 'block'; };
      img.src = dataUrl;
    }
    canvas.style.display = 'none';
    const zctx = window.__ZERO_CONTEXT__;
    if (zctx?.imageData) loadFromData(zctx.imageData);
    window.addEventListener('zero-context-ready', (e) => { if (e.detail?.imageData) loadFromData(e.detail.imageData); });
  </script>
</body>
</html>`;
}
