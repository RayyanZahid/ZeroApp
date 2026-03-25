export function drums(): string {
  return /*html*/`<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
    display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh}
  h2{font-size:13px;font-weight:500;color:rgba(255,255,255,.3);letter-spacing:1px;text-transform:uppercase;margin-bottom:28px}
  .pads{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;max-width:440px}
  .pad{width:100px;height:100px;border-radius:16px;cursor:pointer;display:flex;flex-direction:column;
    align-items:center;justify-content:center;gap:6px;border:1px solid rgba(255,255,255,.08);
    background:rgba(255,255,255,.04);transition:all .08s;user-select:none}
  .pad:active,.pad.hit{transform:scale(.93);border-color:#6366f1;
    box-shadow:0 0 24px rgba(99,102,241,.3),inset 0 0 20px rgba(99,102,241,.1)}
  .pad .name{font-size:12px;font-weight:600;color:rgba(255,255,255,.7)}
  .pad .key{font-size:10px;color:rgba(255,255,255,.25);background:rgba(255,255,255,.06);
    padding:2px 8px;border-radius:4px}
  .hint{position:fixed;bottom:20px;color:rgba(255,255,255,.2);font-size:12px}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<h2>Drum Machine</h2>
<div class="pads" id="pads"></div>
<div class="hint">Press keys 1-8 to play</div>
<script>
const audioCtx=new(window.AudioContext||window.webkitAudioContext)();

const kits=[
  {name:'Kick',key:'1',color:'#6366f1',play:t=>{
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(30,t+.15);
    g.gain.setValueAtTime(.8,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);
    o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.3)}},
  {name:'Snare',key:'2',color:'#ec4899',play:t=>{
    const n=audioCtx.createBufferSource(),buf=audioCtx.createBuffer(1,audioCtx.sampleRate*.2,audioCtx.sampleRate);
    const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2);
    n.buffer=buf;const g=audioCtx.createGain();g.gain.setValueAtTime(.6,t);
    const o=audioCtx.createOscillator();o.type='triangle';o.frequency.value=180;
    const g2=audioCtx.createGain();g2.gain.setValueAtTime(.5,t);g2.gain.exponentialRampToValueAtTime(.001,t+.1);
    n.connect(g);g.connect(audioCtx.destination);o.connect(g2);g2.connect(audioCtx.destination);
    n.start(t);o.start(t);o.stop(t+.1)}},
  {name:'Hi-Hat',key:'3',color:'#22c55e',play:t=>{
    const n=audioCtx.createBufferSource(),buf=audioCtx.createBuffer(1,audioCtx.sampleRate*.05,audioCtx.sampleRate);
    const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);
    n.buffer=buf;const hp=audioCtx.createBiquadFilter();hp.type='highpass';hp.frequency.value=7000;
    const g=audioCtx.createGain();g.gain.setValueAtTime(.3,t);
    n.connect(hp);hp.connect(g);g.connect(audioCtx.destination);n.start(t)}},
  {name:'Open HH',key:'4',color:'#f59e0b',play:t=>{
    const n=audioCtx.createBufferSource(),buf=audioCtx.createBuffer(1,audioCtx.sampleRate*.25,audioCtx.sampleRate);
    const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,1.5);
    n.buffer=buf;const hp=audioCtx.createBiquadFilter();hp.type='highpass';hp.frequency.value=6000;
    const g=audioCtx.createGain();g.gain.setValueAtTime(.3,t);
    n.connect(hp);hp.connect(g);g.connect(audioCtx.destination);n.start(t)}},
  {name:'Tom Hi',key:'5',color:'#3b82f6',play:t=>{
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type='sine';o.frequency.setValueAtTime(300,t);o.frequency.exponentialRampToValueAtTime(100,t+.2);
    g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);
    o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.25)}},
  {name:'Tom Lo',key:'6',color:'#8b5cf6',play:t=>{
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type='sine';o.frequency.setValueAtTime(200,t);o.frequency.exponentialRampToValueAtTime(60,t+.25);
    g.gain.setValueAtTime(.6,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);
    o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.3)}},
  {name:'Clap',key:'7',color:'#ef4444',play:t=>{
    for(let i=0;i<3;i++){const n=audioCtx.createBufferSource();
      const buf=audioCtx.createBuffer(1,audioCtx.sampleRate*.02,audioCtx.sampleRate);
      const d=buf.getChannelData(0);for(let j=0;j<d.length;j++)d[j]=(Math.random()*2-1);
      n.buffer=buf;const g=audioCtx.createGain();g.gain.setValueAtTime(.4,t+i*.02);
      const bp=audioCtx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1200;
      n.connect(bp);bp.connect(g);g.connect(audioCtx.destination);n.start(t+i*.02)}}},
  {name:'Rim',key:'8',color:'#14b8a6',play:t=>{
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type='square';o.frequency.value=800;
    g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);
    o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.05)}}
];

const pads=document.getElementById('pads');
const padEls=[];
kits.forEach((k,i)=>{
  const el=document.createElement('div');el.className='pad';
  el.innerHTML='<div class="name">'+k.name+'</div><div class="key">'+k.key+'</div>';
  el.style.borderColor=k.color+'20';
  el.addEventListener('pointerdown',()=>hitPad(i));
  pads.appendChild(el);padEls.push(el);
});

function hitPad(i){
  if(audioCtx.state==='suspended')audioCtx.resume();
  kits[i].play(audioCtx.currentTime);
  padEls[i].classList.add('hit');
  padEls[i].style.borderColor=kits[i].color;
  padEls[i].style.boxShadow='0 0 24px '+kits[i].color+'50,inset 0 0 20px '+kits[i].color+'18';
  setTimeout(()=>{padEls[i].classList.remove('hit');padEls[i].style.borderColor=kits[i].color+'20';padEls[i].style.boxShadow='none'},120);
}

document.addEventListener('keydown',e=>{
  if(e.repeat)return;
  const idx=parseInt(e.key)-1;
  if(idx>=0&&idx<8)hitPad(idx);
});
</script></body></html>`;
}
