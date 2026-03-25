export function htmlPreviewSkeleton(params: { html?: string }): string {
  const { html = '' } = params;
  const safeHtml = html.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>HTML Preview</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#0a0a0a;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;height:100vh;display:flex;flex-direction:column;overflow:hidden}
.toolbar{display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid rgba(255,255,255,.08);background:#0f0f0f;flex-shrink:0}
.toolbar h1{font-size:14px;font-weight:700;letter-spacing:-.02em;flex:1}
.btn{background:#1a1a1a;border:1px solid #2a2a2a;color:#aaa;padding:5px 14px;border-radius:7px;cursor:pointer;font-size:11px;font-family:inherit;font-weight:600;transition:all .15s}
.btn:hover{border-color:#6366f1;color:#6366f1}
.panes{display:flex;flex:1;overflow:hidden}
.pane{flex:1;display:flex;flex-direction:column;min-width:0}
.pane-header{padding:6px 14px;background:rgba(255,255,255,.03);border-bottom:1px solid rgba(255,255,255,.06);font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:rgba(250,250,250,.3);font-weight:600;flex-shrink:0}
.divider{width:1px;background:rgba(255,255,255,.08);flex-shrink:0}
textarea{flex:1;width:100%;background:transparent;border:none;color:#fafafa;font-family:'Menlo','Monaco','Courier New',monospace;font-size:13px;padding:14px;resize:none;outline:none;line-height:1.6;tab-size:2}
iframe{flex:1;width:100%;border:none;background:#fff}
.status{padding:4px 14px;border-top:1px solid rgba(255,255,255,.06);font-size:10px;color:rgba(250,250,250,.25);flex-shrink:0;display:flex;gap:12px}
</style></head><body>
<div class="toolbar">
  <h1>HTML Preview</h1>
  <button class="btn" onclick="copyCode()">Copy HTML</button>
  <button class="btn" onclick="formatCode()">Format</button>
  <button onclick="window.parent.postMessage('dissolve','*')" style="background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:rgba(255,255,255,.4);padding:5px 12px;border-radius:6px;font-size:12px;cursor:pointer">Done</button>
</div>
<div class="panes">
  <div class="pane">
    <div class="pane-header">Editor</div>
    <textarea id="editor" spellcheck="false" placeholder="Write HTML here..."></textarea>
  </div>
  <div class="divider"></div>
  <div class="pane">
    <div class="pane-header">Preview</div>
    <iframe id="preview" sandbox="allow-scripts"></iframe>
  </div>
</div>
<div class="status"><span id="sizeInfo"></span><span id="elemInfo"></span></div>
<script>
const editor=document.getElementById('editor');
const preview=document.getElementById('preview');
const sizeInfo=document.getElementById('sizeInfo');
const elemInfo=document.getElementById('elemInfo');
const ctx=window.__ZERO_CONTEXT__||{};
const defaultCode='<!DOCTYPE html>\\n<html>\\n<head>\\n  <style>\\n    body { font-family: sans-serif; padding: 2rem; background: #f5f5f5; }\\n    h1 { color: #6366f1; }\\n  </style>\\n</head>\\n<body>\\n  <h1>Hello World</h1>\\n  <p>Edit the code on the left to see changes here.</p>\\n</body>\\n</html>';
if(ctx.text)editor.value=ctx.text;
else if(\`${safeHtml}\`.trim())editor.value=\`${safeHtml}\`;
else editor.value=defaultCode;

let debounce;
function update(){
  clearTimeout(debounce);
  debounce=setTimeout(()=>{
    const code=editor.value;
    preview.srcdoc=code;
    sizeInfo.textContent=new Blob([code]).size+' bytes';
    const tagCount=(code.match(/<[a-z][^>]*>/gi)||[]).length;
    elemInfo.textContent=tagCount+' tags';
    window.parent.postMessage({type:'context',data:{text:code}},'*');
  },300);
}
editor.addEventListener('input',update);
editor.addEventListener('keydown',e=>{
  if(e.key==='Tab'){e.preventDefault();const s=editor.selectionStart;editor.value=editor.value.substring(0,s)+'  '+editor.value.substring(editor.selectionEnd);editor.selectionStart=editor.selectionEnd=s+2}
});
function copyCode(){navigator.clipboard.writeText(editor.value).then(()=>{event.target.textContent='Copied!';setTimeout(()=>event.target.textContent='Copy HTML',1200)})}
function formatCode(){
  let code=editor.value;let formatted='';let indent=0;
  code.split(/(<[^>]+>)/g).forEach(part=>{
    if(!part.trim())return;
    if(part.match(/^<\\//)){ indent=Math.max(0,indent-1); formatted+='  '.repeat(indent)+part.trim()+'\\n'}
    else if(part.match(/^<[a-z]/i)&&!part.match(/\\/>/)){formatted+='  '.repeat(indent)+part.trim()+'\\n';if(!part.match(/^<(br|hr|img|input|meta|link)/i))indent++}
    else{formatted+='  '.repeat(indent)+part.trim()+'\\n'}
  });
  editor.value=formatted;update();
}
update();
</script></body></html>`;
}
