export function meditationSkeleton(params: { minutes: number }): string {
  const { minutes = 5 } = params;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Meditation</title>
<style>
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2rem;overflow:hidden}
  .glow{position:absolute;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle,rgba(99,102,241,.18),transparent 70%);animation:pulse 6s ease-in-out infinite}
  @keyframes pulse{0%,100%{transform:scale(1);opacity:.6}50%{transform:scale(1.35);opacity:1}}
  .timer{font-size:4rem;font-weight:700;font-variant-numeric:tabular-nums;z-index:1;letter-spacing:-.02em}
  .status{font-size:.9rem;color:rgba(250,250,250,.4);letter-spacing:.15em;text-transform:uppercase;z-index:1}
  .ctrl{background:rgba(99,102,241,.15);border:1px solid rgba(99,102,241,.35);color:#6366f1;padding:10px 28px;border-radius:10px;cursor:pointer;font-size:14px;font-weight:600;font-family:inherit;z-index:1;transition:background .2s}
  .ctrl:hover{background:rgba(99,102,241,.25)}
</style>
</head>
<body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="glow"></div>
<div class="status" id="status">Ready</div>
<div class="timer" id="timer">${String(minutes).padStart(2,'0')}:00</div>
<button class="ctrl" id="btn" onclick="toggle()">Start</button>
<script>
  const TOTAL = ${minutes} * 60;
  let remaining = TOTAL, running = false, iv = null, ctx = null;
  const timerEl = document.getElementById('timer');
  const statusEl = document.getElementById('status');
  const btn = document.getElementById('btn');

  function fmt(s){ const m=Math.floor(s/60); return String(m).padStart(2,'0')+':'+String(s%60).padStart(2,'0'); }

  function bell(freq,dur){
    try{
      if(!ctx) ctx=new(window.AudioContext||window.webkitAudioContext)();
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.connect(g);g.connect(ctx.destination);
      o.type='sine';o.frequency.value=freq;
      g.gain.setValueAtTime(.35,ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+dur);
      o.start();o.stop(ctx.currentTime+dur);
    }catch(e){}
  }

  function softBell(){ bell(528,2.5); setTimeout(()=>bell(396,2),400); }

  function toggle(){
    if(running){ running=false; clearInterval(iv); btn.textContent='Resume'; statusEl.textContent='Paused'; return; }
    if(remaining<=0){ remaining=TOTAL; timerEl.textContent=fmt(remaining); }
    running=true; btn.textContent='Pause'; statusEl.textContent='Breathe';
    softBell();
    iv=setInterval(()=>{
      remaining--;
      timerEl.textContent=fmt(remaining);
      if(remaining<=0){ clearInterval(iv); running=false; btn.textContent='Restart'; statusEl.textContent='Complete'; softBell(); }
    },1000);
  }
</script>
</body>
</html>`;
}
