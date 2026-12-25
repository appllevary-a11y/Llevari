// ===== LLV-NAV: BOTÓN ATRÁS (Android/iPhone) Y VOLVER AL MOMENTO ANTERIOR =====
(function () {
  if (window.__llvNav) return;
  const V = { actual: { k: "home", t: "home" }, pila: [], restaurando: false, interno: false, tabAntesSeg: 0 };
  window.__llvNav = V;

  const $ = id => document.getElementById(id);
  const vis = id => { const e = $(id); return !!e && !e.classList.contains("hidden"); };
  const clic = id => { const e = $(id); if (e) e.click(); };
  const ocultar = id => { const e = $(id); if (e) e.classList.add("hidden"); };
  const sesion = () => { try { return !!(auth.currentUser && miTelefono); } catch (e) { return false; } };
  const tabIdx = () => { try { return tabActualIndex; } catch (e) { return 0; } };

  // ---- scroll de Inicio (para volver justo donde estabas) ----
  const leerScroll = () => { const s = $("tabInicio"); return s ? s.scrollTop : 0; };
  const ponerScroll = y => {
    if (!y) return;
    [60, 250, 600].forEach(ms => setTimeout(() => { const s = $("tabInicio"); if (s) s.scrollTop = y; }, ms));
  };

  // ---- vistas dentro de Inicio (menú, ver todos, búsqueda, etc.) ----
  function entrar(d, scrollPrevio) {
    if (V.actual.k === d.k) { Object.assign(V.actual, d); return; }
    V.actual.scroll = scrollPrevio === undefined ? leerScroll() : scrollPrevio;
    V.pila.push(V.actual);
    V.actual = d;
    agendar();
  }

  function reiniciarVistas() {
    V.pila = [];
    V.actual = { k: "home", t: "home" };
    agendar();
  }

  function restaurar(v) {
    const et = $("etBuscador");
    V.restaurando = true;
    try {
      if (v.t !== "menu") { try { _vMenuId = null; _vPonerBuscador(false); } catch (e) {} }
      if (et && v.t !== "busq" && v.t !== "menu") { et.value = ""; try { _vSyncX(); } catch (e) {} }
      if (v.t === "home") cargarInicioPrincipal();
      else if (v.t === "busq") {
        if (et) et.value = v.q || "";
        try { _vSyncX(); } catch (e) {}
        const c = $("contRestaurantes"); if (c) c.innerHTML = "";
        filtrarResultados(v.q || "");
      }
      else if (v.t === "todos") verTodosLosRestaurantes();
      else if (v.t === "precio") mostrarPlatosPorPrecio(v.a);
      else if (v.t === "hasta") mostrarPlatosHasta(v.a);
      else if (v.t === "menu") abrirMenuRestaurante.apply(null, v.a);
    } catch (e) { console.error(e); }
    finally { V.restaurando = false; }
    ponerScroll(v.scroll);
  }

  function volverVista() {
    const prev = V.pila.pop();
    if (!prev) return;
    V.actual = prev;
    restaurar(prev);
    agendar();
  }

  function volverATabInicio() {
if (window.llvAvisoCarrito && document.querySelector("#tabCarrito.active") && leerCarrito().length) { window.llvAvisoCarrito(); return; }
    mostrarTabInicioSinRecargar();
    const c = $("contRestaurantes");
    if (c && !c.children.length) cargarInicioPrincipal();
  }

  function cerrarSeguimiento() {
    const tab = V.tabAntesSeg;
    clic("bCerrarSeg");
    if (tab === 1 || tab === 2) setTimeout(() => { try { cambiarTab(tab); } catch (e) {} }, 0);
  }

  // ---- capas abiertas ahora mismo (de abajo hacia arriba) ----
  function capas() {
    const L = [];
    const logueado = sesion();
    const authCtx = vis("layoutAuth") || (vis("layoutMapa") && !logueado);
    if (authCtx) {
      if (vis("layoutRecuperar")) L.push({ id: "rec", cerrar: () => clic("lnkVolverLogin") });
      if (vis("layoutRegistro")) {
        L.push({ id: "reg", cerrar: () => clic("lnkRegVolverLog") });
        if (vis("layoutRegPaso2")) L.push({ id: "reg2", cerrar: () => clic("lnkRegVolverPaso1") });
      }
    }
    if (logueado && !vis("layoutAuth")) {
      if (tabIdx() !== 0) L.push({ id: "tab", cerrar: volverATabInicio });
      V.pila.forEach((_, i) => L.push({ id: "vista" + i, cerrar: volverVista }));
    }
    if (vis("layoutMapa")) L.push({ id: "mapa", cerrar: () => clic("btnCerrarMapa") });
    if (vis("modalDetalleDir")) L.push({ id: "dir", cerrar: () => ocultar("modalDetalleDir") });
    if (vis("layoutTipoServicio")) L.push({ id: "serv", cerrar: () => clic("btnVolverServicio") });
    if (vis("layoutAnimacion")) L.push({ id: "anim", cerrar: () => {} });
    if (vis("layoutSeguimiento")) L.push({ id: "seg", cerrar: cerrarSeguimiento });
    if (vis("modalPlatoPro")) L.push({ id: "plato", cerrar: () => clic("btnCloseModalPlato") });
    if (vis("modalSelectorUbicaciones")) L.push({ id: "ubis", cerrar: () => clic("btnModalCerrarUbi") });
    const np = $("llvNotifPanel"); if (np && !np.classList.contains("hidden")) L.push({ id: "notifs", cerrar: () => np.classList.add("hidden") });
    const aj = $("modalAjustes");
    if (aj && !aj.classList.contains("hidden")) {
      L.push({ id: "ajustes", cerrar: () => aj.classList.add("hidden") });
      const lv = $("legVol");
      const sub = $("pfVolver") || (lv && /Volver/.test(lv.textContent || "") ? lv : null);
      if (sub) L.push({ id: "ajsub", cerrar: () => sub.click() });
    }
    const al = $("llvAlertOverlay");
    if (al && !al.classList.contains("hidden")) {
      const card = al.querySelector(".llv-alert-card");
      if (!(card && card.style.animation)) L.push({ id: "alerta", cerrar: () => clic("llvAlertBtn") });
    }
    if ($("llvVista")) L.push({ id: "foto", cerrar: () => window.llvCerrarVista() });
    if ($("llvCalif")) L.push({ id: "calif", cerrar: () => window.llvCerrarCalif() });
    if ($("llvConfirm")) L.push({ id: "conf", cerrar: () => window.llvCerrarConfirm() });
    if ($("llvVersion")) L.push({ id: "vers", cerrar: () => window.llvCerrarVersion() });
  if(document.getElementById("llvAyuda")) L.push({id:"ayuda",cerrar:function(){window.llvCerrarAyuda&&window.llvCerrarAyuda();}});
    if (document.getElementById("llvSug2")) L.push({ id: "sug", cerrar: function () { var h = document.getElementById("llvSug2"); if (h) h.remove(); } });
    if (document.getElementById("llvPreg")) L.push({ id: "preg", cerrar: function () { var m = document.getElementById("llvPreg"); if (m) m.remove(); } });
    if (document.getElementById("llvElim")) L.push({ id: "elim", cerrar: function () { var m = document.getElementById("llvElim"); if (m) m.remove(); } });
    if (document.getElementById("llvReemp")) L.push({ id: "reemp", cerrar: function () { var m = document.getElementById("llvReemp"); if (m) m.remove(); } });
    if (document.getElementById("llvSugLoad")) L.push({ id: "sugload", cerrar: function () { var b = document.querySelector("#llvSugLoad button"); if (b) b.click(); } });
    return L;
  }

  function cerrarCapa(c) {
    V.interno = true;
    try { c.cerrar(); } catch (e) { console.error(e); }
    finally { V.interno = false; }
  }

  // ---- historial del navegador sincronizado con las capas ----
  let histDepth = 0, esperando = false, idsPrev = [], tSync = null;
  try { history.scrollRestoration = "manual"; } catch (e) {}
  try { history.replaceState({ llv: 0 }, ""); } catch (e) {}

  function agendar() { if (tSync) return; tSync = setTimeout(() => { tSync = null; sync(); }, 0); }

  function sync() {
    /* LLV-ATRAS-V2 */
    const ids = capas().map(x => x.id);
    if (ids.indexOf("seg") >= 0 && idsPrev.indexOf("seg") < 0) V.tabAntesSeg = tabIdx();
    idsPrev = ids;
  }

  function reservar(e) {
    if (!e.isTrusted) return;
    esperando = false;
    let d = (history.state && history.state.llv) || 0;
    while (d < 12) history.pushState({ llv: ++d }, "");
    histDepth = d;
  }
  window.addEventListener("click", reservar, true);
  window.addEventListener("touchend", reservar, true);

  window.addEventListener("popstate", e => {
    histDepth = (e.state && e.state.llv) || 0;
    const vp = document.getElementById("llvVista");
    if (vp) { vp.remove(); return; }
    if (esperando) { esperando = false; return; }
    const mp = document.getElementById("modalPlatoPro");
    if (mp && !mp.classList.contains("hidden")) { mp.classList.add("hidden"); return; }
    const L = capas();
    if (L.length) cerrarCapa(L[L.length - 1]);
    else { llvSalirApp(histDepth); esperando = true; history.forward(); }
    agendar();
  });

  function atras() {
    if (histDepth > 0) { history.back(); return; }
    const L = capas();
    if (L.length) cerrarCapa(L[L.length - 1]);
  }
  window.LLVNav = { atras: atras, capas: () => capas().map(c => c.id), pila: () => V.pila.map(v => v.k), depth: () => histDepth };

  // Botones ❮ de la página: ahora regresan un paso (no directo a Inicio)
  document.addEventListener("click", e => {
    if (V.interno) return;
    const t = e.target;
    if (!t || !t.closest) return;
    const b = t.closest(".back-btn");
    if ((b && b.closest("#contRestaurantes")) || t.closest("#bCerrarSeg")) {
      e.stopPropagation();
      e.preventDefault();
      atras();
    }
  }, true);

  // ---- registrar cada vista nueva de Inicio ----
  const _menu = abrirMenuRestaurante;
  abrirMenuRestaurante = function () {
    const restaur = V.restaurando, sc = leerScroll(), antes = $("listMenuPlatos");
    const args = Array.prototype.slice.call(arguments);
    let hecho = false;
    const chequear = () => {
      if (hecho || restaur) return;
      const ahora = $("listMenuPlatos");
      if (ahora && ahora !== antes) { hecho = true; entrar({ k: "menu:" + args[0], t: "menu", a: args }, sc); }
    };
    const p = _menu.apply(this, arguments);
    chequear();
    Promise.resolve(p).then(chequear, chequear);
    return p;
  };

  const _inicio = cargarInicioPrincipal;
  cargarInicioPrincipal = function () {
    if (!V.restaurando && (V.pila.length || V.actual.k !== "home")) reiniciarVistas();
    return _inicio.apply(this, arguments);
  };

  const _todos = verTodosLosRestaurantes;
  verTodosLosRestaurantes = function () {
    if (!V.restaurando) entrar({ k: "todos", t: "todos" });
    return _todos.apply(this, arguments);
  };

  const _precio = mostrarPlatosPorPrecio;
  mostrarPlatosPorPrecio = function (pO) {
    if (!V.restaurando) entrar({ k: "precio:" + pO, t: "precio", a: pO });
    return _precio.apply(this, arguments);
  };

  const _hasta = mostrarPlatosHasta;
  mostrarPlatosHasta = function (tope) {
    if (!V.restaurando) entrar({ k: "hasta:" + tope, t: "hasta", a: tope });
    return _hasta.apply(this, arguments);
  };

  const _filtrar = filtrarResultados;
  filtrarResultados = function (q) {
    if (!V.restaurando && q && !$("listMenuPlatos")) {
      const et = $("etBuscador");
      entrar({ k: "busq", t: "busq", q: (et && et.value) || q });
    }
    return _filtrar.apply(this, arguments);
  };

  try { new MutationObserver(agendar).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] }); } catch (e) {}
  setInterval(sync, 400);
})();

