;(function () {
  const grupos = function () { return Array.from(document.querySelectorAll("#modalDishOptions .option-group-card")); };
  const filas = function (g) { return Array.from(g.querySelectorAll(".option-row")); };
  const num = function (r) { return Number(r.dataset.n || 0); };
  const suma = function (g) { return filas(g).reduce(function (a, r) { return a + num(r); }, 0); };
  const precio = function (r) { const p = r.querySelector(".opt-price"); return p ? parseFloat(p.textContent.replace("+ L.", "")) || 0 : 0; };
  const bebidas = function () { return Object.values(window.llvSelGet ? window.llvSelGet() : {}).reduce(function (a, v) { return a + Number(v); }, 0); };
  const marcar = function (g, fila) { filas(g).forEach(function (r) { r.classList.toggle("sel", r === fila); }); };
  const poner = function (e, t) { if (e.textContent !== t) e.textContent = t; };
  const marcada = function (g) { return filas(g).find(function (r) { return num(r) > 0; }); };

  const s = document.createElement("style");
  const c = "#modalDishOptions .option-group-card.lv-card";
  s.textContent = c + "{background:rgba(127,127,127,.12)!important;border:0!important;border-radius:22px!important;padding:18px 16px 8px!important;margin:12px 0!important}"
    + c + ">:not(.option-row):not([data-lvhd]){display:none!important}"
    + c + " [data-lvhd] div{display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:700;text-transform:uppercase}"
    + c + " [data-lvhd] em{font-style:normal;font-size:12px;text-transform:none;color:#fff;border-radius:20px;padding:5px 12px}"
    + c + " [data-lvhd] small{display:block;font-size:12px;opacity:.6;margin-top:10px}"
    + c + " .option-row{display:flex!important;align-items:center!important;gap:12px!important;min-height:60px!important;margin:0!important;padding:6px 0!important;background:transparent!important;border:0!important;box-shadow:none!important}"
    + c + " .opt-name{order:1;flex:1!important;text-align:left!important;margin:0!important}"
    + c + " .opt-price{order:2;margin:0!important;white-space:nowrap;font-weight:700;color:#4d6bff!important}"
    + c + " .opt-radio{order:3;box-sizing:border-box!important;width:28px!important;height:28px!important;min-width:28px;margin:0!important;border-radius:50%!important;border:2px solid #475569!important;background:transparent!important;box-shadow:none!important}"
    + c + " .option-row.sel .opt-radio{background:#0028ff!important;border-color:#0028ff!important}"
    + c + " .opt-radio::before," + c + " .opt-radio::after{display:none!important}"
    + c + " [data-lvp]{order:4;display:flex;align-items:center}"
    + c + " [data-lvp] button{width:36px;height:40px;border:0;background:transparent;color:inherit;font-size:22px;font-weight:700;padding:0}"
    + c + " [data-lvp] b{min-width:30px;text-align:center}"
    + c + ".lv-multi .opt-radio{display:none!important}";
  document.head.appendChild(s);

  function cabecera() {
    grupos().forEach(function (g) {
      let h = g.querySelector("[data-lvhd]");
      if (!h) {
        h = document.createElement("span");
        h.dataset.lvhd = "1";
        h.style.display = "block";
        h.innerHTML = "<div><span></span><em></em></div><small>Elige 1 opción</small>";
        h.querySelector("span").textContent = g.getAttribute("data-grupo");
        g.prepend(h);
        g.classList.add("lv-card");
      }
      const n = currentDishQty, multi = !!g.dataset.lvini;
      const ok = multi ? suma(g) === n : !!g.querySelector(".option-row.sel");
      const e = h.querySelector("em");
      poner(e, ok ? "Completado" : (multi ? suma(g) + " de " + n : "Requerido"));
      const color = ok ? "#16a34a" : "#0f172a";
      if (e.dataset.c !== color) { e.dataset.c = color; e.style.background = color; }
    });
  }
  function ajustar() {
    if (currentDishQty < 2 || !grupos().some(function (g) { return g.dataset.lvini; })) return;
    let total = 0;
    grupos().forEach(function (g) { filas(g).forEach(function (r) { total += num(r) * precio(r); }); });
    currentDishExtra = bebidas() + total / currentDishQty;
  }
  function preparar(g) {
    if (g.dataset.lvini) return;
    g.dataset.lvini = "1";
    g.classList.add("lv-multi");
    filas(g).forEach(function (r) {
      r.dataset.n = r.classList.contains("sel") ? "1" : "0";
      const paso = document.createElement("span");
      paso.dataset.lvp = "1";
      paso.innerHTML = '<button type="button" data-d="-1">−</button><b></b><button type="button" data-d="1">+</button>';
      r.appendChild(paso);
    });
  }
  function sync() {
    const n = currentDishQty;
    let volvio = false;
    grupos().forEach(function (g) {
      if (n > 1) {
        preparar(g);
        filas(g).slice().reverse().forEach(function (r) { while (suma(g) > n && num(r) > 0) r.dataset.n = num(r) - 1; });
        filas(g).forEach(function (r) { poner(r.querySelector("[data-lvp] b"), String(num(r))); });
        marcar(g, marcada(g));
      } else if (g.dataset.lvini) {
        marcar(g, marcada(g));
        g.querySelectorAll("[data-lvp]").forEach(function (e) { e.remove(); });
        g.classList.remove("lv-multi");
        delete g.dataset.lvini;
        volvio = true;
      }
    });
    if (volvio) actualizarExtrasPlato();
    if (volvio || n > 1) recalcularModalPlato();
    cabecera();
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
          if (resto < num(r)) return true;
          resto -= num(r);
          return false;
        }));
      });
      const t = antesTexto() || "Sin extras";
      juntos[t] = (juntos[t] || 0) + 1;
    }
    window.llvSinBeb = previo;
    grupos().forEach(function (g) { marcar(g, marcada(g)); });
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
      const falta = grupos().find(function (g) { return g.dataset.lvini && suma(g) !== currentDishQty; });
      if (falta) {
        e.stopPropagation();
        e.preventDefault();
        alert("Completa las opciones de: " + falta.getAttribute("data-grupo"));
        return;
      }
    }
    setTimeout(sync, 0);
  }, true);

  const cont = document.getElementById("modalDishOptions");
  if (cont) new MutationObserver(cabecera).observe(cont, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
})();
