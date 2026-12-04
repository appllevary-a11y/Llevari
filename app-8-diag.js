
/* LLV-DIAG-ESTADO: diagnostico temporal */
(function () {
  var prev = {}, primera = true, un = null;
  function msg(t) {
    try {
      var d = document.createElement("div");
      d.style.cssText = "position:fixed;left:10px;right:10px;top:70px;z-index:2147483000;background:#111;color:#fff;padding:10px 12px;border-radius:12px;font:600 13px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.4)";
      d.textContent = t; document.body.appendChild(d);
      setTimeout(function () { d.remove(); }, 7000);
    } catch (e) {}
  }
  function tarjeta(nombre) {
    var n = String(nombre || "").trim().toLowerCase(), r = [];
    document.querySelectorAll(".rest-card-big, .rest-card-grid").forEach(function (c) {
      var h = c.querySelector("h4"), b = c.querySelector(".badge-status");
      if (h && b && h.textContent.trim().toLowerCase() === n) r.push(b.textContent.trim());
    });
    return r;
  }
  function iniciar() {
    if (un) return;
    try {
      un = db.collection("restaurantes").onSnapshot(function (snap) {
        var cambios = [];
        snap.docs.forEach(function (d) {
          var x = d.data() || {}, e = String(x.estado || "").toUpperCase();
          if (!primera && prev[d.id] !== undefined && prev[d.id] !== e) cambios.push({ n: x.nombre || d.id, e: e });
          prev[d.id] = e;
        });
        if (primera) { primera = false; msg("Diag activo: " + snap.size + " locales"); return; }
        cambios.forEach(function (c) {
          msg("1) Llego a la pagina: " + c.n + " ahora " + c.e);
          setTimeout(function () {
            var t = tarjeta(c.n);
            msg("2) " + (t.length ? "La tarjeta dice: " + t.join(", ") : "No encontre la tarjeta por nombre"));
          }, 3000);
        });
      }, function (err) { msg("Error del aviso en vivo: " + (err && err.code)); });
    } catch (e) {}
  }
  try { auth.onAuthStateChanged(function (u) { if (u) iniciar(); }); } catch (e) {}
})();
/* /LLV-DIAG-ESTADO */