// ===== LLV-ESTADO: estado de los locales en memoria (abrir menú sin esperar internet) =====
(function () {
  window.LLV_ESTADO = window.LLV_ESTADO || {};
  function anotar(snap) {
    try {
      snap.forEach(function (d) {
        const x = d.data() || {};
        window.LLV_ESTADO[d.id] = { cerrado: String(x.estado || "").toUpperCase() === "CERRADO", nombre: x.nombre || "", logo: x.logoUrl || "" };
      });
    } catch (e) {}
  }
  const _rr = restaurantesRapido;
  restaurantesRapido = async function () {
    const k = miCiudad + "|" + miLat + "|" + miLon;
    const m = window._rrMemo;
    if (m && m.k === k && Date.now() - m.t < 90000) return m.s;
    const s = await _rr.apply(this, arguments);
    anotar(s);
    window._rrMemo = { k: k, t: Date.now(), s: s };
    return s;
  };
  const _fr = firmaRest;
  firmaRest = function (snap) { anotar(snap); return _fr.apply(this, arguments); };
})();


// ===== LLV-RAPIDO: locales en tiempo real + inicio sin reconstruir =====
(function () {
  let un = null, raw = null, sig = "", primera = true, tRef = null;
  window.llvRefrescarUI = function () { try { refrescarUI(); } catch (e) {} };

  function refrescarUI() {
    window._homeT = 0;
    if (!miTelefono) return;
    const app = document.getElementById("layoutAppMain");
    if (!app || app.classList.contains("hidden") || tabActualIndex !== 0) return;
    const cont = document.getElementById("contRestaurantes");
    if (!cont) return;
    if (document.getElementById("listMenuPlatos")) {
      const e = (window.LLV_ESTADO || {})[restIdSeleccionadoTemp];
      if (e && e.cerrado) {
        alert({ titulo: e.nombre || "Local", mensaje: "Este local acaba de cerrar 🛑", imagen: formatearImagen(e.logo) });
        if (window.LLVNav) window.LLVNav.atras();
      }
      return;
    }
    const q = document.getElementById("etBuscador");
    if (q && q.value.trim()) { filtrarResultados(q.value.trim()); return; }
    if (document.getElementById("gridTodosLocales")) { verTodosLosRestaurantes(); return; }
    if (cont.querySelector(".hero-slider-wrap")) cargarInicioPrincipal();
  }

  function iniciar() {
    if (un) return;
    try {
      un = db.collection("restaurantes").onSnapshot(function (snap) {
        if (snap.empty && snap.metadata.fromCache) return;
        raw = snap;
        const s = firmaRest(_vSnapMarca(snap));
        if (primera) { primera = false; sig = s; return; }
        if (s === sig) return;
        sig = s;
        clearTimeout(tRef);
        tRef = setTimeout(refrescarUI, 500);
      }, function () { raw = null; });
    } catch (e) { un = null; }
  }

  function detener() {
    if (un) { try { un(); } catch (e) {} }
    un = null; raw = null; sig = ""; primera = true;
  }

  try { auth.onAuthStateChanged(function (u) { if (u) iniciar(); else detener(); }); } catch (e) {}

  const _rrAntes = restaurantesRapido;
  restaurantesRapido = async function () {
    if (raw) return _vSnapMarca(raw);
    return _rrAntes.apply(this, arguments);
  };

  const _lbAntes = _vLocalesBusqueda;
  _vLocalesBusqueda = async function () {
    if (!raw) return _lbAntes.apply(this, arguments);
    const lista = [];
    _vSnapMarca(raw).forEach(function (doc) {
      const r = doc.data();
      if (r.ciudad && String(r.ciudad).toLowerCase() !== String(miCiudad).toLowerCase()) return;
      lista.push({ id: doc.id, nombre: r.nombre || "", lat: r.latitud || 0, lon: r.longitud || 0, cerrado: String(r.estado || "").toUpperCase() === "CERRADO", logo: r.logoUrl || "" });
    });
    return lista;
  };

  const claveHome = function () { return miCiudad + "|" + miLat + "|" + miLon; };

  const _ci = cargarInicioPrincipal;
  cargarInicioPrincipal = function () {
    window._homeK = claveHome();
    window._homeT = Date.now();
    return _ci.apply(this, arguments);
  };

  const _rpt = refrescarPorTarifas;
  refrescarPorTarifas = function () {
    window._homeT = 0;
    return _rpt.apply(this, arguments);
  };

  const _ct = cambiarTab;
  cambiarTab = function (idx) {
    if (idx === 0 && tabActualIndex !== 0) {
      const c = document.getElementById("contRestaurantes");
      const q = document.getElementById("etBuscador");
      if (c && c.querySelector(".hero-slider-wrap") && window._homeK === claveHome() && Date.now() - (window._homeT || 0) < 180000 && !(q && q.value.trim())) {
        tabActualIndex = 0;
        document.querySelectorAll(".nav-item[data-tab]").forEach(function (el) { el.classList.toggle("active", parseInt(el.getAttribute("data-tab")) === 0); });
        document.querySelectorAll(".tab-view").forEach(function (t, i) { t.classList.toggle("active", i === 0); });
        actualizarBadgeCarrito();
        if (pedidoActivoId || document.getElementById("bannerActivo")) revisarPedidoActivo();
        return;
      }
    }
    return _ct.apply(this, arguments);
  };
})();


