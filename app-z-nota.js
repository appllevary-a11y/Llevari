;(function () {
  const entrega = ["Llamar al llegar", "Tocar el portón"];
  const reglas = [["cebolla", "Sin cebolla"], ["chile", "Sin chile"], ["salsa", "Salsa aparte"], ["mayonesa", "Sin mayonesa"],
    ["tomate", "Sin tomate"], ["lechuga", "Sin lechuga"], ["crema", "Sin crema"], ["queso", "Sin queso"], ["hielo", "Sin hielo"]];
  function opciones() {
    const texto = leerCarrito().map(function (i) { return i.nombre + " " + i.ops; }).join(" ").toLowerCase();
    const p = " " + texto.replace(/[^a-z0-9áéíóúñ]+/g, " ") + " ";
    const lista = reglas.filter(function (r) { return p.indexOf(" " + r[0]) >= 0; }).map(function (r) { return r[1]; });
    if (/ (café|cafe|capuchino|latte|mocha|té|tea|licuado) /.test(p)) lista.push("Sin azúcar");
    return lista.concat(entrega);
  }
  function partes(t) { return t.value.split(",").map(function (s) { return s.trim(); }).filter(Boolean); }
  function revisar() {
    const viejo = Array.from(document.querySelectorAll("button")).find(function (b) {
      return !b.dataset.lvn && b.textContent.replace("✓ ", "") === "Llamar al llegar";
    });
    let fila = document.querySelector("[data-lvfila]");
    if (viejo) {
      const original = viejo.parentNode;
      let caja = original;
      while (caja && !caja.querySelector("textarea")) caja = caja.parentNode;
      if (caja && !original.dataset.lvoculto) {
        original.dataset.lvoculto = "1";
        fila = document.createElement("div");
        fila.dataset.lvfila = "1";
        fila.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin:10px 0";
        original.before(fila);
        original.style.display = "none";
        const t = caja.querySelector("textarea");
        t.addEventListener("input", revisar);
        fila.lvCampo = t;
      }
    }
    if (!fila || !fila.lvCampo) return;
    const t = fila.lvCampo, puestas = partes(t), ops = opciones();
    const firma = ops.join() + "|" + puestas.join();
    if (fila.lvFirma === firma) return;
    fila.lvFirma = firma;
    fila.innerHTML = "";
    ops.forEach(function (op) {
      const on = puestas.indexOf(op) >= 0;
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.lvn = "1"; b.dataset.on = on ? "1" : "0";
      b.textContent = (on ? "✓ " : "") + op;
      b.style.cssText = "border-radius:8px;padding:8px 13px;font-size:13px;font-weight:600;font-family:inherit;border:1px solid "
        + (on ? "#0028ff;background:#0028ff;color:#fff" : "#D5D8E2;background:transparent;color:#3A3F50");
      b.onclick = function () {
        const actuales = partes(t), k = actuales.indexOf(op);
        if (k >= 0) actuales.splice(k, 1); else actuales.push(op);
        t.value = actuales.join(", ");
        revisar();
      };
      fila.appendChild(b);
    });
  }
  let espera;
  new MutationObserver(function () {
    clearTimeout(espera);
    espera = setTimeout(revisar, 80);
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });
})();
