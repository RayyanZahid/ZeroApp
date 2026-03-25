export function gradientMakerSkeleton(params: { colors?: string[]; direction?: string }): string {
  const { colors = ['#6366f1', '#ec4899'], direction = '90deg' } = params;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Gradient Maker</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;padding:48px 24px 24px;display:flex;flex-direction:column;align-items:center;gap:16px}
h1{font-size:1.6rem;font-weight:700;letter-spacing:-.03em}
.preview{width:100%;max-width:600px;height:200px;border-radius:16px;border:1px solid rgba(255,255,255,.08);box-shadow:0 16px 48px rgba(0,0,0,.5);transition:background .3s}
.card{background:#111;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:20px;width:100%;max-width:600px;display:flex;flex-direction:column;gap:16px}
label{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:rgba(250,250,250,.35);font-weight:600}
.colors{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.color-stop{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:6px 10px}
.color-stop input[type=color]{width:36px;height:28px;border:none;border-radius:6px;cursor:pointer;background:none;padding:0}
.color-stop input[type=text]{width:80px;background:transparent;border:none;color:#fafafa;font-family:'Menlo',monospace;font-size:12px;outline:none}
.color-stop .remove{background:none;border:none;color:rgba(239,68,68,.6);cursor:pointer;font-size:16px;padding:0 4px;transition:color .15s}
.color-stop .remove:hover{color:#ef4444}
.btn{background:#1a1a1a;border:1px solid #2a2a2a;color:#aaa;padding:7px 16px;border-radius:8px;cursor:pointer;font-size:12px;font-family:inherit;font-weight:600;transition:all .15s}
.btn:hover{border-color:#6366f1;color:#6366f1}
.btn.sm{padding:6px 12px;font-size:11px}
.directions{display:flex;gap:6px;flex-wrap:wrap}
.dir-btn{padding:6px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:transparent;color:rgba(250,250,250,.4);cursor:pointer;font-size:11px;font-weight:600;font-family:inherit;transition:all .15s}
.dir-btn.active{background:rgba(99,102,241,.15);border-color:rgba(99,102,241,.4);color:#a5b4fc}
.dir-btn:hover{border-color:rgba(99,102,241,.3)}
.type-row{display:flex;gap:6px}
.type-btn{padding:6px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:transparent;color:rgba(250,250,250,.4);cursor:pointer;font-size:11px;font-weight:600;font-family:inherit;transition:all .15s}
.type-btn.active{background:rgba(99,102,241,.15);border-color:rgba(99,102,241,.4);color:#a5b4fc}
.css-box{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:12px 14px;font-family:'Menlo',monospace;font-size:12px;color:#a5b4fc;word-break:break-all;cursor:pointer;transition:border-color .2s;line-height:1.5}
.css-box:hover{border-color:rgba(99,102,241,.4)}
.row{display:flex;gap:8px;align-items:center}
</style></head><body>
<button onclick="window.parent.postMessage('dissolve','*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<h1>Gradient Maker</h1>
<div class="preview" id="preview"></div>
<div class="card">
  <label>Type</label>
  <div class="type-row">
    <button class="type-btn active" data-type="linear" onclick="setType('linear')">Linear</button>
    <button class="type-btn" data-type="radial" onclick="setType('radial')">Radial</button>
    <button class="type-btn" data-type="conic" onclick="setType('conic')">Conic</button>
  </div>
  <label>Direction</label>
  <div class="directions" id="directions">
    <button class="dir-btn" data-dir="0deg" onclick="setDir('0deg')">Top</button>
    <button class="dir-btn active" data-dir="90deg" onclick="setDir('90deg')">Right</button>
    <button class="dir-btn" data-dir="180deg" onclick="setDir('180deg')">Bottom</button>
    <button class="dir-btn" data-dir="270deg" onclick="setDir('270deg')">Left</button>
    <button class="dir-btn" data-dir="45deg" onclick="setDir('45deg')">45</button>
    <button class="dir-btn" data-dir="135deg" onclick="setDir('135deg')">135</button>
  </div>
  <label>Color Stops</label>
  <div class="colors" id="colorStops"></div>
  <div class="row">
    <button class="btn sm" onclick="addColor()">+ Add Color</button>
    <button class="btn sm" onclick="randomize()">Random</button>
  </div>
  <label>CSS</label>
  <div class="css-box" id="cssBox" onclick="copyCSS()"></div>
  <div class="row"><button class="btn" onclick="copyCSS()">Copy CSS</button><span style="font-size:11px;color:rgba(250,250,250,.25)" id="copyHint"></span></div>
</div>
<script>
const preview=document.getElementById('preview');
const stopsEl=document.getElementById('colorStops');
const cssBox=document.getElementById('cssBox');
let stops=${JSON.stringify(colors)};
let dir='${direction}';
let type='linear';

function setDir(d){dir=d;document.querySelectorAll('.dir-btn').forEach(b=>b.classList.toggle('active',b.dataset.dir===d));update()}
function setType(t){type=t;document.querySelectorAll('.type-btn').forEach(b=>b.classList.toggle('active',b.dataset.type===t));update()}

function renderStops(){
  stopsEl.innerHTML='';
  stops.forEach((c,i)=>{
    const el=document.createElement('div');el.className='color-stop';
    el.innerHTML='<input type="color" value="'+c+'" oninput="updateStop('+i+',this.value)"><input type="text" value="'+c+'" oninput="updateStop('+i+',this.value)">'+(stops.length>2?'<button class="remove" onclick="removeStop('+i+')">x</button>':'');
    stopsEl.appendChild(el);
  });
}

function updateStop(i,v){stops[i]=v;renderStops();update()}
function removeStop(i){if(stops.length>2){stops.splice(i,1);renderStops();update()}}
function addColor(){stops.push('#'+Math.floor(Math.random()*16777215).toString(16).padStart(6,'0'));renderStops();update()}
function randomize(){stops=stops.map(()=>'#'+Math.floor(Math.random()*16777215).toString(16).padStart(6,'0'));renderStops();update()}
window.updateStop=updateStop;window.removeStop=removeStop;

function getCSS(){
  const colorStr=stops.join(', ');
  if(type==='radial')return 'radial-gradient(circle, '+colorStr+')';
  if(type==='conic')return 'conic-gradient(from '+dir+', '+colorStr+')';
  return 'linear-gradient('+dir+', '+colorStr+')';
}

function update(){
  const css=getCSS();
  preview.style.background=css;
  cssBox.textContent='background: '+css+';';
  window.parent.postMessage({type:'context',data:{text:css}},'*');
}

function copyCSS(){
  const css='background: '+getCSS()+';';
  navigator.clipboard.writeText(css).then(()=>{document.getElementById('copyHint').textContent='Copied!';setTimeout(()=>document.getElementById('copyHint').textContent='',1200)});
}

renderStops();update();
</script></body></html>`;
}
