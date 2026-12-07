// ===== LOADER PRO =====
const LLV = { activos: {}, seq: 0, el: null, desde: 0, tOcultar: null, rot: null, t1: null, t2: null, i: 0 };
const LLV_TIPS = ["Preparando todo para ti", "Ya casi está", "Un momentito más"];

function llvCrear() {
  if (LLV.el) return LLV.el;
  const d = document.createElement("div");
  d.id = "llvOverlay";
  d.className = "llv";
  d.setAttribute("role", "status");
  d.setAttribute("aria-live", "polite");
  d.innerHTML = '<div class="llv-box">' +
    '<div class="llv-scene"><span class="llv-halo"></span><span class="llv-ring"></span>' +
    '<span class="llv-orbit"><i></i></span><span class="llv-orbit llv-o2"><i></i></span>' +
    '<div class="llv-core"><span class="llv-moto">🛵</span><span class="llv-sombra"></span></div></div>' +
    '<div class="llv-brand">LLEVARI</div>' +
    '<div id="llvMsg" class="llv-msg">Cargando</div>' +
    '<div class="llv-bar"><i></i></div>' +
    '<div id="llvTip" class="llv-tip"></div></div>';
  document.body.appendChild(d);
  LLV.el = d;
  return d;
}

function llvTip(txt) {
  const t = document.getElementById("llvTip");
  if (!t) return;
  t.classList.remove("in");
  void t.offsetWidth;
  t.textContent = txt;
  t.classList.add("in");
}

function llvRotar(on) {
  clearInterval(LLV.rot); clearTimeout(LLV.t1); clearTimeout(LLV.t2);
  if (!on) return;
  LLV.i = 0;
  llvTip(LLV_TIPS[0]);
  LLV.rot = setInterval(() => { LLV.i = (LLV.i + 1) % LLV_TIPS.length; llvTip(LLV_TIPS[LLV.i]); }, 2600);
  LLV.t1 = setTimeout(() => { clearInterval(LLV.rot); llvTip("Tu conexión está un poco lenta, seguimos intentando"); }, 9000);
  LLV.t2 = setTimeout(() => { llvTip("Sigue sin cargar. Revisa tu internet por favor"); }, 22000);
}

function llvUltimoMsg() {
  const ids = Object.keys(LLV.activos);
  return ids.length ? LLV.activos[ids[ids.length - 1]] : "";
}

function llvPintar() {
  if (!Object.keys(LLV.activos).length) return;
  const el = llvCrear();
  const m = document.getElementById("llvMsg");
  if (m) m.textContent = llvUltimoMsg();
  clearTimeout(LLV.tOcultar);
  if (!el.classList.contains("on")) {
    LLV.desde = Date.now();
    el.classList.add("on");
    llvRotar(true);
  }
}

function llvShow(msg, o) {
  o = o || {};
  const id = ++LLV.seq;
  LLV.activos[id] = msg || "Un momento";
  const d = o.delay === undefined ? 140 : o.delay;
  if (d <= 0) llvPintar(); else setTimeout(llvPintar, d);
  setTimeout(() => llvHide(id), o.max || 35000);
  return id;
}

function llvHide(id) {
  if (id !== undefined) delete LLV.activos[id];
  if (Object.keys(LLV.activos).length) {
    const m = document.getElementById("llvMsg");
    if (m) m.textContent = llvUltimoMsg();
    return;
  }
  const el = LLV.el;
  if (!el || !el.classList.contains("on")) return;
  clearTimeout(LLV.tOcultar);
  LLV.tOcultar = setTimeout(() => {
    if (Object.keys(LLV.activos).length) return;
    el.classList.remove("on");
    llvRotar(false);
  }, Math.max(0, 450 - (Date.now() - LLV.desde)));
}

function llvEnvolver(nombre, msg, o) {
  const orig = window[nombre];
  if (typeof orig !== "function") return;
  window[nombre] = function () {
    const t = llvShow(msg, o);
    let r;
    try { r = orig.apply(this, arguments); } catch (e) { llvHide(t); throw e; }
    Promise.resolve(r).then(() => llvHide(t), () => llvHide(t));
    return r;
  };
}

