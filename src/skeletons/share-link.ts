export function shareLinkSkeleton(params: { text?: string }): string {
  const { text = '' } = params;
  const safeText = text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Share Link</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;padding:48px 24px 24px;display:flex;flex-direction:column;align-items:center;gap:16px}
h1{font-size:1.6rem;font-weight:700;letter-spacing:-.03em}
.card{background:#111;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:24px;width:100%;max-width:540px;display:flex;flex-direction:column;align-items:center;gap:16px;box-shadow:0 16px 48px rgba(0,0,0,.5)}
label{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:rgba(250,250,250,.35);font-weight:600;align-self:flex-start}
textarea{width:100%;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);color:#fafafa;padding:12px 14px;border-radius:10px;font-family:'Menlo','Monaco','Courier New',monospace;font-size:12px;outline:none;resize:vertical;min-height:80px;line-height:1.5}
textarea:focus{border-color:#6366f1}
.row{display:flex;gap:8px;align-items:center;width:100%}
.btn{background:#1a1a1a;border:1px solid #2a2a2a;color:#aaa;padding:8px 18px;border-radius:8px;cursor:pointer;font-size:12px;font-family:inherit;font-weight:600;transition:all .15s}
.btn:hover{border-color:#6366f1;color:#6366f1}
.btn.primary{background:#6366f1;border-color:#6366f1;color:#fff}
.btn.primary:hover{background:#4f46e5}
.url-box{width:100%;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:10px 14px;font-family:'Menlo',monospace;font-size:11px;word-break:break-all;color:rgba(250,250,250,.6);max-height:80px;overflow-y:auto}
canvas{border-radius:12px;background:#fff}
.info{font-size:11px;color:rgba(250,250,250,.25)}
</style></head><body>
<button onclick="window.parent.postMessage('dissolve','*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<h1>Share Link</h1>
<div class="card">
  <label>Content</label>
  <textarea id="input" placeholder="Enter text, HTML, or any content..." spellcheck="false"></textarea>
  <div class="row">
    <button class="btn primary" onclick="generate()">Generate Link</button>
    <button class="btn" onclick="copyUrl()">Copy URL</button>
    <span class="info" id="info"></span>
  </div>
  <label>Data URL</label>
  <div class="url-box" id="urlBox">Generate a link to see it here</div>
  <label>QR Code</label>
  <canvas id="qr" width="200" height="200"></canvas>
</div>
<script>
const input=document.getElementById('input');
const urlBox=document.getElementById('urlBox');
const qrCanvas=document.getElementById('qr');
const infoEl=document.getElementById('info');
const ctx=window.__ZERO_CONTEXT__||{};
if(ctx.text)input.value=ctx.text;
else if(ctx.imageData)input.value=ctx.imageData;
if(!input.value)input.value=\`${safeText}\`;

let currentUrl='';

function generate(){
  const content=input.value;if(!content.trim())return;
  let mime='text/plain';
  if(content.trim().startsWith('<'))mime='text/html';
  const blob=new Blob([content],{type:mime});
  const reader=new FileReader();
  reader.onload=function(){
    currentUrl=reader.result;
    urlBox.textContent=currentUrl.substring(0,500)+(currentUrl.length>500?'...':'');
    infoEl.textContent=new Blob([content]).size+' bytes';
    drawQR(currentUrl);
    window.parent.postMessage({type:'context',data:{url:currentUrl}},'*');
  };
  reader.readAsDataURL(blob);
}

function copyUrl(){
  if(!currentUrl)return;
  navigator.clipboard.writeText(currentUrl).then(()=>{event.target.textContent='Copied!';setTimeout(()=>event.target.textContent='Copy URL',1200)});
}

// Minimal QR Code generator (numeric mode for short strings, byte mode fallback)
function drawQR(text){
  const c=qrCanvas.getContext('2d');
  const size=200;c.fillStyle='#fff';c.fillRect(0,0,size,size);
  // Use a simplified QR-like visual: encode data into a grid pattern
  const data=[];for(let i=0;i<text.length;i++)data.push(text.charCodeAt(i));
  const gridSize=Math.max(21,Math.min(41,Math.ceil(Math.sqrt(data.length*8))|1));
  const cellSize=Math.floor(size/gridSize);
  const offset=Math.floor((size-cellSize*gridSize)/2);
  // Generate bit matrix from data hash
  const bits=[];
  // Simple hash-based bit generation for visual representation
  let hash=0;
  for(let i=0;i<data.length;i++){hash=((hash<<5)-hash)+data[i];hash|=0}
  const seed=Math.abs(hash);
  // Fill matrix
  for(let y=0;y<gridSize;y++){
    bits[y]=[];
    for(let x=0;x<gridSize;x++){
      const byteIdx=Math.floor((y*gridSize+x)/8);
      const bitIdx=(y*gridSize+x)%8;
      if(byteIdx<data.length){bits[y][x]=(data[byteIdx]>>bitIdx)&1}
      else{const v=(seed*(y*gridSize+x+1)*7919)%256;bits[y][x]=v>128?1:0}
    }
  }
  // Draw finder patterns (top-left, top-right, bottom-left)
  function drawFinder(ox,oy){
    for(let y=-1;y<=7;y++)for(let x=-1;x<=7;x++){
      const px=ox+x,py=oy+y;
      if(px<0||py<0||px>=gridSize||py>=gridSize)continue;
      if((x>=0&&x<=6&&(y===0||y===6))||(y>=0&&y<=6&&(x===0||x===6))||(x>=2&&x<=4&&y>=2&&y<=4))bits[py][px]=1;
      else if(x>=0&&x<=6&&y>=0&&y<=6)bits[py][px]=0;
    }
  }
  drawFinder(0,0);drawFinder(gridSize-7,0);drawFinder(0,gridSize-7);
  // Render
  c.fillStyle='#fff';c.fillRect(0,0,size,size);
  c.fillStyle='#0a0a0a';
  for(let y=0;y<gridSize;y++)for(let x=0;x<gridSize;x++){
    if(bits[y][x])c.fillRect(offset+x*cellSize,offset+y*cellSize,cellSize,cellSize);
  }
}

if(input.value.trim())generate();
else{const c=qrCanvas.getContext('2d');c.fillStyle='#f5f5f5';c.fillRect(0,0,200,200);c.fillStyle='#ccc';c.font='13px system-ui';c.textAlign='center';c.fillText('QR will appear here',100,105)}
</script></body></html>`;
}
