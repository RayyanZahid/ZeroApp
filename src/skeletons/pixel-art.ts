export function pixelArt(params?: { gridSize?: number }): string {
  const gridSize = params?.gridSize ?? 16;
  return /*html*/`<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
    display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh}
  #grid{display:grid;grid-template-columns:repeat(${gridSize},1fr);gap:1px;
    background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:4px;
    width:min(80vw,80vh);height:min(80vw,80vh)}
  .px{background:#0a0a0a;cursor:pointer;transition:background .05s;aspect-ratio:1}
  .px:hover{outline:1px solid #6366f1}
  .toolbar{position:fixed;bottom:20px;display:flex;gap:8px;align-items:center;
    background:rgba(255,255,255,.06);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.1);
    border-radius:14px;padding:8px 14px}
  .swatch{width:24px;height:24px;border-radius:6px;cursor:pointer;border:2px solid transparent;transition:all .15s}
  .swatch.active{border-color:#fff;transform:scale(1.15)}
  .tool-btn{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);color:#fafafa;
    padding:6px 12px;border-radius:8px;font-size:12px;cursor:pointer;transition:all .15s}
  .tool-btn:hover,.tool-btn.active{background:#6366f1;border-color:#6366f1}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div id="grid"></div>
<div class="toolbar">
  <input type="color" id="col" value="#6366f1" style="width:28px;height:28px;border:none;border-radius:6px;cursor:pointer;background:transparent">
  ${['#fafafa','#6366f1','#ef4444','#22c55e','#f59e0b','#3b82f6','#ec4899','#0a0a0a'].map(c=>
    `<div class="swatch${c==='#6366f1'?' active':''}" style="background:${c}" data-c="${c}"></div>`).join('')}
  <button class="tool-btn active" onclick="setMode('draw',this)">Draw</button>
  <button class="tool-btn" onclick="setMode('fill',this)">Fill</button>
  <button class="tool-btn" onclick="clearGrid()">Clear</button>
  <button class="tool-btn" onclick="exportPNG()">Export</button>
</div>
<script>
const N=${gridSize},grid=document.getElementById('grid');
let pixels=Array(N*N).fill('#0a0a0a'),color='#6366f1',mode='draw',mouseDown=false;

// Build grid
for(let i=0;i<N*N;i++){
  const d=document.createElement('div');d.className='px';d.dataset.i=i;
  d.addEventListener('pointerdown',e=>{mouseDown=true;paint(i)});
  d.addEventListener('pointerenter',()=>{if(mouseDown)paint(i)});
  grid.appendChild(d);
}
document.addEventListener('pointerup',()=>{mouseDown=false});

function paint(i){
  if(mode==='fill'){floodFill(i,pixels[i],color);renderAll();sendState();return}
  pixels[i]=color;grid.children[i].style.background=color;sendState();
}

function floodFill(i,target,rep){
  if(target===rep)return;
  const stack=[i];
  while(stack.length){
    const c=stack.pop();if(c<0||c>=N*N||pixels[c]!==target)continue;
    pixels[c]=rep;
    const x=c%N,y=Math.floor(c/N);
    if(x>0)stack.push(c-1);if(x<N-1)stack.push(c+1);
    if(y>0)stack.push(c-N);if(y<N-1)stack.push(c+N);
  }
}

function renderAll(){const els=grid.children;for(let i=0;i<N*N;i++)els[i].style.background=pixels[i]}

document.querySelectorAll('.swatch').forEach(s=>s.addEventListener('click',()=>{
  color=s.dataset.c;document.getElementById('col').value=color;
  document.querySelectorAll('.swatch').forEach(x=>x.classList.remove('active'));s.classList.add('active');
}));
document.getElementById('col').addEventListener('input',e=>{
  color=e.target.value;document.querySelectorAll('.swatch').forEach(x=>x.classList.remove('active'));
});

function setMode(m,btn){mode=m;document.querySelectorAll('.tool-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active')}
function clearGrid(){pixels.fill('#0a0a0a');renderAll();sendState()}

function exportPNG(){
  const cv=document.createElement('canvas');cv.width=cv.height=N;
  const cx=cv.getContext('2d');
  for(let i=0;i<N*N;i++){cx.fillStyle=pixels[i];cx.fillRect(i%N,Math.floor(i/N),1,1)}
  const a=document.createElement('a');a.download='pixel-art.png';a.href=cv.toDataURL();a.click();
}

function sendState(){
  const cv=document.createElement('canvas');cv.width=cv.height=N;
  const cx=cv.getContext('2d');
  for(let i=0;i<N*N;i++){cx.fillStyle=pixels[i];cx.fillRect(i%N,Math.floor(i/N),1,1)}
  window.parent.postMessage({type:'context',data:{imageData:cv.toDataURL()}},'*');
}
</script></body></html>`;
}
