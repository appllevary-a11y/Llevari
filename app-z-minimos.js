;(function () {
  const cont = document.getElementById("contCarrito");
  if (!cont) return;
  function extraLibre(rId, nombre) {
    let comps = [];
    try { comps = JSON.parse(localStorage.getItem("lv_comps")) || []; } catch (e) {}
    return esAntojo({ rId: rId, nombre: nombre }) || comps.indexOf(claveAntojo(rId, nombre)) >= 0;
  }
  function aplicar() {
    const items = leerCarrito();
    const kmMin = typeof cfgKmMinimo === "undefined" ? 5 : cfgKmMinimo;
    let cambio = false;
    items.forEach(function (it, i) {
      const p = it.raw.split("||");
      const qty = parseInt(p[2], 10) || 1, ex = parseFloat(p[9]) || 0;
      const unit = (parseFloat(p[3]) - ex) / qty;
      const km = kmHaciaSync(it.lat, it.lon);
      if (!(unit > 0) || unit >= 80 || !(Math.ceil(km) >= kmMin)) return;
      let otros = 0, hay = false;
      items.forEach(function (o, j) {
        if (j === i || o.rId !== it.rId || extraLibre(o.rId, o.nombre)) return;
        otros += o.precio - (parseFloat(o.raw.split("||")[9]) || 0);
        hay = true;
      });
      if (hay && extraLibre(it.rId, it.nombre)) return;
      let n = 1;
      while (n < 5 && calcularTarifa(km, Math.round(otros + unit * n), 0).aumento > 0.8 * (otros + unit * n)) n++;
      if (qty >= n) return;
      p[2] = n + "x " + p[2].replace(/^\d+x\s*/, "");
      p[3] = (unit * n + ex * n / qty).toFixed(2);
      if (ex) p[9] = (ex * n / qty).toFixed(2);
      p[4] = p[4].replace(/^(\d+)× /, function (m, c) { return (Number(c) + n - qty) + "× "; });
      it.raw = p.join("||");
      cambio = true;
      toast("Pedido mínimo: " + n + " unidades por la distancia");
    });
    if (cambio) { guardarCarrito(items); dibujarCarrito(); }
  }
  let espera;
  new MutationObserver(function () {
    clearTimeout(espera);
    espera = setTimeout(aplicar, 150);
  }).observe(cont, { childList: true, subtree: true });
})();
