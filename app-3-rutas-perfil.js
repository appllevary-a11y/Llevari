// ===== PRECIOS POR RUTA REAL (igual que la app) =====
const promesasRuta = {};
const rutasFallidas = {};
const colaRutas = [];
const MAX_RUTAS_SIMULTANEAS = 3;
let rutasEnCurso = 0;
let temporizadorRefrescoKm = null;

function claveRutaKm(rLat, rLon) {
  return rLat.toFixed(4) + "," + rLon.toFixed(4) + ">" + miLat.toFixed(4) + "," + miLon.toFixed(4);
}

function kmGuardado(k) {
  if (cacheKmRuta[k]) return cacheKmRuta[k];
  try {
    const g = parseFloat(localStorage.getItem("kmruta_" + k));
    if (g > 0) { cacheKmRuta[k] = g; return g; }
  } catch (e) {}
  return 0;
}

function kmHaciaSync(rLat, rLon) {
  rLat = Number(rLat); rLon = Number(rLon);
  if (!rLat || !rLon) { rLat = miLat + 0.003; rLon = miLon + 0.003; }
  const k = claveRutaKm(rLat, rLon);
  const g = kmGuardado(k);
  if (g) return g;
  pedirKmRutaWeb(k, rLat, rLon);
  return calcularDistanciaKm(rLat, rLon, miLat, miLon) * 1.3;
}

function pedirKmRutaWeb(k, rLat, rLon) {
  if (kmGuardado(k)) return Promise.resolve(true);
  const f = rutasFallidas[k];
  if (f && Date.now() - f < 300000) return Promise.resolve(false);
  if (promesasRuta[k]) return promesasRuta[k];
  const cLat = miLat, cLon = miLon;
  const p = new Promise(resolve => {
    colaRutas.push(async () => {
      let ok = false;
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 6000);
      try {
        const res = await fetch("https://router.project-osrm.org/route/v1/driving/" + rLon + "," + rLat + ";" + cLon + "," + cLat + "?overview=false", { signal: ctrl.signal });
        const j = await res.json();
        if (j.code === "Ok" && j.routes && j.routes.length) {
          const km = j.routes[0].distance / 1000;
          cacheKmRuta[k] = km;
          try { localStorage.setItem("kmruta_" + k, String(km)); } catch (e) {}
          ok = true;
        }
      } catch (e) {}
      clearTimeout(to);
      if (!ok) rutasFallidas[k] = Date.now();
      delete promesasRuta[k];
      resolve(ok);
      if (ok) {
        clearTimeout(temporizadorRefrescoKm);
        temporizadorRefrescoKm = setTimeout(refrescarPorRutas, 700);
      }
    });
  });
  promesasRuta[k] = p;
  procesarColaRutas();
  return p;
}

function procesarColaRutas() {
  while (rutasEnCurso < MAX_RUTAS_SIMULTANEAS && colaRutas.length) {
    const t = colaRutas.shift();
    rutasEnCurso++;
    t().finally(() => { rutasEnCurso--; procesarColaRutas(); });
  }
}

async function precargarRutasWeb(lista, maxMs) {
  const ps = [];
  lista.forEach(r => {
    const la = Number(r.lat), lo = Number(r.lon);
    if (!la || !lo) return;
    ps.push(pedirKmRutaWeb(claveRutaKm(la, lo), la, lo));
  });
  if (!ps.length) return;
  await Promise.race([Promise.all(ps), new Promise(r => setTimeout(r, maxMs))]);
}

function refrescarPorRutas() {
  if (!miTelefono) return;
  const modal = document.getElementById("modalPlatoPro");
  if (modal && !modal.classList.contains("hidden")) { try { recalcularModalPlato(); } catch (e) {} return; }
  const sv = document.getElementById("layoutTipoServicio");
  if (sv && !sv.classList.contains("hidden")) { alternarModalidadServicio(modalidadDelivery); return; }
  const app = document.getElementById("layoutAppMain");
  if (!app || app.classList.contains("hidden")) return;
  if (tabActualIndex === 1) dibujarCarrito();
}

const _abrirMenuOrig = abrirMenuRestaurante;
abrirMenuRestaurante = async function (rId, rNom, rLat, rLon, logoUrl) {
  if (rLat && rLon) { try { await precargarRutasWeb([{ lat: rLat, lon: rLon }], 500); } catch (e) {} }
  return _abrirMenuOrig(rId, rNom, rLat, rLon, logoUrl);
};

// ===== SERVICIO: MINIMO, TARJETA Y LOCAL CERRADO =====
const _alternarOrig = alternarModalidadServicio;
alternarModalidadServicio = function (deliv) {
  if (deliv === false) { toast("💳 Pago con tarjeta: próximamente disponible"); return; }
  _alternarOrig(true);
  const sub = Math.round(precioPlatoTemp);
  const t = calcularTarifa(kmHaciaSync(restauranteLatTemp, restauranteLonTemp), sub, extrasPlatoTemp);
  const falta = t.minimo > 0 && sub < t.minimo;
  const av = document.getElementById("svAviso");
  if (av) {
    if (falta) { av.textContent = "⚠️ Pedido mínimo para delivery: L. " + t.minimo + " (te faltan L. " + (t.minimo - sub) + ")"; av.classList.remove("hidden"); }
    else av.classList.add("hidden");
  }
  const bc = document.getElementById("svBtnConfirmar");
  if (bc) bc.style.opacity = falta ? "0.55" : "1";
};

(function () {
  const lp = document.getElementById("svLblPickup");
  if (lp) lp.style.opacity = "0.5";
})();

const _confirmarOrig = confirmarCreacionPedido;
confirmarCreacionPedido = async function () {
  if (modalidadDelivery) {
    const sub = Math.round(precioPlatoTemp);
    const t = calcularTarifa(kmHaciaSync(restauranteLatTemp, restauranteLonTemp), sub, extrasPlatoTemp);
    if (t.minimo > 0 && sub < t.minimo) {
      toast("Pedido mínimo para delivery a tu distancia: L. " + t.minimo + ". Te faltan L. " + (t.minimo - sub) + ".");
      return;
    }
  }
  try {
    const d = await db.collection("restaurantes").doc(restIdSeleccionadoTemp).get();
    if (d.exists && String(d.data().estado || "").toUpperCase() === "CERRADO") {
      toast("🛑 Este local está cerrado ahora. No se envió tu pedido.");
      document.getElementById("layoutTipoServicio").classList.add("hidden");
      document.getElementById("layoutAppMain").classList.remove("hidden");
      cambiarTab(0);
      return;
    }
  } catch (e) {
    toast("No se pudo verificar el local. Revisa tu conexión.");
    return;
  }
  return _confirmarOrig();
};

