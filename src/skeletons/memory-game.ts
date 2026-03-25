export function memoryGameSkeleton(params: Record<string, unknown>): string {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Memory Game</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}
#bar{display:flex;gap:28px;margin-bottom:16px;font-size:15px;color:rgba(255,255,255,.6)}
#bar span{color:#6366f1;font-weight:700}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.card{width:80px;height:80px;perspective:600px;cursor:pointer}
.card-inner{position:relative;width:100%;height:100%;transition:transform .4s;transform-style:preserve-3d}
.card.flipped .card-inner,.card.matched .card-inner{transform:rotateY(180deg)}
.card-face{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;border-radius:10px;backface-visibility:hidden;font-size:32px}
.card-front{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}
.card-back{background:rgba(99,102,241,.15);border:1px solid rgba(99,102,241,.3);transform:rotateY(180deg)}
.card.matched .card-back{background:rgba(34,197,94,.12);border-color:rgba(34,197,94,.3)}
#resetBtn{margin-top:20px;background:#6366f1;color:#fff;border:none;padding:8px 28px;border-radius:6px;cursor:pointer;font-size:14px}
#resetBtn:hover{background:#4f46e5}
#msg{margin-top:12px;font-size:18px;color:#22c55e;font-weight:700;min-height:26px}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div id="bar">Moves: <span id="mv">0</span>&nbsp;&nbsp;|&nbsp;&nbsp;Matched: <span id="mt">0</span> / 8</div>
<div class="grid" id="grid"></div>
<div id="msg"></div>
<button id="resetBtn" onclick="init()">Reset</button>
<script>
const EMOJIS=['\\u{1F680}','\\u{1F308}','\\u{1F525}','\\u{2B50}','\\u{1F3B5}','\\u{1F48E}','\\u{1F340}','\\u{1F30A}'];
let cards,flipped,matched,moves,locked;
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function init(){
  flipped=[];matched=0;moves=0;locked=false;
  document.getElementById('mv').textContent='0';
  document.getElementById('mt').textContent='0';
  document.getElementById('msg').textContent='';
  const pairs=shuffle([...EMOJIS,...EMOJIS]);
  const g=document.getElementById('grid');g.innerHTML='';cards=[];
  pairs.forEach((emoji,i)=>{
    const card=document.createElement('div');card.className='card';card.dataset.i=i;card.dataset.v=emoji;
    card.innerHTML='<div class="card-inner"><div class="card-face card-front"></div><div class="card-face card-back">'+emoji+'</div></div>';
    card.addEventListener('click',()=>flip(card));
    g.appendChild(card);cards.push(card);
  });
}
function flip(card){
  if(locked||card.classList.contains('flipped')||card.classList.contains('matched'))return;
  card.classList.add('flipped');flipped.push(card);
  if(flipped.length===2){
    moves++;document.getElementById('mv').textContent=moves;
    locked=true;
    const[a,b]=flipped;
    if(a.dataset.v===b.dataset.v){
      a.classList.add('matched');b.classList.add('matched');
      matched++;document.getElementById('mt').textContent=matched;
      flipped=[];locked=false;
      if(matched===8)document.getElementById('msg').textContent='You win in '+moves+' moves!';
    }else{
      setTimeout(()=>{a.classList.remove('flipped');b.classList.remove('flipped');flipped=[];locked=false;},700);
    }
  }
}
init();
</script></body></html>`;
}
