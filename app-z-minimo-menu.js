;(function () {
  let minimo = 1;
  function calcular() {
    const d = currentDishData, unit = currentDishBasePrice;
    const km = kmHaciaSync(d.rLat, d.rLon);
    const kmMin = typeof cfgKmMinimo === "undefined" ? 5 : cfgKmMinimo;
    if (!(unit > 0) || unit >= 80 || !(Math.ceil(km) >= kmMin)) return 1;
    const otros = leerCarrito().filter(function (i) { return i.rId === d.rId; })
      .reduce(function (a, i) { return a + i.precio - (parseFloat(i.raw.split("||")[9]) || 0); }, 0);
    let n = 1;
    while (n < 5 && calcularTarifa(km, Math.round(otros + unit * n), 0).aumento > 0.8 * (otros + unit * n)) n++;
    return n;
  }
  function boton() {
    const b = document.getElementById("btnDishMinus");
    if (b) b.style.visibility = minimo > 1 && currentDishQty <= minimo ? "hidden" : "";
  }
  const antes = mostrarPlatoPro;
  mostrarPlatoPro = function () {
    minimo = 1;
    const r = antes.apply(this, arguments);
    setTimeout(function () {
      try { minimo = calcular(); } catch (e) { console.warn("minimo", e); }
      if (currentDishQty < minimo) {
        currentDishQty = minimo;
        refrescarCantidadPlato();
        document.getElementById("txtDishQty").click();
        toast("Pedido mínimo: " + minimo + " unidades por la distancia");
      }
      boton();
    }, 150);
    return r;
  };
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    if (e.target.closest("#btnDishMinus") && currentDishQty <= minimo) {
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    setTimeout(boton, 0);
  }, true);
})();
