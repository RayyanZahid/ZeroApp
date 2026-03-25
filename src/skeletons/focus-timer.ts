export function focusTimerSkeleton(params: { minutes?: number }): string {
  const { minutes = 25 } = params;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Focus Timer</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px}
  button.done-btn{position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999}
  .mode{font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.12em;padding:6px 16px;border-radius:20px}
  .mode.focus{color:#6366f1;background:rgba(99,102,241,0.12)} .mode.break{color:#22c55e;background:rgba(34,197,94,0.12)}
  .ring-wrap{position:relative;width:270px;height:270px;display:flex;align-items:center;justify-content:center}
  svg.ring{position:absolute;top:0;left:0;transform:rotate(-90deg)}
  .time{font-size:3.8rem;font-weight:800;letter-spacing:-0.03em;font-variant-numeric:tabular-nums;z-index:1}
  .controls{display:flex;gap:10px}
  button.c{background:rgba(99,102,241,0.12);border:1px solid rgba(99,102,241,0.3);color:#6366f1;padding:11px 24px;border-radius:10px;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit}
  button.c:hover{background:rgba(99,102,241,0.22)} button.c.p{background:#6366f1;color:#fff;border-color:#6366f1} button.c.p:hover{background:#5254cc}
  .sessions{display:flex;gap:8px;align-items:center}
  .dot{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,0.08)} .dot.f{background:#6366f1}
  .slbl{font-size:12px;color:rgba(255,255,255,0.3);margin-left:8px}
  .msg{font-size:14px;color:rgba(255,255,255,0.4);min-height:20px;text-align:center}
</style></head><body>
<button class="done-btn" onclick="window.parent.postMessage({type:'dissolve'},'*')">Done</button>
<div class="mode focus" id="ml">Focus</div>
<div class="ring-wrap">
  <svg class="ring" width="270" height="270" viewBox="0 0 270 270">
    <circle cx="135" cy="135" r="120" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="8"/>
    <circle id="rg" cx="135" cy="135" r="120" fill="none" stroke="#6366f1" stroke-width="8" stroke-linecap="round" stroke-dasharray="754" stroke-dashoffset="0" style="transition:stroke-dashoffset 1s linear,stroke 0.4s"/>
  </svg>
  <div class="time" id="disp">00:00</div>
</div>
<div class="controls">
  <button class="c p" id="sb" onclick="toggle()">Start</button>
  <button class="c" onclick="skip()">Skip</button>
  <button class="c" onclick="resetAll()">Reset</button>
</div>
<div class="sessions" id="sess"></div>
<div class="msg" id="msg"></div>
<script>
  const FS=${minutes}*60, BS=5*60, LB=15*60, C=2*Math.PI*120;
  const rg=document.getElementById('rg'), disp=document.getElementById('disp');
  const ml=document.getElementById('ml'), sb=document.getElementById('sb'), msg=document.getElementById('msg');
  let fo=true, tot=FS, rem=FS, run=false, iv=null, ses=0;
  rg.style.strokeDasharray=C;
  function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
  function ui(){
    disp.textContent=fmt(rem);
    rg.style.strokeDashoffset=C*(1-rem/tot); rg.style.stroke=fo?'#6366f1':'#22c55e';
    ml.textContent=fo?'Focus':'Break'; ml.className='mode '+(fo?'focus':'break');
    let d=''; for(let i=0;i<4;i++) d+='<div class="dot '+(i<ses%4?'f':'')+'"></div>';
    document.getElementById('sess').innerHTML=d+'<span class="slbl">'+ses+' session'+(ses!==1?'s':'')+'</span>';
  }
  function beep(){try{const a=new AudioContext(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=700;g.gain.setValueAtTime(0.4,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+0.5);o.start();o.stop(a.currentTime+0.5)}catch(e){}}
  function toggle(){
    run=!run; sb.textContent=run?'Pause':'Resume'; sb.className=run?'c':'c p';
    if(run){msg.textContent=fo?'Stay focused!':'Take a break...';iv=setInterval(()=>{rem--;ui();if(rem<=0){clearInterval(iv);run=false;done()}},1000)}
    else{clearInterval(iv);msg.textContent='Paused'}
  }
  function done(){
    beep();
    if(fo){ses++;fo=false;tot=ses%4===0?LB:BS;rem=tot;msg.textContent=ses%4===0?'Long break!':'Short break.'}
    else{fo=true;tot=FS;rem=FS;msg.textContent='Ready for another session?'}
    sb.textContent='Start';sb.className='c p';ui();
  }
  function skip(){clearInterval(iv);run=false;rem=0;done()}
  function resetAll(){clearInterval(iv);run=false;fo=true;ses=0;tot=FS;rem=FS;sb.textContent='Start';sb.className='c p';msg.textContent='';ui()}
  ui();
</script></body></html>`;
}