llvEnvolver("iniciarSesion", "Entrando a tu cuenta");
llvEnvolver("enviarRecuperacion", "Enviando el enlace");
llvEnvolver("validarPaso1Registro", "Verificando tus datos");
llvEnvolver("finalizarRegistro", "Creando tu cuenta");
llvEnvolver("guardarDatosPerfil", "Guardando tus cambios");
llvEnvolver("guardarNuevaUbicacionCuenta", "Guardando tu ubicación");
llvEnvolver("pedirDesdeCarrito", "Revisando tu pedido");
llvEnvolver("cancelarPedidoActivo", "Verificando tu pedido");
llvEnvolver("eliminarCuentaWeb", "Eliminando tu cuenta");
llvEnvolver("abrirMenuRestaurante", "Abriendo el menú");

// Confirmar pedido: el loader se quita solo cuando aparece la pantalla de animación del pedido
(function () {
  const orig = window.confirmarCreacionPedido;
  if (typeof orig !== "function") return;
  window.confirmarCreacionPedido = async function () {
    const t = llvShow("Confirmando tu pedido", { delay: 0 });
    const anim = document.getElementById("layoutAnimacion");
    let ob = null;
    if (anim && window.MutationObserver) {
      ob = new MutationObserver(() => { if (!anim.classList.contains("hidden")) llvHide(t); });
      ob.observe(anim, { attributes: true, attributeFilter: ["class"] });
    }
    try { return await orig.apply(this, arguments); }
    finally { if (ob) ob.disconnect(); llvHide(t); }
  };
})();

// Mapa: si la librería del mapa aún no cargó, mostrar loader hasta que esté lista
["abrirPantallaSeguimientoEnVivo", "abrirMapaNuevaDireccion"].forEach(n => {
  const orig = window[n];
  if (typeof orig !== "function") return;
  window[n] = function () {
    if (!window.maplibregl) {
      const t = llvShow("Cargando el mapa", { delay: 0, max: 20000 });
      document.addEventListener("maplibre-listo", () => llvHide(t), { once: true });
    }
    return orig.apply(this, arguments);
  };
});

// Pantalla de inicio: loader hasta que Firebase confirme la sesión
(function () {
  const t = llvShow("Iniciando LLEVARI", { delay: 0, max: 12000 });
  try { auth.onAuthStateChanged(() => llvHide(t)); } catch (e) { llvHide(t); }
})();

// Esqueletos y loaders pequeños: reemplazan cualquier texto "Cargando..." / "Preparando..."
function llvInline(txt) {
  return '<div class="llv-in" data-llv="1"><span class="llv-mini"><span class="llv-mini-ring"></span><span class="llv-mini-moto">🛵</span></span><span class="llv-in-t">' + txt + '</span></div>';
}

function llvSkelInicio() {
  const card = '<div class="llv-sk-card"><div class="llv-sk-img"></div><div class="llv-sk-col"><div class="llv-sk-line w70"></div><div class="llv-sk-line w40"></div><div class="llv-sk-line w55"></div></div></div>';
  return '<div class="llv-sk-hero">' + llvInline("Preparando tus antojos") + '</div>' + card + card + card;
}

function llvRevisar(n) {
  if (!n || n.nodeType !== 1 || (n.dataset && n.dataset.llv)) return;
  const sel = ".empty-box,.perfil-load,.sub-muted";
  const lista = [];
  if (n.matches && n.matches(sel)) lista.push(n);
  if (n.querySelectorAll) n.querySelectorAll(sel).forEach(x => lista.push(x));
  lista.forEach(x => {
    if (x.dataset.llv || x.querySelector("[data-llv]")) return;
    const t = (x.textContent || "").replace(/^[^A-Za-zÁ-ú]+/, "").trim();
    if (t.length > 60 || !/^(cargando|preparando)/i.test(t)) return;
    x.dataset.llv = "1";
    if (/^preparando tus antojos/i.test(t)) {
      x.className = "llv-skwrap";
      x.removeAttribute("style");
      x.innerHTML = llvSkelInicio();
    } else {
      x.innerHTML = llvInline(t.replace(/[.…\s]+$/, ""));
    }
  });
}

