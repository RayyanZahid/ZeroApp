export function palette(params?: { baseColor?: string; mode?: string }): string {
  const baseColor = params?.baseColor ?? '#6366f1';
  const mode = params?.mode ?? 'complementary';
  return /*html*/`<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
    display:flex;flex-direction:column;align-items:center;padding:60px 20px 100px}
  h2{font-size:14px;font-weight:500;color:rgba(255,255,255,.4);margin-bottom:24px;letter-spacing:.5px;text-transform:uppercase}
  .colors{display:flex;flex-wrap:wrap;gap:16px;justify-content:center;max-width:640px}
  .card{width:140px;border-radius:14px;overflow:hidden;background:rgba(255,255,255,.04);
    border:1px solid rgba(255,255,255,.08);cursor:pointer;transition:all .2s}
  .card:hover{transform:translateY(-4px);box-shadow:0 12px 32px rgba(0,0,0,.4)}
  .card .swatch{height:100px;transition:all .2s}
  .card .info{padding:10px 12px}
  .card .hex{font-size:13px;font-weight:600;font-family:'SF Mono',monospace}
  .card .label{font-size:10px;color:rgba(255,255,255,.35);margin-top:2px}
  .copied{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);
    background:#6366f1;color:#fff;padding:8px 20px;border-radius:8px;font-size:13px;
    opacity:0;transition:opacity .2s;pointer-events:none;z-index:9999}
  .copied.show{opacity:1}
  .controls{position:fixed;bottom:20px;display:flex;gap:8px;align-items:center;
    background:rgba(255,255,255,.06);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.1);
    border-radius:14px;padding:8px 14px}
  .controls input[type=color]{width:28px;height:28px;border:none;border-radius:6px;cursor:pointer;background:transparent}
  .mode-btn{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);color:#fafafa;
    padding:6px 12px;border-radius:8px;font-size:11px;cursor:pointer;transition:all .15s}
  .mode-btn:hover,.mode-btn.active{background:#6366f1;border-color:#6366f1}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<h2 id="title">Color Harmony</h2>
<div class="colors" id="colors"></div>
<div class="copied" id="toast">Copied!</div>
<div class="controls">
  <input type="color" id="base" value="${baseColor}">
  <button class="mode-btn" data-m="complementary">Complement</button>
  <button class="mode-btn" data-m="analogous">Analogous</button>
  <button class="mode-btn" data-m="triadic">Triadic</button>
  <button class="mode-btn" data-m="tetradic">Tetradic</button>
  <button class="mode-btn" data-m="split">Split</button>
  <button class="mode-btn" data-m="monochromatic">Mono</button>
</div>
<script>
let currentMode='${mode}',baseHex='${baseColor}';

function hexToHsl(hex){
  let r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;
  let h=0,s=0;
  if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);
    if(mx===r)h=((g-b)/d+(g<b?6:0))/6;
    else if(mx===g)h=((b-r)/d+2)/6;
    else h=((r-g)/d+4)/6;}
  return[h*360,s*100,l*100];
}
function hslToHex(h,s,l){
  h=((h%360)+360)%360;s/=100;l/=100;
  const a=s*Math.min(l,1-l);
  const f=n=>{const k=(n+h/30)%12;return l-a*Math.max(Math.min(k-3,9-k,1),-1)};
  const toH=x=>Math.round(x*255).toString(16).padStart(2,'0');
  return'#'+toH(f(0))+toH(f(8))+toH(f(4));
}

const modes={
  complementary:(h,s,l)=>[[h,s,l],[h+180,s,l]],
  analogous:(h,s,l)=>[[h-30,s,l],[h-15,s,l],[h,s,l],[h+15,s,l],[h+30,s,l]],
  triadic:(h,s,l)=>[[h,s,l],[h+120,s,l],[h+240,s,l]],
  tetradic:(h,s,l)=>[[h,s,l],[h+90,s,l],[h+180,s,l],[h+270,s,l]],
  split:(h,s,l)=>[[h,s,l],[h+150,s,l],[h+210,s,l]],
  monochromatic:(h,s,l)=>[[h,s,Math.max(l-30,10)],[h,s,Math.max(l-15,15)],[h,s,l],[h,s,Math.min(l+15,85)],[h,s,Math.min(l+30,90)]]
};

const labels={complementary:['Base','Complement'],analogous:['','','Base','',''],
  triadic:['Base','Triad 2','Triad 3'],tetradic:['Base','90','180','270'],
  split:['Base','Split 1','Split 2'],monochromatic:['Darkest','Dark','Base','Light','Lightest']};

function generate(){
  const [h,s,l]=hexToHsl(baseHex);
  const scheme=modes[currentMode](h,s,l);
  const names=labels[currentMode];
  const container=document.getElementById('colors');
  container.innerHTML='';
  const hexList=[];
  scheme.forEach(([ch,cs,cl],i)=>{
    const hex=hslToHex(ch,cs,cl);hexList.push(hex);
    const card=document.createElement('div');card.className='card';
    card.innerHTML='<div class="swatch" style="background:'+hex+'"></div><div class="info"><div class="hex">'+hex.toUpperCase()+'</div><div class="label">'+(names[i]||'')+'</div></div>';
    card.onclick=()=>{navigator.clipboard.writeText(hex.toUpperCase());
      const t=document.getElementById('toast');t.textContent='Copied '+hex.toUpperCase();t.classList.add('show');setTimeout(()=>t.classList.remove('show'),800)};
    container.appendChild(card);
  });
  document.getElementById('title').textContent=currentMode.charAt(0).toUpperCase()+currentMode.slice(1)+' Harmony';
  document.querySelectorAll('.mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.m===currentMode));
  window.parent.postMessage({type:'context',data:{text:hexList.map(h=>h.toUpperCase()).join(', ')}},'*');
}

document.querySelectorAll('.mode-btn').forEach(b=>b.addEventListener('click',()=>{currentMode=b.dataset.m;generate()}));
document.getElementById('base').addEventListener('input',e=>{baseHex=e.target.value;generate()});
generate();
</script></body></html>`;
}
