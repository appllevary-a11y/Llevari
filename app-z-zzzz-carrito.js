/* LLV-SOLO-CARRITO: en el carrito se oculta el encabezado */
;(function () {
  var st = document.createElement("style");
  st.textContent = ".llv-oculto-carrito{display:none!important}";
  document.head.appendChild(st);
  function revisar() {
    var c = document.getElementById("contCarrito");
    var visible = !!c && c.getClientRects().length > 0 && c.textContent.trim() !== "";
    if (!visible) {
      document.querySelectorAll(".llv-oculto-carrito").forEach(function (x) { x.classList.remove("llv-oculto-carrito"); });
      return;
    }
    for (var el = c; el && el !== document.body; el = el.parentElement) {
      for (var s = el.previousElementSibling; s; s = s.previousElementSibling) {
        if (/^(SCRIPT|STYLE)$/.test(s.tagName) || s.classList.contains("llv-oculto-carrito")) continue;
        var pos = getComputedStyle(s).position, r = s.getBoundingClientRect();
        if (pos === "fixed" && !(r.height > 0 && r.height < 300 && r.top < 100)) continue;
        s.classList.add("llv-oculto-carrito");
      }
    }
  }
  setInterval(revisar, 200);
})();
