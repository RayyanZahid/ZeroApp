export function whiteboard(): string {
  return /*html*/`<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#0a0a0a;overflow:hidden;font-family:system-ui,-apple-system,sans-serif}
  canvas{display:block;cursor:crosshair}
  .toolbar{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);display:flex;gap:8px;
    background:rgba(255,255,255,.06);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.1);
    border-radius:14px;padding:8px 14px;align-items:center;z-index:100}
  .toolbar label{color:rgba(255,255,255,.5);font-size:11px}
  .toolbar input[type=color]{width:28px;height:28px;border:none;border-radius:6px;cursor:pointer;
    background:transparent;padding:0}
  .toolbar input[type=range]{width:80px;accent-color:#6366f1}
  .tool-btn{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);color:#fafafa;
    padding:6px 12px;border-radius:8px;font-size:12px;cursor:pointer;transition:all .15s}
  .tool-btn:hover,.tool-btn.active{background:#6366f1;border-color:#6366f1}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<canvas id="c"></canvas>
<div class="toolbar">
  <input type="color" id="col" value="#fafafa">
  <label>Size</label><input type="range" id="sz" min="1" max="40" value="3">
  <button class="tool-btn active" onclick="setTool('pen',this)">Pen</button>
  <button class="tool-btn" onclick="setTool('eraser',this)">Eraser</button>
  <button class="tool-btn" onclick="clearCanvas()">Clear</button>
</div>
<script>
const canvas=document.getElementById('c'), ctx=canvas.getContext('2d');
let W,H,drawing=false,panning=false,tool='pen';
let panX=0,panY=0,lastPan={x:0,y:0},paths=[],currentPath=null;

function resize(){W=canvas.width=innerWidth;H=canvas.height=innerHeight;redraw()}
window.addEventListener('resize',resize);resize();

function redraw(){
  ctx.clearRect(0,0,W,H);
  ctx.save();ctx.translate(panX,panY);
  paths.forEach(p=>{
    ctx.beginPath();ctx.strokeStyle=p.color;ctx.lineWidth=p.size;
    ctx.lineCap='round';ctx.lineJoin='round';
    if(p.pts.length===1){ctx.arc(p.pts[0].x,p.pts[0].y,p.size/2,0,Math.PI*2);ctx.fillStyle=p.color;ctx.fill()}
    else{p.pts.forEach((pt,i)=>{i===0?ctx.moveTo(pt.x,pt.y):ctx.lineTo(pt.x,pt.y)});ctx.stroke()}
  });
  ctx.restore();
}

function worldPos(e){return{x:e.clientX-panX,y:e.clientY-panY}}

canvas.addEventListener('pointerdown',e=>{
  if(e.button===1){panning=true;lastPan={x:e.clientX,y:e.clientY};canvas.style.cursor='grab';return}
  drawing=true;
  const col=tool==='eraser'?'#0a0a0a':document.getElementById('col').value;
  const sz=+document.getElementById('sz').value*(tool==='eraser'?3:1);
  currentPath={color:col,size:sz,pts:[worldPos(e)]};
  paths.push(currentPath);redraw();
});

canvas.addEventListener('pointermove',e=>{
  if(panning){panX+=e.clientX-lastPan.x;panY+=e.clientY-lastPan.y;lastPan={x:e.clientX,y:e.clientY};redraw();return}
  if(!drawing||!currentPath)return;
  currentPath.pts.push(worldPos(e));redraw();
});

canvas.addEventListener('pointerup',e=>{
  if(e.button===1){panning=false;canvas.style.cursor='crosshair';return}
  if(drawing){drawing=false;sendState()}
});

// Two-finger pan via touch
let lastTouches=null;
canvas.addEventListener('touchstart',e=>{if(e.touches.length===2){e.preventDefault();lastTouches=[...e.touches]}},{passive:false});
canvas.addEventListener('touchmove',e=>{
  if(e.touches.length===2&&lastTouches){e.preventDefault();
    const dx=e.touches[0].clientX-lastTouches[0].clientX;
    const dy=e.touches[0].clientY-lastTouches[0].clientY;
    panX+=dx;panY+=dy;lastTouches=[...e.touches];redraw()}
},{passive:false});

function setTool(t,btn){tool=t;document.querySelectorAll('.tool-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active')}
function clearCanvas(){paths=[];redraw();sendState()}
function sendState(){
  const d=canvas.toDataURL();
  window.parent.postMessage({type:'context',data:{imageData:d}},'*');
}

// Load context
const ctx0=window.__ZERO_CONTEXT__;
if(ctx0&&ctx0.imageData){const img=new Image();img.onload=()=>{ctx.drawImage(img,0,0)};img.src=ctx0.imageData}
</script></body></html>`;
}
