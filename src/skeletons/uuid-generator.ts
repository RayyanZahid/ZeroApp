export default function uuidGenerator(): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;
  display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;overflow:hidden}
.uuid{font-size:22px;font-weight:600;font-family:'SF Mono',SFMono-Regular,Consolas,monospace;
  background:rgba(99,102,241,.08);border:1px solid rgba(99,102,241,.2);
  padding:20px 28px;border-radius:12px;letter-spacing:1px;user-select:all;
  word-break:break-all;max-width:90vw;text-align:center}
.actions{display:flex;gap:12px;margin-top:28px}
.btn{background:rgba(99,102,241,.15);border:1px solid rgba(99,102,241,.3);color:#6366f1;
  padding:10px 24px;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;
  transition:all .15s;font-family:system-ui,-apple-system,sans-serif}
.btn:hover{background:rgba(99,102,241,.25);border-color:#6366f1}
.btn.copied{background:rgba(34,197,94,.15);border-color:rgba(34,197,94,.3);color:#22c55e}
.label{color:rgba(255,255,255,.3);font-size:13px;margin-bottom:20px;text-transform:uppercase;letter-spacing:3px}
</style></head><body>
<button onclick="window.parent.postMessage({type:'dissolve'},'*')" style="position:fixed;top:12px;right:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer;z-index:9999">Done</button>
<div class="label">UUID v4</div>
<div class="uuid" id="uuid"></div>
<div class="actions">
  <button class="btn" id="copyBtn" onclick="copyUuid()">Copy</button>
  <button class="btn" onclick="generate()">New</button>
</div>
<script>
function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}
function generate() {
  const id = uuidv4();
  document.getElementById('uuid').textContent = id;
  window.parent.postMessage({type:'context', data:{text: id}}, '*');
}
function copyUuid() {
  const text = document.getElementById('uuid').textContent;
  navigator.clipboard.writeText(text);
  const btn = document.getElementById('copyBtn');
  btn.textContent = 'Copied!';
  btn.classList.add('copied');
  setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 1500);
}
generate();
</script></body></html>`;
}
