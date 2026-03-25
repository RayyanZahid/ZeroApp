export function drawingSkeleton(params: Record<string, unknown>): string {
  const width = (params.width as number) || 800;
  const height = (params.height as number) || 600;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Drawing Canvas</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #0a0a0a;
      color: #fafafa;
      font-family: system-ui, -apple-system, sans-serif;
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    #done-btn {
      position: fixed;
      top: 16px;
      right: 16px;
      background: transparent;
      border: 1px solid #333;
      color: #888;
      padding: 6px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      transition: all 0.2s;
      z-index: 9999;
    }
    #done-btn:hover { border-color: #6366f1; color: #6366f1; }
    .toolbar {
      background: #111;
      border-bottom: 1px solid #1e1e1e;
      padding: 10px 16px;
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      flex-shrink: 0;
      padding-right: 120px;
    }
    .toolbar-section {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .toolbar-divider {
      width: 1px;
      height: 28px;
      background: #2a2a2a;
    }
    .color-swatch {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      border: 2px solid transparent;
      cursor: pointer;
      transition: transform 0.15s, border-color 0.15s;
      flex-shrink: 0;
    }
    .color-swatch:hover { transform: scale(1.2); }
    .color-swatch.active { border-color: #fafafa; transform: scale(1.15); }
    input[type="color"] {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      border: 2px solid #333;
      cursor: pointer;
      padding: 0;
      background: none;
      overflow: hidden;
    }
    input[type="range"] {
      width: 80px;
      accent-color: #6366f1;
      cursor: pointer;
    }
    .size-label {
      font-size: 12px;
      color: #555;
      min-width: 20px;
      text-align: center;
    }
    .tool-btn {
      background: #1a1a1a;
      border: 1px solid #2a2a2a;
      color: #888;
      padding: 6px 14px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 12px;
      font-family: inherit;
      transition: all 0.15s;
      white-space: nowrap;
    }
    .tool-btn:hover { border-color: #6366f1; color: #6366f1; }
    .tool-btn.active { background: #6366f1; border-color: #6366f1; color: #fff; }
    .canvas-wrapper {
      flex: 1;
      overflow: auto;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0a0a0a;
      padding: 16px;
    }
    canvas {
      background: #fff;
      border-radius: 4px;
      box-shadow: 0 0 0 1px #222, 0 8px 40px rgba(0,0,0,0.6);
      cursor: crosshair;
      touch-action: none;
      display: block;
      max-width: 100%;
    }
    .cursor-eraser { cursor: cell; }
    .status-bar {
      background: #111;
      border-top: 1px solid #1e1e1e;
      padding: 5px 16px;
      font-size: 11px;
      color: #444;
      display: flex;
      gap: 16px;
      flex-shrink: 0;
    }
  </style>
</head>
<body>
  <button id="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>

  <div class="toolbar">
    <!-- Colors -->
    <div class="toolbar-section" id="colorSwatches"></div>
    <input type="color" id="customColor" title="Custom color" value="#6366f1" />

    <div class="toolbar-divider"></div>

    <!-- Brush size -->
    <div class="toolbar-section">
      <span class="size-label" id="sizeLabel">8</span>
      <input type="range" id="brushSize" min="1" max="50" value="8" />
    </div>

    <div class="toolbar-divider"></div>

    <!-- Tools -->
    <button class="tool-btn active" id="brushBtn">Brush</button>
    <button class="tool-btn" id="eraserBtn">Eraser</button>

    <div class="toolbar-divider"></div>

    <button class="tool-btn" id="undoBtn">↩ Undo</button>
    <button class="tool-btn" id="clearBtn">Clear</button>
  </div>

  <div class="canvas-wrapper">
    <canvas id="drawingCanvas"></canvas>
  </div>

  <div class="status-bar">
    <span id="posLabel">x: 0, y: 0</span>
    <span id="historyLabel">History: 0 / 20</span>
  </div>

  <script>
    const COLORS = [
      '#1a1a1a', '#ffffff', '#ef4444', '#f97316', '#eab308',
      '#22c55e', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6',
      '#ec4899', '#6b7280'
    ];

    const canvas = document.getElementById('drawingCanvas');
    const ctx = canvas.getContext('2d');
    const brushSizeEl = document.getElementById('brushSize');
    const sizeLabelEl = document.getElementById('sizeLabel');
    const brushBtn = document.getElementById('brushBtn');
    const eraserBtn = document.getElementById('eraserBtn');
    const undoBtn = document.getElementById('undoBtn');
    const clearBtn = document.getElementById('clearBtn');
    const customColor = document.getElementById('customColor');
    const posLabel = document.getElementById('posLabel');
    const historyLabel = document.getElementById('historyLabel');

    // Size canvas
    const W = ${width};
    const H = ${height};
    canvas.width = W;
    canvas.height = H;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    let currentColor = '#1a1a1a';
    let brushSize = 8;
    let erasing = false;
    let drawing = false;
    let lastX = 0, lastY = 0;
    const history = [];
    const MAX_HISTORY = 20;

    // Color swatches
    const swatchContainer = document.getElementById('colorSwatches');
    COLORS.forEach(color => {
      const s = document.createElement('div');
      s.className = 'color-swatch' + (color === currentColor ? ' active' : '');
      s.style.background = color;
      if (color === '#ffffff') s.style.border = '2px solid #333';
      s.addEventListener('click', () => setColor(color, s));
      swatchContainer.appendChild(s);
    });

    function setColor(color, swatchEl) {
      currentColor = color;
      erasing = false;
      brushBtn.classList.add('active');
      eraserBtn.classList.remove('active');
      canvas.classList.remove('cursor-eraser');
      document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
      if (swatchEl) swatchEl.classList.add('active');
    }

    customColor.addEventListener('input', () => {
      setColor(customColor.value, null);
    });

    brushSizeEl.addEventListener('input', () => {
      brushSize = parseInt(brushSizeEl.value);
      sizeLabelEl.textContent = brushSize;
    });

    brushBtn.addEventListener('click', () => {
      erasing = false;
      brushBtn.classList.add('active');
      eraserBtn.classList.remove('active');
      canvas.classList.remove('cursor-eraser');
    });

    eraserBtn.addEventListener('click', () => {
      erasing = true;
      eraserBtn.classList.add('active');
      brushBtn.classList.remove('active');
      canvas.classList.add('cursor-eraser');
    });

    function saveHistory() {
      if (history.length >= MAX_HISTORY) history.shift();
      history.push(ctx.getImageData(0, 0, W, H));
      historyLabel.textContent = 'History: ' + history.length + ' / ' + MAX_HISTORY;
    }

    undoBtn.addEventListener('click', () => {
      if (history.length === 0) return;
      ctx.putImageData(history.pop(), 0, 0);
      historyLabel.textContent = 'History: ' + history.length + ' / ' + MAX_HISTORY;
    });

    clearBtn.addEventListener('click', () => {
      saveHistory();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
    });

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = W / rect.width;
      const scaleY = H / rect.height;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY
      };
    }

    function startDraw(e) {
      e.preventDefault();
      drawing = true;
      saveHistory();
      const { x, y } = getPos(e);
      lastX = x; lastY = y;
      ctx.beginPath();
      ctx.arc(x, y, (erasing ? brushSize * 2 : brushSize) / 2, 0, Math.PI * 2);
      ctx.fillStyle = erasing ? '#ffffff' : currentColor;
      ctx.fill();
    }

    function draw(e) {
      e.preventDefault();
      if (!drawing) {
        const { x, y } = getPos(e);
        posLabel.textContent = 'x: ' + Math.round(x) + ', y: ' + Math.round(y);
        return;
      }
      const { x, y } = getPos(e);
      posLabel.textContent = 'x: ' + Math.round(x) + ', y: ' + Math.round(y);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x, y);
      ctx.strokeStyle = erasing ? '#ffffff' : currentColor;
      ctx.lineWidth = erasing ? brushSize * 2 : brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      lastX = x; lastY = y;
    }

    function stopDraw(e) {
      if (e) e.preventDefault();
      drawing = false;
    }

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDraw);
    canvas.addEventListener('mouseleave', stopDraw);
    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', draw, { passive: false });
    canvas.addEventListener('touchend', stopDraw, { passive: false });
  </script>
</body>
</html>`;
}