// ===== LLV-ANDROID: fotos livianas y menos trabajo por plato =====
(function () {
  const cache = new Map(), cola = [];
  let activos = 0, io = null;

  function clave(s) { const m = Math.floor(s.length / 2); return s.length + "|" + s.substr(m, 50) + "|" + s.slice(-50); }

  function paso() {
    while (activos < 2 && cola.length) {
      const t = cola.shift();
      activos++;
      t().then(function () {}, function () {}).then(function () { activos--; paso(); });
    }
  }

  function miniatura(src) {
    const k = clave(src);
    if (cache.has(k)) return cache.get(k);
    const p = new Promise(function (res) {
      cola.push(function () {
        return fetch(src).then(function (r) { return r.blob(); })
          .then(function (b) { return createImageBitmap(b, { resizeWidth: 260, resizeQuality: "medium" }); })
          .then(function (bmp) {
            const c = document.createElement("canvas");
            c.width = bmp.width; c.height = bmp.height;
            const x = c.getContext("2d");
            x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
            x.drawImage(bmp, 0, 0);
            if (bmp.close) bmp.close();
            return new Promise(function (r2) { c.toBlob(function (bl) { r2(bl ? URL.createObjectURL(bl) : src); }, "image/jpeg", 0.82); });
          })
          .then(function (u) { res(u); }, function () { res(src); });
      });
      paso();
    });
    cache.set(k, p);
    return p;
  }

  function cargar(img) {
    const s = img.getAttribute("data-src");
    if (!s) return;
    img.removeAttribute("data-src");
    if (s.indexOf("data:") === 0 && s.length > 40000 && window.createImageBitmap) miniatura(s).then(function (u) { img.src = u; });
    else img.src = s;
  }

  window.llvLazyImgs = function () {
    const imgs = document.querySelectorAll("img[data-src]");
    if (io) { io.disconnect(); io = null; }
    if (!imgs.length) return;
    const raiz = document.getElementById("tabInicio");
    if (!("IntersectionObserver" in window) || !raiz) { imgs.forEach(cargar); return; }
    io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); cargar(e.target); } });
    }, { root: raiz, rootMargin: "600px 0px" });
    imgs.forEach(function (i) { io.observe(i); });
  };

  // km hacia el local: si la ruta aún no llega, no releer localStorage por cada plato
  const _kmMiss = {};
  const _kmBase = kmHaciaSync;
  kmHaciaSync = function (rLat, rLon) {
    const la = Number(rLat), lo = Number(rLon);
    const a = (!la || !lo) ? miLat + 0.003 : la, b = (!la || !lo) ? miLon + 0.003 : lo;
    const k = claveRutaKm(a, b);
    const g = cacheKmRuta[k];
    if (g) return g;
    const t = _kmMiss[k];
    if (t && Date.now() - t < 1500) return calcularDistanciaKm(a, b, miLat, miLon) * 1.3;
    _kmMiss[k] = Date.now();
    return _kmBase.apply(this, arguments);
  };
})();


