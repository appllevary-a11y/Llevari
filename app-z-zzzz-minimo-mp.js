/* LLV-MINIMO-MP: minimos en "Lo mas pedido" */
;(function () {
  const menus = {};
  function menu(rId) {
    if (!menus[rId]) {
      menus[rId] = db.collection("restaurantes").doc(rId).collection("productos").get();
      menus[rId].catch(function () { delete menus[rId]; });
    }
    return menus[rId];
  }
  function minimo(p, unit) {
    const km = kmHaciaSync(p.rLat, p.rLon);
    const kmMin = typeof cfgKmMinimo === "undefined" ? 5 : cfgKmMinimo;
    if (!(unit > 0) || unit >= 80 || !(Math.ceil(km) >= kmMin)) return 1;
    const otros = leerCarrito().filter(i => i.rId === p.rId)
      .reduce((a, i) => a + i.precio - (parseFloat(i.raw.split("||")[9]) || 0), 0);
    let n = 1;
    while (n < 5 && calcularTarifa(km, Math.round(otros + unit * n), 0).aumento > 0.8 * (otros + unit * n)) n++;
    return n;
  }
  function revisar() {
    document.querySelectorAll(".llv-mp-card").forEach(async function (k) {
      const p = k.llvP;
      if (!p) return;
      try {
        const hojas = Array.from(k.querySelectorAll("*")).filter(x => !x.children.length);
        const precio = k.llvPrecio || hojas.find(x => /^L\.\s*\d/.test(x.textContent.trim()));
        if (!precio) return;
        if (!k.llvPrecio) { k.llvPrecio = precio; k.llvOriginal = precio.textContent; }
        const textos = hojas.map(x => x.textContent.trim());
        let d = null;
        (await menu(p.rId)).forEach(doc => { const x = doc.data(); if (!d && textos.includes(String(x.nombre || "").trim())) d = x; });
        if (!d) return;
        const unit = Number(d.precio), n = minimo(p, unit);
        const nuevo = n > 1 ? n + " " + llvPalabra(d.nombre) + " · L. " + Math.round(precioVisible(unit * n, p.rLat, p.rLon)) : k.llvOriginal;
        if (precio.textContent !== nuevo) precio.textContent = nuevo;
      } catch (e) { console.warn("minimo mp", e); } finally { k.classList.add("llv-listo"); }
    });
  }
  setInterval(revisar, 200);
})();
/* LLV-PALABRA: nombre de la cantidad segun el producto */
function llvPalabra(nombre) {
  const n = String(nombre || "").toLowerCase();
  if (/\bcombos?\b/.test(n)) return "combos";
  if (/\b(pack|paquete)s?\b/.test(n)) return "packs";
  if (/\b(bebidas?|refrescos?|jugos?|sodas?|coca|pepsi|agua|caf[eé]|licuados?|horchata|chai|smoothie|frapp?[eé])(\s|$)/.test(n)) return "bebidas";
  return "unid.";
}
