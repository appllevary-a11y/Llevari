;(function () {
  function crear(tag, estilo, texto) {
    const e = document.createElement(tag);
    e.style.cssText = estilo;
    e.textContent = texto;
    return e;
  }
  function ordenar(el) {
    const clave = el.textContent;
    if (el.lvClave === clave) return;
    el.style.display = "";
    const lineas = el.innerText.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    if (el.lvCopia) el.lvCopia.remove();
    el.lvClave = clave;
    const caja = crear("div", "line-height:1.45", "");
    caja.dataset.lv = "1";
    lineas.forEach(function (l) {
      const m = l.match(/^(\d+)x (.+)$/);
      if (m === null) { caja.appendChild(crear("div", "margin-top:8px;font-weight:700", l)); return; }
      const p = m[2].indexOf(" (");
      const nombre = p < 0 ? m[2] : m[2].slice(0, p);
      caja.appendChild(crear("div", "font-weight:700;margin-top:10px", m[1] + "×  " + nombre));
      if (p < 0) return;
      m[2].slice(p + 2).replace(/\)$/, "").split(" + ").forEach(function (parte) {
        const u = parte.match(/^(\d+)×\s*(.*)$/);
        const texto = (u ? u[1] + "  ·  " + u[2] : parte).split(" / ").join(", ");
        caja.appendChild(crear("div", "font-weight:400;font-size:.88em;color:#6b7280;margin-top:2px", texto));
      });
    });
    el.after(caja);
    el.lvCopia = caja;
    el.style.display = "none";
  }
  function revisar() {
    document.querySelectorAll("div, p, span, b, strong, h3, h4").forEach(function (el) {
      if (el.closest("[data-lv]")) return;
      if (Array.from(el.children).some(function (c) { return c.tagName !== "BR"; })) return;
      if (/^\s*\d+x .+\(/.test(el.textContent)) ordenar(el);
    });
  }
  let espera;
  new MutationObserver(function () {
    clearTimeout(espera);
    espera = setTimeout(revisar, 60);
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