// ===== DETECCION IOS =====
(function () {
  var ua = navigator.userAgent || "";
  if (false) { // LLV-IOS-IGUAL
    document.documentElement.classList.add("is-ios");
  }
})();

// ===== PARCHE SERVICIO-FOTOS-ENVIO =====
(function () {
  const cacheLogo = {};
  function setImg(id, src) {
    const im = document.getElementById(id);
    if (!im) return;
    const ph = im.parentElement ? im.parentElement.querySelector(".ph-ico") : null;
    if (!src) { im.removeAttribute("src"); im.classList.add("hidden"); if (ph) ph.style.display = ""; return; }
    if (im.getAttribute("src") === src && !im.classList.contains("hidden")) return;
    im.onload = function () { im.classList.remove("hidden"); if (ph) ph.style.display = "none"; };
    im.onerror = function () { im.classList.add("hidden"); if (ph) ph.style.display = ""; };
    im.src = src;
  }
  async function logoDe(rId) {
    if (!rId) return "";
    if (cacheLogo[rId]) return cacheLogo[rId];
    let l = "";
    try { const e = window.LLV_ESTADO && window.LLV_ESTADO[rId]; if (e && e.logo) l = e.logo; } catch (e) {}
    if (!l) { try { const d = await db.collection("restaurantes").doc(rId).get(); if (d.exists) l = d.data().logoUrl || ""; } catch (e) {} }
    if (l) cacheLogo[rId] = formatearImagen(l);
    return cacheLogo[rId] || "";
  }
  const _prevServ = alternarModalidadServicio;
  alternarModalidadServicio = function (deliv) {
    _prevServ(deliv);
    try {
      const sub = Math.round(precioPlatoTemp);
      const t = calcularTarifa(kmHaciaSync(restauranteLatTemp, restauranteLonTemp), sub, extrasPlatoTemp);
      const i1 = document.getElementById("svInfo1"), i2 = document.getElementById("svInfo2");
      if (i1) i1.textContent = modalidadDelivery ? "Recibes en 20-35 min" : "Pasas por tu pedido cuando esté listo";
      if (i2) i2.textContent = modalidadDelivery ? "Envío L. " + t.envio : "Sin costo de envío";
      const im = imgPlatoTemp ? formatearImagen(imgPlatoTemp) : "";
      setImg("svImgItem", im);
      const rId = restIdSeleccionadoTemp;
      setImg("svLogoRest", cacheLogo[rId] || "");
      logoDe(rId).then(function (l) {
        if (rId !== restIdSeleccionadoTemp) return;
        setImg("svLogoRest", l);
        if (!im) setImg("svImgItem", l);
      });
    } catch (e) {}
  };
})();

