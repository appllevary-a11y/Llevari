window.lvElegir = function (rId, p, q, linea, poner) {
  if (p.sel || q < 1 || String(p.o || "").indexOf(":") < 0) return false;
  const grupos = String(p.o).split("/").map(function (g) {
    const pt = g.split(":");
    const ops = (pt[1] || "").split(",").map(function (o) {
      const se = o.split("+");
      return { n: se[0].trim(), x: parseFloat((se[1] || "").replace(/[^0-9.]/g, "")) || 0 };
    }).filter(function (o) { return o.n; });
    const opcional = ops.some(function (o) { return o.x > 0; });
    return { g: pt[0].trim(), ops: ops, opc: opcional };
  }).filter(function (g) { return g.ops.length; });
  if (grupos.length === 0) return false;
  let n = q;
  const previo = linea ? linea.raw.split("||")[4] : "";
  grupos.forEach(function (g) {
    g.c = g.ops.map(function () { return 0; });
    previo.split(" + ").forEach(function (parte) {
      const m = parte.match(/^(\d+)×\s*(.*)$/);
      const veces = m ? +m[1] : 1, texto = (m ? m[2] : parte).split(" / ");
      g.ops.forEach(function (o, k) { if (texto.indexOf(g.g + ": " + o.n) >= 0) g.c[k] += veces; });
    });
  });
  const suma = function (g) { return g.c.reduce(function (a, b) { return a + b; }, 0); };
  const f = document.createElement("div");
  f.style.cssText = "position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center";
  document.body.appendChild(f);
  const redondo = "width:38px;height:38px;border:0;border-radius:50%;background:#fff;font-size:20px;color:#1f2937";
  const paso = function (d, v) {
    return '<span style="display:flex;align-items:center;gap:6px"><button data-d="' + d + '|-1" style="' + redondo + '">−</button><b style="min-width:20px;text-align:center">' + v + '</b><button data-d="' + d + '|1" style="' + redondo + '">+</button></span>';
  };
  const extra = function () {
    return grupos.reduce(function (t, g) { return t + g.ops.reduce(function (a, o, k) { return a + o.x * g.c[k]; }, 0); }, 0);
  };
  const listo = function () { return grupos.every(function (g) { return g.opc ? suma(g) <= n : suma(g) === n; }); };
  function pintar() {
    let h = '<div style="width:100%;max-width:480px;max-height:85vh;display:flex;flex-direction:column;background:#fff;color:#1f2937;border-radius:28px 28px 0 0;padding:20px">'
      + '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:20px">' + p.n + '</b><button data-c="1" style="' + redondo + ';background:#f1f5f9">×</button></div><div style="overflow:auto">';
    grupos.forEach(function (g, i) {
      h += '<div style="background:#f1f5f9;border-radius:20px;padding:12px 14px;margin-top:14px"><div style="display:flex;justify-content:space-between"><b>' + g.g + '</b><small>' + suma(g) + " de " + n + (g.opc ? " (opcional)" : "") + "</small></div>";
      g.ops.forEach(function (o, k) {
        h += '<div style="display:flex;justify-content:space-between;align-items:center;min-height:50px"><span>' + o.n + (o.x ? " <small>+ L. " + o.x.toFixed(2) + "</small>" : "") + "</span>";
        if (n === 1) h += '<button data-r="' + i + "|" + k + '" style="width:26px;height:26px;border-radius:50%;border:2px solid ' + (g.c[k] ? "#0028ff;background:#0028ff" : "#334155;background:#fff") + '"></button>';
        else h += paso(i + "|" + k, g.c[k]);
        h += "</div>";
      });
      h += "</div>";
    });
    h += '</div><div style="display:flex;gap:12px;align-items:center;margin-top:14px"><span style="background:#f1f5f9;border-radius:27px;padding:8px">' + paso("q", n) + "</span>"
      + '<button data-ok="1" style="flex:1;height:54px;border:0;border-radius:27px;background:#0028ff;color:#fff;font-weight:700;font-size:16px;opacity:' + (listo() ? 1 : .5) + '">Agregar  L. ' + (p.p * n + extra()).toFixed(2) + "</button></div></div>";
    f.innerHTML = h;
  }
  f.onclick = function (e) {
    const b = e.target.closest("button");
    if (e.target === f || (b && b.dataset.c)) { f.remove(); return; }
    if (b === null) return;
    if (b.dataset.r) {
      const r = b.dataset.r.split("|"), g = grupos[r[0]], estaba = g.c[r[1]];
      g.c = g.c.map(function () { return 0; });
      g.c[r[1]] = g.opc && estaba ? 0 : 1;
    } else if (b.dataset.d) {
      const d = b.dataset.d.split("|");
      if (d[0] === "q") {
        n = Math.max(1, n + Number(d[1]));
        grupos.forEach(function (g) {
          for (let k = g.c.length - 1; k >= 0; k--) while (suma(g) > n && g.c[k] > 0) g.c[k]--;
        });
      } else {
        const g = grupos[d[0]], paso1 = Number(d[2] || d[1 + 1]);
        const k = Number(d[1]), cambio = paso1;
        if (cambio > 0 ? suma(g) < n : g.c[k] > 0) g.c[k] += cambio;
      }
    } else if (b.dataset.ok) {
      if (listo() === false) return;
      const juntos = {};
      for (let u = 0; u < n; u++) {
        const txt = grupos.map(function (g) {
          let resto = u;
          for (let k = 0; k < g.c.length; k++) { if (resto < g.c[k]) return g.g + ": " + g.ops[k].n; resto -= g.c[k]; }
          return "";
        }).filter(Boolean).join(" / ") || "Sin extras";
        juntos[txt] = (juntos[txt] || 0) + 1;
      }
      let ops = Object.keys(juntos).map(function (t) { return (n > 1 ? juntos[t] + "× " : "") + t; }).join(" + ");
      if (ops === "Sin extras") ops = "";
      f.remove();
      if (linea) guardarCarrito(leerCarrito().filter(function (i) { return i.raw !== linea.raw; }));
      p.sel = { q: n, ops: ops, extra: extra(), total: p.p * n + extra() };
      poner(p, n);
      p.sel = null;
      return;
    }
    pintar();
  };
  pintar();
  return true;
};