if (window.MutationObserver) {
  new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(llvRevisar)); })
    .observe(document.body, { childList: true, subtree: true });
}

// "Todos los locales": tarjetas fantasma hasta que lleguen los reales
(function () {
  const orig = window.verTodosLosRestaurantes;
  if (typeof orig !== "function") return;
  window.verTodosLosRestaurantes = function () {
    const r = orig.apply(this, arguments);
    const g = document.getElementById("gridTodosLocales");
    if (g) {
      g.innerHTML = [1, 2, 3, 4].map(() => '<div class="llv-skc" data-llv="1"><div class="llv-sk-img"></div><div class="llv-sk-line w70"></div><div class="llv-sk-line w40"></div></div>').join("");
      const quitar = () => g.querySelectorAll(":scope > .llv-skc").forEach(e => e.remove());
      const ob = new MutationObserver(() => {
        if (g.querySelector(":scope > :not(.llv-skc)")) { quitar(); ob.disconnect(); }
      });
      ob.observe(g, { childList: true });
      setTimeout(() => { quitar(); ob.disconnect(); }, 15000);
    }
    return r;
  };
})();

// Buscador del mapa: "Buscando..." mientras responde el servidor de direcciones
(function () {
  const f = window.fetch;
  if (typeof f !== "function") return;
  window.fetch = function (u) {
    const p = f.apply(this, arguments);
    try {
      if (typeof u === "string" && u.indexOf("nominatim.openstreetmap.org/search") > -1) {
        const g = document.getElementById("geoResults");
        if (g) {
          g.innerHTML = '<div data-llv="1" style="cursor:default">' + llvInline("Buscando") + '</div>';
          g.classList.remove("hidden");
          p.catch(() => { if (g.querySelector("[data-llv]")) { g.innerHTML = ""; g.classList.add("hidden"); } });
        }
      }
    } catch (e) {}
    return p;
  };
})();

// ===== OPTIMIZACION PRO =====
// 1) Productos: no volver a bajarlos de Firestore si se pidieron hace menos de 3 min (y compartir la descarga si ya va en camino)
(function () {
  try {
    const Q = firebase.firestore.Query.prototype, g = Q.get, memo = {};
    Q.get = function (opts) {
      const path = this.path;
      if (opts !== undefined || typeof path !== "string" || !/\/productos$/.test(path)) return g.apply(this, arguments);
      const m = memo[path];
      if (m && m.snap && Date.now() - m.t < 180000) return Promise.resolve(m.snap);
      if (m && m.p) return m.p;
      const p = g.apply(this, arguments).then(
        s => { memo[path] = { t: Date.now(), snap: s }; return s; },
        e => { delete memo[path]; throw e; }
      );
      memo[path] = { p: p };
      return p;
    };
  } catch (e) {}
})();

// 2) Rutas (OSRM): no hacer esperar al cliente más de 1 segundo; el precio exacto se actualiza solo cuando llegue
(function () {
  const orig = window.precargarRutasWeb;
  if (typeof orig !== "function") return;
  window.precargarRutasWeb = function (lista, maxMs) {
    return orig.call(this, lista, Math.min(Number(maxMs) || 1000, 1000));
  };
})();

// 3) Imágenes: decodificar sin bloquear y cargar solo las que se van a ver
(function () {
  if (!window.MutationObserver) return;
  const LAZY = ".rest-card-cover img,.product-thumb-box img,.sug-thumb img";
  function ajustar(n) {
    if (!n || n.nodeType !== 1) return;
    const imgs = n.tagName === "IMG" ? [n] : (n.querySelectorAll ? Array.from(n.querySelectorAll("img")) : []);
    imgs.forEach(im => {
      if (!im.getAttribute("decoding")) im.decoding = "async";
      if (!im.getAttribute("loading") && im.matches(LAZY)) im.loading = "lazy";
    });
  }
  new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(ajustar)); })
    .observe(document.body, { childList: true, subtree: true });
})();

