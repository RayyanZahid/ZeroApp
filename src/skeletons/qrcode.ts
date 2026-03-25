export function qrcodeSkeleton(params: { text?: string }): string {
  const { text = 'https://example.com' } = params;
  const safeText = text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>QR Code Generator</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #0a0a0a;
    color: #fafafa;
    font-family: system-ui, -apple-system, sans-serif;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    padding: 20px;
  }
  .done-btn {
    position: fixed; top: 16px; right: 16px;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.12);
    color: #fafafa; padding: 6px 14px; border-radius: 8px;
    cursor: pointer; font-size: 13px; font-family: inherit;
    transition: background 0.2s;
  }
  .done-btn:hover { background: rgba(255,255,255,0.14); }
  h2 {
    font-size: 1.1rem;
    font-weight: 600;
    color: rgba(250,250,250,0.5);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .card {
    background: #111;
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 20px;
    padding: 32px;
    width: 380px;
    box-shadow: 0 24px 64px rgba(0,0,0,0.5);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
  }
  .qr-wrapper {
    background: #fff;
    border-radius: 16px;
    padding: 16px;
    width: 276px;
    height: 276px;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .qr-wrapper img {
    width: 244px;
    height: 244px;
    display: block;
    border-radius: 4px;
  }
  .qr-placeholder {
    width: 244px;
    height: 244px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: rgba(0,0,0,0.3);
    font-size: 13px;
    text-align: center;
  }
  .spinner-overlay {
    position: absolute;
    inset: 0;
    background: rgba(255,255,255,0.7);
    border-radius: 16px;
    display: none;
    align-items: center;
    justify-content: center;
  }
  .spinner-overlay.show { display: flex; }
  .spinner {
    width: 28px; height: 28px;
    border: 3px solid rgba(99,102,241,0.2);
    border-top-color: #6366f1;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  .input-row {
    display: flex;
    gap: 8px;
    width: 100%;
  }
  .input-row input {
    flex: 1;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.12);
    color: #fafafa;
    padding: 11px 14px;
    border-radius: 10px;
    font-size: 14px;
    font-family: inherit;
    outline: none;
    min-width: 0;
    transition: border-color 0.2s;
  }
  .input-row input:focus { border-color: #6366f1; }
  .input-row button {
    background: #6366f1;
    border: none;
    color: #fff;
    padding: 11px 18px;
    border-radius: 10px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    font-family: inherit;
    transition: background 0.2s;
    white-space: nowrap;
  }
  .input-row button:hover { background: #5254cc; }
  .size-row {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
  }
  .size-row label { font-size: 12px; color: rgba(250,250,250,0.35); white-space: nowrap; }
  .size-row input[type=range] {
    flex: 1;
    accent-color: #6366f1;
    cursor: pointer;
  }
  .size-row span { font-size: 12px; color: rgba(250,250,250,0.5); min-width: 50px; text-align: right; }
  .download-btn {
    background: transparent;
    border: 1px solid rgba(99,102,241,0.35);
    color: #6366f1;
    padding: 10px 24px;
    border-radius: 10px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    font-family: inherit;
    transition: background 0.2s;
  }
  .download-btn:hover { background: rgba(99,102,241,0.12); }
  .char-count { font-size: 11px; color: rgba(250,250,250,0.25); align-self: flex-end; margin-top: -18px; }
</style>
</head>
<body>
<button class="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>
<div class="card">
  <h2>QR Code Generator</h2>
  <div class="qr-wrapper" id="qrWrapper">
    <img id="qrImg" src="" alt="QR Code" style="display:none;" />
    <div class="qr-placeholder" id="qrPlaceholder">Enter text to generate QR code</div>
    <div class="spinner-overlay" id="spinnerOverlay"><div class="spinner"></div></div>
  </div>
  <div class="input-row">
    <input type="text" id="textInput" placeholder="Enter URL or text..." maxlength="1000" value="" />
    <button onclick="generateQR()">Generate</button>
  </div>
  <div class="char-count" id="charCount">0 / 1000</div>
  <div class="size-row">
    <label>Size</label>
    <input type="range" id="sizeSlider" min="100" max="500" value="300" step="50" oninput="updateSizeLabel(this.value)" />
    <span id="sizeLabel">300×300</span>
  </div>
  <button class="download-btn" id="downloadBtn" style="display:none;" onclick="downloadQR()">Download PNG</button>
</div>
<script>
  let currentText = \`${safeText}\`;
  let currentSize = 300;
  let debounceTimer = null;

  const textInput = document.getElementById('textInput');
  const qrImg = document.getElementById('qrImg');
  const placeholder = document.getElementById('qrPlaceholder');
  const spinner = document.getElementById('spinnerOverlay');
  const downloadBtn = document.getElementById('downloadBtn');
  const charCount = document.getElementById('charCount');

  textInput.value = currentText;
  updateCharCount();

  function updateCharCount() {
    const len = textInput.value.length;
    charCount.textContent = len + ' / 1000';
  }

  function updateSizeLabel(val) {
    currentSize = parseInt(val);
    document.getElementById('sizeLabel').textContent = val + '×' + val;
    if (currentText) generateQR();
  }

  function buildURL(text, size) {
    return 'https://api.qrserver.com/v1/create-qr-code/?size=' + size + 'x' + size + '&data=' + encodeURIComponent(text) + '&bgcolor=ffffff&color=000000&margin=1';
  }

  function generateQR() {
    const text = textInput.value.trim();
    if (!text) {
      qrImg.style.display = 'none';
      placeholder.style.display = 'flex';
      downloadBtn.style.display = 'none';
      spinner.classList.remove('show');
      return;
    }
    currentText = text;
    spinner.classList.add('show');
    placeholder.style.display = 'none';
    const url = buildURL(text, currentSize);
    const img = new Image();
    img.onload = () => {
      qrImg.src = url;
      qrImg.style.display = 'block';
      spinner.classList.remove('show');
      downloadBtn.style.display = 'block';
    };
    img.onerror = () => {
      spinner.classList.remove('show');
      placeholder.style.display = 'flex';
      placeholder.textContent = 'Failed to generate QR code';
    };
    img.src = url;
  }

  function downloadQR() {
    const url = buildURL(currentText, Math.max(currentSize, 300));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'qrcode.png';
    a.target = '_blank';
    a.click();
  }

  textInput.addEventListener('input', () => {
    updateCharCount();
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(generateQR, 600);
  });

  textInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { clearTimeout(debounceTimer); generateQR(); }
  });

  if (currentText) generateQR();
</script>
</body>
</html>`;
}
