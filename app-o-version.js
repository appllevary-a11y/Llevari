/* LLV-VERSION-NUEVA */
;(function () {
  var s = document.querySelector('script[src*="app.js"]');
  var m = s && s.src.match(/app\.js\?v=(\d+)/);
  if (!m) return;
  var actual = m[1], avisado = "", verificando = false;

  function aviso(nueva) {
    if (document.getElementById("llvVersion")) return;
    avisado = nueva;
    var b = document.createElement("div");
    b.id = "llvVersion";
    b.style.cssText = "position:fixed;z-index:100001;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:18px;background:linear-gradient(135deg,#7C3AED,#5B21B6);color:#fff;font-family:system-ui,sans-serif;box-shadow:0 10px 28px rgba(76,29,149,.45)";
    var t = document.createElement("div");
    t.style.cssText = "flex:1;min-width:0;font-size:14px;font-weight:700;line-height:1.3";
    t.textContent = "🔄 Hay una versión nueva de Llevari";
    var ok = document.createElement("button");
    ok.type = "button";
    ok.textContent = "Actualizar";
    ok.style.cssText = "flex:0 0 auto;border:0;border-radius:12px;padding:9px 14px;background:#fff;color:#5B21B6;font-size:14px;font-weight:800";
    ok.onclick = function () { location.reload(); };
    var x = document.createElement("button");
    x.type = "button";
    x.textContent = "✕";
    x.setAttribute("aria-label", "Después");
    x.style.cssText = "flex:0 0 auto;border:0;background:none;color:#fff;opacity:.75;font-size:16px;padding:6px";
    x.onclick = function () { b.remove(); };
    b.appendChild(t);
    b.appendChild(ok);
    b.appendChild(x);
    document.body.appendChild(b);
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