// 4) Mapa: la librería pesada se descarga en segundo plano (ver index.html) o al instante si hace falta
["abrirPantallaSeguimientoEnVivo", "abrirMapaNuevaDireccion"].forEach(n => {
  const orig = window[n];
  if (typeof orig !== "function") return;
  window[n] = function () {
    if (!window.maplibregl && window.llCargarMapa) window.llCargarMapa();
    return orig.apply(this, arguments);
  };
});

// ===== OPTIMIZACION ANTI-CUELGUES =====
(function () {
  // 1. Retrasar la descarga secundaria masiva para no asfixiar la red al abrir la app
  const oldCola = window.colaProductos;
  if (typeof oldCola === "function" && !window._colaParcheada) {
    window._colaParcheada = true;
    let arranque = true;
    window.colaProductos = function (fn) {
      return oldCola(function () {
        // Pausa de 3.5s solo al arrancar, luego corre normal
        const delay = arranque ? 3500 : 0;
        arranque = false;
        return new Promise(r => setTimeout(r, delay)).then(() => fn());
      });
    };
  }

  // 2. Paracaídas de Firebase: Si la red falla o se cuelga >4.5s, forzar lectura de caché
  try {
    function parchear(proto) {
      if (!proto) return;
      const oldGet = proto.get;
      proto.get = function (opts) {
        const reqOriginal = oldGet.apply(this, arguments);
        // Si ya especifica de dónde sacar los datos, no interferimos
        if (opts && (opts.source === "cache" || opts.source === "server")) return reqOriginal;
        
        // Creamos una bomba de tiempo de 4.5 segundos
        const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("TIMEOUT_RED")), (/android/i.test(navigator.userAgent) ? 6000 : 10000)));
        
        // Competencia: Gana el servidor o gana el timeout
        return Promise.race([reqOriginal, timeout]).catch(err => {
          if (err.message === "TIMEOUT_RED") {
            console.warn("Red inestable detectada. Rescatando menú desde caché offline...");
            return oldGet.call(this, { source: "cache" });
          }
          throw err;
        });
      };
    }
    // Aplicar a consultas generales y a documentos específicos
    parchear(firebase.firestore.Query.prototype);
    parchear(firebase.firestore.DocumentReference.prototype);
  } catch (e) {}
})();
// ===== DETECCION ANDROID PRO =====
(function() {
  if (/android/i.test(navigator.userAgent)) {
    document.documentElement.classList.add("is-android");
  }
})();


