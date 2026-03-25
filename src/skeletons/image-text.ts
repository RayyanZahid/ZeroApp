export function imageTextSkeleton(params: Record<string, unknown>): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Image Text</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #0a0a0a; color: #fafafa; font-family: system-ui, -apple-system, sans-serif; height: 100vh; display: flex; flex-direction: column; overflow: hidden; }
    .toolbar { background: #111; border-bottom: 1px solid #1e1e1e; padding: 10px 16px; display: flex; align-items: center; gap: 10px; flex-shrink: 0; flex-wrap: wrap; padding-right: 100px; }
    .field { display: flex; align-items: center; gap: 5px; }
    label { font-size: 11px; color: #555; }
    input[type="text"] { width: 180px; background: #1a1a1a; border: 1px solid #2a2a2a; color: #fafafa; padding: 5px 8px; border-radius: 6px; font-size: 13px; font-family: inherit; }
    input[type="text"]:focus, input[type="number"]:focus { outline: none; border-color: #6366f1; }
    input[type="number"] { width: 56px; background: #1a1a1a; border: 1px solid #2a2a2a; color: #fafafa; padding: 5px 6px; border-radius: 6px; font-size: 13px; font-family: inherit; }
    input[type="color"] { width: 26px; height: 26px; border: 1px solid #2a2a2a; border-radius: 6px; cursor: pointer; padding: 0; background: none; }
    select { background: #1a1a1a; border: 1px solid #2a2a2a; color: #fafafa; padding: 5px 6px; border-radius: 6px; font-size: 12px; }
    .undo-btn { background: #1a1a1a; border: 1px solid #2a2a2a; color: #888; padding: 5px 12px; border-radius: 6px; font-size: 12px; cursor: pointer; font-family: inherit; }
    .undo-btn:hover { border-color: #6366f1; color: #6366f1; }
    .canvas-area { flex: 1; display: flex; align-items: center; justify-content: center; overflow: auto; padding: 20px; }
    #wrapper { position: relative; display: inline-block; }
    canvas { border-radius: 4px; display: block; cursor: crosshair; box-shadow: 0 8px 40px rgba(0,0,0,0.5); }
    #ghost { position: absolute; pointer-events: none; display: none; white-space: nowrap; opacity: 0.6; }
    .no-image { color: #333; font-size: 14px; }
  </style>
</head>
<body>
  <button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
  <div class="toolbar">
    <div class="field"><label>Text</label><input type="text" id="textInput" value="Hello" /></div>
    <div class="field"><label>Size</label><input type="number" id="fontSize" value="32" min="8" max="200" /></div>
    <div class="field"><label>Color</label><input type="color" id="fontColor" value="#ffffff" /></div>
    <div class="field"><label>Font</label>
      <select id="fontFamily"><option value="system-ui">System</option><option value="serif">Serif</option><option value="monospace">Mono</option><option value="Georgia">Georgia</option><option value="Impact">Impact</option></select>
    </div>
    <div class="field"><label>Bold</label><input type="checkbox" id="boldCheck" /></div>
    <button class="undo-btn" id="undoBtn">Undo</button>
  </div>
  <div class="canvas-area">
    <div id="wrapper"><canvas id="canvas"></canvas><div id="ghost"></div></div>
    <div class="no-image" id="noImage">No image in context</div>
  </div>
  <script>
    const canvas = document.getElementById('canvas'), ctx2d = canvas.getContext('2d');
    const ghost = document.getElementById('ghost'), wrapper = document.getElementById('wrapper');
    const noImage = document.getElementById('noImage');
    const textInput = document.getElementById('textInput'), fontSize = document.getElementById('fontSize');
    const fontColor = document.getElementById('fontColor'), fontFamily = document.getElementById('fontFamily');
    const boldCheck = document.getElementById('boldCheck');
    let origImg = null, history = [];
    function getFont() { return (boldCheck.checked ? 'bold ' : '') + fontSize.value + 'px ' + fontFamily.value; }
    canvas.addEventListener('mousemove', (e) => {
      const r = wrapper.getBoundingClientRect();
      ghost.style.display = 'block';
      ghost.style.left = (e.clientX - r.left + 8) + 'px';
      ghost.style.top = (e.clientY - r.top - parseInt(fontSize.value)/2) + 'px';
      ghost.style.font = getFont(); ghost.style.color = fontColor.value;
      ghost.textContent = textInput.value || 'Hello';
    });
    canvas.addEventListener('mouseleave', () => { ghost.style.display = 'none'; });
    canvas.addEventListener('click', (e) => {
      if (!origImg) return;
      const text = textInput.value || 'Hello';
      if (history.length >= 15) history.shift();
      history.push(ctx2d.getImageData(0, 0, canvas.width, canvas.height));
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * (canvas.width / r.width);
      const y = (e.clientY - r.top) * (canvas.height / r.height);
      ctx2d.font = getFont(); ctx2d.fillStyle = fontColor.value; ctx2d.textBaseline = 'middle';
      ctx2d.shadowColor = 'rgba(0,0,0,0.5)'; ctx2d.shadowBlur = 4; ctx2d.shadowOffsetX = 1; ctx2d.shadowOffsetY = 1;
      ctx2d.fillText(text, x, y); ctx2d.shadowColor = 'transparent';
      window.parent.postMessage({ type: 'context', data: { imageData: canvas.toDataURL('image/png') } }, '*');
    });
    document.getElementById('undoBtn').addEventListener('click', () => {
      if (!history.length) return;
      ctx2d.putImageData(history.pop(), 0, 0);
      window.parent.postMessage({ type: 'context', data: { imageData: canvas.toDataURL('image/png') } }, '*');
    });
    function loadFromData(dataUrl) {
      const img = new Image();
      img.onload = () => { origImg = img; canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; ctx2d.drawImage(img, 0, 0); noImage.style.display = 'none'; wrapper.style.display = 'inline-block'; };
      img.src = dataUrl;
    }
    wrapper.style.display = 'none';
    const zctx = window.__ZERO_CONTEXT__;
    if (zctx?.imageData) loadFromData(zctx.imageData);
    window.addEventListener('zero-context-ready', (e) => { if (e.detail?.imageData) loadFromData(e.detail.imageData); });
  </script>
</body>
</html>`;
}