// ===== SEGUIMIENTO EN VIVO (igual que la app) =====
let segMarkerRest = null, segMarkerCli = null, segMarkerDrv = null;
let segUserMoved = false, segLineKey = "", segLastView = "", segCache = null;
let segMapListo = false, segPend = null, segIntervalo = null, segTextoBase = "";
let segDestino = "", segUltimaRuta = 0;

function numSeg(v) {
  if (typeof v === "number") return v;
  if (typeof v === "string") { const n = parseFloat(v); return isNaN(n) ? 0 : n; }
  return 0;
}

function ubicacionRepartidorSeg(d) {
  let la = 0, lo = 0;
  ["repartidor_ubicacion", "repartidor_location", "ubicacion_repartidor"].forEach(c => {
    const g = d[c];
    if ((!la || !lo) && g && typeof g.latitude === "number" && typeof g.longitude === "number") { la = g.latitude; lo = g.longitude; }
  });
  if (!la || !lo) {
    la = 0; lo = 0;
    ["repartidor_lat", "repartidor_latitud", "rep_lat"].forEach(c => { if (!la) la = numSeg(d[c]); });
    ["repartidor_lon", "repartidor_lng", "repartidor_longitud", "rep_lon"].forEach(c => { if (!lo) lo = numSeg(d[c]); });
  }
  return [la, lo];
}

function marcadorSeg(emoji, label, lng, lat) {
  const el = document.createElement("div");
  el.style.cssText = "display:flex;flex-direction:column;align-items:center";
  let lbl = null;
  if (label) {
    lbl = document.createElement("div");
    lbl.textContent = label;
    lbl.style.cssText = "background:#1E1E1E;color:#fff;border:1.5px solid #E91E63;border-radius:6px;padding:3px 8px;font-size:11px;font-weight:700;margin-bottom:3px;white-space:nowrap";
    el.appendChild(lbl);
  }
  const c = document.createElement("div");
  c.textContent = emoji;
  c.style.cssText = "width:34px;height:34px;border-radius:50%;background:#fff;border:3px solid #E91E63;display:flex;align-items:center;justify-content:center;font-size:17px;box-shadow:0 3px 8px rgba(0,0,0,.3)";
  el.appendChild(c);
  const m = new maplibregl.Marker({ element: el, anchor: "bottom", offset: [0, 17] }).setLngLat([lng, lat]).addTo(mapTracking);
  m._lbl = lbl;
  return m;
}

function moverMarcadorSeg(m, lng, lat, ms) {
  const s = m.getLngLat(), t0 = performance.now();
  if (m._raf) cancelAnimationFrame(m._raf);
  const paso = t => {
    const k = Math.min(1, (t - t0) / ms);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    m.setLngLat([s.lng + (lng - s.lng) * e, s.lat + (lat - s.lat) * e]);
    if (k < 1) m._raf = requestAnimationFrame(paso);
  };
  m._raf = requestAnimationFrame(paso);
}

function setLineaRuta(pts, dashed) {
  if (!segMapListo || !mapTracking) { segPend = [pts, dashed]; return; }
  mapTracking.getSource("route").setData({ type: "Feature", geometry: { type: "LineString", coordinates: pts } });
  mapTracking.setPaintProperty("route-line", "line-dasharray", dashed ? [0.5, 2] : null);
}

function rutaSeg(aLa, aLo, bLa, bLo) {
  const key = aLa.toFixed(4) + "," + aLo.toFixed(4) + ">" + bLa.toFixed(4) + "," + bLo.toFixed(4);
  if (key === segLineKey) return;
  const dest = bLa.toFixed(4) + "," + bLo.toFixed(4);
  const ahora = Date.now();
  if (dest === segDestino && ahora - segUltimaRuta < 8000) return;
  segDestino = dest; segUltimaRuta = ahora; segLineKey = key;
  fetch("https://router.project-osrm.org/route/v1/driving/" + aLo + "," + aLa + ";" + bLo + "," + bLa + "?overview=full&geometries=geojson")
    .then(r => r.json())
    .then(j => {
      if (key !== segLineKey) return;
      if (!j.routes || !j.routes.length) throw 0;
      setLineaRuta(j.routes[0].geometry.coordinates, false);
    })
    .catch(() => { if (key === segLineKey) setLineaRuta([[aLo, aLa], [bLo, bLa]], true); });
}

function ajustarVistaSeg() {
  if (!segCache || !mapTracking) return;
  const c = segCache;
  const b = new maplibregl.LngLatBounds();
  b.extend([c.cLo, c.cLa]);
  if (c.sD && c.dLa && c.dLo) b.extend([c.dLo, c.dLa]);
  if (!(c.sD && c.toC) && c.rLa && c.rLo) b.extend([c.rLo, c.rLa]);
  const key = b.toString();
  if (key === segLastView) return;
  segLastView = key;
  mapTracking.fitBounds(b, { padding: { top: 250, bottom: 100, left: 50, right: 50 }, maxZoom: 16.5, duration: 700 });
}

function actualizarSeguimientoMapa(rLa, rLo, cLa, cLo, dLa, dLo, dN, sD, toC) {
  if (!mapTracking) return;
  const hasD = !!(sD && dLa && dLo);
  segCache = { rLa: rLa, rLo: rLo, cLa: cLa, cLo: cLo, dLa: dLa, dLo: dLo, sD: hasD, toC: !!toC };
  if (rLa && rLo) { if (!segMarkerRest) segMarkerRest = marcadorSeg("", "", rLo, rLa); else segMarkerRest.setLngLat([rLo, rLa]); }
  if (cLa && cLo) { if (!segMarkerCli) segMarkerCli = marcadorSeg("🏠", "Tú", cLo, cLa); else segMarkerCli.setLngLat([cLo, cLa]); }
  if (hasD) {
    const nm = dN ? dN.trim().split(" ")[0].toUpperCase() : "REPARTIDOR";
    if (!segMarkerDrv) segMarkerDrv = marcadorSeg("🛵", nm, dLo, dLa);
    else {
      if (segMarkerDrv._lbl && segMarkerDrv._lbl.textContent !== nm) segMarkerDrv._lbl.textContent = nm;
      moverMarcadorSeg(segMarkerDrv, dLo, dLa, 1200);
    }
    if (toC) rutaSeg(dLa, dLo, cLa, cLo);
    else if (rLa && rLo) rutaSeg(dLa, dLo, rLa, rLo);
  } else {
    if (segMarkerDrv) { if (segMarkerDrv._raf) cancelAnimationFrame(segMarkerDrv._raf); segMarkerDrv.remove(); segMarkerDrv = null; }
    if (rLa && rLo && cLa && cLo) rutaSeg(rLa, rLo, cLa, cLo);
  }
  if (!segUserMoved) ajustarVistaSeg();
}

