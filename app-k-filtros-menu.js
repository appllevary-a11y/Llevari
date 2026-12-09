/* LLV-FILTROS-MENU */
;(function () {
  var orden = "", foto = false, lista = null, busy = false, t = 0;

  function precio(r) {
    var p = r.querySelector(".product-price");
    var n = p ? parseFloat(p.textContent.replace(/[^\d.]/g, "")) : NaN;
    return isNaN(n) ? 0 : n;
  }

  function aplicar() {
    var l = document.getElementById("listMenuPlatos");
    if (!l) return;
    var rows = Array.prototype.slice.call(l.querySelectorAll(":scope > .product-row-card"));
    if (!rows.length) return;
    busy = true;
    rows.forEach(function (r, i) { if (!r.dataset.llvi) r.dataset.llvi = i; });
    rows.sort(function (a, b) {
      var d = 0;
      if (orden === "menor") d = precio(a) - precio(b);
      else if (orden === "mayor") d = precio(b) - precio(a);
      return d || (a.dataset.llvi - b.dataset.llvi);
    });
    rows.forEach(function (r) {
      var sin = foto && !r.querySelector(".product-thumb-box img");
      if (sin) { r.style.display = "none"; r.dataset.llvh = "1"; }
      else if (r.dataset.llvh) { r.style.display = ""; delete r.dataset.llvh; }
      l.appendChild(r);
    });
    setTimeout(function () { busy = false; }, 0);
  }

  function chips(bar) {
    bar.innerHTML = "";
    function chip(txt, on, fn) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = txt;
      b.style.cssText = "flex:0 0 auto;border:0;border-radius:20px;padding:8px 14px;font-size:14px;font-weight:700;white-space:nowrap;" +
        (on ? "background:#5B21B6;color:#fff" : "background:#EDE9FE;color:#5B21B6");
      b.onclick = fn;
      bar.appendChild(b);
    }
    [["", "Todos"], ["menor", "💲 Precio menor"], ["mayor", "💰 Precio mayor"]].forEach(function (c) {
      chip(c[1], orden === c[0], function () { orden = c[0]; chips(bar); aplicar(); });
    });
    chip("📷 Con foto", foto, function () { foto = !foto; chips(bar); aplicar(); });
  }

  function revisar() {
    t = 0;
    var l = document.getElementById("listMenuPlatos");
    if (!l || !l.querySelector(".product-row-card")) return;
    if (l !== lista || !document.getElementById("llvFiltrosMenu")) {
      var viejo = document.getElementById("llvFiltrosMenu");
      if (viejo) viejo.remove();
      lista = l;
      orden = "";
      foto = false;
      var bar = document.createElement("div");
      bar.id = "llvFiltrosMenu";
      bar.style.cssText = "display:flex;gap:8px;overflow-x:auto;padding:4px 0 12px";
      l.parentNode.insertBefore(bar, l);
      chips(bar);
    }
    if (orden || foto) aplicar();
  }

  new MutationObserver(function () {
    if (busy || t || !document.getElementById("listMenuPlatos")) return;
    t = setTimeout(revisar, 250);
  }).observe(document.body, { childList: true, subtree: true });
})();
