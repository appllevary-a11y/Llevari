/* LLV-FILTROS-MENU */
;(function () {
  var orden = "", lista = null, busy = false, t = 0;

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
    l.style.minHeight = l.offsetHeight + "px";
    var cur = Array.prototype.slice.call(l.querySelectorAll(":scope > .product-row-card"));
    rows.forEach(function (r, i) {
      r.style.setProperty("animation", "none", "important");
      r.style.setProperty("transition", "none", "important");
      if (cur[i] !== r) {
        l.insertBefore(r, cur[i]);
        cur.splice(cur.indexOf(r), 1);
        cur.splice(i, 0, r);
      }
    });
    requestAnimationFrame(function () { l.style.minHeight = ""; });
    setTimeout(function () { busy = false; }, 0);
  }

  function estilo(b, on) {
    var s = {
      "flex": "0 0 auto", "border": "0", "border-radius": "20px", "padding": "8px 14px",
      "font-size": "14px", "font-weight": "700", "white-space": "nowrap", "outline": "none",
      "box-shadow": "none", "transform": "none", "filter": "none", "min-width": "0",
      "-webkit-tap-highlight-color": "transparent", "touch-action": "manipulation",
      "background": on ? "#5B21B6" : "#EDE9FE", "color": on ? "#fff" : "#5B21B6"
    };
    for (var k in s) b.style.setProperty(k, s[k], "important");
  }

  function chips(bar) {
    bar.innerHTML = "";
    [["", "Todos"], ["menor", "💲 Precio menor"], ["mayor", "💰 Precio mayor"]].forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = c[1];
      estilo(b, orden === c[0]);
      b.onclick = function () {
        orden = c[0];
        b.blur();
        chips(bar);
        aplicar();
      };
      if (!bar.firstChild) b.style.setProperty("margin-left", "auto", "important");
      if (c[0] === "mayor") b.style.setProperty("margin-right", "auto", "important");
      bar.appendChild(b);
    });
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
      var bar = document.createElement("div");
      bar.id = "llvFiltrosMenu";
      bar.style.cssText = "display:flex;gap:8px;overflow-x:auto;padding:4px 0 12px";
      l.parentNode.insertBefore(bar, l);
      chips(bar);
    }
    if (orden) aplicar();
  }

  new MutationObserver(function () {
    if (busy || t || !document.getElementById("listMenuPlatos")) return;
    t = setTimeout(revisar, 250);
  }).observe(document.body, { childList: true, subtree: true });
})();