// ===== PARCHE LOGO-EN-LUGAR-DE-MOTO =====
(function () {
  const MOTO = "\uD83D\uDEF5";
  const SKIP = "#llcGrid,#llcMsgs,textarea,input,script,style,title,option,svg";
  try { new Image().src = "logo.png"; } catch (e) {}
  function crearLogo() {
    const im = document.createElement("img");
    im.src = "logo.png"; im.alt = ""; im.className = "llv-logo-moto"; im.draggable = false;
    return im;
  }
  function procesarTexto(tn) {
    const v = tn.nodeValue;
    if (!v || v.indexOf(MOTO) < 0) return;
    const p = tn.parentElement;
    if (!p || p.closest(SKIP)) return;
    // PARCHE MOTO-ENVIO
    const partes = v.split(/\uD83D\uDEF5(?!\s*(?:Env[ií]o\s*)?L\.)/);
    if (partes.length < 2) return;
    const frag = document.createDocumentFragment();
    partes.forEach(function (txt, i) {
      if (txt) frag.appendChild(document.createTextNode(txt));
      if (i < partes.length - 1) frag.appendChild(crearLogo());
    });
    tn.parentNode.replaceChild(frag, tn);
  }
  function procesar(raiz) {
    if (!raiz) return;
    if (raiz.nodeType === 3) { procesarTexto(raiz); return; }
    if (raiz.nodeType !== 1 && raiz.nodeType !== 11) return;
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null);
    const lista = [];
    while (w.nextNode()) { if (w.currentNode.nodeValue.indexOf(MOTO) >= 0) lista.push(w.currentNode); }
    lista.forEach(procesarTexto);
  }
  let pend = new Set(), prog = false;
  function programar() {
    if (prog) return; prog = true;
    requestAnimationFrame(function () {
      prog = false;
      const l = Array.from(pend); pend = new Set();
      l.forEach(function (n) { try { procesar(n); } catch (e) {} });
    });
  }
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === "characterData") { pend.add(m.target); }
      else m.addedNodes.forEach(function (n) { pend.add(n); });
    });
    programar();
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  procesar(document.body);
  if (typeof marcadorSeg === "function") {
    const _mSeg = marcadorSeg;
    marcadorSeg = function (emoji, label, lng, lat) {
      const m = _mSeg(emoji, label, lng, lat);
      if (emoji === MOTO) { try { m.getElement().lastChild.style.fontSize = "26px"; } catch (e) {} }
      return m;
    };
  }
})();

