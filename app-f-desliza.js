
/* LLV-DESLIZA: pista "Desliza" sobre las filas que se deslizan (v3, a nivel de pagina) */
(function () {
  function crear(fila) {
    var e = document.createElement("div");
    e.className = "llv-desliza";
    e.textContent = "Desliza ›";
    e.style.position = "fixed";
    e.style.right = "16px";
    e.style.left = "auto";
    e.style.zIndex = "2147483000";
    e._f = fila;
    document.body.appendChild(e);
    return e;
  }
  function una(fila) {
    var r = fila.getBoundingClientRect();
    var e = fila._llvHint;
    var sobra = fila.clientWidth > 0 && fila.scrollWidth > fila.clientWidth + 8 && fila.dataset.llvVisto !== "1";
    var visible = r.height > 0 && r.top > 100 && r.top < window.innerHeight - 220;
    if (sobra === false || visible === false) { if (e) e.style.display = "none"; return; }
    if (fila.dataset.llvEsc == null) {
      fila.dataset.llvEsc = "1";
      fila.addEventListener("scroll", function () {
        if (fila.scrollLeft < 12) return;
        fila.dataset.llvVisto = "1";
        if (fila._llvHint) { fila._llvHint.remove(); fila._llvHint = null; }
      }, { passive: true });
    }
    if (e == null || e.isConnected === false) { e = crear(fila); fila._llvHint = e; }
    e.style.display = "";
    e.style.top = Math.max(110, r.top - 34) + "px";
  }
  function revisar() {
    document.querySelectorAll(".llv-desliza").forEach(function (e) {
      if (e.parentElement !== document.body || e._f == null || e._f.isConnected === false) e.remove();
    });
    document.querySelectorAll(".comp-fila").forEach(una);
  }
  setInterval(revisar, 400);
  document.addEventListener("scroll", revisar, true);
  window.addEventListener("resize", revisar);
  setTimeout(revisar, 600);
})();
/* /LLV-DESLIZA */
