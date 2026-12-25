/* LLV-ACOMODAR: historial por fecha */
;(function () {
  let datos = [], firma = "", cargando = false;
  const limpio = s => String(s || "").toLowerCase().replace(/[^a-z0-9áéíóúñ]/g, "");
  async function cargar() {
    const s = await db.collection("clientes").doc(miTelefono).collection("mis_pedidos").get();
    const lista = await Promise.all(s.docs.map(async doc => {
      const m = doc.data();
      const r = await db.collection("restaurantes").doc(m.rId).collection("pedidos").doc(m.pId).get();
      if (!r.exists) return null;
      const d = r.data(), t = m.timestamp || d.timestamp;
      const plato = String(d.nombre_plato || "").split("\n")[0].replace(/^\d+\s*[x×]\s*/, "").replace(/\s*\(.*/, "");
      return { t: t && t.toMillis ? t.toMillis() : 0, n: limpio(d.restaurante_nombre), total: Number(d.total), p: limpio(plato) };
    }));
    datos = lista.filter(Boolean).sort((a, b) => b.t - a.t);
  }
  setInterval(function () {
    const lista = document.getElementById("listContHistorial");
    if (!lista || !lista.getClientRects().length) return;
    const cards = Array.from(lista.children).filter(c => c.querySelector(":scope > .llv-h"));
    if (!cards.length) return;
    const nueva = cards.map(c => c.querySelector(".llv-h").textContent).join("|");
    if (nueva !== firma && !cargando) {
      cargando = true;
      cargar().then(() => { firma = nueva; }).catch(e => console.warn("acomodar", e)).finally(() => { cargando = false; });
    }
    lista.style.display = "flex";
    lista.style.flexDirection = "column";
    const sub = lista.querySelector(":scope > .llv-sub");
    if (sub) sub.style.order = "-1";
    const vacio = lista.querySelector(":scope > .llv-vacio");
    if (vacio) vacio.style.order = "99999";
    const usados = new Set();
    cards.forEach(c => {
      const h = c.querySelector(".llv-h"), txt = limpio(h.textContent);
      const m = h.textContent.match(/L\.\s*([\d.]+\d)/);
      const total = m ? Number(m[1]) : NaN;
      const i = datos.findIndex((d, k) => !usados.has(k) && Math.abs(d.total - total) < 0.01 && txt.includes(d.n) && txt.includes(d.p));
      if (i >= 0) usados.add(i);
      c.style.order = String(i >= 0 ? i + 1 : 9000);
    });
  }, 300);
})();
