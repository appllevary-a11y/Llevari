// ===== BANNER PUBLICITARIO INTELIGENTE =====
function slogansPlato(n) {
  n = (n || "").toLowerCase();
  if (n.includes("hamburguesa") || n.includes("burger")) return ["¡Gran antojo! 🍔", "Jugosa maravilla."];
  if (n.includes("pizza")) return ["¡Para compartir! 🍕", "Con mucho queso."];
  if (n.includes("pollo") || n.includes("alitas")) return ["¡Crujiente! 🍗", "Perfecto hoy."];
  if (n.includes("taco") || n.includes("nacho")) return ["¡Sabor! 🌮", "Explosión en tu boca."];
  if (n.includes("postre") || n.includes("pastel") || n.includes("helado")) return ["¡Endulza tu día! 🍰", "Toque dulce."];
  return ["¡Pídelo ahora! ✨", "Descubre sabor."];
}

function mezclar(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function armarListaPublicitaria() {
  const base = todosLosProductosCache.filter(p => !p.rCerrado && p.pPrec > 0);
  const grupos = {};
  base.forEach(p => { (grupos[p.rId] = grupos[p.rId] || []).push(p); });
  const cols = mezclar(Object.keys(grupos).map(k => mezclar(grupos[k].slice())));
  const platos = [];
  let hay = true;
  while (hay && platos.length < 12) {
    hay = false;
    for (const g of cols) {
      if (g.length && platos.length < 12) { platos.push(g.shift()); hay = true; }
    }
  }
  const lista = platos.map(p => {
    const sl = slogansPlato(p.pNom);
    const precio = Math.round(precioVisible(p.pPrec, p.rLat, p.rLon));
    return { tipo: "plato", titulo: sl[0], sub1: p.pNom + " • L. " + precio, sub2: sl[1] + " " + p.rNom, img: p.pImg, datos: p };
  });
  const porPrecio = {};
  base.forEach(p => { (porPrecio[p.pPrec] = porPrecio[p.pPrec] || []).push(p); });
  const combos = mezclar(Object.keys(porPrecio).filter(k => porPrecio[k].length >= 2)).slice(0, 2);
  combos.forEach(k => {
    const p = porPrecio[k][0];
    const it = { tipo: "precio", precio: parseFloat(k), titulo: "¡Super Combo! 🌟", sub1: "Descubre platillos desde L. " + Math.round(parseFloat(k)), sub2: "", img: p.pImg };
    lista.splice(Math.floor(Math.random() * (lista.length + 1)), 0, it);
  });
  return lista;
}

function pintarBanner(wrap, it, idx, total) {
  wrap.innerHTML = "";
  if (it.img) {
    const im = document.createElement("img");
    im.className = "hero-bg-img";
    im.onerror = () => im.remove();
    im.src = it.img;
    wrap.appendChild(im);
    im.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }], { duration: 6000, fill: "forwards" });
  }
  const ov = document.createElement("div");
  ov.className = "hero-overlay";
  wrap.appendChild(ov);
  const c = document.createElement("div");
  c.className = "hero-content";
  const tag = document.createElement("span"); tag.className = "hero-tag"; tag.textContent = "⚡ DESTACADO";
  const t = document.createElement("div"); t.className = "hero-title"; t.textContent = it.titulo;
  const s1 = document.createElement("div"); s1.className = "hero-sub"; s1.textContent = it.sub1;
  c.appendChild(tag); c.appendChild(t); c.appendChild(s1);
  if (it.sub2) {
    const s2 = document.createElement("div"); s2.className = "hero-sub"; s2.style.opacity = "0.85"; s2.textContent = it.sub2;
    c.appendChild(s2);
  }
  const cta = document.createElement("div"); cta.className = "hero-cta"; cta.textContent = "Pedir ahora ➔";
  c.appendChild(cta);
  wrap.appendChild(c);
  const dots = document.createElement("div");
  dots.style.cssText = "position:absolute;bottom:12px;left:18px;display:flex;gap:5px;z-index:3";
  const n = Math.min(Math.max(total, 1), 6);
  for (let i = 0; i < n; i++) {
    const d = document.createElement("span");
    const act = i === (idx % n);
    d.style.cssText = "height:6px;border-radius:4px;width:" + (act ? 20 : 6) + "px;background:" + (act ? "#FF8A00" : "rgba(255,255,255,0.5)");
    dots.appendChild(d);
  }
  wrap.appendChild(dots);
  wrap.onclick = () => {
    if (it.tipo === "precio") mostrarPlatosPorPrecio(it.precio);
    else {
      const p = it.datos;
      mostrarPlatoPro(p.rId, p.rNom, p.pNom, p.pDesc, p.pPrec, p.pImg, p.pOps, p.rLat, p.rLon);
    }
  };
  wrap.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 450 });
}

function iniciarSliderPublicitario() {
  if (sliderTimer) clearTimeout(sliderTimer);
  sliderIndexActual = 0;
  let lista = [], ultimoN = -1;
  const tick = () => {
    const wrap = document.querySelector(".hero-slider-wrap");
    if (!wrap || !wrap.isConnected) { sliderTimer = null; return; }
    if (wrap.offsetParent === null) { sliderTimer = setTimeout(tick, 1500); return; }
    if (todosLosProductosCache.length !== ultimoN) {
      ultimoN = todosLosProductosCache.length;
      lista = armarListaPublicitaria();
    }
    if (!lista.length) { sliderTimer = setTimeout(tick, 800); return; }
    const idx = sliderIndexActual % lista.length;
    pintarBanner(wrap, lista[idx], idx, lista.length);
    sliderIndexActual++;
    sliderTimer = setTimeout(tick, 5000);
  };
  tick();
}

