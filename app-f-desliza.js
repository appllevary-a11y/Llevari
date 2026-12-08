
/* LLV-DESLIZA: pista "Desliza ›" en las filas que se deslizan de lado */
(function () {
  var raf = 0;
  function pista(fila) {
    var p = fila.parentElement; if (!p) return;
    var h = p.querySelector(".llv-desliza");
    var sobra = fila.scrollWidth > fila.clientWidth + 8;
    if (!sobra || fila.dataset.llvVisto === "1") { if (h) h.remove(); return; }
    if (!fila.dataset.llvEsc) {
      fila.dataset.llvEsc = "1";
      fila.addEventListener("scroll", function () {
        if (fila.scrollLeft < 12) return;
        fila.dataset.llvVisto = "1";
        var x = p.querySelector(".llv-desliza");
        if (x) { x.classList.add("llv-off"); setTimeout(function () { if (x.parentNode) x.remove(); }, 300); }
      }, { passive: true });
    }
    if (!h) {
      if (getComputedStyle(p).position === "static") p.style.position = "relative";
      h = document.createElement("div"); h.className = "llv-desliza"; h.textContent = "Desliza ›";
      p.appendChild(h);
    }
    h.style.top = (fila.offsetTop - 2) + "px";
  }
  function revisar() {
    raf = 0;
    document.querySelectorAll(".comp-fila").forEach(pista);
  }
  function pedir() { if (!raf) raf = requestAnimationFrame(revisar); }
  try { new MutationObserver(pedir).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  window.addEventListener("resize", pedir);
  setTimeout(pedir, 800);
})();
/* /LLV-DESLIZA */
