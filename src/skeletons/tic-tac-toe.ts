export function ticTacToeSkeleton(params: Record<string, unknown>): string {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tic-Tac-Toe</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}
#status{font-size:20px;margin-bottom:20px;min-height:30px;color:rgba(255,255,255,.7)}
#status span{color:#6366f1;font-weight:700}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:300px;height:300px}
.cell{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:48px;font-weight:700;cursor:pointer;transition:background .15s,transform .1s}
.cell:hover{background:rgba(255,255,255,.08)}
.cell:active{transform:scale(.95)}
.cell.x{color:#6366f1}
.cell.o{color:#f43f5e}
.cell.win{background:rgba(99,102,241,.2);border-color:#6366f1}
#resetBtn{margin-top:24px;background:#6366f1;color:#fff;border:none;padding:8px 28px;border-radius:6px;cursor:pointer;font-size:14px;transition:background .15s}
#resetBtn:hover{background:#4f46e5}
#scoreboard{display:flex;gap:32px;margin-bottom:16px;font-size:14px;color:rgba(255,255,255,.5)}
#scoreboard .s{color:#6366f1;font-weight:700;font-size:18px}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div id="scoreboard"><div>X wins: <span class="s" id="xw">0</span></div><div>O wins: <span class="s" id="ow">0</span></div><div>Draws: <span class="s" id="dw">0</span></div></div>
<div id="status">Turn: <span>X</span></div>
<div class="grid" id="grid"></div>
<button id="resetBtn" onclick="reset()">Reset</button>
<script>
const grid=document.getElementById('grid'),status=document.getElementById('status');
let board,turn,done,scores={x:0,o:0,d:0};
const WINS=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function reset(){
  board=Array(9).fill('');turn='X';done=false;
  status.innerHTML='Turn: <span>X</span>';
  grid.innerHTML='';
  for(let i=0;i<9;i++){
    const c=document.createElement('div');c.className='cell';c.dataset.i=i;
    c.addEventListener('click',()=>play(i));grid.appendChild(c);
  }
}
function play(i){
  if(done||board[i])return;
  board[i]=turn;
  const cells=grid.children;
  cells[i].textContent=turn;cells[i].classList.add(turn.toLowerCase());
  const win=WINS.find(w=>w.every(j=>board[j]===turn));
  if(win){
    done=true;win.forEach(j=>cells[j].classList.add('win'));
    status.innerHTML='<span>'+turn+'</span> wins!';
    scores[turn.toLowerCase()]++;
  }else if(board.every(c=>c)){
    done=true;status.innerHTML='Draw!';scores.d++;
  }else{
    turn=turn==='X'?'O':'X';
    status.innerHTML='Turn: <span>'+turn+'</span>';
  }
  document.getElementById('xw').textContent=scores.x;
  document.getElementById('ow').textContent=scores.o;
  document.getElementById('dw').textContent=scores.d;
}
reset();
</script></body></html>`;
}
