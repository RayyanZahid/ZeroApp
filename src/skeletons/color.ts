export function colorSkeleton(params: { mode?: 'picker' | 'palette'; baseColor?: string }): string {
  const { mode = 'picker', baseColor = '#6366f1' } = params;

  // Normalize baseColor to a safe hex value
  const safeBase = baseColor.startsWith('#') ? baseColor : '#6366f1';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Color ${mode === 'palette' ? 'Palette' : 'Picker'}</title>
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
  .mode-tabs {
    display: flex;
    gap: 6px;
    background: rgba(255,255,255,0.05);
    border: 1px solid rgba(255,255,255,0.08);
    padding: 4px;
    border-radius: 12px;
  }
  .mode-tab {
    padding: 8px 20px;
    border-radius: 8px;
    border: none;
    background: transparent;
    color: rgba(250,250,250,0.45);
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    font-family: inherit;
    transition: background 0.2s, color 0.2s;
  }
  .mode-tab.active { background: #6366f1; color: #fff; }
  .card {
    background: #111;
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 20px;
    padding: 28px;
    width: 420px;
    box-shadow: 0 24px 64px rgba(0,0,0,0.5);
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  /* ---- PICKER ---- */
  .preview-swatch {
    width: 100%;
    height: 120px;
    border-radius: 14px;
    transition: background 0.1s;
    border: 1px solid rgba(255,255,255,0.06);
    cursor: pointer;
    position: relative;
  }
  .preview-swatch::after {
    content: 'Click to open color picker';
    position: absolute;
    bottom: 8px;
    right: 12px;
    font-size: 11px;
    color: rgba(0,0,0,0.4);
    background: rgba(255,255,255,0.25);
    padding: 2px 8px;
    border-radius: 6px;
    backdrop-filter: blur(4px);
  }
  input[type=color] {
    position: absolute;
    opacity: 0;
    width: 0; height: 0;
  }
  .slider-group {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .slider-row {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .slider-row label {
    font-size: 12px;
    font-weight: 600;
    color: rgba(250,250,250,0.35);
    width: 16px;
    text-align: center;
    text-transform: uppercase;
  }
  .slider-row input[type=range] {
    flex: 1;
    height: 6px;
    border-radius: 3px;
    outline: none;
    cursor: pointer;
    -webkit-appearance: none;
    appearance: none;
  }
  .slider-row input[type=range]::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 18px; height: 18px;
    background: #fff;
    border-radius: 50%;
    box-shadow: 0 2px 6px rgba(0,0,0,0.4);
    cursor: pointer;
  }
  .slider-row .val {
    font-size: 12px;
    color: rgba(250,250,250,0.5);
    width: 36px;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .color-codes {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 8px;
  }
  .code-box {
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 10px;
    padding: 10px 10px;
    display: flex;
    flex-direction: column;
    gap: 3px;
    cursor: pointer;
    transition: border-color 0.2s, background 0.2s;
  }
  .code-box:hover { border-color: rgba(99,102,241,0.4); background: rgba(99,102,241,0.07); }
  .code-label { font-size: 10px; color: rgba(250,250,250,0.3); text-transform: uppercase; letter-spacing: 0.08em; }
  .code-value { font-size: 12px; font-weight: 600; color: #fafafa; font-family: 'Courier New', monospace; word-break: break-all; }
  .copy-hint { font-size: 10px; color: rgba(99,102,241,0.6); }
  .code-box.flash { border-color: #10b981 !important; background: rgba(16,185,129,0.1) !important; }

  /* ---- PALETTE ---- */
  .palette-input-row {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .palette-input-row input[type=text] {
    flex: 1;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.12);
    color: #fafafa;
    padding: 10px 14px;
    border-radius: 10px;
    font-size: 14px;
    font-family: 'Courier New', monospace;
    outline: none;
    transition: border-color 0.2s;
  }
  .palette-input-row input[type=text]:focus { border-color: #6366f1; }
  .palette-input-row button {
    background: #6366f1;
    border: none;
    color: #fff;
    padding: 10px 18px;
    border-radius: 10px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    font-family: inherit;
    transition: background 0.2s;
  }
  .palette-input-row button:hover { background: #5254cc; }
  .scheme-tabs {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
  }
  .scheme-tab {
    padding: 5px 12px;
    border-radius: 7px;
    border: 1px solid rgba(255,255,255,0.1);
    background: transparent;
    color: rgba(250,250,250,0.4);
    cursor: pointer;
    font-size: 11px;
    font-weight: 600;
    font-family: inherit;
    transition: all 0.15s;
  }
  .scheme-tab.active { background: rgba(99,102,241,0.18); border-color: rgba(99,102,241,0.4); color: #a5b4fc; }
  .swatches {
    display: flex;
    gap: 10px;
    height: 160px;
  }
  .swatch {
    flex: 1;
    border-radius: 14px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding: 8px;
    cursor: pointer;
    transition: transform 0.15s, box-shadow 0.15s;
    position: relative;
    border: 1px solid rgba(255,255,255,0.06);
    overflow: hidden;
  }
  .swatch:hover { transform: translateY(-4px) scale(1.04); box-shadow: 0 12px 32px rgba(0,0,0,0.4); }
  .swatch:active { transform: translateY(-2px) scale(1.02); }
  .swatch-hex {
    font-size: 11px;
    font-weight: 700;
    font-family: 'Courier New', monospace;
    padding: 4px 6px;
    background: rgba(0,0,0,0.35);
    border-radius: 6px;
    color: #fff;
    text-align: center;
    backdrop-filter: blur(4px);
  }
  .swatch-copied {
    position: absolute;
    inset: 0;
    background: rgba(0,0,0,0.55);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 700;
    color: #fff;
    opacity: 0;
    transition: opacity 0.2s;
    border-radius: 14px;
  }
  .swatch.flash .swatch-copied { opacity: 1; }

  .hidden { display: none !important; }
</style>
</head>
<body>
<button class="done-btn" onclick="window.parent.postMessage('dissolve','*')">✕ Done</button>
<div class="mode-tabs">
  <button class="mode-tab ${mode === 'picker' ? 'active' : ''}" id="tabPicker" onclick="setMode('picker')">Picker</button>
  <button class="mode-tab ${mode === 'palette' ? 'active' : ''}" id="tabPalette" onclick="setMode('palette')">Palette</button>
</div>

<!-- PICKER -->
<div class="card" id="pickerCard" style="${mode === 'picker' ? '' : 'display:none;'}">
  <div style="position:relative;">
    <div class="preview-swatch" id="previewSwatch" onclick="document.getElementById('nativeColorPicker').click()"></div>
    <input type="color" id="nativeColorPicker" oninput="onNativeColor(this.value)" />
  </div>
  <div class="slider-group">
    <div class="slider-row">
      <label>H</label>
      <input type="range" id="hSlider" min="0" max="359" step="1" oninput="onHSLChange()" />
      <span class="val" id="hVal">0</span>
    </div>
    <div class="slider-row">
      <label>S</label>
      <input type="range" id="sSlider" min="0" max="100" step="1" oninput="onHSLChange()" />
      <span class="val" id="sVal">0%</span>
    </div>
    <div class="slider-row">
      <label>L</label>
      <input type="range" id="lSlider" min="0" max="100" step="1" oninput="onHSLChange()" />
      <span class="val" id="lVal">0%</span>
    </div>
  </div>
  <div class="color-codes">
    <div class="code-box" id="hexBox" onclick="copyCode('hex')">
      <span class="code-label">HEX</span>
      <span class="code-value" id="hexVal">#000000</span>
      <span class="copy-hint">Click to copy</span>
    </div>
    <div class="code-box" id="rgbBox" onclick="copyCode('rgb')">
      <span class="code-label">RGB</span>
      <span class="code-value" id="rgbVal">rgb(0,0,0)</span>
      <span class="copy-hint">Click to copy</span>
    </div>
    <div class="code-box" id="hslBox" onclick="copyCode('hsl')">
      <span class="code-label">HSL</span>
      <span class="code-value" id="hslVal">hsl(0,0%,0%)</span>
      <span class="copy-hint">Click to copy</span>
    </div>
  </div>
</div>

<!-- PALETTE -->
<div class="card" id="paletteCard" style="${mode === 'palette' ? '' : 'display:none;'}">
  <div class="palette-input-row">
    <input type="text" id="paletteBaseInput" placeholder="#6366f1" value="${safeBase}" maxlength="7" oninput="onPaletteInput(this.value)" />
    <button onclick="generatePalette()">Generate</button>
  </div>
  <div class="scheme-tabs">
    <button class="scheme-tab active" data-scheme="analogous" onclick="setScheme('analogous')">Analogous</button>
    <button class="scheme-tab" data-scheme="complementary" onclick="setScheme('complementary')">Complementary</button>
    <button class="scheme-tab" data-scheme="triadic" onclick="setScheme('triadic')">Triadic</button>
    <button class="scheme-tab" data-scheme="split" onclick="setScheme('split')">Split</button>
    <button class="scheme-tab" data-scheme="tetradic" onclick="setScheme('tetradic')">Tetradic</button>
  </div>
  <div class="swatches" id="swatches"></div>
</div>

<script>
  // ---- SHARED UTILS ----
  function hexToRgb(hex) {
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    return {r,g,b};
  }
  function rgbToHex(r,g,b) {
    return '#' + [r,g,b].map(v => Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
  }
  function rgbToHsl(r,g,b) {
    r/=255; g/=255; b/=255;
    const max=Math.max(r,g,b), min=Math.min(r,g,b);
    let h,s,l=(max+min)/2;
    if(max===min){h=s=0;}
    else{const d=max-min;s=l>0.5?d/(2-max-min):d/(max+min);
    switch(max){case r:h=(g-b)/d+(g<b?6:0);break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h/=6;}
    return {h:Math.round(h*360),s:Math.round(s*100),l:Math.round(l*100)};
  }
  function hslToRgb(h,s,l) {
    s/=100;l/=100;
    const k=n=>(n+h/30)%12;
    const a=s*Math.min(l,1-l);
    const f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));
    return {r:Math.round(f(0)*255),g:Math.round(f(8)*255),b:Math.round(f(4)*255)};
  }
  function hslToHex(h,s,l){const {r,g,b}=hslToRgb(h,s,l);return rgbToHex(r,g,b);}
  function copyText(text) {
    try { navigator.clipboard.writeText(text); } catch(e) {
      const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
      document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);
    }
  }

  // ---- MODE SWITCH ----
  let currentMode = '${mode}';
  function setMode(m) {
    currentMode = m;
    document.getElementById('tabPicker').classList.toggle('active', m==='picker');
    document.getElementById('tabPalette').classList.toggle('active', m==='palette');
    document.getElementById('pickerCard').style.display = m==='picker' ? '' : 'none';
    document.getElementById('paletteCard').style.display = m==='palette' ? '' : 'none';
    if (m==='palette') generatePalette();
  }

  // ---- PICKER ----
  let pickerHex = '${safeBase}';

  function updatePickerFromHex(hex) {
    pickerHex = hex;
    const {r,g,b} = hexToRgb(hex);
    const {h,s,l} = rgbToHsl(r,g,b);
    document.getElementById('hSlider').value = h;
    document.getElementById('sSlider').value = s;
    document.getElementById('lSlider').value = l;
    document.getElementById('hVal').textContent = h;
    document.getElementById('sVal').textContent = s + '%';
    document.getElementById('lVal').textContent = l + '%';
    document.getElementById('previewSwatch').style.background = hex;
    document.getElementById('nativeColorPicker').value = hex;
    document.getElementById('hexVal').textContent = hex.toUpperCase();
    document.getElementById('rgbVal').textContent = 'rgb(' + r + ', ' + g + ', ' + b + ')';
    document.getElementById('hslVal').textContent = 'hsl(' + h + ', ' + s + '%, ' + l + '%)';
    // Slider gradient backgrounds
    document.getElementById('hSlider').style.background = 'linear-gradient(to right,' +
      Array.from({length:13},(_,i)=>hslToHex(i*30,s,l)).join(',') + ')';
    const {r:r0,g:g0,b:b0}=hslToRgb(h,0,l),{r:r1,g:g1,b:b1}=hslToRgb(h,100,l);
    document.getElementById('sSlider').style.background = 'linear-gradient(to right,rgb('+r0+','+g0+','+b0+'),rgb('+r1+','+g1+','+b1+'))';
    const {r:rl,g:gl,b:bl}=hslToRgb(h,s,0),{r:rh,g:gh,b:bh}=hslToRgb(h,s,100);
    document.getElementById('lSlider').style.background = 'linear-gradient(to right,rgb('+rl+','+gl+','+bl+'),rgb('+rh+','+gh+','+bh+'))';
  }

  function onHSLChange() {
    const h = parseInt(document.getElementById('hSlider').value);
    const s = parseInt(document.getElementById('sSlider').value);
    const l = parseInt(document.getElementById('lSlider').value);
    document.getElementById('hVal').textContent = h;
    document.getElementById('sVal').textContent = s + '%';
    document.getElementById('lVal').textContent = l + '%';
    const hex = hslToHex(h,s,l);
    updatePickerFromHex(hex);
  }

  function onNativeColor(hex) { updatePickerFromHex(hex); }

  function copyCode(type) {
    let text = '';
    const boxId = type + 'Box';
    if (type==='hex') text = document.getElementById('hexVal').textContent;
    else if (type==='rgb') text = document.getElementById('rgbVal').textContent;
    else text = document.getElementById('hslVal').textContent;
    copyText(text);
    const box = document.getElementById(boxId);
    box.classList.add('flash');
    setTimeout(() => box.classList.remove('flash'), 800);
  }

  // ---- PALETTE ----
  let palBase = '${safeBase}';
  let palScheme = 'analogous';

  const SCHEMES = {
    analogous: h => [h, (h+30)%360, (h+60)%360, (h+330)%360, (h+300)%360],
    complementary: h => [h, (h+180)%360, (h+30)%360, (h+210)%360, (h+15)%360],
    triadic: h => [h, (h+120)%360, (h+240)%360, (h+60)%360, (h+180)%360],
    split: h => [h, (h+150)%360, (h+210)%360, (h+330)%360, (h+30)%360],
    tetradic: h => [h, (h+90)%360, (h+180)%360, (h+270)%360, (h+45)%360],
  };

  function setScheme(s) {
    palScheme = s;
    document.querySelectorAll('.scheme-tab').forEach(t => t.classList.toggle('active', t.dataset.scheme===s));
    generatePalette();
  }

  function onPaletteInput(val) {
    if (/^#[0-9a-fA-F]{6}$/.test(val)) { palBase = val; generatePalette(); }
  }

  function generatePalette() {
    const inputVal = document.getElementById('paletteBaseInput').value;
    if (/^#[0-9a-fA-F]{6}$/.test(inputVal)) palBase = inputVal;
    const {r,g,b} = hexToRgb(palBase);
    const {h,s,l} = rgbToHsl(r,g,b);
    const hues = SCHEMES[palScheme](h);
    const colors = hues.map((hue,i) => {
      const sat = Math.max(30, Math.min(85, s + (i%2===0?0:5)));
      const lig = Math.max(35, Math.min(70, l + (i%3===0?0:i%3===1?8:-8)));
      return hslToHex(hue, sat, lig);
    });
    const swatches = document.getElementById('swatches');
    swatches.innerHTML = '';
    colors.forEach(hex => {
      const sw = document.createElement('div');
      sw.className = 'swatch';
      sw.style.background = hex;
      sw.innerHTML = '<div class="swatch-copied">Copied!</div><div class="swatch-hex">' + hex.toUpperCase() + '</div>';
      sw.onclick = () => {
        copyText(hex.toUpperCase());
        sw.classList.add('flash');
        setTimeout(() => sw.classList.remove('flash'), 700);
      };
      swatches.appendChild(sw);
    });
  }

  // Init
  updatePickerFromHex(pickerHex);
  generatePalette();
</script>
</body>
</html>`;
}