// ===== PARCHE MENU-RAPIDO =====
(function () {
  const _origMenu = window.abrirMenuRestaurante;
  if (typeof _origMenu !== "function") return;
  function aItems(snap, rId, rNom, rLat, rLon, logoUrl) {
    const r = [];
    snap.forEach(function (d) {
      const pt = d.data();
      if (pt.nombre && pt.precio > 0) r.push({ rId: rId, rNom: rNom, rLat: rLat, rLon: rLon, rLogo: formatearImagen(logoUrl), rCerrado: false, pComp: pt.complemento === true, pNom: pt.nombre, pDesc: pt.descripcion || "", pPrec: pt.precio, pImg: ((pt.imagenHD || pt.imagenUrl) ? formatearImagen(pt.imagenHD || pt.imagenUrl) : llvIcono(pt.nombre)), pOps: pt.opciones || "" });
    });
    return r;
  }
  function firma(l) { return l.map(function (p) { return p.pNom + "|" + p.pPrec + "|" + String(p.pImg || "").length; }).sort().join("~"); }
  function abrirConItems(args, items) {
    todosLosProductosCache.push.apply(todosLosProductosCache, items);
    let p;
    try { p = _origMenu.apply(null, args); }
    finally { todosLosProductosCache = todosLosProductosCache.filter(function (x) { return items.indexOf(x) < 0; }); }
    return p;
  }
  window.abrirMenuRestaurante = async function (rId, rNom, rLat, rLon, logoUrl) {
    const args = arguments;
    let desdeCache = [];
    try {
      if (!(todosLosProductosCache || []).some(function (p) { return p.rId === rId; })) {
        const col = db.collection("restaurantes").doc(rId).collection("productos");
        const snap = await Promise.race([col.get({ source: "cache" }), new Promise(function (r) { setTimeout(function () { r(null); }, 700); })]);
        if (snap && !snap.empty) desdeCache = aItems(snap, rId, rNom, rLat, rLon, logoUrl);
      }
    } catch (e) {}
    if (!desdeCache.length) return _origMenu.apply(this, args);
    const res = abrirConItems(args, desdeCache);
    try {
      db.collection("restaurantes").doc(rId).collection("productos").get({ source: "server" }).then(function (s) {
        const frescos = aItems(s, rId, rNom, rLat, rLon, logoUrl);
        if (!frescos.length || firma(frescos) === firma(desdeCache)) return;
        if (!document.getElementById("listMenuPlatos") || String(restIdSeleccionadoTemp) !== String(rId)) return;
        abrirConItems(args, frescos);
      }).catch(function () {});
    } catch (e) {}
    return res;
  };
})();

