
/* LLV-ESTADO-RAPIDO: abierto/cerrado en tarjetas, al instante */
(function () {
  var ES = {}, un = null, raf = 0;
  var norm = function (s) { return String(s || "").trim().toLowerCase(); };
  function pintar() {
    document.querySelectorAll(".rest-card-big, .rest-card-grid").forEach(function (card) {
      var h = card.querySelector("h4"), b = card.querySelector(".badge-status");
      if (!h || !b) return;
      var k = norm(h.textContent);
      if (!(k in ES)) return;
      var c = ES[k], cls = "badge-status " + (c ? "cerrado" : "abierto"), txt = c ? "🛑 CERRADO" : "🟢 ABIERTO";
      if (b.className !== cls) b.className = cls;
      if (b.textContent !== txt) b.textContent = txt;
      if (card.classList.contains("rest-card-big")) {
        var sub = card.querySelector(".rest-card-body .sub-muted"), fee = card.querySelector(".badge-fee");
        if (sub) {
          var t = c ? "No disponible" : (fee ? "⏱ 20-35 min • " + fee.textContent.trim() : null);
          if (t && sub.textContent !== t) sub.textContent = t;
        }
      }
    });
  }
  function aplicar(snap) {
    var m = {}, n = {};
    window.LLV_ESTADO = window.LLV_ESTADO || {};
    snap.forEach(function (d) {
      var x = d.data() || {}, k = norm(x.nombre), c = String(x.estado || "").trim().toUpperCase() === "CERRADO";
      n[k] = (n[k] || 0) + 1; m[k] = c;
      window.LLV_ESTADO[d.id] = { cerrado: c, nombre: x.nombre || "", logo: x.logoUrl || "" };
    });
    ES = {};
    for (var k in m) if (n[k] === 1) ES[k] = m[k];
    pintar();
  }
  function revisar() {
    if (document.visibilityState !== "visible" || !document.querySelector(".rest-card-big, .rest-card-grid")) return;
    try { db.collection("restaurantes").limit(1000).get({ source: "server" }).then(aplicar).catch(function () {}); } catch (e) {}
  }
  function iniciar() {
    if (un) return;
    try { un = db.collection("restaurantes").onSnapshot(function (s) { if (!(s.empty && s.metadata.fromCache)) aplicar(s); }, function () {}); } catch (e) {}
    revisar();
  }
  try { auth.onAuthStateChanged(function (u) { if (u) iniciar(); }); } catch (e) {}
  setInterval(revisar, 20000);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") revisar(); });
  window.addEventListener("online", revisar);
  try { new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; pintar(); }); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
})();
/* /LLV-ESTADO-RAPIDO */

/* LLV-PRODS-CACHE: productos del local en memoria (sugerencias rapidas) */
(function () {
  var M = {};
  window.llvProdsCache = function (rId) {
    var e = M[rId];
    var col = db.collection("restaurantes").doc(rId).collection("productos");
    var fresco = function () { return col.get().then(function (s) { M[rId] = { s: s, t: Date.now() }; return s; }); };
    if (e && Date.now() - e.t < 120000) return Promise.resolve(e.s);
    if (e) { fresco().catch(function () {}); return Promise.resolve(e.s); }
    return col.get({ source: "cache" }).then(function (c) {
      if (c && !c.empty) { fresco().catch(function () {}); return c; }
      return fresco();
    }).catch(function () { return fresco(); });
  };
})();
/* /LLV-PRODS-CACHE */

/* LLV-PRECARGA: calienta el cache de productos al abrir la pagina */
(function () {
  var hecho = false;
  function precargar() {
    if (hecho) return;
    try {
      if (typeof db === "undefined" || !window.llvProdsCache) return;
      hecho = true;
      db.collection("restaurantes").limit(12).get().then(function (s) {
        var i = 0;
        s.forEach(function (d) {
          setTimeout(function () { try { window.llvProdsCache(d.id).catch(function () {}); } catch (e) {} }, 300 * i++);
        });
      }).catch(function () { hecho = false; });
    } catch (e) { hecho = false; }
  }
  [1200, 3000, 6000, 10000].forEach(function (t) { setTimeout(precargar, t); });
})();
/* /LLV-PRECARGA */
