export function imageUploadSkeleton(params: Record<string, unknown>): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Image Upload</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #0a0a0a; color: #fafafa;
      font-family: system-ui, -apple-system, sans-serif;
      height: 100vh; display: flex; flex-direction: column;
      align-items: center; justify-content: center; overflow: hidden;
    }
    #drop-zone {
      width: 80%; max-width: 600px; height: 320px;
      border: 2px dashed #2a2a2a; border-radius: 16px;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 16px; transition: all 0.25s; cursor: pointer; position: relative;
    }
    #drop-zone.drag-over { border-color: #6366f1; background: rgba(99,102,241,0.06); }
    #drop-zone.has-image { border: none; height: auto; max-height: 80vh; cursor: default; }
    .drop-icon { font-size: 48px; opacity: 0.2; }
    .drop-text { font-size: 14px; color: #555; }
    .drop-sub { font-size: 12px; color: #333; }
    #preview {
      max-width: 100%; max-height: 75vh; border-radius: 8px;
      box-shadow: 0 8px 40px rgba(0,0,0,0.5); display: none;
    }
    #file-input { display: none; }
    .info { margin-top: 12px; font-size: 12px; color: #444; }
  </style>
</head>
<body>
  <button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>

  <div id="drop-zone">
    <div class="drop-icon">+</div>
    <div class="drop-text">Drop an image, paste, or click to upload</div>
    <div class="drop-sub">Supports PNG, JPG, GIF, WebP</div>
    <img id="preview" />
  </div>
  <input type="file" id="file-input" accept="image/*" />
  <div class="info" id="info"></div>

  <script>
    const dropZone = document.getElementById('drop-zone');
    const preview = document.getElementById('preview');
    const fileInput = document.getElementById('file-input');
    const info = document.getElementById('info');

    function loadImage(file) {
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (e) => showImage(e.target.result, file.name, file.size);
      reader.readAsDataURL(file);
    }

    function showImage(dataUrl, name, size) {
      preview.src = dataUrl;
      preview.style.display = 'block';
      dropZone.classList.add('has-image');
      dropZone.querySelector('.drop-icon').style.display = 'none';
      dropZone.querySelector('.drop-text').style.display = 'none';
      dropZone.querySelector('.drop-sub').style.display = 'none';
      if (name) {
        const kb = size ? (size / 1024).toFixed(1) + ' KB' : '';
        info.textContent = name + (kb ? ' — ' + kb : '');
      }
      // Send context back to parent
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        window.parent.postMessage({ type: 'context', data: { imageData: c.toDataURL('image/png') } }, '*');
      };
      img.src = dataUrl;
    }

    // Click to upload
    dropZone.addEventListener('click', () => { if (!dropZone.classList.contains('has-image')) fileInput.click(); });
    fileInput.addEventListener('change', () => { if (fileInput.files[0]) loadImage(fileInput.files[0]); });

    // Drag & drop
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault(); dropZone.classList.remove('drag-over');
      if (e.dataTransfer.files[0]) loadImage(e.dataTransfer.files[0]);
    });

    // Paste
    document.addEventListener('paste', (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) { loadImage(item.getAsFile()); break; }
      }
    });

    // Load from context if available
    const ctx = window.__ZERO_CONTEXT__;
    if (ctx?.imageData) showImage(ctx.imageData);
    window.addEventListener('zero-context-ready', (e) => { if (e.detail?.imageData) showImage(e.detail.imageData); });
  </script>
</body>
</html>`;
}
