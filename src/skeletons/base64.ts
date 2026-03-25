export function base64Skeleton(params: { text?: string; mode?: string }): string {
  const { text = '', mode = 'encode' } = params;
  const safeText = text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Base64</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;min-height:100vh;padding:48px 24px 24px;display:flex;flex-direction:column;align-items:center;gap:16px}
h1{font-size:1.6rem;font-weight:700;letter-spacing:-.03em}
.tabs{display:flex;gap:4px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);padding:4px;border-radius:10px}
.tab{padding:8px 24px;border-radius:7px;border:none;background:transparent;color:rgba(250,250,250,.4);cursor:pointer;font-size:13px;font-weight:600;font-family:inherit;transition:all .2s}
.tab.active{background:#6366f1;color:#fff}
.card{background:#111;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:20px;width:100%;max-width:700px;display:flex;flex-direction:column;gap:14px;box-shadow:0 16px 48px rgba(0,0,0,.5)}
label{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:rgba(250,250,250,.35);font-weight:600}
textarea{width:100%;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);color:#fafafa;padding:12px 14px;border-radius:10px;font-family:'Menlo','Monaco','Courier New',monospace;font-size:13px;outline:none;resize:vertical;min-height:120px;line-height:1.6;transition:border-color .2s}
textarea:focus{border-color:#6366f1}
.row{display:flex;gap:8px;align-items:center}
.btn{background:#1a1a1a;border:1px solid #2a2a2a;color:#aaa;padding:8px 18px;border-radius:8px;cursor:pointer;font-size:12px;font-family:inherit;font-weight:600;transition:all .15s}
.btn:hover{border-color:#6366f1;color:#6366f1}
.btn.primary{background:#6366f1;border-color:#6366f1;color:#fff}
.btn.primary:hover{background:#4f46e5}
.info{font-size:11px;color:rgba(250,250,250,.3);display:flex;gap:12px}
.err{color:#f87171;font-size:12px}
</style></head><body>
<button onclick="window.parent.postMessage('dissolve','*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<h1>Base64</h1>
<div class="tabs">
  <button class="tab active" id="tabEnc" onclick="setTab('encode')">Encode</button>
  <button class="tab" id="tabDec" onclick="setTab('decode')">Decode</button>
</div>
<div class="card">
  <div><label id="inLabel">Input (Text)</label><textarea id="input" placeholder="Type or paste here..." spellcheck="false"></textarea></div>
  <div class="row">
    <button class="btn primary" onclick="convert()">Convert</button>
    <button class="btn" onclick="swapIO()">Swap</button>
    <button class="btn" onclick="clearAll()">Clear</button>
    <span id="errMsg" class="err"></span>
  </div>
  <div><label id="outLabel">Output (Base64)</label><textarea id="output" readonly placeholder="Result appears here..." spellcheck="false"></textarea></div>
  <div class="row">
    <button class="btn" onclick="copyOut()">Copy Output</button>
    <div class="info" id="info"></div>
  </div>
</div>
<script>
let mode='${mode}';
const inp=document.getElementById('input');
const out=document.getElementById('output');
const err=document.getElementById('errMsg');
const info=document.getElementById('info');
const ctx=window.__ZERO_CONTEXT__||{};
if(ctx.text)inp.value=ctx.text;
if(!inp.value)inp.value=\`${safeText}\`;

function setTab(m){
  mode=m;
  document.getElementById('tabEnc').classList.toggle('active',m==='encode');
  document.getElementById('tabDec').classList.toggle('active',m==='decode');
  document.getElementById('inLabel').textContent=m==='encode'?'Input (Text)':'Input (Base64)';
  document.getElementById('outLabel').textContent=m==='encode'?'Output (Base64)':'Output (Text)';
  convert();
}
function isBase64(s){try{return btoa(atob(s))===s}catch(e){return false}}
function autoDetect(s){if(!s.trim())return mode;if(/^[A-Za-z0-9+/=\\n\\r]+$/.test(s.trim())&&s.trim().length>3&&isBase64(s.trim().replace(/\\s/g,'')))return 'decode';return 'encode'}
function convert(){
  err.textContent='';const v=inp.value;
  if(!v.trim()){out.value='';info.textContent='';return}
  const detected=autoDetect(v);
  try{
    let result;
    if(mode==='encode'){result=btoa(unescape(encodeURIComponent(v)))}
    else{result=decodeURIComponent(escape(atob(v.trim().replace(/\\s/g,''))))}
    out.value=result;
    info.textContent='Input: '+new Blob([v]).size+' B | Output: '+new Blob([result]).size+' B';
    window.parent.postMessage({type:'context',data:{text:result}},'*');
  }catch(e){err.textContent='Error: '+e.message;out.value=''}
}
function swapIO(){const t=out.value;inp.value=t;mode=mode==='encode'?'decode':'encode';setTab(mode)}
function clearAll(){inp.value='';out.value='';err.textContent='';info.textContent=''}
function copyOut(){if(!out.value)return;navigator.clipboard.writeText(out.value).then(()=>{const b=event.target;b.textContent='Copied!';setTimeout(()=>b.textContent='Copy Output',1200)})}
inp.addEventListener('input',convert);
convert();
</script></body></html>`;
}
