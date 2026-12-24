/* LLV-REPETIR-INICIO: mantiene la tarjeta "Pedir de nuevo" en el inicio */
;(function () {
  var datos = null, t = 0, cargando = false;
  function traer() {
    try {
      if (cargando || (datos && Date.now() - t < 60000)) return;
      if (typeof db === "undefined" || !miTelefono) return;
      cargando = true;
      db.collection("clientes").doc(miTelefono).collection("mis_pedidos").orderBy("timestamp", "desc").limit(1).get()
        .then(function (s) { if (!s.empty) { var d = s.docs[0].data(); if (datos && (datos.nombre_plato !== d.nombre_plato || datos.restaurante_nombre !== d.restaurante_nombre)) document.querySelectorAll(".llv-repetir").forEach(function (x) { x.remove(); }); datos = d; t = Date.now(); try { localStorage.setItem("llvUlt", JSON.stringify({ tel: miTelefono, d: d })); } catch (e) {} } })
        .catch(function () {})
        .then(function () { cargando = false; });
    } catch (e) { cargando = false; }
  }
  function pintar() {
    try {
      var cont = document.getElementById("contRestaurantes");
      if (!cont) return;
      var hero = cont.querySelector(".hero-slider-wrap");
      if (!hero) return;
      if (!datos) { try { var g = JSON.parse(localStorage.getItem("llvUlt")); if (g && g.tel === miTelefono) datos = g.d; } catch (e) {} } traer(); if (!datos) return;
      var ya = cont.querySelectorAll(".llv-repetir"); if (ya.length) { for (var k = 1; k < ya.length; k++) ya[k].remove(); return; }
      var c = document.createElement("div");
      c.className = "llv-repetir";
      c.innerHTML = '<div class="llv-rep-ico"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg></div><div class="llv-rep-txt"><small>PEDIR DE NUEVO</small><b>' + esc(datos.restaurante_nombre || "") + '</b><span>' + esc(String(datos.nombre_plato || "").split("\n")[0]) + '</span></div><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
      c.onclick = function () { if (window.llvRepetir) window.llvRepetir(); };
      hero.insertAdjacentElement("afterend", c);
    } catch (e) {}
  }
  setInterval(pintar, 200);
})();
