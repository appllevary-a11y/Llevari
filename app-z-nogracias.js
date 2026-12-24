;(function () {
  const cont = document.getElementById("modalDishOptions");
  if (!cont) return;
  function limpiar() {
    cont.querySelectorAll(".option-group-card").forEach(function (g) {
      const filas = Array.from(g.querySelectorAll(".option-row"));
      const no = filas.find(function (r) { return (r.getAttribute("data-nom") || "").toLowerCase() === "no gracias"; });
      const gratis = filas.find(function (r) { return r !== no && !r.querySelector(".opt-price"); });
      if (!no || !gratis) return;
      no.remove();
      if (!g.querySelector(".option-row.sel")) gratis.click();
    });
  }
  new MutationObserver(limpiar).observe(cont, { childList: true, subtree: true });
})();
