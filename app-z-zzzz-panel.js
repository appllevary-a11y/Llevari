/* LLV-PANEL: menu de categorias desde abajo */
;(function () {
  let elegido = "", listaAnt = null;
  const st = document.createElement("style");
  st.textContent = "html body #listMenuPlatos > .llv-nofil{display:none!important}";
  document.head.appendChild(st);
  const esMenu = e => /^[^A-Za-z]*Menú[^A-Za-z]*$/.test(e.textContent);
  function grupos(lista) {
    const g = [];
    let actual = null;
    Array.from(lista.children).forEach(e => {
      if (e.classList.contains("product-row-card")) {
        if (!actual) g.push(actual = { n: "Otros", filas: [], titulo: null });
        actual.filas.push(e);
      } else {
        const t = e.textContent.trim();
        if (t && t.length < 30) g.push(actual = { n: t, filas: [], titulo: e });
      }
    });
    return g.filter(x => x.filas.length);
  }
  function aplicar(lista) {
    grupos(lista).forEach(g => g.filas.concat(g.titulo || []).forEach(e => e.classList.toggle("llv-nofil", !!elegido && g.n !== elegido)));
  }
  const caja = (css, t) => { const e = document.createElement("div"); e.style.cssText = css; if (t !== undefined) e.textContent = t; return e; };
  function abrir(lista) {
    const osc = matchMedia("(prefers-color-scheme: dark)").matches;
    const fondo = caja("position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end");
    fondo.id = "llvVista";
    const hoja = caja("width:100%;max-height:75vh;overflow:auto;border-radius:28px 28px 0 0;padding:12px 18px 28px;background:" + (osc ? "#1a1a20;color:#f2f4f8" : "#fff;color:#1f2937"));
    hoja.append(caja("width:42px;height:5px;border-radius:3px;background:rgba(128,128,128,.4);margin:0 auto 18px"), caja("font-size:20px;font-weight:800;margin:0 4px 12px", "Menú"));
    const g = grupos(lista);
    const total = g.reduce((a, x) => a + x.filas.length, 0);
    [{ n: "Todos", c: total, v: "" }].concat(g.map(x => ({ n: x.n, c: x.filas.length, v: x.n }))).forEach(o => {
      const on = o.v === elegido;
      const color = osc ? "#9db0ff" : "#0028c8";
      const f = caja("display:flex;align-items:center;gap:14px;padding:11px 14px;border-radius:18px;margin-bottom:6px;font-weight:700;" + (on ? "background:rgba(0,40,255,.12);color:" + color : ""));
      f.append(caja("flex:none;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:" + color + ";background:rgba(0,40,255," + (on ? ".14)" : ".06)"), o.v ? o.n.charAt(0).toUpperCase() : "★"),
        caja("flex:1", o.n), caja("font-size:13px;opacity:.75", o.c + (on ? " ✓" : "")));
      f.onclick = () => { elegido = o.v; aplicar(lista); fondo.remove(); };
      hoja.appendChild(f);
    });
    fondo.onclick = e => { if (e.target === fondo) fondo.remove(); };
    fondo.appendChild(hoja);
    document.body.appendChild(fondo);
  }
  addEventListener("click", e => {
    const lista = document.getElementById("listMenuPlatos");
    const cont = document.getElementById("contRestaurantes");
    if (!lista || !cont || !cont.contains(e.target) || lista.contains(e.target)) return;
    let c = e.target;
    while (c !== cont && !esMenu(c)) c = c.parentElement;
    if (c === cont) { if (e.target.textContent.trim().length < 30) elegido = ""; return; }
    e.stopImmediatePropagation();
    e.preventDefault();
    abrir(lista);
  }, true);
  setInterval(() => {
    const lista = document.getElementById("listMenuPlatos");
    if (!lista) return;
    if (lista !== listaAnt) { listaAnt = lista; elegido = ""; }
    aplicar(lista);
  }, 300);
})();
