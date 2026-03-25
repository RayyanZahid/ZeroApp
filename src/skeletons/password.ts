export function passwordSkeleton(params: { length?: number; symbols?: boolean }): string {
  const { length = 20, symbols = true } = params;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Password Generator</title>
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
    font-size: 1.1rem; font-weight: 600;
    color: rgba(250,250,250,0.5); letter-spacing: 0.08em; text-transform: uppercase;
  }
  .card {
    background: #111;
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 20px;
    padding: 32px;
    width: 420px;
    box-shadow: 0 24px 64px rgba(0,0,0,0.5);
    display: flex;
    flex-direction: column;
    gap: 22px;
  }
  .password-display {
    background: #0a0a0a;
    border: 1px solid rgba(255,255,255,0.1);
    border-radius: 12px;
    padding: 18px 16px;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 66px;
  }
  .password-text {
    flex: 1;
    font-family: 'Courier New', monospace;
    font-size: 15px;
    font-weight: 600;
    color: #fafafa;
    word-break: break-all;
    letter-spacing: 0.05em;
    line-height: 1.5;
    user-select: all;
  }
  .copy-btn {
    background: #6366f1;
    border: none;
    color: #fff;
    padding: 8px 16px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    font-family: inherit;
    transition: background 0.2s, transform 0.1s;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .copy-btn:hover { background: #5254cc; }
  .copy-btn:active { transform: scale(0.95); }
  .copy-btn.copied { background: #10b981; }
  .strength-row {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .strength-header {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: rgba(250,250,250,0.4);
  }
  .strength-label { font-weight: 600; }
  .strength-bar-bg {
    background: rgba(255,255,255,0.06);
    height: 6px;
    border-radius: 3px;
    overflow: hidden;
  }
  .strength-bar {
    height: 100%;
    border-radius: 3px;
    transition: width 0.4s ease, background 0.4s ease;
  }
  .section-label {
    font-size: 12px;
    color: rgba(250,250,250,0.35);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .slider-row {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .slider-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .length-val {
    font-size: 1rem;
    font-weight: 700;
    color: #6366f1;
    min-width: 28px;
    text-align: right;
  }
  input[type=range] {
    width: 100%;
    accent-color: #6366f1;
    cursor: pointer;
    height: 4px;
  }
  .toggles {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 10px;
    padding: 10px 14px;
    cursor: pointer;
    user-select: none;
    transition: border-color 0.2s, background 0.2s;
  }
  .toggle:hover { border-color: rgba(99,102,241,0.3); }
  .toggle.active { border-color: rgba(99,102,241,0.4); background: rgba(99,102,241,0.08); }
  .toggle-label { font-size: 13px; font-weight: 500; }
  .toggle-switch {
    width: 36px; height: 20px;
    background: rgba(255,255,255,0.1);
    border-radius: 10px;
    position: relative;
    transition: background 0.2s;
    flex-shrink: 0;
  }
  .toggle.active .toggle-switch { background: #6366f1; }
  .toggle-switch::after {
    content: '';
    position: absolute;
    top: 3px; left: 3px;
    width: 14px; height: 14px;
    background: #fff;
    border-radius: 50%;
    transition: left 0.2s;
    box-shadow: 0 1px 4px rgba(0,0,0,0.3);
  }
  .toggle.active .toggle-switch::after { left: 19px; }
  .regen-btn {
    background: transparent;
    border: 1px solid rgba(99,102,241,0.35);
    color: #6366f1;
    padding: 12px;
    border-radius: 10px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    font-family: inherit;
    transition: background 0.2s, transform 0.1s;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  .regen-btn:hover { background: rgba(99,102,241,0.12); }
  .regen-btn:active { transform: scale(0.98); }
</style>
</head>
<body>
<button class="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>
<div class="card">
  <h2>Password Generator</h2>
  <div class="password-display">
    <div class="password-text" id="passwordText">—</div>
    <button class="copy-btn" id="copyBtn" onclick="copyPassword()">Copy</button>
  </div>
  <div class="strength-row">
    <div class="strength-header">
      <span class="section-label">Strength</span>
      <span class="strength-label" id="strengthLabel">—</span>
    </div>
    <div class="strength-bar-bg">
      <div class="strength-bar" id="strengthBar" style="width:0%; background:#ef4444;"></div>
    </div>
  </div>
  <div class="slider-row">
    <div class="slider-header">
      <span class="section-label">Length</span>
      <span class="length-val" id="lengthVal">${length}</span>
    </div>
    <input type="range" id="lengthSlider" min="8" max="64" value="${length}" oninput="onLengthChange(this.value)" />
  </div>
  <div class="toggles">
    <div class="toggle active" id="toggleUpper" onclick="toggleOption('upper')">
      <span class="toggle-label">Uppercase</span>
      <div class="toggle-switch"></div>
    </div>
    <div class="toggle active" id="toggleLower" onclick="toggleOption('lower')">
      <span class="toggle-label">Lowercase</span>
      <div class="toggle-switch"></div>
    </div>
    <div class="toggle active" id="toggleNumbers" onclick="toggleOption('numbers')">
      <span class="toggle-label">Numbers</span>
      <div class="toggle-switch"></div>
    </div>
    <div class="toggle ${symbols ? 'active' : ''}" id="toggleSymbols" onclick="toggleOption('symbols')">
      <span class="toggle-label">Symbols</span>
      <div class="toggle-switch"></div>
    </div>
  </div>
  <button class="regen-btn" onclick="generate()">
    <span style="font-size:16px;">↻</span> Regenerate
  </button>
</div>
<script>
  const opts = { upper: true, lower: true, numbers: true, symbols: ${symbols ? 'true' : 'false'} };
  let pwLength = ${length};

  const CHARS = {
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lower: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
  };

  function getCharset() {
    let cs = '';
    if (opts.upper) cs += CHARS.upper;
    if (opts.lower) cs += CHARS.lower;
    if (opts.numbers) cs += CHARS.numbers;
    if (opts.symbols) cs += CHARS.symbols;
    return cs;
  }

  function generate() {
    const charset = getCharset();
    if (!charset) { document.getElementById('passwordText').textContent = 'Select at least one type'; return; }
    const arr = new Uint32Array(pwLength);
    crypto.getRandomValues(arr);
    let pw = '';
    // Ensure at least one char from each enabled category
    const enabledKeys = Object.keys(opts).filter(k => opts[k]);
    const forced = [];
    for (const k of enabledKeys) {
      const cat = CHARS[k];
      const idx = crypto.getRandomValues(new Uint32Array(1))[0] % cat.length;
      forced.push(cat[idx]);
    }
    // Fill rest
    for (let i = 0; i < pwLength; i++) {
      pw += charset[arr[i] % charset.length];
    }
    // Splice forced chars into random positions
    const pwArr = pw.split('');
    for (let i = 0; i < forced.length; i++) {
      const pos = crypto.getRandomValues(new Uint32Array(1))[0] % pwLength;
      pwArr[pos] = forced[i];
    }
    pw = pwArr.join('');
    document.getElementById('passwordText').textContent = pw;
    updateStrength(pw);
  }

  function updateStrength(pw) {
    let score = 0;
    if (pw.length >= 12) score++;
    if (pw.length >= 16) score++;
    if (pw.length >= 24) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[a-z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    const bar = document.getElementById('strengthBar');
    const label = document.getElementById('strengthLabel');
    const pct = Math.min(100, Math.round(score / 7 * 100));
    bar.style.width = pct + '%';
    if (score <= 2) { bar.style.background = '#ef4444'; label.textContent = 'Weak'; label.style.color = '#ef4444'; }
    else if (score <= 4) { bar.style.background = '#f59e0b'; label.textContent = 'Fair'; label.style.color = '#f59e0b'; }
    else if (score <= 5) { bar.style.background = '#3b82f6'; label.textContent = 'Good'; label.style.color = '#3b82f6'; }
    else { bar.style.background = '#10b981'; label.textContent = 'Strong'; label.style.color = '#10b981'; }
  }

  function toggleOption(key) {
    const enabledCount = Object.values(opts).filter(Boolean).length;
    if (opts[key] && enabledCount <= 1) return; // must keep at least one
    opts[key] = !opts[key];
    const el = document.getElementById('toggle' + key.charAt(0).toUpperCase() + key.slice(1));
    el.classList.toggle('active', opts[key]);
    generate();
  }

  function onLengthChange(val) {
    pwLength = parseInt(val);
    document.getElementById('lengthVal').textContent = val;
    generate();
  }

  async function copyPassword() {
    const pw = document.getElementById('passwordText').textContent;
    if (!pw || pw.includes('Select')) return;
    try {
      await navigator.clipboard.writeText(pw);
      const btn = document.getElementById('copyBtn');
      btn.textContent = 'Copied!';
      btn.classList.add('copied');
      setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 2000);
    } catch(e) {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = pw;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  }

  generate();
</script>
</body>
</html>`;
}