// ===== OPTIMIZACION ULTRA VELOCIDAD ANDROID =====
(function() {
  // 1. Quitar bloqueos de red al abrir restaurantes (apertura instantánea)
  window.abrirMenuRestaurante = async function(rId, rNom, rLat, rLon, logoUrl) {
    // CANDADO RÁPIDO: usa el estado en memoria (no espera internet)
    const _est = (window.LLV_ESTADO || {})[rId];
    if (_est && _est.cerrado) {
      if (typeof llvHide === "function" && window.LLV) Object.keys(window.LLV.activos || {}).forEach(k => llvHide(k));
      alert({ titulo: _est.nombre || rNom || "Local", mensaje: "Este local está cerrado actualmente 🛑", imagen: formatearImagen(_est.logo || logoUrl) });
      return;
    }
    if (!_est) {
      // Estado desconocido: se abre normal y se verifica en segundo plano
      db.collection("restaurantes").doc(rId).get().then(function (d) {
        if (d.exists && String(d.data().estado || "").toUpperCase() === "CERRADO" && document.getElementById("listMenuPlatos") && String(restIdSeleccionadoTemp) === String(rId)) {
          const rd = d.data();
          alert({ titulo: rd.nombre || rNom || "Local", mensaje: "Este local está cerrado actualmente 🛑", imagen: formatearImagen(rd.logoUrl || logoUrl) });
          if (window.LLVNav) window.LLVNav.atras();
        }
      }).catch(function () {});
    }

    // A. Calcular rutas en fondo, SIN trabar el celular (quitamos el await)
    if (rLat && rLon && typeof window.precargarRutasWeb === "function") {
      window.precargarRutasWeb([{ lat: rLat, lon: rLon }], 1000).catch(()=>{});
    }

    const cont = document.getElementById("contRestaurantes");
    if (!cont) return;

    // B. Pintar la cabecera casi al instante
    cont.innerHTML = `
      <div class="section-header">
        <button class="circle-btn back-btn" onclick="cargarInicioPrincipal()">❮</button>
        <div style="flex:1; margin-left: 14px">
          <h3 style="font-size:18px">${esc(rNom)}</h3>
          <span class="sub-muted">🛵 Envío L. ${envioPara(rLat, rLon)}</span>
        </div>
      </div>
      <div id="listMenuPlatos" style="margin-top:10px">
        <div class="llv-in" data-llv="1" style="margin-top:40px; justify-content:center;"><span class="llv-mini"><span class="llv-mini-ring"></span><span class="llv-mini-moto">🛵</span></span><span class="llv-in-t" style="font-size:16px;">Sirviendo platos</span></div><div style="padding:0 4px"><div class="llv-sk-card"><div class="llv-sk-img"></div><div class="llv-sk-col"><div class="llv-sk-line w70"></div><div class="llv-sk-line w40"></div><div class="llv-sk-line w55"></div></div></div><div class="llv-sk-card"><div class="llv-sk-img"></div><div class="llv-sk-col"><div class="llv-sk-line w70"></div><div class="llv-sk-line w40"></div><div class="llv-sk-line w55"></div></div></div><div class="llv-sk-card"><div class="llv-sk-img"></div><div class="llv-sk-col"><div class="llv-sk-line w70"></div><div class="llv-sk-line w40"></div><div class="llv-sk-line w55"></div></div></div></div>
      </div>
    `;
    
    // Configurar buscador
    restIdSeleccionadoTemp = rId; try { window.llvProdsCache(rId).catch(function () {}); } catch (e) {}
    rNombreTemp = rNom;
    restauranteLatTemp = rLat;
    restauranteLonTemp = rLon;
    if(typeof _vPonerBuscador === 'function') {
      _vMenuId = rId;
      _vPonerBuscador(true, rNom);
    }

    // C. Buscar directo en la memoria RAM del celular (sin tocar Firebase)
    const _t0 = performance.now(); let _org = "RAM";
    const platosEnMemoria = (todosLosProductosCache || []).filter(p => p.rId === rId);
    const list = document.getElementById("listMenuPlatos");
    
    const renderizar = (lista) => {
      if (!list) return;
      list.innerHTML = "";
      if(!lista.length) {
        list.innerHTML = '<div class="empty-box"><p>No hay platos registrados</p></div>';
        return;
      }
      
      // D. DocumentFragment evita que el celular se congele al pintar muchos platos
      const frag = document.createDocumentFragment();
      const _pintar = (p, frag) => {
        const finalPrice = precioVisible(p.pPrec, rLat, rLon);
        const imgSrc = p.pImg || logoUrl;
        const row = document.createElement("div");
        row.className = "product-row-card";
        row.innerHTML = `
          <div class="product-info-left">
            <div>
              <h4>${esc(p.pNom)}</h4>
              <p>${esc(p.pDesc || '')}</p>
            </div>
            <div class="product-price">L. ${finalPrice.toFixed(2)}</div>
          </div>
          <div class="product-thumb-box">
            ${imgSrc ? '<img class="img-fill" decoding="async"/>' : '🍽️'}
            <button class="btn-plus-abs">+</button>
          </div>
        `;
        { const _im = row.querySelector("img"); if (_im && imgSrc) _im.setAttribute("data-src", imgSrc); }
        row.onclick = () => mostrarPlatoPro(rId, rNom, p.pNom, p.pDesc || "", p.pPrec, imgSrc, p.pOps || "", rLat, rLon);
        frag.appendChild(row);
      };
      let _i = 0;
      const _lote = () => {
        if (!list.isConnected) return;
        const f = document.createDocumentFragment();
        const fin = Math.min(_i + (_i === 0 ? 8 : 12), lista.length);
        for (; _i < fin; _i++) _pintar(lista[_i], f);
        list.appendChild(f);
        if (window.llvLazyImgs) llvLazyImgs(list);
        if (_i < lista.length) setTimeout(_lote, 40);
      };
      _lote();
    };

    if (platosEnMemoria.length > 0) {
      setTimeout(() => renderizar(platosEnMemoria), 10);
    } else {
      // Fallback por si la RAM falla (Casi nunca pasará)
      try {
        const colP = db.collection("restaurantes").doc(rId).collection("productos");
        let snap = null;
        _org = "SERVIDOR";
        if (!snap || snap.empty) snap = await colP.get();
        const bajados = [];
        snap.forEach(d => {
           const pt = d.data();
           bajados.push({
             rId: rId, rNom: rNom, rLat: rLat, rLon: rLon, rLogo: formatearImagen(logoUrl),
             pComp: pt.complemento === true, pNom: pt.nombre, pDesc: pt.descripcion || "", pPrec: pt.precio,
             pImg: formatearImagen(pt.imagenHD || pt.imagenUrl || logoUrl), pOps: pt.opciones || ""
           });
        });
        if (!todosLosProductosCache.some(x => x.rId === rId)) bajados.forEach(b => todosLosProductosCache.push(b));
        renderizar(bajados);
      } catch(e) { renderizar([]); }
    }
    
    // E. Quitar de inmediato el loader intrusivo morado de "Abriendo menú"
    if (typeof llvHide === 'function' && window.LLV) {
       Object.keys(window.LLV.activos || {}).forEach(k => llvHide(k));
    }
  };

  // 2. Hacer que "Ver Todos los Locales" también sea instantáneo
  window.verTodosLosRestaurantes = function() {
    const cont = document.getElementById("contRestaurantes");
    if (!cont) return;
    cont.innerHTML = `
      <div class="section-header">
        <button class="circle-btn back-btn" onclick="cargarInicioPrincipal()">❮</button>
        <h3 style="flex:1; margin-left:14px">Todos los locales</h3>
      </div>
      <div id="gridTodosLocales" class="grid-2">
        <div style="grid-column: 1 / -1; display: flex; flex-direction: column; gap: 12px;"><div class="llv-skc" data-llv="1"><div class="llv-sk-img"></div><div class="llv-sk-line w70"></div><div class="llv-sk-line w40"></div></div><div class="llv-skc" data-llv="1"><div class="llv-sk-img"></div><div class="llv-sk-line w70"></div><div class="llv-sk-line w40"></div></div><div class="llv-skc" data-llv="1"><div class="llv-sk-img"></div><div class="llv-sk-line w70"></div><div class="llv-sk-line w40"></div></div></div>
      </div>
    `;
    
    const grid = document.getElementById("gridTodosLocales");
    const renderLocales = (locs) => {
       if(!grid) return;
       grid.innerHTML = "";
       const frag = document.createDocumentFragment();
       locs.forEach(r => {
          if (r.ciudad && String(r.ciudad).toLowerCase() !== String(miCiudad).toLowerCase()) return;
          const rLat = r.latitud || r.lat || 0;
          const rLon = r.longitud || r.lon || 0;
          const cerrado = String(r.estado || "").toUpperCase() === "CERRADO";
          const logoSrc = formatearImagen(r.logoUrl || r.logo);
          const card = document.createElement("div");
          card.className = "rest-card-grid";
          card.innerHTML = `
            <div class="rest-card-cover">
              ${logoSrc ? '<img data-src="'+logoSrc+'" class="img-fill" decoding="async"/>' : '🍽️'}
              <span class="badge-status ${cerrado ? 'cerrado' : 'abierto'}">${cerrado ? '🛑 CERRADO' : '🟢 ABIERTO'}</span>
            </div>
            <div class="rest-card-body">
              <h4>${esc(r.nombre || r.rNom)}</h4>
              <span class="sub-muted">🛵 L. ${envioPara(rLat, rLon)}</span>
            </div>
          `;
          card.onclick = () => {
            if (cerrado) { alert({ titulo: r.nombre || "Local", mensaje: "Este local está cerrado actualmente 🛑", imagen: logoSrc }); return; }
            abrirMenuRestaurante(r.id || r.rId, r.nombre || r.rNom, rLat, rLon, logoSrc);
          };
          frag.appendChild(card);
       });
       grid.appendChild(frag); if (window.llvLazyImgs) llvLazyImgs(grid);
    };

    Promise.resolve(restaurantesRapido()).then(function (snap) {
      const res = [];
      snap.forEach(d => res.push(Object.assign({ id: d.id }, d.data())));
      renderLocales(res);
    }).catch(function () { renderLocales([]); });
  };
})();

