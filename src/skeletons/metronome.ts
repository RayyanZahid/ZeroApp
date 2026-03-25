export function metronome(params?: { bpm?: number }): string {
  const bpm = params?.bpm ?? 120;
  return /*html*/`<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
    display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;gap:32px}
  .bpm-display{font-size:72px;font-weight:200;letter-spacing:-2px;transition:color .08s}
  .bpm-display.tick{color:#6366f1}
  .bpm-label{font-size:13px;color:rgba(255,255,255,.3);text-transform:uppercase;letter-spacing:2px;margin-top:-20px}
  .beat-dots{display:flex;gap:12px}
  .dot{width:16px;height:16px;border-radius:50%;background:rgba(255,255,255,.08);
    border:1px solid rgba(255,255,255,.1);transition:all .08s}
  .dot.active{background:#6366f1;box-shadow:0 0 16px rgba(99,102,241,.5);border-color:#6366f1}
  .ring{width:180px;height:180px;border-radius:50%;border:2px solid rgba(255,255,255,.06);
    position:relative;display:flex;align-items:center;justify-content:center}
  .ring .pendulum{position:absolute;width:4px;height:70px;background:linear-gradient(to bottom,#6366f1,transparent);
    border-radius:2px;bottom:50%;left:50%;margin-left:-2px;transform-origin:bottom center;
    transition:transform .15s ease-in-out}
  input[type=range]{width:240px;accent-color:#6366f1;margin:0}
  .controls{display:flex;gap:10px;align-items:center}
  .btn{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#fafafa;
    padding:10px 24px;border-radius:10px;font-size:14px;cursor:pointer;transition:all .15s;
    font-family:system-ui,-apple-system,sans-serif}
  .btn:hover{background:rgba(255,255,255,.1)}
  .btn.primary{background:#6366f1;border-color:#6366f1}
  .btn.primary:hover{background:#4f46e5}
  .time-sig{display:flex;gap:6px;align-items:center}
  .time-btn{width:32px;height:32px;border-radius:8px;background:rgba(255,255,255,.06);
    border:1px solid rgba(255,255,255,.1);color:#fafafa;cursor:pointer;font-size:13px;
    display:flex;align-items:center;justify-content:center;transition:all .15s}
  .time-btn.active{background:#6366f1;border-color:#6366f1}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="ring">
  <div class="pendulum" id="pendulum"></div>
</div>
<div class="bpm-display" id="bpmVal">${bpm}</div>
<div class="bpm-label">BPM</div>
<input type="range" id="bpmSlider" min="30" max="300" value="${bpm}">
<div class="beat-dots" id="dots"></div>
<div class="time-sig">
  <span style="font-size:11px;color:rgba(255,255,255,.3)">Beats:</span>
  <div class="time-btn" data-b="2">2</div>
  <div class="time-btn" data-b="3">3</div>
  <div class="time-btn active" data-b="4">4</div>
  <div class="time-btn" data-b="6">6</div>
  <div class="time-btn" data-b="8">8</div>
</div>
<div class="controls">
  <button class="btn primary" id="startBtn" onclick="toggle()">Start</button>
  <button class="btn" id="tapBtn" onclick="tap()">Tap Tempo</button>
</div>
<script>
const audioCtx=new(window.AudioContext||window.webkitAudioContext)();
let bpm=${bpm},playing=false,timerId=null,beat=0,beats=4;
const bpmVal=document.getElementById('bpmVal'),slider=document.getElementById('bpmSlider');
const pendulum=document.getElementById('pendulum'),dotsEl=document.getElementById('dots');

function buildDots(){
  dotsEl.innerHTML='';
  for(let i=0;i<beats;i++){const d=document.createElement('div');d.className='dot';dotsEl.appendChild(d)}
}
buildDots();

document.querySelectorAll('.time-btn').forEach(b=>b.addEventListener('click',()=>{
  beats=parseInt(b.dataset.b);beat=0;
  document.querySelectorAll('.time-btn').forEach(x=>x.classList.remove('active'));b.classList.add('active');
  buildDots();if(playing){stop();start()}
}));

slider.addEventListener('input',e=>{
  bpm=+e.target.value;bpmVal.textContent=bpm;
  if(playing){stop();start()}
});

function click(accent){
  if(audioCtx.state==='suspended')audioCtx.resume();
  const t=audioCtx.currentTime;
  const o=audioCtx.createOscillator(),g=audioCtx.createGain();
  o.type='sine';o.frequency.value=accent?1000:800;
  g.gain.setValueAtTime(accent?.5:.3,t);
  g.gain.exponentialRampToValueAtTime(.001,t+.05);
  o.connect(g);g.connect(audioCtx.destination);
  o.start(t);o.stop(t+.05);
}

function tick(){
  const accent=beat===0;
  click(accent);

  // Visual
  bpmVal.classList.add('tick');
  setTimeout(()=>bpmVal.classList.remove('tick'),80);

  const dots=dotsEl.children;
  for(let i=0;i<dots.length;i++)dots[i].classList.toggle('active',i===beat);

  // Pendulum swing
  const angle=beat%2===0?25:-25;
  pendulum.style.transform='rotate('+angle+'deg)';

  beat=(beat+1)%beats;
}

function start(){
  playing=true;beat=0;
  document.getElementById('startBtn').textContent='Stop';
  tick();
  timerId=setInterval(tick,60000/bpm);
}
function stop(){
  playing=false;clearInterval(timerId);
  document.getElementById('startBtn').textContent='Start';
  pendulum.style.transform='rotate(0deg)';
  for(const d of dotsEl.children)d.classList.remove('active');
}
function toggle(){playing?stop():start()}

// Tap tempo
const taps=[];
function tap(){
  const now=performance.now();taps.push(now);
  if(taps.length>6)taps.shift();
  if(taps.length>=2){
    let sum=0;for(let i=1;i<taps.length;i++)sum+=taps[i]-taps[i-1];
    const avg=sum/(taps.length-1);
    bpm=Math.round(60000/avg);bpm=Math.max(30,Math.min(300,bpm));
    slider.value=bpm;bpmVal.textContent=bpm;
    if(playing){stop();start()}
  }
  // Reset if gap > 2s
  if(taps.length>=2&&taps[taps.length-1]-taps[taps.length-2]>2000){taps.length=0;taps.push(now)}
}
</script></body></html>`;
}
