/* LLV-ROTAR: cambia los productos de "Lo mas pedido" sin recargar */
;(function () {
  const menus = {}, vistos = new Set();
  let toque = 0, ocupado = false;
  const azar = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  ["touchstart", "touchmove", "touchend"].forEach(ev => document.addEventListener(ev, e => {
    if (e.target.closest && e.target.closest(".llv-mp-row")) toque = Date.now();
  }, { capture: true, passive: true }));
  async function productos() {
    const s = await restaurantesRapido();
    const locales = azar(s.docs.filter(d => {
      const r = d.data(), e = (window.LLV_ESTADO || {})[d.id];
      return (!r.ciudad || r.ciudad.toLowerCase() === miCiudad.toLowerCase()) && (r.estado || "").toUpperCase() !== "CERRADO" && !(e && e.cerrado);
    })).slice(0, 6);
    const lista = [];
    for (const d of locales) {
      const r = d.data();
      menus[d.id] = menus[d.id] || await db.collection("restaurantes").doc(d.id).collection("productos").get();
      menus[d.id].forEach(p => {
        const x = p.data();
        if (x.nombre && Number(x.precio) > 0 && x.complemento !== true && x.disponible !== false)
          lista.push({ id: d.id + p.id, x: x, p: { rId: d.id, rNom: r.nombre, rLat: r.latitud || 0, rLon: r.longitud || 0, rLogo: formatearImagen(r.logoUrl), rCerrado: false } });
      });
    }
    return azar(lista);
  }
  async function rotar() {
    const fila = document.querySelector(".llv-mp-row");
    if (ocupado || !fila || document.hidden || Date.now() - toque < 6000) return;
    const r = fila.getBoundingClientRect();
    if (!r.height || r.bottom < 0 || r.top > innerHeight) return;
    ocupado = true;
    try {
      const todos = await productos();
      let nuevos = todos.filter(n => !vistos.has(n.id));
      if (nuevos.length < 3) { vistos.clear(); nuevos = todos; }
      Array.from(fila.children).slice(0, nuevos.length).forEach((vieja, i) => {
        const n = nuevos[i], k = vieja.cloneNode(true), x = n.x, foto = x.imagenHD || x.imagenUrl;
        const img = document.createElement("img");
        img.className = "img-fill";
        img.src = foto ? formatearImagen(foto) : llvIcono(x.nombre);
        k.querySelector(".llv-mp-img").replaceChildren(img);
        k.querySelector("b").textContent = x.nombre;
        k.querySelector("small").textContent = n.p.rNom;
        k.querySelector(".llv-mp-pie strong").textContent = "L. " + Math.round(precioVisible(x.precio, n.p.rLat, n.p.rLon));
        k.llvP = n.p;
        k.onclick = () => llvAbrirPlato(n.p, k);
        vieja.replaceWith(k);
        k.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease" });
        vistos.add(n.id);
      });
    } catch (e) { console.warn("rotar", e); }
    ocupado = false;
  }
  setInterval(rotar, 10000);
})();
