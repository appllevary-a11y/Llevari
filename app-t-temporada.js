/* LLV-TEMPORADA-V1: decoración de temporada leída de temporada.json */
(function () {
  if (window.__llvTemporada) return;
  window.__llvTemporada = true;
  var LS = "llv_temporada_cfg", cv = null, ctx = null, ps = [], raf = 0, actual = null, ult = 0, dpr = 1, sube = false;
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
  function parar() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (cv && cv.parentNode) cv.parentNode.removeChild(cv);
    cv = null; ctx = null; ps = [];
  }
  function nueva(p, w, h, aleat) {
    p.x = Math.random() * w;
    p.s = 12 + Math.random() * 14;
    p.v = 30 + Math.random() * 50;
    p.ph = Math.random() * 6.28;
    p.a = 0.55 + Math.random() * 0.4;
    p.e = Math.floor(Math.random() * actual.emojis.length);
    p.y = aleat ? Math.random() * h : (sube ? h + p.s : -p.s);
  }
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    if (!cv || ts - ult < 32) return;
    var dt = Math.min(0.1, (ts - ult) / 1000);
    ult = ts;
    var w = innerWidth, h = innerHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      p.y += (sube ? -1 : 1) * p.v * dt;
      p.ph += dt * 1.4;
      p.x += Math.sin(p.ph) * 22 * dt;
      if (sube ? p.y < -p.s : p.y > h + p.s) nueva(p, w, h, false);
      ctx.globalAlpha = p.a;
      ctx.font = p.s + "px sans-serif";
      ctx.fillText(actual.emojis[p.e], p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }
  function iniciar(t) {
    parar();
    if (!t || !t.emojis || !t.emojis.length) return;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    actual = t;
    sube = t.efecto === "flotar";
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv = document.createElement("canvas");
    cv.id = "llvTemporada";
    cv.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:9990";
    document.body.appendChild(cv);
    ctx = cv.getContext("2d");
    var n = Math.min(t.cantidad || 24, 40);
    for (var i = 0; i < n; i++) { var p = {}; nueva(p, innerWidth, innerHeight, true); ps.push(p); }
    ult = 0;
    raf = requestAnimationFrame(frame);
  }
  function aplicar(txt) {
    try {
      var t = elegir(JSON.parse(txt));
      if (!t) { actual = null; parar(); return; }
      if (actual && actual.id === t.id && cv) return;
      iniciar(t);
    } catch (e) {}
  }
  function cargar() {
    try { aplicar(localStorage.getItem(LS) || ""); } catch (e) {}
    fetch("temporada.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : Promise.reject(); })
      .then(function (txt) {
        JSON.parse(txt);
        try { localStorage.setItem(LS, txt); } catch (e) {}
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
