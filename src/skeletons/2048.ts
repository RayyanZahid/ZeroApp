export function game2048Skeleton(params: Record<string, unknown>): string {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>2048</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}
#header{display:flex;align-items:center;gap:24px;margin-bottom:16px}
#header h1{font-size:28px;color:#6366f1}
.score-box{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:6px;padding:6px 16px;text-align:center}
.score-box label{font-size:10px;color:rgba(255,255,255,.4);text-transform:uppercase;letter-spacing:1px}
.score-box .val{font-size:20px;font-weight:700;color:#6366f1}
#board{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:10px;padding:8px;width:340px;height:340px}
.tile{display:flex;align-items:center;justify-content:center;border-radius:6px;font-weight:700;font-size:22px;background:rgba(255,255,255,.04);transition:all .1s}
#overlay{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(10,10,10,.85);z-index:100}
#overlay div{text-align:center}
#overlay h2{font-size:28px;color:#f43f5e;margin-bottom:8px}
#overlay button{background:#6366f1;color:#fff;border:none;padding:8px 24px;border-radius:6px;cursor:pointer;font-size:14px;margin-top:12px}
p.hint{margin-top:12px;color:rgba(255,255,255,.25);font-size:11px}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div id="header">
<h1>2048</h1>
<div class="score-box"><label>Score</label><div class="val" id="sc">0</div></div>
<div class="score-box"><label>Best</label><div class="val" id="best">0</div></div>
</div>
<div id="board"></div>
<p class="hint">Arrow keys to slide tiles</p>
<div id="overlay"><div><h2>Game Over</h2><p style="color:rgba(255,255,255,.5)">Score: <span id="fs"></span></p><button onclick="init()">Try Again</button></div></div>
<script>
const TILE_COLORS={0:'rgba(255,255,255,.04)',2:'#1e293b',4:'#1e3a5f',8:'#c2410c',16:'#dc2626',32:'#e11d48',64:'#be123c',128:'#a21caf',256:'#7c3aed',512:'#6366f1',1024:'#4f46e5',2048:'#eab308'};
const TILE_TEXT={0:'transparent',2:'#94a3b8',4:'#93c5fd',8:'#fff',16:'#fff',32:'#fff',64:'#fff',128:'#fff',256:'#fff',512:'#fff',1024:'#fff',2048:'#fff'};
let grid,score,best=0;
function init(){
  document.getElementById('overlay').style.display='none';
  grid=Array.from({length:4},()=>Array(4).fill(0));score=0;
  document.getElementById('sc').textContent='0';
  addRandom();addRandom();render();
}
function addRandom(){
  const empty=[];
  grid.forEach((r,y)=>r.forEach((v,x)=>{if(!v)empty.push([y,x]);}));
  if(!empty.length)return;
  const[y,x]=empty[Math.floor(Math.random()*empty.length)];
  grid[y][x]=Math.random()<.9?2:4;
}
function render(){
  const b=document.getElementById('board');b.innerHTML='';
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
    const v=grid[y][x],d=document.createElement('div');d.className='tile';
    d.textContent=v||'';
    d.style.background=TILE_COLORS[v]||'#6366f1';
    d.style.color=TILE_TEXT[v]||'#fff';
    if(v>=128)d.style.fontSize='18px';
    if(v>=1024)d.style.fontSize='15px';
    b.appendChild(d);
  }
}
function slideRow(row){
  let a=row.filter(v=>v),merged=false,sc=0;
  for(let i=0;i<a.length-1;i++){
    if(a[i]===a[i+1]){a[i]*=2;sc+=a[i];a.splice(i+1,1);}
  }
  while(a.length<4)a.push(0);
  return{row:a,sc};
}
function move(dir){
  let moved=false,addScore=0;
  const g=grid.map(r=>[...r]);
  if(dir==='left'){
    for(let y=0;y<4;y++){const{row,sc}=slideRow(grid[y]);if(row.join()!==grid[y].join())moved=true;grid[y]=row;addScore+=sc;}
  }else if(dir==='right'){
    for(let y=0;y<4;y++){const{row,sc}=slideRow([...grid[y]].reverse());row.reverse();if(row.join()!==grid[y].join())moved=true;grid[y]=row;addScore+=sc;}
  }else if(dir==='up'){
    for(let x=0;x<4;x++){const col=[0,1,2,3].map(y=>grid[y][x]);const{row,sc}=slideRow(col);row.forEach((v,y)=>{if(grid[y][x]!==v)moved=true;grid[y][x]=v;});addScore+=sc;}
  }else if(dir==='down'){
    for(let x=0;x<4;x++){const col=[3,2,1,0].map(y=>grid[y][x]);const{row,sc}=slideRow(col);row.reverse();row.forEach((v,y)=>{if(grid[y][x]!==v)moved=true;grid[y][x]=v;});addScore+=sc;}
  }
  if(moved){score+=addScore;document.getElementById('sc').textContent=score;if(score>best){best=score;document.getElementById('best').textContent=best;}addRandom();render();checkGameOver();}
}
function checkGameOver(){
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
    if(!grid[y][x])return;
    if(x<3&&grid[y][x]===grid[y][x+1])return;
    if(y<3&&grid[y][x]===grid[y+1][x])return;
  }
  document.getElementById('fs').textContent=score;
  document.getElementById('overlay').style.display='flex';
}
document.addEventListener('keydown',e=>{
  const map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'};
  if(map[e.key]){e.preventDefault();move(map[e.key]);}
});
init();
</script></body></html>`;
}
