;(function () {
  try {
    if (sessionStorage.getItem("lvMismaVisita")) { sessionStorage.removeItem("lvMismaVisita"); return; }
    ["carrito", "lv_antojos", "lv_comps"].forEach(function (k) { localStorage.removeItem(k); });
    actualizarBadgeCarrito();
    if (tabActualIndex === 1) dibujarCarrito();
  } catch (e) {}
})();
