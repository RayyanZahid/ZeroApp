export function boxShadowSkeleton(params: { x?: number; y?: number; blur?: number; spread?: number; color?: string }): string {
  const { x = 4, y = 4, blur = 16, spread = 0, color = 'rgba(99,102,241,0.5)' } = params;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Box Shadow</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;padding:48px 24px 24px;display:flex;flex-direction:column;align-items:center;gap:20px}
h1{font-size:1.6rem;font-weight:700;letter-spacing:-.03em}
.preview-area{width:100%;max-width:500px;height:240px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.06);border-radius:16px}
.preview-box{width:140px;height:140px;background:#1a1a2e;border-radius:16px;transition:box-shadow .2s}
.card{background:#111;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:22px;width:100%;max-width:500px;display:flex;flex-direction:column;gap:16px;box-shadow:0 16px 48px rgba(0,0,0,.5)}
label{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:rgba(250,250,250,.35);font-weight:600}
.slider-row{display:flex;align-items:center;gap:10px}
.slider-row .lbl{width:60px;font-size:12px;color:rgba(250,250,250,.45);font-weight:600}
.slider-row input[type=range]{flex:1;-webkit-appearance:none;appearance:none;height:6px;border-radius:3px;background:rgba(255,255,255,.1);outline:none;cursor:pointer}
.slider-row input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;background:#6366f1;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,.4);cursor:pointer}
.slider-row .val{width:50px;text-align:right;font-size:12px;color:rgba(250,250,250,.4);font-variant-numeric:tabular-nums;font-family:'Menlo',monospace}
.color-row{display:flex;align-items:center;gap:10px}
.color-row input[type=color]{width:40px;height:32px;border:none;border-radius:8px;cursor:pointer;background:none;padding:0}
.color-row input[type=text]{flex:1;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);color:#fafafa;padding:8px 12px;border-radius:8px;font-family:'Menlo',monospace;font-size:12px;outline:none}
.color-row input[type=text]:focus{border-color:#6366f1}
.opacity-row{display:flex;align-items:center;gap:10px}
.toggles{display:flex;gap:8px}
.toggle{padding:6px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:transparent;color:rgba(250,250,250,.4);cursor:pointer;font-size:11px;font-weight:600;font-family:inherit;transition:all .15s}
.toggle.active{background:rgba(99,102,241,.15);border-color:rgba(99,102,241,.4);color:#a5b4fc}
.css-box{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:12px 14px;font-family:'Menlo',monospace;font-size:12px;color:#a5b4fc;word-break:break-all;cursor:pointer;transition:border-color .2s;line-height:1.5}
.css-box:hover{border-color:rgba(99,102,241,.4)}
.row{display:flex;gap:8px;align-items:center}
.btn{background:#1a1a1a;border:1px solid #2a2a2a;color:#aaa;padding:7px 16px;border-radius:8px;cursor:pointer;font-size:12px;font-family:inherit;font-weight:600;transition:all .15s}
.btn:hover{border-color:#6366f1;color:#6366f1}
</style></head><body>
<button onclick="window.parent.postMessage('dissolve','*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<h1>Box Shadow</h1>
<div class="preview-area"><div class="preview-box" id="previewBox"></div></div>
<div class="card">
  <div class="slider-row"><span class="lbl">X Offset</span><input type="range" id="xSlider" min="-50" max="50" value="${x}" oninput="update()"><span class="val" id="xVal">${x}px</span></div>
  <div class="slider-row"><span class="lbl">Y Offset</span><input type="range" id="ySlider" min="-50" max="50" value="${y}" oninput="update()"><span class="val" id="yVal">${y}px</span></div>
  <div class="slider-row"><span class="lbl">Blur</span><input type="range" id="blurSlider" min="0" max="100" value="${blur}" oninput="update()"><span class="val" id="blurVal">${blur}px</span></div>
  <div class="slider-row"><span class="lbl">Spread</span><input type="range" id="spreadSlider" min="-30" max="50" value="${spread}" oninput="update()"><span class="val" id="spreadVal">${spread}px</span></div>
  <div class="color-row">
    <span class="lbl" style="width:60px;font-size:12px;color:rgba(250,250,250,.45);font-weight:600">Color</span>
    <input type="color" id="colorPicker" value="#6366f1" oninput="update()">
    <input type="text" id="colorText" value="#6366f1" oninput="update()">
  </div>
  <div class="slider-row"><span class="lbl">Opacity</span><input type="range" id="opacitySlider" min="0" max="100" value="50" oninput="update()"><span class="val" id="opacityVal">50%</span></div>
  <div class="toggles">
    <button class="toggle" id="insetToggle" onclick="this.classList.toggle('active');update()">Inset</button>
    <button class="toggle" id="multiToggle" onclick="this.classList.toggle('active');update()">+ Second Shadow</button>
  </div>
  <label>CSS</label>
  <div class="css-box" id="cssBox" onclick="copyCSS()"></div>
  <div class="row"><button class="btn" onclick="copyCSS()">Copy CSS</button><button class="btn" onclick="randomize()">Random</button><span style="font-size:11px;color:rgba(250,250,250,.25)" id="copyHint"></span></div>
</div>
<script>
const box=document.getElementById('previewBox');
const cssBox=document.getElementById('cssBox');

function getShadow(){
  const x=document.getElementById('xSlider').value;
  const y=document.getElementById('ySlider').value;
  const bl=document.getElementById('blurSlider').value;
  const sp=document.getElementById('spreadSlider').value;
  const hex=document.getElementById('colorText').value||document.getElementById('colorPicker').value;
  const op=document.getElementById('opacitySlider').value/100;
  const inset=document.getElementById('insetToggle').classList.contains('active');
  // Parse hex to rgba
  let r=99,g=102,b=241;
  const m=hex.match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if(m){r=parseInt(m[1],16);g=parseInt(m[2],16);b=parseInt(m[3],16)}
  const color='rgba('+r+','+g+','+b+','+op.toFixed(2)+')';
  let shadow=(inset?'inset ':'')+x+'px '+y+'px '+bl+'px '+sp+'px '+color;
  if(document.getElementById('multiToggle').classList.contains('active')){
    shadow+=', '+(inset?'':'inset ')+Math.round(-x/2)+'px '+Math.round(-y/2)+'px '+Math.round(bl/2)+'px 0px rgba('+r+','+g+','+b+','+(op*0.3).toFixed(2)+')';
  }
  return shadow;
}

function update(){
  document.getElementById('xVal').textContent=document.getElementById('xSlider').value+'px';
  document.getElementById('yVal').textContent=document.getElementById('ySlider').value+'px';
  document.getElementById('blurVal').textContent=document.getElementById('blurSlider').value+'px';
  document.getElementById('spreadVal').textContent=document.getElementById('spreadSlider').value+'px';
  document.getElementById('opacityVal').textContent=document.getElementById('opacitySlider').value+'%';
  // Sync color inputs
  const ct=document.getElementById('colorText');
  const cp=document.getElementById('colorPicker');
  if(document.activeElement===ct&&/^#[0-9a-f]{6}$/i.test(ct.value))cp.value=ct.value;
  else if(document.activeElement===cp)ct.value=cp.value;
  const shadow=getShadow();
  box.style.boxShadow=shadow;
  cssBox.textContent='box-shadow: '+shadow+';';
  window.parent.postMessage({type:'context',data:{text:'box-shadow: '+shadow}},'*');
}

function copyCSS(){
  const css='box-shadow: '+getShadow()+';';
  navigator.clipboard.writeText(css).then(()=>{document.getElementById('copyHint').textContent='Copied!';setTimeout(()=>document.getElementById('copyHint').textContent='',1200)});
}

function randomize(){
  document.getElementById('xSlider').value=Math.floor(Math.random()*40)-20;
  document.getElementById('ySlider').value=Math.floor(Math.random()*40)-20;
  document.getElementById('blurSlider').value=Math.floor(Math.random()*60)+5;
  document.getElementById('spreadSlider').value=Math.floor(Math.random()*20)-5;
  const rc='#'+Math.floor(Math.random()*16777215).toString(16).padStart(6,'0');
  document.getElementById('colorPicker').value=rc;
  document.getElementById('colorText').value=rc;
  document.getElementById('opacitySlider').value=30+Math.floor(Math.random()*50);
  update();
}

update();
</script></body></html>`;
}
