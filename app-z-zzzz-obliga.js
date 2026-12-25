/* LLV-OBLIGA2: el aviso de actualizar no se puede quitar */
;(function () {
  let capa = null;
  addEventListener("click", function (e) {
    if (!capa || !capa.contains(e.target)) return;
    const b = e.target.closest("button, a");
    if (b && /actualiza/i.test(b.textContent)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
  }, true);
  setInterval(function () {
    if (capa) {
      if (!capa.isConnected) document.body.appendChild(capa);
      return;
    }
    document.querySelectorAll("button, a, div, span").forEach(function (x) {
      if (x.children.length || x.textContent.trim() !== "Ahora no") return;
      let p = x.parentElement;
      while (p && p !== document.body && getComputedStyle(p).position !== "fixed") p = p.parentElement;
      if (!p || p === document.body || !/actualizar/i.test(p.textContent)) return;
      x.style.setProperty("display", "none", "important");
      capa = p;
    });
  }, 200);
})();
