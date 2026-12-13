/* LLV-TEMPORADA-V2: decoración de temporada con animaciones CSS */
(function () {
  if (window.__llvTemporada) return;
  window.__llvTemporada = true;
  var LS = "llv_temporada_cfg", cont = null, actual = null;
  function hoyMD() {
    var f = new Date(), m = f.getMonth() + 1, d = f.getDate();
    return (m < 10 ? "0" : "") + m + "-" + (d < 10 ? "0" : "") + d;
  }
  function elegir(cfg) {
    var modo = cfg.modo || "auto";
    if (modo === "apagado" || !cfg.temporadas) return null;
    var hoy = hoyMD();
    for (var i = 0; i < cfg.temporadas.length; i++) {
      var t = cfg.temporadas[i];
      if (modo !== "auto") { if (t.id === modo) return t; continue; }
      var d = t.desde, h = t.hasta;
      var en = d <= h ? (hoy >= d && hoy <= h) : (hoy >= d || hoy <= h);
      if (en) return t;
    }
    return null;
  }
  function estilo() {
    if (document.getElementById("llvTempCss")) return;
    var s = document.createElement("style");
    s.id = "llvTempCss";
    s.textContent =
      "#llvTemporada{position:fixed;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:9990;contain:strict}" +
      "#llvTemporada .p{position:absolute;top:0;will-change:transform;animation-timing-function:linear;animation-iteration-count:infinite}" +
      "#llvTemporada .s{display:block;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}" +
      "@keyframes llvCae{from{transform:translate3d(0,-12vh,0)}to{transform:translate3d(0,112vh,0)}}" +
      "@keyframes llvSube{from{transform:translate3d(0,112vh,0)}to{transform:translate3d(0,-12vh,0)}}" +
      "@keyframes llvSway{from{transform:translate3d(-18px,0,0)}to{transform:translate3d(18px,0,0)}}";
    document.head.appendChild(s);
  }
  function parar() {
    if (cont && cont.parentNode) cont.parentNode.removeChild(cont);
    cont = null;
  }
  function iniciar(t) {
    parar();
    if (!t || !t.emojis || !t.emojis.length) return;
    estilo();
    actual = t;
    var sube = t.efecto === "flotar", n = Math.min(t.cantidad || 24, 40), h = innerHeight;
    cont = document.createElement("div");
    cont.id = "llvTemporada";
    for (var i = 0; i < n; i++) {
      var v = 30 + Math.random() * 50, dur = (h * 1.24) / v;
      var p = document.createElement("div");
      p.className = "p";
      p.style.left = (Math.random() * 96) + "%";
      p.style.animationName = sube ? "llvSube" : "llvCae";
      p.style.animationDuration = dur + "s";
      p.style.animationDelay = "-" + (Math.random() * dur) + "s";
      p.style.opacity = String(0.55 + Math.random() * 0.4);
      var s = document.createElement("span");
      s.className = "s";
      s.textContent = t.emojis[Math.floor(Math.random() * t.emojis.length)];
      s.style.fontSize = (12 + Math.random() * 14) + "px";
      s.style.animationName = "llvSway";
      s.style.animationDuration = (2.2 + Math.random() * 2.5) + "s";
      p.appendChild(s);
      cont.appendChild(p);
    }
    document.body.appendChild(cont);
  }
  function aplicar(txt) {
    try {
      var t = elegir(JSON.parse(txt));
      if (!t) { actual = null; parar(); return; }
      if (actual && actual.id === t.id && cont && cont.parentNode) return;
      iniciar(t);
    } catch (e) {}
  }
  function cargar() {
    try { aplicar(localStorage.getItem(LS) || ""); } catch (e) {}
    fetch("temporada.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : Promise.reject(); })
      .then(function (txt) {
        JSON.parse(txt);
        try {
          if (localStorage.getItem(LS) !== txt) localStorage.setItem(LS, txt);
        } catch (e) {}
        aplicar(txt);
      })
      .catch(function () {});
  }
  function arrancar() {
    cargar();
    setInterval(function () { try { aplicar(localStorage.getItem(LS) || ""); } catch (e) {} }, 600000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) cargar(); });
  }
  if (document.body) arrancar(); else document.addEventListener("DOMContentLoaded", arrancar);
})();