// ===== ALERTAS PREMIUM 3D =====
(function() {
  const overlay = document.createElement("div");
  overlay.id = "llvAlertOverlay";
  overlay.className = "llv-alert-backdrop hidden";
  overlay.innerHTML = `
    <div class="llv-alert-card">
      <div class="llv-alert-icon-wrap" id="llvAlertIconWrap">
        <div class="llv-alert-icon" id="llvAlertIcon">🔔</div>
      </div>
      <h3 class="llv-alert-title" id="llvAlertTitle">LLEVARI</h3>
      <p class="llv-alert-msg" id="llvAlertMsg"></p>
      <button class="llv-alert-btn" id="llvAlertBtn">Aceptar</button>
    </div>
  `;
  document.body.appendChild(overlay);

  const btn = document.getElementById("llvAlertBtn");
  btn.onclick = () => {
    const card = overlay.querySelector('.llv-alert-card');
    card.style.animation = "llvAlertOut 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards";
    setTimeout(() => {
      overlay.classList.add("hidden");
      card.style.animation = "";
    }, 280);
  };

  // Alerta inteligente que acepta objeto de configuración o texto directo
  window.alert = function(arg) {
    const titleEl = document.getElementById("llvAlertTitle");
    const msgEl = document.getElementById("llvAlertMsg");
    const iconWrap = document.getElementById("llvAlertIconWrap");
    const i = document.getElementById("llvAlertIcon");

    let msg = "";
    let title = "LLEVARI";
    let imgUrl = "";

    if (typeof arg === "object" && arg !== null) {
      msg = arg.mensaje || "";
      title = arg.titulo || "LLEVARI";
      imgUrl = arg.imagen || "";
    } else {
      msg = String(arg);
    }

    msgEl.textContent = msg;
    titleEl.textContent = title;

    // Si pasaron una imagen (como el logo del local cerrado), la mostramos en 3D
    if (imgUrl) {
      iconWrap.innerHTML = '<img src="' + imgUrl + '" class="llv-alert-img-logo" />';
    } else {
      iconWrap.innerHTML = '<div class="llv-alert-icon" id="llvAlertIcon">🔔</div>';
      const iconDiv = document.getElementById("llvAlertIcon");
      if (msg.includes("cerrado") || msg.includes("🛑")) {
        iconDiv.innerHTML = "🏪<span class='badge-closed'>CERRADO</span>";
      } else if (msg.includes("❌") || /error|incorrecto|falló|completa/i.test(msg)) {
        iconDiv.innerHTML = "⚠️";
      } else if (msg.includes("✅") || msg.includes("🎉") || msg.includes("éxito")) {
        iconDiv.innerHTML = "✨";
      } else {
        iconDiv.innerHTML = "🔔";
      }
    }

    overlay.classList.remove("hidden");
  };
})();