// ===== PARCHE MEDIR-MENU =====
(function () {
  const _o = window.abrirMenuRestaurante;
  if (typeof _o !== "function") return;
  window.abrirMenuRestaurante = async function (rId) {
    const t0 = performance.now();
    const enRam = (todosLosProductosCache || []).some(function (p) { return p.rId === rId; });
    const r = _o.apply(this, arguments);
    let tFila = 0, tImg = 0;
    const iv = setInterval(function () {
      const list = document.getElementById("listMenuPlatos");
      if (list) {
        if (!tFila && list.querySelector(".product-row-card")) tFila = performance.now() - t0;
        if (tFila && !tImg) { const im = list.querySelector("img.img-fill"); if (im && im.complete && im.naturalWidth > 0) tImg = performance.now() - t0; }
      }
      if ((tFila && tImg) || performance.now() - t0 > 20000) {
        clearInterval(iv);
      }
    }, 100);
    return r;
  };
})();

// ===== PARCHE MENU-PRIORIDAD =====
(function () {
  const _o = window.abrirMenuRestaurante;
  if (typeof _o !== "function") return;
  window.abrirMenuRestaurante = function (rId) {
    const sinRam = !(todosLosProductosCache || []).some(function (p) { return p.rId === rId; });
    let pend = [];
    if (/android/i.test(navigator.userAgent) && sinRam && colaProd.length) pend = colaProd.splice(0, colaProd.length);
    const t0 = performance.now();
    const r = _o.apply(this, arguments);
    if (pend.length) {
      const iv = setInterval(function () {
        const l = document.getElementById("listMenuPlatos");
        if ((l && l.querySelector(".product-row-card")) || performance.now() - t0 > 15000) {
          clearInterval(iv);
          pend.forEach(function (f) { colaProd.push(f); });
          pend = [];
          siguienteProd();
        }
      }, 200);
    }
    return r;
  };
})();

