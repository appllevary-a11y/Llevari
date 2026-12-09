/* LLV-FILTROS */
;(function () {
  var orden = "", abiertos = false, datos = {}, busy = false;
  var key = function (s) { return String(s || "").trim().toLowerCase(); };
  var CHIPS = [
    ["", "Todos"],
    ["cal", "⭐ Mejor calificados"],
    ["env", "🛵 Envío más bajo"],
    ["cerca", "📍 Más cercanos"]
  ];

  function info(card) {
    var h = card.querySelector("h4"), b = card.querySelector(".badge-status"), s = card.querySelector(".sub-muted");
    var d = datos[key(h && h.textContent)] || {};
    var m = s && s.textContent.match(/L\.\s*([\d.]+)/);
    var km = 999;
    try { km = kmHaciaSync(d.latitud || d.lat || 0, d.longitud || d.lon || 0); } catch (e) {}
    return {
      abierto: !!(b && b.classList.contains("abierto")),
      envio: m ? parseFloat(m[1]) : 9999,
      cal: d.calif_total > 0 ? d.calif_suma / d.calif_total : 0,
      n: d.calif_total || 0,
      km: isNaN(km) ? 999 : km,
      i: Number(card.dataset.llvi)
    };
  }

  function aplicar() {
    var grid = document.getElementById("gridTodosLocales");
    if (!grid || busy) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".rest-card-grid"));
    if (!cards.length) return;
    busy = true;
    cards.forEach(function (c, i) { if (!c.dataset.llvi) c.dataset.llvi = i; });
    var L = cards.map(function (c) { return { c: c, f: info(c) }; });
    L.sort(function (a, b) {
      var x = a.f, y = b.f, r = 0;
      if (orden === "cal") r = (y.cal - x.cal) || (y.n - x.n);
      else if (orden === "env") r = x.envio - y.envio;
      else if (orden === "cerca") r = x.km - y.km;
      return r || (x.i - y.i);
    });
    var visibles = 0;
    L.forEach(function (o) {
      var ocultar = abiertos && !o.f.abierto;
      o.c.style.display = ocultar ? "none" : "";
      if (!ocultar) visibles++;
      grid.appendChild(o.c);
    });
    var v = document.getElementById("llvSinRes");
    if (v) v.remove();
    if (!visibles) {
      v = document.createElement("div");
      v.id = "llvSinRes";
      v.style.cssText = "grid-column:1/-1;text-align:center;padding:24px;font-weight:700;opacity:.7";
      v.textContent = "No hay locales abiertos ahora.";
      grid.appendChild(v);
    }
    setTimeout(function () { busy = false; }, 0);
  }

  function pintarChips(bar) {
    bar.innerHTML = "";
    function chip(txt, on, fn) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = txt;
      b.style.cssText = "flex:0 0 auto;border:0;border-radius:20px;padding:9px 14px;font-size:14px;font-weight:700;white-space:nowrap;" +
        (on ? "background:#5B21B6;color:#fff" : "background:#EDE9FE;color:#5B21B6");
      b.onclick = fn;
      bar.appendChild(b);
    }
    CHIPS.forEach(function (c) {
      chip(c[1], orden === c[0], function () { orden = c[0]; pintarChips(bar); aplicar(); });
    });
    chip("🟢 Solo abiertos", abiertos, function () { abiertos = !abiertos; pintarChips(bar); aplicar(); });
  }

  function montar() {
    var grid = document.getElementById("gridTodosLocales");
    if (!grid || document.getElementById("llvFiltros")) return;
    var bar = document.createElement("div");
    bar.id = "llvFiltros";
    bar.style.cssText = "display:flex;gap:8px;overflow-x:auto;padding:4px 16px 12px";
    grid.parentNode.insertBefore(bar, grid);
    pintarChips(bar);
    new MutationObserver(function () { if (!busy) aplicar(); }).observe(grid, { childList: true });
    Promise.resolve(restaurantesRapido()).then(function (s) {
      s.forEach(function (d) { datos[key(d.data().nombre)] = d.data(); });
      aplicar();
    }).catch(function () {});
  }

  var _o = window.verTodosLosRestaurantes;
  window.verTodosLosRestaurantes = function () {
    var r = _o.apply(this, arguments);
    busy = false;
    montar();
    return r;
  };
})();