function mostrarPlatosPorPrecio(pO) {
  const cont = document.getElementById("contRestaurantes");
  if (!cont) return;
  cont.innerHTML = '<div class="section-header"><button class="circle-btn back-btn" onclick="cargarInicioPrincipal()">❮</button><div style="flex:1; margin-left:14px"><h3 style="font-size:18px">Especiales desde L. ' + Math.round(pO) + '</h3><span class="sub-muted">Precio final según tu distancia</span></div></div><div id="listPrecioEsp" style="margin-top:10px"></div>';
  const list = document.getElementById("listPrecioEsp");
  const items = todosLosProductosCache.filter(p => p.pPrec === pO);
  if (!items.length) { list.innerHTML = '<div class="empty-box"><p>No encontramos platillos con este precio.</p></div>'; return; }
  items.forEach(p => {
    const row = document.createElement("div");
    row.className = "product-row-card";
    row.innerHTML = '<div class="product-info-left"><div><h4>' + p.pNom + '</h4><p class="sub-muted">De: ' + p.rNom + ' • Envío L. ' + envioPara(p.rLat, p.rLon) + '</p></div><div class="product-price">L. ' + precioVisible(p.pPrec, p.rLat, p.rLon).toFixed(2) + '</div></div><div class="product-thumb-box">' + (p.pImg ? '<img src="' + p.pImg + '" class="img-fill" />' : '🍽️') + '<button type="button" class="btn-plus-abs">+</button></div>';
    row.onclick = () => mostrarPlatoPro(p.rId, p.rNom, p.pNom, p.pDesc, p.pPrec, p.pImg, p.pOps, p.rLat, p.rLon);
    list.appendChild(row);
  });
}

