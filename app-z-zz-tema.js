;(function () {
  function rgb(c) { return (c.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number); }
  function luz(c) { const v = rgb(c); return (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) / 255; }
  function visible(c) { const v = rgb(c); return v.length < 4 || v[3] > 0.5; }
  function azul(c) { const v = rgb(c); return visible(c) && v[2] > 150 && v[0] < 140 && v[1] < 100; }
  function oscuro() {
    const b = getComputedStyle(document.body);
    return visible(b.backgroundColor) ? luz(b.backgroundColor) < 0.4 : luz(b.color) > 0.6;
  }
  function poner(e, k, v) { e.style.setProperty(k, v, "important"); }
  function pintar(raiz, conFondo) {
    const t = oscuro()
      ? { panel: "#1d1c24", caja: "#2a2a31", boton: "#3a3a44", texto: "#f3f4f6", suave: "#9ca3af" }
      : { panel: "#ffffff", caja: "#f1f5f9", boton: "#e2e8f0", texto: "#111827", suave: "#64748b" };
    if (conFondo) poner(raiz, "background", t.panel);
    [raiz].concat(Array.from(raiz.querySelectorAll("*"))).forEach(function (e) {
      if (e.closest("svg")) return;
      const s = getComputedStyle(e);
      if (e.dataset.r) {
        const marcado = azul(s.backgroundColor);
        poner(e, "background", marcado ? "#0028ff" : "transparent");
        poner(e, "border", "2px solid " + (marcado ? "#0028ff" : "#64748b"));
        return;
      }
      if (azul(s.backgroundColor)) { poner(e, "color", "#fff"); return; }
      if (e !== raiz && visible(s.backgroundColor) && s.backgroundColor !== "rgba(0, 0, 0, 0)") {
        if (e.tagName === "BUTTON") poner(e, "background", t.boton);
        else if (e.tagName === "TEXTAREA" || e.querySelector("*")) poner(e, "background", t.caja);
      }
      const v = rgb(s.color);
      if (v[0] > 180 && v[1] < 80) return;
      poner(e, "color", e.tagName === "SMALL" ? t.suave : t.texto);
    });
  }
  function revisar() {
    const ok = document.querySelector("button[data-ok]");
    if (ok) pintar(ok.parentNode.parentNode, true);
    const salir = document.querySelector("#lvSalir > div");
    if (salir) pintar(salir, true);
    const nota = document.querySelector(".lv-nota");
    if (nota) pintar(nota, true);
    document.querySelectorAll("[data-lvvacio], [data-lv]").forEach(function (e) { pintar(e, false); });
  }
  new MutationObserver(revisar).observe(document.body, { childList: true, subtree: true });
})();
