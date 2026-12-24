;(function () {
  document.addEventListener("click", function (e) {
    const b = e.target.closest && e.target.closest("button.no, button.x");
    if (!b) return;
    const caja = b.closest(".h");
    const titulo = caja && caja.querySelector(".t span");
    if (!titulo || titulo.textContent.indexOf("ltima sugerencia") < 0) return;
    e.stopPropagation();
    e.preventDefault();
    caja.parentNode.remove();
    cambiarTab(1);
    dibujarCarrito();
  }, true);
})();
