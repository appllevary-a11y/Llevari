/* LLV-ACOMODAR2: ordenar y mostrar la fecha */
;(function () {
  let datos = null, firma = "", cargando = false, fallo = "";
  const limpio = s => String(s || "").toLowerCase().replace(/[^a-z0-9áéíóúñ]/g, "");
  const meses = { ene:0, jan:0, feb:1, mar:2, abr:3, apr:3, may:4, jun:5, jul:6, ago:7, aug:7, sep:8, oct:9, nov:10, dic:11, dec:11 };
  function hora(t, fecha) {
    if (t && t.toMillis) return t.toMillis();
    const m = String(fecha || "").match(/(\d{1,2})[\/ -]([A-Za-z]{3}|\d{1,2})\D*?(?:\d{4}\D+)?(\d{1,2}):(\d{2})/);
    if (!m) return 0;
    const hoy = new Date(), mes = isNaN(m[2]) ? meses[m[2].toLowerCase()] : m[2] - 1;
    const f = new Date(hoy.getFullYear(), mes || 0, +m[1], +m[3], +m[4]);
    if (f > hoy) f.setFullYear(f.getFullYear() - 1);
    return f.getTime();
  }
  async function cargar() {
    const s = await db.collection("clientes").doc(miTelefono).collection("mis_pedidos").get();
    const lista = await Promise.all(s.docs.map(async doc => {
      const m = doc.data();
      let d = m;
      try {
        if (m.rId) {
          const r = await db.collection("restaurantes").doc(String(m.rId)).collection("pedidos").doc(String(m.pId || doc.id)).get();
          if (r.exists) d = Object.assign({}, m, r.data());
        }
      } catch (e) { console.warn("pedido", doc.id, e); }
      return { t: hora(m.timestamp || d.timestamp, m.fecha || d.fecha), n: limpio(d.restaurante_nombre), total: Number(d.total),
        p: limpio(String(d.nombre_plato || "").split("\n")[0].replace(/^\d+\s*[x×]\s*/, "").replace(/\s*\(.*/, "")) };
    }));
    datos = lista.filter(x => x.n).sort((a, b) => b.t - a.t);
  }
  setInterval(function () {
    const lista = document.getElementById("listContHistorial");
    if (!lista || !lista.getClientRects().length) return;
    const cards = Array.from(lista.children).filter(c => c.querySelector(":scope > .llv-h"));
    if (!cards.length) return;
    cards.forEach(c => { const h = c.querySelector(".llv-h"); h.dataset.t = h.dataset.t || h.textContent; });
    const nueva = cards.map(c => c.querySelector(".llv-h").dataset.t).join("|");
    if (nueva !== firma && !cargando) {
      cargando = true;
      cargar().then(() => { fallo = ""; }).catch(e => { fallo = e.message; })
        .finally(() => { firma = nueva; cargando = false; });
    }
    lista.style.display = "flex";
    lista.style.flexDirection = "column";
    const sub = lista.querySelector(":scope > .llv-sub");
    if (sub) sub.style.order = "-1";
    const usados = new Set();
    cards.forEach(c => {
      const h = c.querySelector(".llv-h"), txt = limpio(h.dataset.t);
      const m = h.dataset.t.match(/L\.\s*([\d.]+\d)/), total = m ? Number(m[1]) : NaN;
      const sirve = (d, k) => !usados.has(k) && Math.abs(d.total - total) < 0.01 && txt.includes(d.n);
      let i = (datos || []).findIndex((d, k) => sirve(d, k) && txt.includes(d.p));
      if (i < 0) i = (datos || []).findIndex(sirve);
      if (i >= 0) usados.add(i);
      c.style.order = String(i >= 0 ? i + 1 : 9000);
      let f = h.querySelector(".llv-fecha");
      if (!f) { f = document.createElement("div"); f.className = "llv-fecha"; f.style.cssText = "font-size:12px;opacity:.6;margin-top:8px"; h.appendChild(f); }
      const t = i >= 0 && datos[i].t;
      const texto = fallo ? "Error: " + fallo : !datos ? "Ordenando…" : t ? new Date(t).toLocaleString("es-HN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "Sin fecha";
      if (f.textContent !== texto) f.textContent = texto;
    });
  }, 300);
})();
