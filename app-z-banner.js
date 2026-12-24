;(function () {
  const antes = seleccionarUbicacion;
  seleccionarUbicacion = function () {
    try { S.hist = []; S.idx = -1; } catch (e) {}
    document.querySelectorAll("#contRestaurantes .hero-slider-wrap").forEach(function (w) { w.remove(); });
    const r = antes.apply(this, arguments);
    setTimeout(function () {
      if (tabActualIndex === 0 && !document.querySelector("#contRestaurantes .hero-slider-wrap")) cargarInicioPrincipal();
    }, 300);
    return r;
  };
})();
