export async function GET(req: Request) {
  const reqUrl = new URL(req.url);
  const target = reqUrl.searchParams.get("url");

  if (!target) {
    return new Response("Missing url parameter", { status: 400 });
  }

  try {
    const url = new URL(target);

    const res = await fetch(url.href, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
    });

    const contentType = res.headers.get("content-type") || "text/html";

    // Non-HTML passthrough
    if (!contentType.includes("text/html")) {
      const headers = new Headers();
      headers.set("Content-Type", contentType);
      headers.set("Access-Control-Allow-Origin", "*");
      headers.set("Cache-Control", "public, max-age=3600");
      return new Response(res.body, { headers });
    }

    let html = await res.text();

    // Determine the actual final URL (after redirects) for base href
    const baseHref = url.href.substring(0, url.href.lastIndexOf("/") + 1) || url.origin + "/";

    // Rewrite absolute URLs in HTML attributes to go through proxy
    // This catches href, src, action pointing to the same origin
    html = html.replace(
      /(href|src|action)\s*=\s*"(https?:\/\/[^"]+)"/gi,
      (match, attr, href) => {
        // Don't proxy CSS/JS/image resources — only HTML navigation
        if (attr.toLowerCase() === 'src') {
          // Let src attributes resolve naturally via <base> (images, scripts, etc.)
          return match;
        }
        return `${attr}="/api/proxy?url=${encodeURIComponent(href)}"`;
      }
    );
    // Same for single-quoted
    html = html.replace(
      /(href|action)\s*=\s*'(https?:\/\/[^']+)'/gi,
      (_, attr, href) => `${attr}='/api/proxy?url=${encodeURIComponent(href)}'`
    );

    // Inject <base href> for relative resource URLs (images, CSS, JS)
    const baseTag = `<base href="${baseHref}">`;

    // Inject navigation interceptor EARLY — before any site scripts run
    const proxyScript = `<script>
(function(){
  var ORIGIN='${url.origin}';
  function px(u){
    if(!u||typeof u!=='string') return u;
    try{var a=new URL(u,ORIGIN);u=a.href;}catch(e){return u;}
    if(u.startsWith('javascript:')||u.startsWith('data:')||u.startsWith('blob:'))return u;
    if(u.indexOf('/api/proxy?')>=0)return u;
    return '/api/proxy?url='+encodeURIComponent(u);
  }

  // ━━━ Navigation API — catches ALL navigation including location.href assignments ━━━
  if(window.navigation){
    window.navigation.addEventListener('navigate',function(e){
      var dest=e.destination.url;
      // Already proxied or non-http — let through
      if(!dest.startsWith('http')||dest.indexOf('/api/proxy?url=')>=0)return;
      if(!e.canIntercept)return;
      e.intercept({handler:function(){
        // Navigate to proxied version instead
        return new Promise(function(resolve){
          location.replace(px(dest));
          resolve();
        });
      }});
    });
  }

  // ━━━ Fallback interceptors for browsers without Navigation API ━━━
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;
    if(!a)return;
    var h=a.getAttribute('href');
    if(!h||h.startsWith('#')||h.startsWith('javascript:'))return;
    e.preventDefault();e.stopPropagation();
    if(a.getAttribute('target')==='_blank'){window.open(px(a.href),'_blank');return;}
    location.href=px(a.href);
  },true);

  document.addEventListener('submit',function(e){
    var f=e.target;if(!f)return;
    var action=f.action||location.href;
    if(f.method&&f.method.toLowerCase()==='post')return;
    e.preventDefault();e.stopPropagation();
    var qs=new URLSearchParams(new FormData(f)).toString();
    location.href=px(action+(action.includes('?')?'&':'?')+qs);
  },true);

  // ━━━ API-level intercepts ━━━
  var _open=window.open;
  window.open=function(u,t,f){return _open.call(window,px(u),t,f);};

  var _push=history.pushState,_repl=history.replaceState;
  history.pushState=function(s,t,u){return _push.call(history,s,t,u?px(u):u);};
  history.replaceState=function(s,t,u){return _repl.call(history,s,t,u?px(u):u);};

  var _fetch=window.fetch;
  window.fetch=function(input,init){
    if(typeof input==='string'){try{var u=new URL(input,ORIGIN);if(u.origin===ORIGIN)input=px(u.href);}catch(e){}}
    return _fetch.call(window,input,init);
  };

  var _xhr=XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open=function(m,u){
    if(typeof u==='string'){try{var a=new URL(u,ORIGIN);if(a.origin===ORIGIN)u=px(a.href);}catch(e){}}
    return _xhr.apply(this,[m,u].concat(Array.prototype.slice.call(arguments,2)));
  };
})();
</script>`;

    // Inject base + proxy script at the top of <head>
    if (/<head[^>]*>/i.test(html)) {
      html = html.replace(/<head[^>]*>/i, (m) => m + baseTag + proxyScript);
    } else if (/<html[^>]*>/i.test(html)) {
      html = html.replace(/<html[^>]*>/i, (m) => m + '<head>' + baseTag + proxyScript + '</head>');
    } else {
      html = baseTag + proxyScript + html;
    }

    const headers = new Headers();
    headers.set("Content-Type", "text/html; charset=utf-8");
    headers.set("Access-Control-Allow-Origin", "*");

    return new Response(html, { headers });
  } catch (err) {
    console.error("Proxy error:", err);
    return new Response("Proxy fetch failed", { status: 502 });
  }
}
