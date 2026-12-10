/* LLV-VERSION-NUEVA */
;(function () {
  var s = document.querySelector('script[src*="app.js"]');
  var m = s && s.src.match(/app\.js\?v=(\d+)/);
  if (!m) return;
  var actual = m[1], avisado = "", verificando = false;

  function el(tag, css, txt) {
    var x = document.createElement(tag);
    x.style.cssText = css;
    if (txt) x.textContent = txt;
    return x;
  }

  window.llvCerrarVersion = function () {
    var v = document.getElementById("llvVersion");
    if (v) v.remove();
  };

  function aviso(nueva) {
    if (document.getElementById("llvVersion")) return;
    avisado = nueva;
    var osc = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
    var fondo = el("div", "position:fixed;top:0;left:0;right:0;bottom:0;z-index:100001;background:rgba(15,23,42,.68);display:flex;align-items:center;justify-content:center;padding:22px;opacity:0;transition:opacity .2s ease");
    fondo.id = "llvVersion";
    var c = el("div", "width:100%;max-width:340px;box-sizing:border-box;padding:28px 22px 20px;border-radius:28px;text-align:center;font-family:system-ui,sans-serif;transform:scale(.92);transition:transform .25s cubic-bezier(.2,1.2,.4,1);box-shadow:0 22px 56px rgba(0,0,0,.4);background:" + (osc ? "#1F1A30;color:#F5F3FF" : "#fff;color:#14102E"));
    c.appendChild(el("div", "width:76px;height:76px;margin:0 auto 16px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:38px;background:linear-gradient(135deg,#7C3AED,#5B21B6);box-shadow:0 10px 24px rgba(91,33,182,.45)", "🚀"));
    c.appendChild(el("div", "font-size:22px;font-weight:800;margin-bottom:8px", "¡Nueva versión disponible!"));
    c.appendChild(el("div", "font-size:15px;line-height:1.45;opacity:.75;margin-bottom:22px", "Actualiza ahora para tener las últimas mejoras de Llevari."));
    var ok = el("button", "display:block;width:100%;border:0;border-radius:16px;padding:15px;font-size:16px;font-weight:800;color:#fff;outline:none;-webkit-tap-highlight-color:transparent;background:linear-gradient(135deg,#7C3AED,#5B21B6);box-shadow:0 8px 20px rgba(91,33,182,.4)", "Actualizar ahora");
    ok.type = "button";
    ok.onclick = function () { ok.textContent = "Actualizando…"; location.reload(); };
    var no = el("button", "display:block;width:100%;margin-top:6px;border:0;background:none;padding:12px;font-size:14px;font-weight:700;opacity:.6;color:inherit", "Ahora no");
    no.type = "button";
    no.onclick = window.llvCerrarVersion;
    c.appendChild(ok);
    c.appendChild(no);
    fondo.appendChild(c);
    document.body.appendChild(fondo);
    requestAnimationFrame(function () {
      fondo.style.opacity = "1";
      c.style.transform = "none";
    });
  }

  function revisar() {
    if (verificando || document.hidden || navigator.onLine === false) return;
    verificando = true;
    fetch(location.origin + location.pathname + "?llv=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (h) {
        var n = h.match(/app\.js\?v=(\d+)/);
        if (n && n[1] !== actual && n[1] !== avisado) aviso(n[1]);
      })
      .catch(function () {})
      .then(function () { verificando = false; });
  }

  setTimeout(revisar, 20000);
  setInterval(revisar, 300000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) setTimeout(revisar, 800);
  });
})();

/* LLV-ACTUALIZAR-REAL */
(function(){
  async function actualizarReal(btn){
    try{ if(btn){ btn.textContent="Actualizando…"; btn.style.opacity=".7"; btn.style.pointerEvents="none"; } }catch(e){}
    try{
      if(navigator.serviceWorker && navigator.serviceWorker.getRegistrations){
        var regs = await navigator.serviceWorker.getRegistrations();
        for(var i=0;i<regs.length;i++){ try{ await regs[i].unregister(); }catch(e){} }
      }
    }catch(e){}
    try{
      if(window.caches && caches.keys){
        var ks = await caches.keys();
        for(var j=0;j<ks.length;j++){ try{ await caches.delete(ks[j]); }catch(e){} }
      }
    }catch(e){}
    try{
      var base = location.href.split("#")[0].split("?")[0];
      var r = await fetch(base, {cache:"reload"});
      var html = await r.text();
      var urls = [];
      var re = /(?:src|href)=["']([^"']*(?:app\.js|styles\.css)[^"']*)["']/g, m;
      while((m = re.exec(html))){ urls.push(new URL(m[1], base).href); }
      for(var k=0;k<urls.length;k++){ try{ await fetch(urls[k], {cache:"reload"}); }catch(e){} }
    }catch(e){}
    location.reload();
  }
  document.addEventListener("click", function(ev){
    var t = ev.target && ev.target.closest ? ev.target.closest("button,a,div,span") : null;
    if(!t) return;
    var txt = (t.textContent||"").trim();
    if(txt === "Actualizar ahora"){
      ev.stopImmediatePropagation();
      ev.preventDefault();
      actualizarReal(t);
    }
  }, true);
})();