function reiniciarMapaSeg() {
  [segMarkerRest, segMarkerCli, segMarkerDrv].forEach(m => { if (m) { if (m._raf) cancelAnimationFrame(m._raf); m.remove(); } });
  segMarkerRest = segMarkerCli = segMarkerDrv = null;
  segUserMoved = false; segLineKey = ""; segLastView = ""; segCache = null; segPend = null; segDestino = ""; segUltimaRuta = 0;
  if (segMapListo && mapTracking) {
    try { mapTracking.getSource("route").setData({ type: "Feature", geometry: { type: "LineString", coordinates: [] } }); } catch (e) {}
  }
}

function crearMapaSeguimiento() {
  if (mapTracking) { mapTracking.resize(); return; }
  mapTracking = new maplibregl.Map({ container: "mapTracking", style: "https://tiles.openfreemap.org/styles/positron", center: [miLon, miLat], zoom: 14.5, attributionControl: false });
  mapTracking.touchZoomRotate.enableRotation();
  mapTracking.on("dragstart", () => { segUserMoved = true; });
  mapTracking.on("zoomstart", e => { if (e.originalEvent) segUserMoved = true; });
  mapTracking.on("rotatestart", () => { segUserMoved = true; });
  mapTracking.on("load", () => {
    mapTracking.addSource("route", { type: "geojson", data: { type: "Feature", geometry: { type: "LineString", coordinates: [] } } });
    mapTracking.addLayer({ id: "route-casing", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 11, "line-opacity": 0.95 } });
    mapTracking.addLayer({ id: "route-line", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#0028FF", "line-width": 6 } });
    segMapListo = true;
    if (segPend) { const p = segPend; segPend = null; setLineaRuta(p[0], p[1]); }
  });
}

function botonRecentrarSeg() {
  if (document.getElementById("btnRecentrarSeg")) return;
  const b = document.createElement("button");
  b.id = "btnRecentrarSeg";
  b.className = "map-fab-btn";
  b.textContent = "🎯";
  b.style.cssText = "bottom:92px;right:16px";
  b.onclick = () => { segUserMoved = false; segLastView = ""; ajustarVistaSeg(); };
  document.getElementById("layoutSeguimiento").appendChild(b);
}

function detenerTimerSeg() {
  if (segIntervalo) { clearInterval(segIntervalo); segIntervalo = null; }
}

function iniciarTimerSeg(segundos, textoBase) {
  segTextoBase = textoBase;
  const clave = "timer_fin_" + pedidoActivoId;
  let fin = parseInt(localStorage.getItem(clave)) || 0;
  if (!fin) { fin = Date.now() + segundos * 1000; try { localStorage.setItem(clave, String(fin)); } catch (e) {} }
  detenerTimerSeg();
  const f = s => String(Math.floor(Math.abs(s) / 60)).padStart(2, "0") + ":" + String(Math.abs(s) % 60).padStart(2, "0");
  const pintar = () => {
    const el = document.getElementById("tvInfoRepartidor");
    if (!el) return;
    const diff = Math.round((fin - Date.now()) / 1000);
    el.textContent = segTextoBase + (diff > 0 ? " | ⏱ " + f(diff) : " | ⚠️ Demorado (+" + f(diff) + ")");
  };
  pintar();
  segIntervalo = setInterval(pintar, 1000);
}

function abrirPantallaSeguimientoEnVivo() {
  if (!pedidoActivoId || !restIdSeleccionadoTemp) { toast("No hay un pedido activo"); return; }
  document.getElementById("layoutAppMain").classList.add("hidden");
  document.getElementById("layoutSeguimiento").classList.remove("hidden");
  document.getElementById("tvNombreRestauranteSeguimiento").textContent = rNombreTemp;
  document.getElementById("tvEstadoSeguimiento").textContent = "Buscando ruta";
  document.getElementById("tvInfoRepartidor").textContent = "Espera un momento";
  const cobEl = document.getElementById("tvCobroSeguimiento");
  if (cobEl) { cobEl.textContent = ""; cobEl.style.whiteSpace = "pre-line"; }
  const chat = document.getElementById("btnAbrirChat");
  if (chat) chat.classList.add("hidden");
  detenerTimerSeg();
  crearMapaSeguimiento();
  reiniciarMapaSeg();
  botonRecentrarSeg();
  setTimeout(() => { if (mapTracking) mapTracking.resize(); }, 150);
  if (seguimientoListener) seguimientoListener();
  const idPed = pedidoActivoId;
  seguimientoListener = db.collection("restaurantes").doc(restIdSeleccionadoTemp).collection("pedidos").doc(idPed).onSnapshot(doc => {
    if (!doc.exists || idPed !== pedidoActivoId) return;
    const d = doc.data();
    const es = String(d.estado || d.status || d.estatus || "NUEVO").toUpperCase();
    if (ESTADOS_FINALES.includes(es)) {
      localStorage.removeItem("pedidoActivoId");
      localStorage.removeItem("restIdActivo");
      localStorage.removeItem("rNombreActivo");
      localStorage.removeItem("timer_fin_" + idPed);
      pedidoActivoId = "";
      toast(es.indexOf("CANCEL") === 0 ? "❌ Pedido cancelado" : "🎉 ¡Pedido finalizado!");
      cerrarPantallaSeguimiento();
      return;
    }
    const sb = numSeg(d.subtotal), au = numSeg(d.aumento), en = numSeg(d.costo_envio), to = numSeg(d.total);
    const pick = String(d.tipo_servicio || "").toUpperCase() === "PICKUP";
    if (cobEl) {
      cobEl.textContent = pick
        ? "💵 Pagas en el local: L. " + to.toFixed(2)
        : "💵 Pagas al repartidor: L. " + to.toFixed(2) + "\n(productos L. " + (sb + au).toFixed(2) + " + envío L. " + en.toFixed(2) + ")";
    }
    const rN = String(d.repartidor_nombre || "").trim().split(" ")[0];
    const asignado = rN !== "" && !/^buscando/i.test(rN);
    const ub = ubicacionRepartidorSeg(d);
    const rLa = ub[0], rLo = ub[1];
    const tieneGps = !!(rLa && rLo);
    const enNuevo = es === "NUEVO" || es === "PENDIENTE";
    const haciaCliente = es === "EN_CAMINO" || es === "DESPACHADO";
    const restLa = numSeg(d.restaurante_lat) || restauranteLatTemp, restLo = numSeg(d.restaurante_lon) || restauranteLonTemp;
    const cliLa = numSeg(d.cliente_lat) || miLat, cliLo = numSeg(d.cliente_lon) || miLon;
    actualizarSeguimientoMapa(restLa, restLo, cliLa, cliLo, rLa, rLo, rN, asignado && tieneGps && haciaCliente, haciaCliente);
    const stEl = document.getElementById("tvEstadoSeguimiento"), infEl = document.getElementById("tvInfoRepartidor");
    const dKm = tieneGps ? calcularDistanciaKm(rLa, rLo, cliLa, cliLo) : calcularDistanciaKm(restLa, restLo, cliLa, cliLo);
    if (enNuevo) {
      stEl.textContent = "Enviado al local"; stEl.style.color = "#E11D48";
      infEl.textContent = "Esperando confirmación...";
      detenerTimerSeg();
    } else if (es === "ACEPTADO") {
      stEl.textContent = "Preparando tu pedido"; stEl.style.color = "#D97706";
      infEl.textContent = "Cocinando 👨‍🍳 (El repartidor llegará pronto)";
      detenerTimerSeg();
    } else if (asignado && !haciaCliente) {
      stEl.textContent = "Repartidor asignado"; stEl.style.color = "#2563EB";
      infEl.textContent = rN + " va en camino al local.";
      detenerTimerSeg();
    } else if (haciaCliente) {
      stEl.textContent = "🛵 En camino"; stEl.style.color = "#059669";
      const mE = Math.max(2, Math.round(dKm * 3 + 2));
      iniciarTimerSeg(mE * 60, tieneGps ? rN : rN + " • 📡 sin señal GPS");
    } else {
      stEl.textContent = "Pedido en proceso"; stEl.style.color = "#0028FF";
      infEl.textContent = "Estado: " + es;
      detenerTimerSeg();
    }
  }, () => {});
}

function cerrarPantallaSeguimiento() {
  if (seguimientoListener) { seguimientoListener(); seguimientoListener = null; }
  detenerTimerSeg();
  document.getElementById("layoutSeguimiento").classList.add("hidden");
  document.getElementById("layoutAppMain").classList.remove("hidden");
  cambiarTab(0);
}

// ===== MI PERFIL =====
let perfilDirs = [];
let perfilEditIdx = -1;
let perfilDatos = {};

function inicialPerfil(n) {
  const c = String(n || "").trim().charAt(0);
  return c ? c.toUpperCase() : "👤";
}

function esActivaDir(x) {
  return !!x && Math.abs(x.lat - miLat) < 0.0001 && Math.abs(x.lon - miLon) < 0.0001;
}

const _abrirAjustesBase = abrirAjustes;
abrirAjustes = function () {
  _abrirAjustesBase();
  const card = document.querySelector("#modalAjustes .dialog-card");
  if (!card || document.getElementById("ajPerfil")) return;
  const b = document.createElement("button");
  b.id = "ajPerfil";
  b.className = "btn btn-warning";
  b.style.marginBottom = "10px";
  b.textContent = "👤 Mi perfil";
  b.onclick = abrirPerfil;
  card.insertBefore(b, card.querySelector("button"));
};
(function () {
  const bc = document.getElementById("btnHeaderConfig");
  if (bc) bc.onclick = abrirAjustes;
})();

async function abrirPerfil() {
  if (!miTelefono) { toast("No hay sesión iniciada"); return; }
  const m = crearModalAjustes();
  m.innerHTML = '<div class="dialog-card perfil-card"><div class="perfil-load">Cargando tu perfil...</div></div>';
  m.classList.remove("hidden");
  let d = {};
  try {
    const doc = await db.collection("clientes").doc(miTelefono).get();
    if (doc.exists) d = doc.data();
  } catch (e) {
    toast("No se pudo cargar tu perfil. Revisa tu conexión.");
    abrirAjustes();
    return;
  }
  perfilDirs = Array.isArray(d.direcciones) ? d.direcciones.slice() : [];
  perfilEditIdx = -1;
  pintarPerfil(d);
}

function pintarPerfil(d) {
  perfilDatos = d;
  const m = crearModalAjustes();
  const nombre = d.nombre || miNombre || "";
  const correo = d.correo || (auth.currentUser && auth.currentUser.email) || "—";
  const tel = d.telefono || miTelefono;
  const ciu = d.ciudad || miCiudad;
  const ciudades = ["Choluteca", "Tegucigalpa", "San Pedro Sula", "Comayagua"];
  if (ciudades.indexOf(ciu) < 0) ciudades.push(ciu);
  const idi = d.idioma || "Español";
  const opt = (arr, sel) => arr.map(t => '<option value="' + esc(t) + '"' + (t === sel ? " selected" : "") + ">" + esc(t) + "</option>").join("");
  m.innerHTML = '<div class="dialog-card perfil-card">' +
    '<div class="perfil-head"><div class="perfil-avatar" id="pfAvatar">' + esc(inicialPerfil(nombre)) + '</div>' +
    '<div class="perfil-nombre" id="pfHeadNombre">' + esc(nombre || "Mi perfil") + '</div>' +
    '<div class="perfil-correo">' + esc(correo) + '</div></div>' +
    '<div class="perfil-body">' +
    '<div class="perfil-sec">📋 Datos personales</div>' +
    '<label class="perfil-lbl">Nombre completo</label>' +
    '<input type="text" id="pfNombre" class="perfil-inp" value="' + esc(nombre) + '" />' +
    '<label class="perfil-lbl">Correo electrónico</label>' +
    '<div class="perfil-lock"><span>✉️ ' + esc(correo) + '</span><span>🔒</span></div>' +
    '<label class="perfil-lbl">Teléfono</label>' +
    '<div class="perfil-lock"><span>📱 ' + esc(tel) + '</span><span>🔒</span></div>' +
    '<label class="perfil-lbl">Ciudad</label>' +
    '<select id="pfCiudad" class="perfil-inp">' + opt(ciudades, ciu) + '</select>' +
    '<label class="perfil-lbl">Idioma de preferencia</label>' +
    '<select id="pfIdioma" class="perfil-inp">' + opt(["Español", "English"], idi) + '</select>' +
    '<button class="btn btn-primary" id="pfGuardar" style="margin-bottom:20px">GUARDAR CAMBIOS</button>' +
    '<div class="perfil-sec">📍 Mis ubicaciones</div>' +
    '<p class="sub-muted" style="margin:-6px 0 10px">Toca una para usarla en tus pedidos.</p>' +
    '<div id="pfDirs"></div>' +
    '<button class="btn btn-warning" id="pfNuevaDir" style="margin:4px 0 10px">+ Agregar ubicación</button>' +
    '<button class="btn btn-muted" id="pfVolver">❮ Volver</button>' +
    '</div></div>';
  document.getElementById("pfGuardar").onclick = guardarDatosPerfil;
  document.getElementById("pfVolver").onclick = abrirAjustes;
  document.getElementById("pfNuevaDir").onclick = () => {
    crearModalAjustes().classList.add("hidden");
    agregandoDesdeApp = true;
    tempMapaLat = miLat; tempMapaLon = miLon;
    abrirMapaNuevaDireccion();
  };
  pintarDirsPerfil();
}

function pintarDirsPerfil() {
  const cont = document.getElementById("pfDirs");
  if (!cont) return;
  cont.innerHTML = "";
  const validas = perfilDirs.map((x, i) => ({ x, i })).filter(o => o.x && o.x.lat && o.x.lon);
  if (!validas.length) {
    cont.innerHTML = '<p class="sub-muted" style="margin-bottom:10px">Aún no tienes ubicaciones guardadas.</p>';
    return;
  }
  validas.forEach(({ x, i }) => {
    const activa = esActivaDir(x);
    const et = x.etiqueta || "Otro";
    const ico = et === "Casa" ? "🏠" : et === "Trabajo" ? "💼" : "📍";
    const row = document.createElement("div");
    row.className = "perfil-dir" + (activa ? " activa" : "");
    if (i === perfilEditIdx) {
      row.style.cursor = "default";
      row.innerHTML = '<div class="perfil-dir-edit">' +
        '<select id="pfEdEt" class="perfil-inp">' + ["Casa", "Trabajo", "Otro"].map(t => "<option" + (t === et ? " selected" : "") + ">" + t + "</option>").join("") + "</select>" +
        '<input type="text" id="pfEdDesc" class="perfil-inp" placeholder="Descripción (Ej. Casa verde, portón negro)" value="' + esc(x.desc || "") + '" />' +
        '<div class="perfil-dir-btns"><button class="btn btn-success" id="pfEdOk">Guardar</button><button class="btn btn-muted" id="pfEdNo">Cancelar</button></div></div>';
      cont.appendChild(row);
      row.querySelector("#pfEdOk").onclick = () => guardarEdicionDir(i);
      row.querySelector("#pfEdNo").onclick = () => { perfilEditIdx = -1; pintarDirsPerfil(); };
      return;
    }
    row.innerHTML = '<div class="perfil-dir-ico">' + ico + '</div>' +
      '<div class="perfil-dir-info"><div class="perfil-dir-top"><b>' + esc(et) + '</b>' + (activa ? '<span class="perfil-badge">Activa</span>' : "") + '</div>' +
      "<small>" + esc(x.desc || "Sin descripción") + "</small></div>" +
      '<button class="perfil-mini" data-a="ed">✏️</button><button class="perfil-mini" data-a="del">🗑</button>';
    row.onclick = () => usarDirPerfil(i);
    row.querySelector('[data-a="ed"]').onclick = e => { e.stopPropagation(); perfilEditIdx = i; pintarDirsPerfil(); };
    row.querySelector('[data-a="del"]').onclick = e => { e.stopPropagation(); borrarDirPerfil(i); };
    cont.appendChild(row);
  });
}

function usarDirPerfil(i) {
  const x = perfilDirs[i];
  if (!x) return;
  seleccionarUbicacion(x.lat, x.lon, x.etiqueta, x.desc, i);
  pintarDirsPerfil();
}

async function guardarEdicionDir(i) {
  const et = document.getElementById("pfEdEt").value;
  const desc = document.getElementById("pfEdDesc").value.trim();
  const eraActiva = esActivaDir(perfilDirs[i]);
  const nuevas = perfilDirs.map((x, k) => k === i ? Object.assign({}, x, { etiqueta: et, desc: desc }) : x);
  try {
    await db.collection("clientes").doc(miTelefono).update({ direcciones: nuevas });
  } catch (e) { toast("No se pudo guardar: " + e.message); return; }
  perfilDirs = nuevas;
  perfilEditIdx = -1;
  if (eraActiva) {
    miDireccionDesc = desc || et;
    localStorage.setItem("dir_desc", miDireccionDesc);
    db.collection("clientes").doc(miTelefono).update({ direccion_desc: miDireccionDesc }).catch(() => {});
    actualizarCabecera();
  }
  pintarDirsPerfil();
  toast("✅ Ubicación actualizada");
}

async function borrarDirPerfil(i) {
  const validas = perfilDirs.filter(x => x && x.lat && x.lon);
  if (validas.length <= 1) { toast("Debes tener al menos una ubicación guardada"); return; }
  const x = perfilDirs[i];
  if (!confirm("¿Eliminar la ubicación \"" + (x.etiqueta || "Otro") + (x.desc ? " • " + x.desc : "") + "\"?")) return;
  const eraActiva = esActivaDir(x);
  const nuevas = perfilDirs.filter((_, k) => k !== i);
  const payload = { direcciones: nuevas };
  if (!eraActiva) {
    const ai = nuevas.findIndex(z => esActivaDir(z));
    if (ai >= 0) payload.indice_dir_activa = ai;
  }
  try {
    await db.collection("clientes").doc(miTelefono).update(payload);
  } catch (e) { toast("No se pudo eliminar: " + e.message); return; }
  perfilDirs = nuevas;
  perfilEditIdx = -1;
  if (eraActiva) {
    const o = nuevas.find(z => z && z.lat && z.lon);
    if (o) seleccionarUbicacion(o.lat, o.lon, o.etiqueta, o.desc, nuevas.indexOf(o));
  }
  pintarDirsPerfil();
  toast("🗑 Ubicación eliminada");
}

async function guardarDatosPerfil() {
  const n = document.getElementById("pfNombre").value.trim().replace(/\s+/g, " ");
  const c = document.getElementById("pfCiudad").value;
  const idi = document.getElementById("pfIdioma").value;
  if (n.length < 2) { toast("Escribe tu nombre completo"); return; }
  const btn = document.getElementById("pfGuardar");
  btn.disabled = true;
  try {
    await db.collection("clientes").doc(miTelefono).update({ nombre: n, ciudad: c, idioma: idi });
  } catch (e) {
    toast("No se pudo guardar: " + e.message);
    btn.disabled = false;
    return;
  }
  const cambioCiudad = c !== miCiudad;
  miNombre = n; miCiudad = c;
  localStorage.setItem("nombre", n);
  localStorage.setItem("ciudad", c);
  actualizarCabecera();
  perfilDatos = Object.assign({}, perfilDatos, { nombre: n, ciudad: c, idioma: idi });
  const hn = document.getElementById("pfHeadNombre"), av = document.getElementById("pfAvatar");
  if (hn) hn.textContent = n;
  if (av) av.textContent = inicialPerfil(n);
  btn.disabled = false;
  toast("✅ Perfil actualizado");
  if (cambioCiudad) cambiarTab(tabActualIndex);
}


// ===== CARGA RAPIDA =====
let ultimaRevalidacionRest = 0;
let ultimoRefrescoRest = 0;

function firmaRest(snap) {
  return snap.docs.map(d => {
    const x = d.data() || {};
    return [d.id, x.nombre, x.estado, x.latitud, x.longitud, String(x.logoUrl || "").length].join(":");
  }).sort().join("|");
}

async function restaurantesRapido() {
  const col = db.collection("restaurantes");
  let cache = null;
  try {
    const c = await col.get({ source: "cache" });
    if (!c.empty) cache = c;
  } catch (e) {}
  if (!cache) {
    ultimaRevalidacionRest = Date.now();
    return await col.get();
  }
  if (Date.now() - ultimaRevalidacionRest < 60000) return cache;
  ultimaRevalidacionRest = Date.now();
  col.get().then(srv => {
    if (firmaRest(srv) === firmaRest(cache)) return;
    if (Date.now() - ultimoRefrescoRest < 60000) return;
    ultimoRefrescoRest = Date.now();
    const cont = document.getElementById("contRestaurantes");
    const q = document.getElementById("etBuscador");
    if (tabActualIndex === 0 && cont && cont.querySelector(".hero-slider-wrap") && !(q && q.value.trim())) cargarInicioPrincipal();
  }).catch(() => {});
  return cache;
}

const colaProd = [];
let prodEnCurso = 0;

function colaProductos(fn) {
  return new Promise((resolve, reject) => {
    colaProd.push(() => {
      fn().then(resolve, reject).finally(() => { prodEnCurso--; siguienteProd(); });
    });
    siguienteProd();
  });
}

function siguienteProd() {
  while (prodEnCurso < 2 && colaProd.length && !(window._llvCritico > 0)) {
    prodEnCurso++;
    colaProd.shift()();
  }
}

function conMapLibre(fn) {
  return function () {
    if (window.maplibregl) return fn.apply(this, arguments);
    toast("Cargando mapa...");
    const self = this, args = arguments;
    document.addEventListener("maplibre-listo", () => fn.apply(self, args), { once: true });
  };
}
abrirPantallaSeguimientoEnVivo = conMapLibre(abrirPantallaSeguimientoEnVivo);
abrirMapaNuevaDireccion = conMapLibre(abrirMapaNuevaDireccion);

// ===== TARIFAS EN VIVO (igual que la app) =====
function firmaTarifasWeb() {
  return [cfgTopePct, cfgEnvioMax, cfgGanancia, cfgExtraPct, cfgMinimoLargo, cfgKmMinimo, cfgPagoKm.join(",")].join("|");
}

function aplicarTarifasWeb(d) {
  const n = (v, def) => typeof v === "number" ? v : def;
  cfgTopePct = n(d.tope_aumento_pct, cfgTopePct);
  cfgEnvioMax = n(d.envio_visible_max, cfgEnvioMax);
  cfgGanancia = n(d.ganancia_pedido, cfgGanancia);
  cfgExtraPct = n(d.ganancia_extra_pct, cfgExtraPct);
  cfgMinimoLargo = n(d.pedido_minimo, cfgMinimoLargo);
  cfgKmMinimo = n(d.km_pedido_minimo, cfgKmMinimo);
  if (Array.isArray(d.pago_km) && d.pago_km.length === KM_MAX - KM_MIN + 1 && d.pago_km.every(x => typeof x === "number")) cfgPagoKm = d.pago_km;
}

function refrescarPorTarifas() {
  if (!miTelefono) return;
  const modal = document.getElementById("modalPlatoPro");
  if (modal && !modal.classList.contains("hidden")) { try { recalcularModalPlato(); } catch (e) {} return; }
  const sv = document.getElementById("layoutTipoServicio");
  if (sv && !sv.classList.contains("hidden")) { alternarModalidadServicio(true); return; }
  const app = document.getElementById("layoutAppMain");
  if (!app || app.classList.contains("hidden")) return;
  if (tabActualIndex === 1) { dibujarCarrito(); return; }
  if (tabActualIndex !== 0) return;
  const q = document.getElementById("etBuscador");
  const cont = document.getElementById("contRestaurantes");
  if (!cont) return;
  if (q && q.value.trim()) { filtrarResultados(q.value.trim().toLowerCase()); return; }
  if (document.getElementById("listMenuPlatos")) { abrirMenuRestaurante(restIdSeleccionadoTemp, rNombreTemp, restauranteLatTemp, restauranteLonTemp, ""); return; }
  if (document.getElementById("gridTodosLocales")) { verTodosLosRestaurantes(); return; }
  if (cont.querySelector(".hero-slider-wrap")) cargarInicioPrincipal();
}

function escucharTarifas() {
  let timer = null;
try { const c = localStorage.getItem("llv_tarifas"); if (c) aplicarTarifasWeb(JSON.parse(c)); } catch (e) {}
  db.collection("configuracion").doc("tarifas").onSnapshot(doc => {
    if (!doc.exists) return;
    const antes = firmaTarifasWeb();
    aplicarTarifasWeb(doc.data()); try { localStorage.setItem("llv_tarifas", JSON.stringify(doc.data())); } catch (e) {}
    if (antes !== firmaTarifasWeb()) {
      clearTimeout(timer);
      timer = setTimeout(refrescarPorTarifas, 400);
    }
  });
}

const _confirmarTarifas = confirmarCreacionPedido;
confirmarCreacionPedido = async function () {
  try { const _r = restIdSeleccionadoTemp; window.llvBaseQ = { rid: _r, t: Date.now(), p: db.collection("restaurantes").doc(_r).collection("pedidos").orderBy("id_numerico", "desc").limit(1).get() }; window.llvBaseQ.p.catch(function () {}); } catch (e) {}
  const total = () => {
    const sub = Math.round(precioPlatoTemp);
    const t = calcularTarifa(kmHaciaSync(restauranteLatTemp, restauranteLonTemp), sub, extrasPlatoTemp);
    return modalidadDelivery ? sub + t.aumento + t.envio : sub;
  };
  const antes = total();
  try {
    let d = null; try { d = await Promise.race([db.collection("configuracion").doc("tarifas").get({ source: "server" }), new Promise((_, rej) => setTimeout(() => rej(new Error("t")), 1500))]); } catch (e1) { d = null; }
    if (d && d.exists) aplicarTarifasWeb(d.data());
  } catch (e) {
    toast("No se pudieron verificar las tarifas. Revisa tu conexión.");
    return;
  }
  if (total() !== antes) {
    toast("Las tarifas cambiaron. Revisa el nuevo total y confirma de nuevo.");
    alternarModalidadServicio(true);
    return;
  }
  return _confirmarTarifas();
};

// ===== MODAL DE PLATO: OPCIONES Y RECOMENDACIONES (igual que la app) =====
let currentDishExtra = 0;
let dishToken = 0;

function parsearOpciones(opStr) {
  const grupos = [];
  if (!opStr || !String(opStr).trim()) return grupos;
  String(opStr).split("/").forEach(g => {
    const pt = g.split(":");
    if (pt.length < 2) return;
    const nombre = pt[0].trim();
    let hayCosto = false;
    const ops = [];
    pt[1].split(",").forEach(o => {
      let nO = o.trim();
      if (!nO) return;
      let precio = 0;
      if (nO.indexOf("+") >= 0) {
        const se = nO.split("+");
        nO = se[0].trim();
        const v = parseFloat(String(se[1]).replace(/[^0-9.]/g, ""));
        if (!isNaN(v)) { if (v > 0) hayCosto = true; precio = v; }
      }
      ops.push({ nombre: nO, precio: precio });
    });
    if (hayCosto) ops.unshift({ nombre: "No gracias", precio: 0 });
    if (ops.length) grupos.push({ nombre: nombre, ops: ops });
  });
  return grupos;
}

function actualizarExtrasPlato() {
  let ex = 0;
  document.querySelectorAll("#modalDishOptions .option-row.sel").forEach(r => { ex += parseFloat(r.getAttribute("data-extra")) || 0; });
  currentDishExtra = ex;
}

function opcionesElegidasTexto() {
  const partes = [];
  document.querySelectorAll("#modalDishOptions .option-group-card").forEach(g => {
    const sel = g.querySelector(".option-row.sel");
    if (!sel) return;
    const nom = sel.getAttribute("data-nom") || "";
    if (nom.toLowerCase() !== "no gracias") partes.push(g.getAttribute("data-grupo") + ": " + nom);
  });
  return partes.join(" / ");
}

function recalcularModalPlato() {
  const u = currentDishBasePrice + currentDishExtra;
  const sub = Math.round(u * currentDishQty);
  const t = calcularTarifa(kmHaciaSync(currentDishData.rLat, currentDishData.rLon), sub);
  const totProd = sub + t.aumento;
  const total = totProd + t.envio;
  document.getElementById("modalDishPrice").textContent = "L. " + (totProd / currentDishQty).toFixed(2) + (currentDishQty > 1 ? " c/u" : "");
  document.getElementById("modalDishSubtotal").textContent = "L. " + totProd;
  document.getElementById("btnDishAddToCart").textContent = "Agregar L. " + totProd;
}

function refrescarCantidadPlato() {
  document.getElementById("txtDishQty").textContent = currentDishQty;
  recalcularModalPlato();
}

function mostrarPlatoPro(rId, rNom, plato, desc, baseP, imgD, opStr, rLat, rLon) {
  dishToken++;
  const token = dishToken;
  currentDishQty = 1;
  currentDishBasePrice = Number(baseP) || 0;
  currentDishExtra = 0;
  currentDishData = { rId: rId, rNom: rNom, plato: plato, desc: desc, baseP: currentDishBasePrice, imgD: imgD, opStr: opStr, rLat: rLat, rLon: rLon };

  document.getElementById("modalDishTitle").textContent = plato;
  document.getElementById("modalDishDesc").textContent = desc || "";
  document.getElementById("modalHeroRestChip").textContent = "" + rNom;
  document.getElementById("txtDishQty").textContent = "1";

  const heroImg = document.getElementById("modalHeroImg");
  heroImg.onerror = () => heroImg.classList.add("hidden");
  if (imgD) { heroImg.src = imgD; heroImg.classList.remove("hidden"); }
  else { heroImg.removeAttribute("src"); heroImg.classList.add("hidden"); }

  const cont = document.getElementById("modalDishOptions");
  cont.innerHTML = "";
  parsearOpciones(opStr).forEach(g => {
    const card = document.createElement("div");
    card.className = "option-group-card";
    card.setAttribute("data-grupo", g.nombre);
    const head = document.createElement("div");
    head.className = "opt-head";
    const h = document.createElement("h4");
    h.textContent = g.nombre;
    const bd = document.createElement("span");
    bd.className = "opt-badge";
    bd.textContent = "Completado";
    head.appendChild(h); head.appendChild(bd);
    card.appendChild(head);
    const sb = document.createElement("p");
    sb.className = "opt-sub";
    sb.textContent = "Elige 1 opción";
    card.appendChild(sb);
    g.ops.forEach((o, i) => {
      const row = document.createElement("div");
      row.className = "option-row" + (i === 0 ? " sel" : "");
      row.setAttribute("data-extra", String(o.precio));
      row.setAttribute("data-nom", o.nombre);
      const rd = document.createElement("span");
      rd.className = "opt-radio";
      const nm = document.createElement("span");
      nm.className = "opt-name";
      nm.textContent = o.nombre;
      row.appendChild(rd); row.appendChild(nm);
      if (o.precio > 0) {
        const pr = document.createElement("span");
        pr.className = "opt-price";
        pr.textContent = "+ L. " + o.precio.toFixed(2);
        row.appendChild(pr);
      }
      row.onclick = () => {
        card.querySelectorAll(".option-row").forEach(x => x.classList.remove("sel"));
        row.classList.add("sel");
        actualizarExtrasPlato();
        recalcularModalPlato();
      };
      card.appendChild(row);
    });
    cont.appendChild(card);
  });

  document.getElementById("btnDishMinus").onclick = () => { if (currentDishQty > 1) { currentDishQty--; refrescarCantidadPlato(); } };
  document.getElementById("btnDishPlus").onclick = () => { currentDishQty++; refrescarCantidadPlato(); };

  document.getElementById("btnDishAddToCart").onclick = () => {
    const u = (currentDishBasePrice + currentDishExtra) * currentDishQty;
    descCarritoTemp = String(desc || "");
    agregarAlCarrito(rId, rNom, currentDishQty + "x " + plato, u, opcionesElegidasTexto(), imgD, rLat, rLon);
    document.getElementById("modalPlatoPro").classList.add("hidden");
  };

  document.getElementById("btnDishOrderNow").onclick = () => {
    const ops = opcionesElegidasTexto();
    carritoRestPendiente = null;
    restIdSeleccionadoTemp = rId;
    rNombreTemp = rNom;
    imgPlatoTemp = imgD;
    platoTemp = currentDishQty + "x " + plato + (ops ? " (" + ops + ")" : "");
    descPlatoTemp = String(desc || "").replace(/\n/g, " ");
    precioPlatoTemp = (currentDishBasePrice + currentDishExtra) * currentDishQty;
    restauranteLatTemp = (rLat && rLon) ? rLat : (miLat + 0.003);
    restauranteLonTemp = (rLat && rLon) ? rLon : (miLon + 0.003);
    document.getElementById("modalPlatoPro").classList.add("hidden");
    abrirPantallaTipoServicio();
  };

  recalcularModalPlato();
  document.getElementById("modalPlatoPro").classList.remove("hidden");
  document.getElementById("modalPlatoScroll").scrollTop = 0;
  cargarSugerenciasPlato(token);
}

async function cargarSugerenciasPlato(token) {
  const d = currentDishData;
  let items = todosLosProductosCache.filter(p => p.rId === d.rId).map(p => ({ pNom: p.pNom, pDesc: p.pDesc || "", pPrec: Number(p.pPrec) || 0, pImg: p.pImg || "", pOps: p.pOps || "" }));
  if (items.length < 2) {
    try {
      const snap = await window.llvProdsCache(d.rId);
      items = [];
      snap.forEach(doc => {
        const x = doc.data();
        items.push({ pComp: x.complemento === true, pNom: x.nombre, pDesc: x.descripcion || "", pPrec: Number(x.precio) || 0, pImg: ((x.imagenHD || x.imagenUrl) ? formatearImagen(x.imagenHD || x.imagenUrl) : llvIcono(x.nombre)), pOps: x.opciones || "" });
      });
    } catch (e) { return; }
  }
  if (token !== dishToken) return;
  const vistos = {};
  const lista = items.filter(p => {
    if (!p.pNom || p.pComp || p.pNom === d.plato || p.pPrec <= 0 || vistos[p.pNom]) return false;
    vistos[p.pNom] = true;
    return true;
  }).slice(0, 4);
  if (!lista.length) return;
  const cont = document.getElementById("modalDishOptions");
  if (!cont || document.getElementById("dishSugs")) return;
  const wrap = document.createElement("div");
  wrap.id = "dishSugs";
  const tt = document.createElement("div");
  tt.className = "sug-title";
  tt.textContent = "Otras personas lo combinaron con";
  wrap.appendChild(tt);
  lista.forEach(s => {
    const row = document.createElement("div");
    row.className = "sug-row";
    const th = document.createElement("div");
    th.className = "sug-thumb";
    th.textContent = "🍽️";
    if (s.pImg) {
      const im = document.createElement("img");
      im.onerror = () => im.remove();
      im.src = s.pImg;
      th.appendChild(im);
    }
    const info = document.createElement("div");
    info.className = "sug-info";
    const nb = document.createElement("b");
    nb.textContent = s.pNom;
    const pv = document.createElement("span");
    pv.textContent = "L. " + Math.round(precioVisible(s.pPrec, d.rLat, d.rLon));
    info.appendChild(nb); info.appendChild(pv);
    const bt = document.createElement("button");
    bt.className = "sug-plus";
    bt.textContent = "+";
    row.appendChild(th); row.appendChild(info); row.appendChild(bt);
    row.onclick = () => mostrarPlatoPro(d.rId, d.rNom, s.pNom, s.pDesc, s.pPrec, s.pImg, s.pOps, d.rLat, d.rLon);
    wrap.appendChild(row);
  });
  cont.appendChild(wrap);
}

// ===== SALIR DENTRO DE AJUSTES =====
const _abrirAjustesSinSalir = abrirAjustes;
abrirAjustes = function () {
  _abrirAjustesSinSalir();
  const card = document.querySelector("#modalAjustes .dialog-card");
  if (!card || document.getElementById("ajSalir")) return;
  const b = document.createElement("button");
  b.id = "ajSalir";
  b.className = "btn btn-blue";
  b.style.marginBottom = "10px";
  b.textContent = "🚪 Cerrar sesión";
  b.onclick = () => {
    const m = document.getElementById("modalAjustes");
    if (m) m.classList.add("hidden");
    auth.signOut();
    localStorage.clear();
    miTelefono = "";
    mostrarPantallaLogin();
  };
  card.insertBefore(b, document.getElementById("ajCer"));
};
(function () {
  const bc = document.getElementById("btnHeaderConfig");
  if (bc) bc.onclick = abrirAjustes;
})();

// ===== VIDA JS 3: toque con onda y rebote =====
(function () {
  const ondas = new Map();
  function clicable(el) {
    let t = null;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName)) return null;
      if (n.tagName === "BUTTON" || n.tagName === "A") { t = n; break; }
      if (getComputedStyle(n).cursor === "pointer") t = n;
      else if (t) break;
    }
    return t;
  }
  document.addEventListener("pointerdown", e => { if (true) return;
    if (!clicable(e.target)) return;
    const r = document.createElement("div");
    r.className = "v-onda";
    r.style.left = e.clientX + "px";
    r.style.top = e.clientY + "px";
    document.body.appendChild(r);
    ondas.set(e.pointerId, r);
    r.addEventListener("animationend", () => r.remove());
  }, true);
  document.addEventListener("pointercancel", e => {
    const r = ondas.get(e.pointerId);
    if (r) { r.remove(); ondas.delete(e.pointerId); }
  }, true);
  document.addEventListener("pointerup", e => ondas.delete(e.pointerId), true);
  document.addEventListener("click", e => {
    const t = clicable(e.target);
    if (!t) return;
    t.classList.remove("v-tocado");
    void t.offsetWidth;
    t.classList.add("v-tocado");
    setTimeout(() => t.classList.remove("v-tocado"), 420);
  }, true);
  document.addEventListener("contextmenu", e => {
    if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault();
  });
})();

