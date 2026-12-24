/* LLV: abrir directo el producto desde "Lo mas pedido" */
async function llvAbrirPlato(p, k) {
  if (p.rCerrado) { alert({ titulo: p.rNom || "Local", mensaje: "Este local está cerrado actualmente" }); return; }
  try {
    const textos = Array.from(k.querySelectorAll("*")).filter(x => !x.children.length).map(x => x.textContent.trim());
    const snap = await llvMenu(p.rId);
    let d = null;
    snap.forEach(doc => { const x = doc.data(); if (!d && textos.includes(String(x.nombre || "").trim())) d = x; });
    if (!d) { alert("No se encontró el producto"); return; }
    const img = ((d.imagenHD || d.imagenUrl) ? formatearImagen(d.imagenHD || d.imagenUrl) : llvIcono(d.nombre));
    mostrarPlatoPro(p.rId, p.rNom, d.nombre, d.descripcion || "", d.precio, img, d.opciones || "", p.rLat, p.rLon);
  } catch (e) { alert("No se pudo abrir: " + e.message); }
}
/* LLV-MENU: menu guardado 5 minutos */
function llvMenu(rId) {
  const m = window.llvMenus || (window.llvMenus = {});
  if (!m[rId] || Date.now() - m[rId].t > 300000) {
    m[rId] = { t: Date.now(), s: db.collection("restaurantes").doc(rId).collection("productos").get() };
    m[rId].s.catch(function () { delete m[rId]; });
  }
  return m[rId].s;
}
