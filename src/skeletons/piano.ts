export function piano(): string {
  return /*html*/`<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
    display:flex;align-items:center;justify-content:center;min-height:100vh;overflow:hidden}
  .piano{position:relative;display:flex;height:280px;user-select:none}
  .white{width:52px;height:280px;background:linear-gradient(180deg,#e8e8e8,#fafafa);
    border:1px solid rgba(0,0,0,.15);border-radius:0 0 8px 8px;cursor:pointer;
    position:relative;z-index:1;transition:all .06s;display:flex;align-items:flex-end;
    justify-content:center;padding-bottom:12px}
  .white:active,.white.pressed{background:linear-gradient(180deg,#c4b5fd,#ddd6fe);
    box-shadow:inset 0 2px 8px rgba(99,102,241,.3)}
  .white span{font-size:10px;color:rgba(0,0,0,.3);pointer-events:none}
  .black{width:32px;height:170px;background:linear-gradient(180deg,#1a1a2e,#0a0a0a);
    border:1px solid rgba(255,255,255,.08);border-radius:0 0 6px 6px;cursor:pointer;
    position:absolute;z-index:2;margin-left:-16px;transition:all .06s}
  .black:active,.black.pressed{background:linear-gradient(180deg,#4338ca,#312e81);
    box-shadow:0 0 12px rgba(99,102,241,.4)}
  .black span{position:absolute;bottom:10px;width:100%;text-align:center;font-size:9px;
    color:rgba(255,255,255,.25);pointer-events:none}
  .hint{position:fixed;bottom:20px;color:rgba(255,255,255,.2);font-size:12px}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="piano" id="piano"></div>
<div class="hint">Play with keyboard: A-K = white keys, W E T Y U O P = black keys</div>
<script>
const audioCtx=new(window.AudioContext||window.webkitAudioContext)();

// Two octaves: C4-B5
const notes=[
  {note:'C4',freq:261.63,type:'white',key:'a'},
  {note:'C#4',freq:277.18,type:'black',key:'w'},
  {note:'D4',freq:293.66,type:'white',key:'s'},
  {note:'D#4',freq:311.13,type:'black',key:'e'},
  {note:'E4',freq:329.63,type:'white',key:'d'},
  {note:'F4',freq:349.23,type:'white',key:'f'},
  {note:'F#4',freq:369.99,type:'black',key:'t'},
  {note:'G4',freq:392.00,type:'white',key:'g'},
  {note:'G#4',freq:415.30,type:'black',key:'y'},
  {note:'A4',freq:440.00,type:'white',key:'h'},
  {note:'A#4',freq:466.16,type:'black',key:'u'},
  {note:'B4',freq:493.88,type:'white',key:'j'},
  {note:'C5',freq:523.25,type:'white',key:'k'},
  {note:'C#5',freq:554.37,type:'black',key:'o'},
  {note:'D5',freq:587.33,type:'white',key:'l'},
  {note:'D#5',freq:622.25,type:'black',key:'p'},
  {note:'E5',freq:659.25,type:'white',key:';'},
  {note:'F5',freq:698.46,type:'white',key:"'"},
  {note:'F#5',freq:739.99,type:'black',key:']'},
  {note:'G5',freq:783.99,type:'white',key:'\\\\'},
  {note:'G#5',freq:830.61,type:'black',key:''},
  {note:'A5',freq:880.00,type:'white',key:''},
  {note:'A#5',freq:932.33,type:'black',key:''},
  {note:'B5',freq:987.77,type:'white',key:''}
];

const piano=document.getElementById('piano');
const els={};
let whiteIdx=0;

notes.forEach((n,i)=>{
  const el=document.createElement('div');
  el.className=n.type;
  el.innerHTML='<span>'+(n.key?n.key.toUpperCase():'')+'</span>';
  if(n.type==='black'){
    // Position relative to piano container
    el.style.left=(whiteIdx*52)+'px';
  } else {
    whiteIdx++;
  }
  el.addEventListener('pointerdown',e=>{e.preventDefault();playNote(n.freq,el)});
  el.addEventListener('pointerup',()=>el.classList.remove('pressed'));
  el.addEventListener('pointerleave',()=>el.classList.remove('pressed'));
  piano.appendChild(el);
  if(n.key)els[n.key]=({el,freq:n.freq});
});

function playNote(freq,el){
  if(audioCtx.state==='suspended')audioCtx.resume();
  const osc=audioCtx.createOscillator();
  const gain=audioCtx.createGain();
  osc.type='triangle';
  osc.frequency.value=freq;
  gain.gain.setValueAtTime(0.3,audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+1.2);
  osc.connect(gain);gain.connect(audioCtx.destination);
  osc.start();osc.stop(audioCtx.currentTime+1.2);
  if(el){el.classList.add('pressed');setTimeout(()=>el.classList.remove('pressed'),150)}
}

const held=new Set();
document.addEventListener('keydown',e=>{
  if(e.repeat||held.has(e.key))return;held.add(e.key);
  const k=e.key.toLowerCase();
  if(els[k])playNote(els[k].freq,els[k].el);
});
document.addEventListener('keyup',e=>{held.delete(e.key)});
</script></body></html>`;
}
