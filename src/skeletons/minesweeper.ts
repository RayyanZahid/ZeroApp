export function minesweeperSkeleton(params: Record<string, unknown>): string {
  const size = Number(params.size) || 10;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Minesweeper</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden;user-select:none}
#bar{display:flex;gap:24px;margin-bottom:12px;font-size:14px;color:rgba(255,255,255,.6)}
#bar span{color:#6366f1;font-weight:700}
#grid{display:inline-grid;gap:2px;border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:4px;background:rgba(255,255,255,.03)}
.cell{width:32px;height:32px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;border-radius:4px;cursor:pointer;background:rgba(255,255,255,.08);transition:background .1s}
.cell:hover{background:rgba(255,255,255,.14)}
.cell.revealed{background:rgba(255,255,255,.02);cursor:default}
.cell.mine{background:rgba(244,63,94,.25)}
.cell.flag{background:rgba(99,102,241,.15)}
#overlay{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(10,10,10,.85);z-index:100}
#overlay div{text-align:center}
#overlay h2{font-size:28px;margin-bottom:8px}
#overlay button{background:#6366f1;color:#fff;border:none;padding:8px 24px;border-radius:6px;cursor:pointer;font-size:14px;margin-top:12px}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div id="bar">Mines: <span id="mc">0</span>&nbsp;&nbsp;|&nbsp;&nbsp;Flags: <span id="fc">0</span></div>
<div id="grid"></div>
<p style="margin-top:10px;color:rgba(255,255,255,.25);font-size:11px">Left click = reveal | Right click = flag</p>
<div id="overlay"><div><h2 id="endMsg"></h2><button onclick="init()">Play Again</button></div></div>
<script>
const SZ=${size},MINES=Math.floor(SZ*SZ*.15);
const COLORS=['','#3b82f6','#22c55e','#f43f5e','#a855f7','#eab308','#06b6d4','#fff','#888'];
let cells,mines,revealed,flagged,done;
function init(){
  document.getElementById('overlay').style.display='none';
  done=false;flagged=new Set();revealed=new Set();
  mines=new Set();while(mines.size<MINES)mines.add(Math.floor(Math.random()*SZ*SZ));
  cells=[];
  const g=document.getElementById('grid');g.innerHTML='';g.style.gridTemplateColumns='repeat('+SZ+',32px)';
  document.getElementById('mc').textContent=MINES;
  document.getElementById('fc').textContent='0';
  for(let i=0;i<SZ*SZ;i++){
    const d=document.createElement('div');d.className='cell';d.dataset.i=i;
    d.addEventListener('click',()=>reveal(i));
    d.addEventListener('contextmenu',e=>{e.preventDefault();flag(i);});
    g.appendChild(d);cells.push(d);
  }
}
function neighbors(i){
  const r=Math.floor(i/SZ),c=i%SZ,n=[];
  for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){
    if(!dr&&!dc)continue;const nr=r+dr,nc=c+dc;
    if(nr>=0&&nr<SZ&&nc>=0&&nc<SZ)n.push(nr*SZ+nc);
  }return n;
}
function count(i){return neighbors(i).filter(n=>mines.has(n)).length;}
function reveal(i){
  if(done||revealed.has(i)||flagged.has(i))return;
  revealed.add(i);cells[i].classList.add('revealed');
  if(mines.has(i)){
    cells[i].classList.add('mine');cells[i].textContent='\\u{1F4A5}';
    mines.forEach(m=>{cells[m].classList.add('mine','revealed');cells[m].textContent='\\u{1F4A3}';});
    endGame(false);return;
  }
  const c=count(i);
  if(c){cells[i].textContent=c;cells[i].style.color=COLORS[c];}
  else neighbors(i).forEach(n=>reveal(n));
  if(revealed.size===SZ*SZ-MINES)endGame(true);
}
function flag(i){
  if(done||revealed.has(i))return;
  if(flagged.has(i)){flagged.delete(i);cells[i].textContent='';cells[i].classList.remove('flag');}
  else{flagged.add(i);cells[i].textContent='\\u{1F6A9}';cells[i].classList.add('flag');}
  document.getElementById('fc').textContent=flagged.size;
}
function endGame(won){
  done=true;
  const o=document.getElementById('overlay'),m=document.getElementById('endMsg');
  m.textContent=won?'You Win!':'Game Over';m.style.color=won?'#22c55e':'#f43f5e';
  o.style.display='flex';
}
init();
</script></body></html>`;
}
