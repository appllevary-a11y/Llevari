
/* LLV-DESLIZA v4: flecha al borde de la fila; al tocarla, la fila se desliza */
(function () {
  function flecha(fila) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "llv-flecha";
    b.setAttribute("aria-label", "Ver más");
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
    ["touchstart", "pointerdown", "mousedown"].forEach(function (ev) {
      b.addEventListener(ev, function (e) { e.stopPropagation(); }, ev === "touchstart" ? { passive: true } : false);
    });
    b.addEventListener("click", function (e) {
      e.stopPropagation(); e.preventDefault();
      var paso = Math.round(fila.clientWidth * 0.75);
      try { fila.scrollBy({ left: paso, behavior: "smooth" }); } catch (x) { fila.scrollLeft += paso; }
    });
    b._f = fila;
    document.body.appendChild(b);
    return b;
  }
  function una(fila) {
    var r = fila.getBoundingClientRect();
    var hay = fila.clientWidth > 0 && fila.scrollWidth - fila.clientWidth - fila.scrollLeft > 12;
    var c = r.top + r.height / 2;
    var ver = r.height > 0 && c > 120 && c < window.innerHeight - 230;
    var e = fila._llvF;
    if (hay === false || ver === false) { if (e) e.style.display = "none"; return; }
    if (e == null || e.isConnected === false) { e = flecha(fila); fila._llvF = e; }
    e.style.display = "flex";
    e.style.top = Math.max(120, Math.round(r.top - 15)) + "px";
  }
  function revisar() {
    document.querySelectorAll(".llv-flecha, .llv-desliza").forEach(function (e) {
      if (e.className.indexOf("llv-desliza") >= 0 || e._f == null || e._f.isConnected === false) e.remove();
    });
    document.querySelectorAll(".comp-fila").forEach(una);
  }
  setInterval(revisar, 400);
  document.addEventListener("scroll", revisar, true);
  window.addEventListener("resize", revisar);
  setTimeout(revisar, 600);
})();
/* /LLV-DESLIZA */
