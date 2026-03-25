export function tetrisSkeleton(params: Record<string, unknown>): string {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tetris</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;overflow:hidden}
.wrap{display:flex;gap:24px;align-items:flex-start}
canvas{border:1px solid rgba(255,255,255,.12);border-radius:8px}
.side{display:flex;flex-direction:column;gap:16px}
.side label{font-size:12px;color:rgba(255,255,255,.4);text-transform:uppercase;letter-spacing:1px}
.side .val{font-size:22px;font-weight:700;color:#6366f1}
#overlay{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(10,10,10,.85);z-index:100}
#overlay div{text-align:center}
#overlay h2{color:#6366f1;font-size:28px;margin-bottom:8px}
#overlay button{background:#6366f1;color:#fff;border:none;padding:8px 24px;border-radius:6px;cursor:pointer;margin-top:12px;font-size:14px}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="wrap">
<canvas id="board" width="240" height="480"></canvas>
<div class="side">
<div><label>Score</label><div class="val" id="sc">0</div></div>
<div><label>Lines</label><div class="val" id="ln">0</div></div>
<div><label>Next</label><canvas id="next" width="96" height="96" style="border:1px solid rgba(255,255,255,.08);border-radius:6px;margin-top:4px"></canvas></div>
<p style="color:rgba(255,255,255,.25);font-size:11px;margin-top:12px">&larr;&rarr; move &uarr; rotate<br>Space = drop &darr; soft drop</p>
</div>
</div>
<div id="overlay"><div><h2>Game Over</h2><p style="color:rgba(255,255,255,.5)" id="finalSc"></p><button onclick="startGame()">Restart</button></div></div>
<script>
const C=document.getElementById('board').getContext('2d'),NC=document.getElementById('next').getContext('2d');
const W=10,H=20,B=24,NB=24;
const SHAPES=[
  [[1,1,1,1]],
  [[1,1],[1,1]],
  [[0,1,0],[1,1,1]],
  [[1,0,0],[1,1,1]],
  [[0,0,1],[1,1,1]],
  [[0,1,1],[1,1,0]],
  [[1,1,0],[0,1,1]]
];
const COLORS=['#06b6d4','#eab308','#a855f7','#f97316','#3b82f6','#22c55e','#f43f5e'];
let grid,cur,nx,score,lines,timer,gameOver;
function newPiece(){
  const i=Math.floor(Math.random()*SHAPES.length);
  return{shape:SHAPES[i].map(r=>[...r]),color:COLORS[i],x:3,y:0};
}
function rotate(p){
  const s=p.shape,rows=s.length,cols=s[0].length;
  const n=Array.from({length:cols},(_,c)=>Array.from({length:rows},(_,r)=>s[rows-1-r][c]));
  return{...p,shape:n};
}
function valid(p){
  return p.shape.every((row,dy)=>row.every((v,dx)=>{
    const x=p.x+dx,y=p.y+dy;
    return!v||(x>=0&&x<W&&y<H&&(y<0||!grid[y][x]));
  }));
}
function lock(p){
  p.shape.forEach((row,dy)=>row.forEach((v,dx)=>{if(v){const y=p.y+dy;if(y>=0)grid[y][p.x+dx]=p.color;}}));
  let cleared=0;
  for(let y=H-1;y>=0;y--){if(grid[y].every(c=>c)){grid.splice(y,1);grid.unshift(Array(W).fill(0));cleared++;y++;}}
  lines+=cleared;score+=cleared?cleared*cleared*100:0;
  document.getElementById('sc').textContent=score;
  document.getElementById('ln').textContent=lines;
}
function draw(){
  C.fillStyle='#0a0a0a';C.fillRect(0,0,240,480);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    if(grid[y][x]){C.fillStyle=grid[y][x];C.beginPath();C.roundRect(x*B+1,y*B+1,B-2,B-2,3);C.fill();}
    else{C.strokeStyle='rgba(255,255,255,.04)';C.strokeRect(x*B,y*B,B,B);}
  }
  if(cur)cur.shape.forEach((row,dy)=>row.forEach((v,dx)=>{
    if(v){C.fillStyle=cur.color;C.beginPath();C.roundRect((cur.x+dx)*B+1,(cur.y+dy)*B+1,B-2,B-2,3);C.fill();}
  }));
  NC.fillStyle='#0a0a0a';NC.fillRect(0,0,96,96);
  if(nx){const ox=(96-nx.shape[0].length*NB)/2,oy=(96-nx.shape.length*NB)/2;
    nx.shape.forEach((row,dy)=>row.forEach((v,dx)=>{
      if(v){NC.fillStyle=nx.color;NC.beginPath();NC.roundRect(ox+dx*NB+1,oy+dy*NB+1,NB-2,NB-2,3);NC.fill();}
    }));
  }
}
function tick(){
  const moved={...cur,y:cur.y+1};
  if(valid(moved)){cur=moved;}
  else{lock(cur);cur=nx;nx=newPiece();if(!valid(cur)){gameOver=true;clearInterval(timer);document.getElementById('overlay').style.display='flex';document.getElementById('finalSc').textContent='Score: '+score;}}
  draw();
}
function startGame(){
  document.getElementById('overlay').style.display='none';
  grid=Array.from({length:H},()=>Array(W).fill(0));
  score=0;lines=0;gameOver=false;
  document.getElementById('sc').textContent='0';
  document.getElementById('ln').textContent='0';
  cur=newPiece();nx=newPiece();
  clearInterval(timer);timer=setInterval(tick,500);draw();
}
document.addEventListener('keydown',e=>{
  if(gameOver)return;
  if(e.key==='ArrowLeft'){const m={...cur,x:cur.x-1};if(valid(m))cur=m;}
  else if(e.key==='ArrowRight'){const m={...cur,x:cur.x+1};if(valid(m))cur=m;}
  else if(e.key==='ArrowUp'){const r=rotate(cur);if(valid(r))cur=r;}
  else if(e.key==='ArrowDown'){const m={...cur,y:cur.y+1};if(valid(m))cur=m;}
  else if(e.key===' '){while(valid({...cur,y:cur.y+1}))cur.y++;tick();}
  e.preventDefault();draw();
});
startGame();
</script></body></html>`;
}