// ===== PARCHE MENU-REST =====
(function () {
  const _o = window.abrirMenuRestaurante;
  if (typeof _o !== "function") return;
  function cv(x) {
    if (!x) return null;
    if ("stringValue" in x) return x.stringValue;
    if ("integerValue" in x) return Number(x.integerValue);
    if ("doubleValue" in x) return x.doubleValue;
    if ("booleanValue" in x) return x.booleanValue;
    if (x.arrayValue) return (x.arrayValue.values || []).map(cv);
    if (x.mapValue) { const o = {}; const f = x.mapValue.fields || {}; Object.keys(f).forEach(function (k) { o[k] = cv(f[k]); }); return o; }
    return null;
  }
  async function pedirRest(rId) {
    const h = {};
    try { if (auth.currentUser) h.Authorization = "Bearer " + (await auth.currentUser.getIdToken()); } catch (e) {}
    const url = "https://firestore.googleapis.com/v1/projects/" + firebaseConfig.projectId + "/databases/(default)/documents/restaurantes/" + encodeURIComponent(rId) + "/productos?pageSize=300&key=" + firebaseConfig.apiKey;
    const ctl = new AbortController();
    const to = setTimeout(function () { ctl.abort(); }, 4000);
    try {
      const resp = await fetch(url, { headers: h, signal: ctl.signal });
      if (!resp.ok) return null;
      const j = await resp.json();
      return (j.documents || []).map(function (d) {
        const o = {}; const f = d.fields || {};
        Object.keys(f).forEach(function (k) { o[k] = cv(f[k]); });
        return o;
      });
    } catch (e) { return null; } finally { clearTimeout(to); }
  }
  window.abrirMenuRestaurante = async function (rId, rNom, rLat, rLon, logoUrl) {
    const args = arguments;
    const sinRam = !(todosLosProductosCache || []).some(function (p) { return p.rId === rId; });
    if (!sinRam || !/android/i.test(navigator.userAgent)) return _o.apply(this, args);
    const t0 = performance.now();
    const docs = await pedirRest(rId);
    const items = (docs || []).filter(function (pt) { return pt.nombre && pt.precio > 0; }).map(function (pt) {
      return { rId: rId, rNom: rNom, rLat: rLat, rLon: rLon, rLogo: formatearImagen(logoUrl), rCerrado: false, pComp: pt.complemento === true, pNom: pt.nombre, pDesc: pt.descripcion || "", pPrec: pt.precio, pImg: ((pt.imagenHD || pt.imagenUrl) ? formatearImagen(pt.imagenHD || pt.imagenUrl) : llvIcono(pt.nombre)), pOps: pt.opciones || "" };
    });
    if (!items.length) return _o.apply(this, args);
    todosLosProductosCache.push.apply(todosLosProductosCache, items);
    let p;
    try { p = _o.apply(this, args); }
    finally { todosLosProductosCache = todosLosProductosCache.filter(function (x) { return items.indexOf(x) < 0; }); }
    return p;
  };
})();

// ===== PARCHE DESC-PEDIDO =====
let descPlatoTemp = "";
let descCarritoTemp = "";
function armarProductosDetalleWeb() {
  const ns = String(platoTemp || "").split("\n"), ds = String(descPlatoTemp || "").split("\n");
  const r = [];
  ns.forEach(function (n, i) {
    if (!n.trim()) return;
    const it = { nombre: n.trim(), cantidad: 1, descripcion: String(ds[i] || "").trim() };
    if (ns.length === 1) it.precio = Number(precioPlatoTemp) || 0;
    r.push(it);
  });
  return r;
}


/* LLV-SALIR-APP */
function llvSalirApp(d) {
  const tab = document.querySelector(".nav-item[data-tab].active");
  if (tab && tab.getAttribute("data-tab") !== "0") { cambiarTab(0); return; }
  if (document.getElementById("llvSalirApp")) return;
  const f = document.createElement("div");
  f.id = "llvSalirApp";
  f.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center";
  const bt = "display:block;width:100%;height:48px;border:0;border-radius:14px;font-weight:700;font-size:15px;margin-top:10px;";
  f.innerHTML = '<div style="width:78%;max-width:340px;background:#fff;color:#1f2937;border-radius:24px;padding:22px;text-align:center"><b style="font-size:19px">¿Quieres salir?</b>' +
    '<button data-a="no" style="' + bt + 'background:#0028ff;color:#fff">Quedarme</button>' +
    '<button data-a="si" style="' + bt + 'background:none;color:#dc2626">Sí, salir</button></div>';
  f.onclick = e => {
    const a = e.target.getAttribute("data-a");
    if (!a && e.target !== f) return;
    f.remove();
    if (a === "si") history.go(-(((history.state && history.state.llv) || 0) + 1));
  };
  document.body.appendChild(f);
}
