/* LLV-ORDEN: historial inteligente */
;(function () {
  let ver = false;
  const crear = (tag, css) => {
    const e = document.createElement(tag);
    e.className = "llv-grupo";
    e.style.cssText = css;
    return e;
  };
  const texto = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const mostrar = (e, si) => {
    if (si) { if (e.style.display === "none") e.style.removeProperty("display"); }
    else if (e.style.display !== "none") e.style.setProperty("display", "none", "important");
  };
  setInterval(function () {
    const lista = document.getElementById("listContHistorial");
    if (!lista) return;
    const cards = Array.from(lista.children).filter(c => c.querySelector(":scope > .llv-h"));
    let t1 = lista.querySelector(":scope > .llv-tit");
    let bt = lista.querySelector(":scope > .llv-btn");
    if (!cards.length) { if (t1) t1.remove(); if (bt) bt.remove(); return; }
    if (!t1) {
      t1 = crear("div", "order:0;font-size:14px;font-weight:800;opacity:.7;padding:2px 20px 8px");
      t1.classList.add("llv-tit");
      lista.appendChild(t1);
    }
    if (!bt) {
      bt = crear("button", "order:2;margin:8px 16px 14px;height:46px;border-radius:14px;border:1px dashed rgba(128,128,128,.5);background:transparent;color:inherit;font-weight:700;font-size:14px");
      bt.classList.add("llv-btn");
      bt.type = "button";
      bt.onclick = () => { ver = !ver; };
      lista.appendChild(bt);
    }
    if (lista.style.display !== "flex" && lista.style.display !== "none") {
      lista.style.display = "flex";
      lista.style.flexDirection = "column";
    }
    const vistos = new Map();
    let buenos = 0, malos = 0;
    cards.forEach(c => {
      const h = c.querySelector(":scope > .llv-h");
      const cancel = /Cancelado/.test(h.textContent);
      const orden = cancel ? "3" : "1";
      if (c.style.order !== orden) c.style.order = orden;
      if (!cancel) { buenos++; mostrar(c, true); return; }
      malos++;
      h.dataset.clave = h.dataset.clave || h.textContent;
      const primero = vistos.get(h.dataset.clave);
      if (primero) { primero.n++; mostrar(c, false); }
      else vistos.set(h.dataset.clave, { c: c, h: h, n: 1 });
    });
    vistos.forEach(g => {
      mostrar(g.c, ver);
      let m = g.h.querySelector(".llv-veces");
      if (g.n > 1) {
        if (!m) { m = crear("div", "font-size:12px;font-weight:700;opacity:.65;margin-top:8px"); m.className = "llv-veces"; g.h.appendChild(m); }
        texto(m, g.n + " veces");
      }
    });
    texto(t1, buenos ? "Entregados y activos (" + buenos + ")" : "Aún no tienes pedidos entregados");
    mostrar(bt, malos > 0);
    texto(bt, (ver ? "Ocultar" : "Ver") + " cancelados (" + malos + ")");
  }, 250);
})();