// ===== AJUSTES, AVISOS Y CARRITO =====
const LEGAL_TERMINOS = "Última actualización: 30 de octubre de 2026\n\nAl crear una cuenta y usar Llevari aceptas estos términos.\n\n1. EL SERVICIO\nLlevari conecta clientes, locales y repartidores. Los productos son preparados y vendidos por cada local; el reparto lo realiza un repartidor independiente.\n\n2. CUENTA\nDebes tener al menos 18 años y dar datos verdaderos. Eres responsable de tu contraseña y de lo que ocurra con tu cuenta.\n\n3. PEDIDOS Y PRECIOS\nEl precio de cada producto que ves en la app incluye un pequeño ajuste por el servicio de entrega, que varía según la distancia. El costo de envío se muestra por separado y el resumen del pedido te da el desglose y el total antes de confirmar. Para ciertas distancias puede aplicar un pedido mínimo. Un pedido queda confirmado cuando lo envías y el local lo acepta.\n\n4. PAGO\nEl pago se realiza en efectivo, al repartidor (delivery) o en el local (retiro). Debes tener el monto disponible al momento de la entrega.\n\n5. CANCELACIONES\nPuedes cancelar mientras el local no haya aceptado tu pedido. Una vez aceptado, podría no ser posible. Los pedidos rechazados repetidamente en la puerta pueden resultar en la suspensión de tu cuenta.\n\n6. ENTREGA\nLos tiempos son estimados y pueden variar por tráfico, clima o demanda. Debes estar disponible en la dirección indicada y que esta sea correcta.\n\n7. CONDUCTA\nNo está permitido el trato abusivo hacia repartidores o locales, enviar contenido ofensivo o ilegal en el chat, ni dar datos falsos o usar la app con fines fraudulentos. Podemos suspender cuentas que incumplan.\n\n8. RESPONSABILIDAD\nCada local responde por la calidad, ingredientes y alérgenos de sus productos. Llevari no se hace responsable por retrasos ajenos a su control. Informa cualquier problema al correo de soporte.\n\n9. ELIMINACIÓN DE CUENTA\nPuedes eliminar tu cuenta cuando quieras desde la app. Se aplica lo indicado en la Política de Privacidad.\n\n10. CAMBIOS Y LEY APLICABLE\nPodemos modificar estos términos; si el cambio es importante te pediremos aceptarlos de nuevo. Se rigen por las leyes de Honduras.\n\n11. CONTACTO\npharethd@gmail.com";
const LEGAL_POLITICA = "Última actualización: 30 de octubre de 2026\n\nResponsable: Llevari (contacto: pharethd@gmail.com).\n\nLlevari (\"la app\") es una aplicación de pedidos a domicilio y retiro en local. Esta política explica qué datos recopilamos, para qué los usamos, con quién los compartimos y cómo puedes eliminarlos.\n\n1. DATOS QUE RECOPILAMOS\n• Cuenta: nombre, correo, teléfono, contraseña (la gestiona Firebase Authentication; nosotros no la vemos ni la guardamos en texto), ciudad e idioma.\n• Ubicación: tu ubicación precisa (GPS) y las direcciones que guardas, para calcular distancia y costo de envío y para que el repartidor llegue a ti. La ubicación de entrega se guarda en cada pedido.\n• Fotos: imágenes que envías en el chat con el repartidor (cámara o galería). Solo las ven tú y el repartidor de ese pedido. La cámara se solicita únicamente cuando tocas el botón 📷.\n• Pedidos y mensajes: historial de pedidos, montos y chat con el repartidor.\n• Fecha y versión de los términos que aceptaste.\n\n2. PARA QUÉ USAMOS TUS DATOS\n• Crear y proteger tu cuenta.\n• Procesar y entregar tus pedidos.\n• Calcular tarifas y mostrar el seguimiento en el mapa, incluida la ubicación en vivo del repartidor mientras tu pedido está en camino.\n• Permitir la comunicación con el repartidor.\n• Brindarte soporte.\n\n3. CON QUIÉN SE COMPARTEN\n• Con el local: tu nombre y tu pedido.\n• Con el repartidor asignado: nombre, teléfono, dirección y ubicación de entrega, y el chat.\n• Proveedores técnicos: Google Firebase (autenticación y almacenamiento de datos) y servicios de mapas y rutas: OpenStreetMap/Nominatim (búsqueda de direcciones), OSRM (rutas y distancias), OpenFreeMap (mapa), Esri (imagen satelital) y unpkg (librería del mapa). Estos servicios pueden recibir tu dirección IP y las coordenadas que consultas.\nNo vendemos tus datos a terceros.\n\n4. UBICACIÓN\nSolo usamos tu ubicación mientras usas la app. Puedes negar el permiso y ubicar tu dirección manualmente en el mapa.\n\n5. CONSERVACIÓN\nGuardamos tus datos mientras tu cuenta esté activa. Al eliminar tu cuenta borramos tu perfil, direcciones, historial y mensajes del chat. Los pedidos registrados por el local se conservan sin tu nombre, teléfono ni ubicación, por razones contables.\n\n6. TUS DERECHOS\nPuedes ver, corregir o eliminar tus datos. Para eliminar tu cuenta usa \"Eliminar mi cuenta\" dentro de la app (ícono ⚙️ en la pantalla principal) o escríbenos al correo de contacto y la eliminaremos por ti.\n\n7. SEGURIDAD\nAplicamos medidas razonables para proteger tu información, pero ningún sistema es 100% seguro. No compartas tu contraseña con nadie.\n\n8. MENORES DE EDAD\nLa app es solo para mayores de 18 años y al registrarte confirmas que lo eres. No recopilamos datos de menores a sabiendas.\n\n9. CAMBIOS\nPodemos actualizar esta política. Publicaremos la nueva versión en la app y te pediremos aceptarla de nuevo si el cambio es importante.\n\n10. CONTACTO\npharethd@gmail.com";

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function toast(msg) {
  let t = document.getElementById("toastMsg");
  if (!t) {
    t = document.createElement("div");
    t.id = "toastMsg";
    t.style.cssText = "position:fixed;left:50%;bottom:96px;transform:translateX(-50%);max-width:86%;background:rgba(31,27,46,0.94);color:#fff;padding:12px 18px;border-radius:22px;font-size:14px;font-weight:600;z-index:200;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,0.3);transition:opacity .25s;opacity:0;pointer-events:none";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = "1";
  clearTimeout(t._h);
  t._h = setTimeout(() => { t.style.opacity = "0"; }, 2800);
}

function crearModalAjustes() {
  let m = document.getElementById("modalAjustes");
  if (m) return m;
  m = document.createElement("div");
  m.id = "modalAjustes";
  m.className = "modal-backdrop-alert hidden";
  m.onclick = e => { if (e.target === m) m.classList.add("hidden"); };
  document.getElementById("appRoot").appendChild(m);
  return m;
}

function abrirAjustes() {
  const m = crearModalAjustes();
  m.innerHTML = '<div class="dialog-card">' +
    '<h3 style="margin-bottom:4px">Ajustes ⚙️</h3>' +
    '<p class="card-desc" style="margin-bottom:16px">Información legal de LLEVARI.</p>' +
    '<button class="btn btn-outline-primary" id="ajTer" style="margin-bottom:12px">📜 Términos y Condiciones</button>' +
    '<button class="btn btn-outline-primary" id="ajPol" style="margin-bottom:12px">📄 Política de Privacidad</button>' +
    '<button class="btn btn-muted" id="ajCer">CERRAR</button></div>';
  document.getElementById("ajTer").onclick = () => verLegal("Términos y Condiciones", LEGAL_TERMINOS);
  document.getElementById("ajPol").onclick = () => verLegal("Política de Privacidad", LEGAL_POLITICA);
  document.getElementById("ajCer").onclick = () => m.classList.add("hidden");
  m.classList.remove("hidden");
}

function verLegal(titulo, texto) {
  const m = crearModalAjustes();
  m.innerHTML = '<div class="dialog-card" style="display:flex;flex-direction:column;max-height:82vh">' +
    '<h3 style="margin-bottom:12px">' + esc(titulo) + '</h3>' +
    '<div style="flex:1;overflow-y:auto;white-space:pre-wrap;font-size:13.5px;line-height:1.5;color:var(--c-text);margin-bottom:14px">' + esc(texto || "Este documento no está disponible por el momento.") + '</div>' +
    '<button class="btn btn-primary" id="legVol">❮ Volver</button></div>';
  document.getElementById("legVol").onclick = abrirAjustes;
  m.classList.remove("hidden");
}

const btnCfgHeader = document.getElementById("btnHeaderConfig");
if (btnCfgHeader) btnCfgHeader.onclick = abrirAjustes;

function leerCarrito() {
  return (localStorage.getItem("carrito") || "").split(";;").filter(x => x.trim()).map(raw => {
    const p = raw.split("||");
    if (p.length < 5) return null;
    return { raw: raw, rId: p[0], rNom: p[1], nombre: p[2], precio: parseFloat(p[3]) || 0, ops: p[4], img: p[5] || "", lat: parseFloat(p[6]) || 0, lon: parseFloat(p[7]) || 0, desc: p[8] || "", ext: parseFloat(p[9]) || 0 };
  }).filter(Boolean);
}

function guardarCarrito(items) {
  localStorage.setItem("carrito", items.map(i => i.raw).join(";;") + (items.length ? ";;" : ""));
}

function agregarAlCarrito(rId, rNom, nombre, precioTotal, opciones, img, lat, lon) {
  const lim = s => String(s == null ? "" : s).replace(/\|/g, "/").replace(/;/g, ",");
  if (!lat || !lon) { lat = miLat + 0.003; lon = miLon + 0.003; }
  const imagen = (img && img.length < 150000) ? img : "";
  const armar = im => [lim(rId), lim(rNom), lim(nombre), Number(precioTotal).toFixed(2), lim(opciones), im, lat, lon, lim(String(descCarritoTemp || "").replace(/\n/g, " ")), String(Number(extraCarritoTemp) || 0)].join("||") + ";;";
  const curr = localStorage.getItem("carrito") || "";
  try {
    localStorage.setItem("carrito", curr + armar(imagen));
  } catch (e) {
    try { localStorage.setItem("carrito", curr + armar("")); }
    catch (e2) { toast("No se pudo guardar en el carrito"); return; }
  }
  actualizarBadgeCarrito();
  toast("🛒 Agregado. Cuando termines, toca Carrito abajo");
}

function mostrarTabInicioSinRecargar() {
  tabActualIndex = 0;
  document.querySelectorAll(".nav-item[data-tab]").forEach(el => {
    el.classList.toggle("active", parseInt(el.getAttribute("data-tab")) === 0);
  });
  document.querySelectorAll(".tab-view").forEach((t, i) => t.classList.toggle("active", i === 0));
}

function dibujarCarrito() {
  const cont = document.getElementById("contCarrito");
  if (!cont) return;
  actualizarBadgeCarrito();
  cont.innerHTML = "";
  const items = leerCarrito();
  if (!items.length) {
    cont.innerHTML = '<div class="empty-box"><div class="empty-emoji">🛒</div><h3>Tu carrito está vacío</h3><p class="empty-text">Agrega platillos desde tus locales favoritos</p></div>';
    return;
  }

  const grupos = {};
  items.forEach((it, idx) => {
    it.idx = idx;
    const g = grupos[it.rId] = grupos[it.rId] || { rId: it.rId, rNom: it.rNom, lat: it.lat, lon: it.lon, subtotal: 0, items: [] };
    g.subtotal += it.precio;
    g.items.push(it);
  });
  const lista = Object.values(grupos);

  const tit = document.createElement("div");
  tit.style.padding = "0 4px 14px";
  tit.innerHTML = '<h2 style="font-size:26px">Tu carrito</h2><span class="sub-muted">' + items.length + (items.length === 1 ? " producto" : " productos") + (lista.length > 1 ? " • " + lista.length + " locales" : "") + '</span>';
  cont.appendChild(tit);

  lista.forEach(g => {
    const gExt = g.items.reduce((a, it) => a + (it.ext || 0), 0);
    const t = calcularTarifa(kmHaciaSync(g.lat, g.lon), Math.round(g.subtotal), gExt);
    const total = g.subtotal + t.aumento + t.envio;
    const falta = t.minimo > 0 && Math.round(g.subtotal) < t.minimo;

    const head = document.createElement("div");
    head.className = "card card-row";
    head.style.cssText = "padding:14px;margin-bottom:12px";
    head.innerHTML = '<div class="logo-box"><span><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3zM21 15v7"/></svg></span></div>' +
      '<div style="flex:1;padding:0 10px;min-width:0"><h4 style="font-size:16px">' + esc(g.rNom) + '</h4>' +
      '<span class="sub-muted">Recibes en 20-35 min</span><br>' +
      '<span style="font-size:12px;font-weight:700;color:var(--c-primary-dark)">Envío L. ' + t.envio + '</span></div>' +
      '';
    cont.appendChild(head);

    g.items.forEach(it => {
      const baseG = g.subtotal - gExt;
      const visible = it.precio + (baseG > 0 ? t.aumento * Math.max(0, it.precio - (it.ext || 0)) / baseG : 0);
      const row = document.createElement("div");
      row.className = "card card-row";
      row.style.cssText = "padding:12px;margin-bottom:12px";
      row.innerHTML = '<div class="logo-box item-box"><span><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3zM21 15v7"/></svg></span></div>' +
        '<div style="flex:1;padding:0 10px;min-width:0"><h4 style="font-size:15px">' + esc(it.nombre) + '</h4>' +
        (it.ops ? '<p class="sub-muted" style="margin-top:3px">' + esc(it.ops) + '</p>' : '') +
        '<div style="font-weight:800;color:var(--c-primary-dark);margin-top:6px">L. ' + visible.toFixed(2) + '</div></div>' +
        '<button class="circle-btn" style="background:#FEE2E2;color:#DC2626"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#DC2626" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>';
      if (it.img) {
        const box = row.querySelector(".logo-box");
        const im = document.createElement("img");
        im.className = "img-fill";
        im.onload = () => { const sp = box.querySelector("span"); if (sp) sp.remove(); };
        im.onerror = () => im.remove();
        im.src = it.img;
        box.appendChild(im);
      }
      row.querySelector("button").onclick = () => {
        const arr = leerCarrito();
        arr.splice(it.idx, 1);
        guardarCarrito(arr);
        dibujarCarrito();
      };
      cont.appendChild(row);
    });

    if (falta) {
      const w = document.createElement("div");
      w.className = "alert-box-warning";
      w.style.margin = "0 0 12px";
      w.textContent = "⚠️ Pedido mínimo para delivery: L. " + t.minimo + " (te faltan L. " + (t.minimo - Math.round(g.subtotal)) + ")";
      cont.appendChild(w);
    }

    const b1 = document.createElement("button");
    b1.className = "btn btn-warning";
    b1.style.marginBottom = "10px";
    if (falta) b1.style.opacity = "0.55";
    b1.textContent = "PEDIR ESTE LOCAL ➔ L. " + total.toFixed(2);
    b1.onclick = () => pedirDesdeCarrito(g.rId);
    cont.appendChild(b1);

    const b2 = document.createElement("button");
    b2.className = "btn btn-outline-primary";
    b2.style.marginBottom = "22px";
    b2.textContent = "➕ Agregar más de este local";
    b2.onclick = () => { mostrarTabInicioSinRecargar(); abrirMenuRestaurante(g.rId, g.rNom, g.lat, g.lon, ""); };
    cont.appendChild(b2);
  });
}

let verificandoCarrito = false;
async function pedirDesdeCarrito(rId) {
  if (verificandoCarrito) return;
  const items = leerCarrito().filter(i => i.rId === rId);
  if (!items.length) return;
  verificandoCarrito = true;
  try {
    try {
      const d = await db.collection("restaurantes").doc(rId).get();
      if (d.exists && (d.data().estado || "").toUpperCase() === "CERRADO") { alert({ titulo: "Aviso", mensaje: "Este local está cerrado ahora 🛑" }); return; }
    } catch (e) { toast("No se pudo verificar el local. Revisa tu conexión."); return; }

    let sum = 0;
    let ext = 0;
    items.forEach(i => { sum += i.precio; ext += i.ext || 0; });
    const lat = items[0].lat || (miLat + 0.003), lon = items[0].lon || (miLon + 0.003);
    const t = calcularTarifa(kmHaciaSync(lat, lon), Math.round(sum));
    if (t.minimo > 0 && Math.round(sum) < t.minimo) {
      toast("Pedido mínimo para delivery: L. " + t.minimo + ". Te faltan L. " + (t.minimo - Math.round(sum)) + ". Agrega más productos.");
      return;
    }

    restIdSeleccionadoTemp = rId; try { window.llvProdsCache(rId).catch(function () {}); } catch (e) {}
    rNombreTemp = items[0].rNom;
    platoTemp = items.map(i => i.nombre + (i.ops ? " (" + i.ops + ")" : "")).join("\n");
    descPlatoTemp = items.map(i => i.desc || "").join("\n");
    precioPlatoTemp = sum;
    extrasPlatoTemp = ext;
    imgPlatoTemp = items[0].img;
    restauranteLatTemp = lat;
    restauranteLonTemp = lon;
    carritoRestPendiente = rId;
    abrirPantallaTipoServicio();
    const nom = document.getElementById("svItemNombre");
    if (nom) nom.style.whiteSpace = "pre-line";
  } finally {
    verificandoCarrito = false;
  }
}

// ===== MAPA DE UBICACION (igual que la app) + AGREGAR UBICACION =====
const ESTILO_CALLE = "https://tiles.openfreemap.org/styles/liberty";
const ESTILO_SAT = { version: 8, sources: { sat: { type: "raster", tileSize: 256, maxzoom: 19, attribution: "© Esri", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"] } }, layers: [{ id: "sat", type: "raster", source: "sat" }] };
let mapaSat = false, meMarker = null, tRev = null, tSea = null, controlesMapaListos = false, agregandoDesdeApp = false;

function prepararControlesMapa() {
  if (controlesMapaListos) return;
  controlesMapaListos = true;
  const lay = document.getElementById("layoutMapa");
  const box = document.getElementById("mapSearch");
  const inp = document.getElementById("inputGeoSearch");
  const res = document.getElementById("geoResults");
  box.style.zIndex = "11";
  inp.placeholder = "🔍 Buscar calle, colonia o lugar";
  inp.style.cssText = "width:100%;padding:13px 16px;border:none;border-radius:16px;font-size:15px;background:#fff;box-shadow:0 4px 16px rgba(59,7,100,.25);outline:none;color:#1F1B2E";
  inp.addEventListener("input", () => {
    clearTimeout(tSea);
    const v = inp.value.trim();
    if (v.length < 3 || !mapPicker) { res.classList.add("hidden"); return; }
    tSea = setTimeout(() => {
      const c = mapPicker.getCenter(), k = 0.6;
      const vb = (c.lng - k) + "," + (c.lat + k) + "," + (c.lng + k) + "," + (c.lat - k);
      fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=es&viewbox=" + vb + "&q=" + encodeURIComponent(v))
        .then(r => r.json()).then(a => {
          res.innerHTML = "";
          if (!a.length) {
            const d0 = document.createElement("div");
            d0.textContent = "Sin resultados";
            res.appendChild(d0);
          } else {
            a.forEach(p => {
              const d1 = document.createElement("div");
              d1.textContent = p.display_name.split(",").slice(0, 3).join(",");
              d1.onclick = () => {
                mapPicker.flyTo({ center: [+p.lon, +p.lat], zoom: 18, duration: 700 });
                inp.value = "";
                res.classList.add("hidden");
              };
              res.appendChild(d1);
            });
          }
          res.classList.remove("hidden");
        }).catch(() => {});
    }, 450);
  });
  const bc = document.createElement("button");
  bc.id = "btnCapaMapa";
  bc.className = "map-fab-btn";
  bc.textContent = "🛰️";
  bc.style.cssText = "top:128px;bottom:auto;right:14px";
  bc.onclick = () => {
    if (!mapPicker) return;
    mapaSat = !mapaSat;
    mapPicker.setStyle(mapaSat ? ESTILO_SAT : ESTILO_CALLE);
    bc.textContent = mapaSat ? "🗺️" : "🛰️";
  };
  lay.appendChild(bc);
  document.getElementById("mapAddr").style.bottom = "150px";
  const fab = document.getElementById("btnMiUbi");
  fab.style.bottom = "205px";
  fab.onclick = () => irAMiUbicacion(false);
  document.getElementById("shadow").style.transition = "all .18s ease";
}

function ocultarResultadosGeo() {
  const res = document.getElementById("geoResults");
  if (res) res.classList.add("hidden");
  const inp = document.getElementById("inputGeoSearch");
  if (inp) inp.blur();
}

function levantarPin(on) {
  const p = document.getElementById("pin"), s = document.getElementById("shadow");
  if (p) p.classList.toggle("lift", on);
  if (s) { s.style.transform = on ? "scale(.6)" : ""; s.style.opacity = on ? ".5" : ""; }
}

function geocodificarCentro() {
  const el = document.getElementById("mapAddr");
  if (!mapPicker || !el) return;
  const c = mapPicker.getCenter();
  fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=es&lat=" + c.lat + "&lon=" + c.lng)
    .then(r => r.json()).then(j => {
      if (!j || !j.display_name) throw 0;
      el.textContent = "📍 " + j.display_name.split(",").slice(0, 3).join(",").trim();
      el.classList.remove("hidden");
    }).catch(() => el.classList.add("hidden"));
}

function irAMiUbicacion(silencioso) {
  if (!navigator.geolocation || !mapPicker) { if (!silencioso) toast("Tu navegador no permite ubicación"); return; }
  navigator.geolocation.getCurrentPosition(pos => {
    if (!mapPicker) return;
    const la = pos.coords.latitude, lo = pos.coords.longitude;
    if (meMarker) meMarker.setLngLat([lo, la]);
    else {
      const e = document.createElement("div");
      e.style.cssText = "width:18px;height:18px;border-radius:50%;background:#2563EB;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,.25)";
      meMarker = new maplibregl.Marker({ element: e }).setLngLat([lo, la]).addTo(mapPicker);
    }
    mapPicker.flyTo({ center: [lo, la], zoom: 17.5, duration: 800 });
  }, () => { if (!silencioso) toast("Enciende tu GPS y da permiso de ubicación"); }, { enableHighAccuracy: !silencioso, timeout: 10000, maximumAge: silencioso ? 60000 : 0 });
}

function initMapPicker(lat, lon) {
  prepararControlesMapa();
  if (!mapPicker) {
    mapPicker = new maplibregl.Map({ container: "mapContainerPick", style: ESTILO_CALLE, center: [lon, lat], zoom: 17, attributionControl: false });
    mapPicker.touchZoomRotate.enableRotation();
    mapPicker.on("movestart", () => { levantarPin(true); ocultarResultadosGeo(); });
    mapPicker.on("move", () => { const c = mapPicker.getCenter(); tempMapaLat = c.lat; tempMapaLon = c.lng; });
    mapPicker.on("moveend", () => { levantarPin(false); clearTimeout(tRev); tRev = setTimeout(geocodificarCentro, 500); });
  } else {
    mapPicker.resize();
    mapPicker.jumpTo({ center: [lon, lat], zoom: 17 });
  }
  setTimeout(() => { if (mapPicker) mapPicker.resize(); }, 150);
  geocodificarCentro();
}

function abrirMapaNuevaDireccion() {
  document.getElementById("layoutAuth").classList.add("hidden");
  document.getElementById("layoutAppMain").classList.add("hidden");
  document.getElementById("layoutMapa").classList.remove("hidden");
  initMapPicker(tempMapaLat, tempMapaLon);
  irAMiUbicacion(true);
}

function volverDeMapa() {
  document.getElementById("layoutMapa").classList.add("hidden");
  if (agregandoDesdeApp) {
    agregandoDesdeApp = false;
    document.getElementById("layoutAppMain").classList.remove("hidden");
  } else {
    document.getElementById("layoutAuth").classList.remove("hidden");
  }
}

async function guardarDetalleDireccion() {
  const sel = document.querySelector('input[name="rbTipoDir"]:checked');
  const etiqueta = sel ? sel.value : "Casa";
  const campo = document.getElementById("etDescDireccion");
  const desc = campo.value.trim();
  const dir = { etiqueta, desc, lat: tempMapaLat, lon: tempMapaLon };
  document.getElementById("modalDetalleDir").classList.add("hidden");
  campo.value = "";
  if (agregandoDesdeApp) {
    volverDeMapa();
    await guardarNuevaUbicacionCuenta(dir);
    return;
  }
  listaDireccionesReg.push(dir);
  indiceDireccionSeleccionada = listaDireccionesReg.length - 1;
  volverDeMapa();
  actualizarListaDireccionesReg();
}

async function guardarNuevaUbicacionCuenta(dir) {
  if (!miTelefono) return;
  try {
    await db.collection("clientes").doc(miTelefono).update({ direcciones: firebase.firestore.FieldValue.arrayUnion(dir) });
    seleccionarUbicacion(dir.lat, dir.lon, dir.etiqueta, dir.desc, -1);
  } catch (e) {
    toast("No se pudo guardar la ubicación: " + e.message);
  }
}

function seleccionarUbicacion(lat, lon, etiqueta, desc, idx) {
  miLat = lat; miLon = lon;
  miDireccionDesc = (desc && desc.trim()) ? desc.trim() : etiqueta;
  localStorage.setItem("lat", miLat);
  localStorage.setItem("lon", miLon);
  localStorage.setItem("dir_desc", miDireccionDesc);
  const up = { latitud: miLat, longitud: miLon, direccion_desc: miDireccionDesc };
  if (idx >= 0) up.indice_dir_activa = idx;
  db.collection("clientes").doc(miTelefono).update(up).catch(() => {});
  actualizarCabecera();
  cambiarTab(tabActualIndex);
  toast("📍 Ubicación actualizada");
}

async function mostrarSelectorUbicaciones() {
  if (window.llvAndroid && window.llvUbiRapido) return window.llvUbiRapido();
  const modal = document.getElementById("modalSelectorUbicaciones");
  const list = document.getElementById("listaMisUbicaciones");
  modal.classList.remove("hidden");
  list.style.cssText = "max-height:40vh;overflow-y:auto;margin-bottom:12px";
  list.innerHTML = '<p class="sub-muted">Cargando...</p>';
  let dirs = [];
  try {
    const doc = await db.collection("clientes").doc(miTelefono).get();
    if (doc.exists) dirs = doc.data().direcciones || [];
  } catch (e) {
    list.innerHTML = '<p class="sub-muted" style="color:#DC2626">No se pudieron cargar tus ubicaciones.</p>';
    return;
  }
  list.innerHTML = "";
  const validas = dirs.map((d, i) => ({ d, i })).filter(x => x.d && x.d.lat && x.d.lon);
  if (!validas.length) { list.innerHTML = '<p class="sub-muted">Aún no tienes ubicaciones guardadas.</p>'; return; }
  validas.forEach(({ d, i }) => {
    const sel = Math.abs(d.lat - miLat) < 0.0001 && Math.abs(d.lon - miLon) < 0.0001;
    const ico = d.etiqueta === "Casa" ? "🏠" : d.etiqueta === "Trabajo" ? "💼" : "📍";
    const item = document.createElement("div");
    item.className = "card card-row";
    item.style.cssText = "padding:10px 14px;margin-bottom:10px;border:" + (sel ? "2px solid var(--c-primary)" : "1px solid #E4DEF5") + ";background:" + (sel ? "var(--c-primary-light)" : "#fff");
    item.innerHTML = '<input type="radio" ' + (sel ? "checked" : "") + ' style="accent-color: var(--c-primary); margin-right: 12px; pointer-events:none" /><div style="flex:1"><h4 style="font-size:15px">' + ico + " " + esc(d.etiqueta) + "</h4>" + (d.desc ? '<p class="sub-muted">' + esc(d.desc) + "</p>" : "") + "</div>";
    item.onclick = () => { modal.classList.add("hidden"); seleccionarUbicacion(d.lat, d.lon, d.etiqueta, d.desc, i); };
    list.appendChild(item);
  });
}

(function () {
  const bn = document.getElementById("btnModalNuevaUbi");
  if (bn) bn.onclick = () => {
    agregandoDesdeApp = true;
    document.getElementById("modalSelectorUbicaciones").classList.add("hidden");
    tempMapaLat = miLat; tempMapaLon = miLon;
    abrirMapaNuevaDireccion();
  };
  const mo = document.getElementById("modalSelectorUbicaciones");
  if (mo) mo.onclick = e => { if (e.target === mo) mo.classList.add("hidden"); };
})();

// ===== REGISTRO: VALIDACIONES =====
const LONG_TEL_PAIS = { "+504": 8, "+52": 10, "+503": 8, "+502": 8, "+1": 10 };
async function validarPaso1Registro() {
  const n = document.getElementById("etRegNombre").value.trim();
  const c = document.getElementById("etRegCorreo").value.trim().toLowerCase();
  const telNum = document.getElementById("etRegTelefono").value.trim();
  const p = document.getElementById("etRegPin").value;
  const cb = document.getElementById("cbAcepto").checked;
  const pais = document.getElementById("spRegPais").value;
  if (!n || !c || !telNum || !p) return alert("Completa todos los campos");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return alert("Correo inválido");
  const largo = LONG_TEL_PAIS[pais];
  if (!/^\d+$/.test(telNum) || (largo && telNum.length !== largo)) return alert("El número debe tener " + largo + " dígitos");
  if (p.length < 6) return alert("La contraseña debe tener al menos 6 caracteres");
  if (!cb) return alert("Debes aceptar los términos y la política");
  try {
    const docTel = await db.collection("clientes").doc(pais + telNum).get();
    if (docTel.exists) return alert("Teléfono ya registrado");
    const snapEmail = await db.collection("clientes").where("correo", "==", c).get();
    if (!snapEmail.empty) return alert("Correo ya registrado");
  } catch (e) {
    return alert("No se pudo verificar tus datos. Revisa tu conexión.");
  }
  document.getElementById("layoutRegPaso1").classList.add("hidden");
  document.getElementById("layoutRegPaso2").classList.remove("hidden");
}

// ===== PEDIDOS: CARGA EN PARALELO =====
const ESTADOS_FINALES = ["ENTREGADO", "ENTREGADA", "COMPLETADO", "COMPLETADA", "FINALIZADO", "FINALIZADA", "TERMINADO", "TERMINADA", "DELIVERED", "CANCELADO", "CANCELADA"];

function etiquetaEstado(es) {
  if (es === "NUEVO" || es === "PENDIENTE") return ["⏳ Esperando restaurante", "#D97706"];
  if (es === "ACEPTADO") return ["👨‍🍳 Preparando tu orden", "#2563EB"];
  if (es === "EN_CAMINO" || es === "DESPACHADO") return ["🛵 En camino", "#059669"];
  if (es.indexOf("CANCEL") === 0) return ["❌ Cancelado", "#DC2626"];
  if (ESTADOS_FINALES.includes(es)) return ["✅ Entregado", "#475569"];
  return ["🛵 " + es, "#059669"];
}

async function cargarHistorial() {
  if (window.llvAndroid && window.llvPedidosRapido) return window.llvPedidosRapido();
  const c = document.getElementById("listContHistorial");
  if (!c) return;
  const miFiltro = filtroPedidos;
  c.innerHTML = '<div class="empty-box"><p>Cargando pedidos...</p></div>';
  let snap;
  try {
    snap = await db.collection("clientes").doc(miTelefono).collection("mis_pedidos").get();
  } catch (e) {
    c.innerHTML = '<div class="empty-box"><p>No se pudieron cargar tus pedidos.</p></div>';
    return;
  }
  if (snap.empty) { c.innerHTML = '<div class="empty-box"><p>Aún no tienes pedidos registrados.</p></div>'; return; }
  const res = await Promise.all(snap.docs.map(async doc => {
    const d = doc.data();
    if (!d.rId || !d.pId) return null;
    try {
      const _hc = window._histFin && window._histFin[d.pId];
      if (_hc) return { d, r: _hc };
      const r = await db.collection("restaurantes").doc(d.rId).collection("pedidos").doc(d.pId).get();
      if (!r.exists) return null;
      const _rd = r.data();
      if (ESTADOS_FINALES.includes(String(_rd.estado || "NUEVO").toUpperCase())) (window._histFin = window._histFin || {})[d.pId] = _rd;
      return { d, r: _rd };
    } catch (e) { return null; }
  }));
  if (miFiltro !== filtroPedidos) return;
  const filas = res.filter(Boolean).map(x => {
    const es = (x.r.estado || "NUEVO").toUpperCase();
    return Object.assign(x, { es, fin: ESTADOS_FINALES.includes(es) });
  }).filter(x => miFiltro === 0 ? !x.fin : x.fin);
  c.innerHTML = "";
  if (!filas.length) {
    c.innerHTML = '<div class="empty-box"><p>' + (miFiltro === 0 ? "No tienes pedidos en curso ahora." : "Aún no tienes pedidos finalizados.") + "</p></div>";
    return;
  }
  filas.sort((a, b) => (b.r.id_numerico || 0) - (a.r.id_numerico || 0));
  filas.forEach(x => {
    const r = x.r, et = etiquetaEstado(x.es);
    const card = document.createElement("div");
    card.className = "card card-row";
    card.style.margin = "0 0 12px";
    card.style.cursor = "pointer";
    card.innerHTML = '<div style="flex:1;min-width:0"><h4 style="font-size:15px">' + esc(r.restaurante_nombre) + " • L. " + Number(r.total || 0).toFixed(2) + '</h4><p class="sub-muted" style="white-space:pre-line;margin:3px 0 8px">' + esc(r.nombre_plato) + '</p><span style="font-size:12px;font-weight:700;color:' + et[1] + '">' + et[0] + '</span></div><span style="font-size:18px;color:var(--c-primary)">➔</span>';
    card.onclick = () => {
      if (!x.fin) {
        pedidoActivoId = x.d.pId;
        restIdSeleccionadoTemp = x.d.rId;
        rNombreTemp = r.restaurante_nombre;
        restauranteLatTemp = r.restaurante_lat || miLat;
        restauranteLonTemp = r.restaurante_lon || miLon;
        localStorage.setItem("pedidoActivoId", pedidoActivoId);
        localStorage.setItem("restIdActivo", restIdSeleccionadoTemp);
        localStorage.setItem("rNombreActivo", rNombreTemp);
        abrirPantallaSeguimientoEnVivo();
      } else {
        alert("Restaurante: " + r.restaurante_nombre + "\nFecha: " + (r.fecha || "") + "\nEstado: " + x.es + "\n\n" + (r.nombre_plato || "") + "\n\nProductos: L. " + (Number(r.subtotal || 0) + Number(r.aumento || 0)).toFixed(2) + "\nEnvío: L. " + Number(r.costo_envio || 0).toFixed(2) + "\nTotal: L. " + Number(r.total || 0).toFixed(2));
      }
    };
    c.appendChild(card);
  });
}


// ===== LEGAL EN VENTANA MODAL =====
function verLegal(titulo, texto, desdeAjustes) {
  const m = crearModalAjustes();
  const volver = desdeAjustes !== false;
  m.innerHTML = '<div class="dialog-card" style="display:flex;flex-direction:column;max-height:82vh">' +
    '<h3 style="margin-bottom:12px">' + esc(titulo) + '</h3>' +
    '<div style="flex:1;overflow-y:auto;white-space:pre-wrap;font-size:13.5px;line-height:1.5;color:var(--c-text);margin-bottom:14px">' + esc(texto || "Este documento no está disponible por el momento.") + '</div>' +
    '<button class="btn btn-primary" id="legVol">' + (volver ? "❮ Volver" : "CERRAR") + '</button></div>';
  document.getElementById("legVol").onclick = volver ? abrirAjustes : () => m.classList.add("hidden");
  m.classList.remove("hidden");
}

function filaLinksLegales(centrado) {
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;justify-content:" + (centrado ? "center" : "flex-start") + ";gap:6px 14px;margin:12px 0";
  [["📜 Términos y Condiciones", "Términos y Condiciones", LEGAL_TERMINOS], ["📄 Política de Privacidad", "Política de Privacidad", LEGAL_POLITICA]].forEach(x => {
    const a = document.createElement("a");
    a.href = "javascript:void(0)";
    a.textContent = x[0];
    a.style.cssText = "color:#2563EB;font-size:13px;text-decoration:none";
    a.onclick = e => { e.preventDefault(); verLegal(x[1], x[2], false); };
    row.appendChild(a);
  });
  return row;
}

(function () {
  const lg = document.getElementById("layoutLogin");
  if (lg) lg.appendChild(filaLinksLegales(true));
  const bs = document.getElementById("btnRegPasoSiguiente");
  if (bs && bs.parentNode) bs.parentNode.insertBefore(filaLinksLegales(false), bs);
})();

// ===== CUENTA Y LEGAL (igual que la app) =====
const CORREO_SOPORTE = "pharethd@gmail.com";

function abrirAjustes() {
  const m = crearModalAjustes();
  m.innerHTML = '<div class="dialog-card">' +
    '<h3 style="margin-bottom:4px">Cuenta y legal ⚙️</h3>' +
    '<p class="card-desc" style="margin-bottom:16px">Información legal y de tu cuenta.</p>' +
    '<button class="btn btn-primary" id="ajPol" style="margin-bottom:10px">📄 Política de Privacidad</button>' +
    '<button class="btn btn-primary" id="ajTer" style="margin-bottom:10px">📜 Términos y Condiciones</button>' +
    '<button class="btn btn-blue" id="ajCon" style="margin-bottom:10px">✉️ Contacto y soporte</button>' +
    '<p class="sub-muted" style="margin:8px 0 12px;line-height:1.4">Si eliminas tu cuenta se borran tu perfil, direcciones, historial de pedidos y mensajes del chat. Los pedidos en los registros del local se conservan solo de forma anonimizada.</p>' +
    '<button class="btn btn-danger" id="ajEli" style="margin-bottom:10px">🗑 Eliminar mi cuenta</button>' +
    '<button class="btn btn-muted" id="ajCer">CERRAR</button></div>';
  document.getElementById("ajPol").onclick = () => verLegal("Política de Privacidad", LEGAL_POLITICA, true);
  document.getElementById("ajTer").onclick = () => verLegal("Términos y Condiciones", LEGAL_TERMINOS, true);
  document.getElementById("ajCon").onclick = () => { window.location.href = "mailto:" + CORREO_SOPORTE + "?subject=" + encodeURIComponent("Soporte Llevari"); };
  document.getElementById("ajEli").onclick = confirmarEliminarCuenta;
  document.getElementById("ajCer").onclick = () => m.classList.add("hidden");
  m.classList.remove("hidden");
}

function confirmarEliminarCuenta() {
  if (!miTelefono) { toast("No hay sesión iniciada"); return; }
  if (pedidoActivoId || localStorage.getItem("pedidoActivoId")) {
    toast("Tienes un pedido en curso. Espera a que termine o cancélalo antes de eliminar tu cuenta.");
    return;
  }
  const u = auth.currentUser;
  if (!u || !u.email) { toast("Cierra sesión, vuelve a entrar e intenta de nuevo."); return; }
  const m = crearModalAjustes();
  m.innerHTML = '<div class="dialog-card">' +
    '<h3 style="margin-bottom:8px">¿Eliminar tu cuenta?</h3>' +
    '<p class="card-desc" style="margin-bottom:14px">Se borrarán tu perfil, teléfono, correo, contraseña, direcciones, historial de pedidos y mensajes del chat. Los pedidos en el local quedan anonimizados. Esta acción no se puede deshacer.<br><br>Escribe tu contraseña para confirmar.</p>' +
    '<div class="input-group"><input type="password" id="elPass" placeholder="Tu contraseña" /></div>' +
    '<button class="btn btn-danger" id="elOk" style="margin-bottom:10px">Sí, eliminar</button>' +
    '<button class="btn btn-muted" id="elNo">Cancelar</button></div>';
  document.getElementById("elNo").onclick = abrirAjustes;
  document.getElementById("elOk").onclick = () => {
    const p = document.getElementById("elPass").value;
    if (!p) { toast("Escribe tu contraseña"); return; }
    eliminarCuentaWeb(u, p);
  };
  m.classList.remove("hidden");
}

let eliminandoCuenta = false;
async function eliminarCuentaWeb(u, pass) {
  if (eliminandoCuenta) return;
  eliminandoCuenta = true;
  const tel = miTelefono;
  try {
    try {
      await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, pass));
    } catch (e) { toast("Contraseña incorrecta"); return; }
    toast("Eliminando cuenta...");
    try {
      const snap = await db.collection("clientes").doc(tel).collection("mis_pedidos").get();
      await Promise.all(snap.docs.map(async d => {
        const x = d.data();
        if (x.rId && x.pId) {
          const pr = db.collection("restaurantes").doc(x.rId).collection("pedidos").doc(x.pId);
          const s = await pr.get();
          if (s.exists) {
            const ch = await pr.collection("chat").get();
            await Promise.all(ch.docs.map(c => c.ref.delete()));
            await pr.update({ cliente_nombre: "Cliente eliminado", cliente_telefono: "", cliente_lat: 0, cliente_lon: 0, cliente_direccion_desc: "" });
          }
        }
        await d.ref.delete();
      }));
      await db.collection("clientes").doc(tel).delete();
      const q = await db.collection("clientes").where("telefono", "==", tel).get();
      await Promise.all(q.docs.map(d => d.ref.delete()));
      await u.delete();
    } catch (e) {
      toast("No se pudo eliminar todo. Revisa tu conexión e intenta de nuevo, o escribe a " + CORREO_SOPORTE);
      return;
    }
    crearModalAjustes().classList.add("hidden");
    try { await auth.signOut(); } catch (e) {}
    localStorage.clear();
    miTelefono = ""; miNombre = ""; pedidoActivoId = "";
    mostrarPantallaLogin();
    toast("Cuenta eliminada");
  } finally {
    eliminandoCuenta = false;
  }
}

