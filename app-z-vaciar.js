;(function () {
  try {
    if (sessionStorage.getItem("lvAbierta")) return;
    sessionStorage.setItem("lvAbierta", "1");
    localStorage.removeItem("carrito");
    actualizarBadgeCarrito();
  } catch (e) {}
})();
