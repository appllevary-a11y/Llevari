;(function () {
  const grupos = function () { return Array.from(document.querySelectorAll("#modalDishOptions .option-group-card")); };
  const filas = function (g) { return Array.from(g.querySelectorAll(".option-row")); };
  const libre = function (r) { return (r.getAttribute("data-nom") || "").toLowerCase() === "no gracias"; };
  const num = function (r) { return Number(r.dataset.n || 0); };
  const suma = function (g) { return filas(g).reduce(function (a, r) { return a + (libre(r) ? 0 : num(r)); }, 0); };
  const opcional = function (g) { return filas(g).some(function (r) { return libre(r) || r.querySelector(".opt-price"); }); };
  const precio = function (r) { const p = r.querySelector(".opt-price"); return p ? parseFloat(p.textContent.replace("+ L.", "")) || 0 : 0; };
  const bebidas = function () { return Object.values(window.llvSelGet ? window.llvSelGet() : {}).reduce(function (a, v) { return a + Number(v); }, 0); };
  const marcar = function (g, fila) { filas(g).forEach(function (r) { r.classList.toggle("sel", r === fila); }); };

  function ajustar() {
    if (currentDishQty < 2 || !grupos().some(function (g) { return g.dataset.lvini; })) return;
    let total = 0;
    grupos().forEach(function (g) { filas(g).forEach(function (r) { if (!libre(r)) total += num(r) * precio(r); }); });
    currentDishExtra = bebidas() + total / currentDishQty;
  }
  function preparar(g) {
    if (g.dataset.lvini) return;
    g.dataset.lvini = "1";
    filas(g).forEach(function (r) {
      r.dataset.n = r.classList.contains("sel") && !libre(r) ? "1" : "0";
      const paso = document.createElement("span");
      paso.dataset.lvp = "1";
      paso.style.cssText = "margin-left:auto;display:flex;align-items:center;gap:6px";
      const b = "width:36px;height:36px;border-radius:50%;border:1px solid #cbd5e1;background:#fff;color:#111827;font-size:20px";
      paso.innerHTML = '<button type="button" data-d="-1" style="' + b + '">−</button><b style="min-width:20px;text-align:center"></b><button type="button" data-d="1" style="' + b + '">+</button>';
      if (libre(r)) paso.style.visibility = "hidden";
      r.appendChild(paso);
    });
    const c = document.createElement("div");
    c.dataset.lvc = "1";
    c.style.cssText = "font-size:12px;font-weight:700;color:#0028ff;margin:4px 0";
    g.prepend(c);
  }
  function sync() {
    const n = currentDishQty;
    let cambio = false;
    grupos().forEach(function (g) {
      if (n > 1) {
        preparar(g);
        filas(g).slice().reverse().forEach(function (r) { while (suma(g) > n && num(r) > 0) r.dataset.n = num(r) - 1; });
        filas(g).forEach(function (r) {
          const t = r.querySelector("[data-lvp] b"), radio = r.querySelector(".opt-radio");
          if (t.textContent !== String(num(r))) t.textContent = num(r);
          if (radio) radio.style.display = "none";
        });
        const c = g.querySelector("[data-lvc]"), texto = suma(g) + " de " + n + (opcional(g) ? " (opcional)" : "");
        if (c.textContent !== texto) c.textContent = texto;
        marcar(g, filas(g).find(function (r) { return num(r) > 0; }));
      } else if (g.dataset.lvini) {
        marcar(g, filas(g).find(function (r) { return num(r) > 0; }));
        g.querySelectorAll("[data-lvp], [data-lvc]").forEach(function (e) { e.remove(); });
        g.querySelectorAll(".opt-radio").forEach(function (e) { e.style.display = ""; });
        delete g.dataset.lvini;
        cambio = true;
      }
    });
    if (cambio) actualizarExtrasPlato();
    if (cambio || n > 1) recalcularModalPlato();
  }

  const antesRecalc = recalcularModalPlato;
  recalcularModalPlato = function () { ajustar(); return antesRecalc.apply(this, arguments); };

  const antesTexto = opcionesElegidasTexto;
  opcionesElegidasTexto = function () {
    const n = currentDishQty;
    if (n < 2 || !grupos().some(function (g) { return g.dataset.lvini; })) return antesTexto.apply(this, arguments);
    const previo = window.llvSinBeb, todo = antesTexto();
    window.llvSinBeb = 1;
    const sinBebidas = antesTexto(), juntos = {};
    for (let u = 0; u < n; u++) {
      grupos().forEach(function (g) {
        let resto = u;
        marcar(g, filas(g).find(function (r) {
          if (libre(r)) return false;
          if (resto < num(r)) return true;
          resto -= num(r);
          return false;
        }));
      });
      const t = antesTexto() || "Sin extras";
      juntos[t] = (juntos[t] || 0) + 1;
    }
    window.llvSinBeb = previo;
    grupos().forEach(function (g) { marcar(g, filas(g).find(function (r) { return num(r) > 0; })); });
    return Object.keys(juntos).map(function (t) { return juntos[t] + "× " + t; }).join(" + ") + todo.slice(sinBebidas.length);
  };

  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    const fila = e.target.closest("#modalDishOptions .option-row");
    if (fila && currentDishQty > 1) {
      e.stopPropagation();
      e.preventDefault();
      const b = e.target.closest("button[data-d]");
      if (!b) return;
      const g = fila.closest(".option-group-card"), d = Number(b.dataset.d);
      if (d > 0 ? suma(g) < currentDishQty : num(fila) > 0) fila.dataset.n = num(fila) + d;
      sync();
      return;
    }
    const boton = e.target.closest("#modalPlatoPro button");
    if (boton && currentDishQty > 1 && /Agregar|Pedir|Ordenar/i.test(boton.textContent)) {
      const falta = grupos().find(function (g) { return !opcional(g) && suma(g) !== currentDishQty; });
      if (falta) {
        e.stopPropagation();
        e.preventDefault();
        alert("Completa las opciones de: " + falta.getAttribute("data-grupo"));
        return;
      }
    }
    setTimeout(sync, 0);
  }, true);
})();
