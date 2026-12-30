/* TOCAR-FOTO */
;(function(){
  function cerrar(){var v=document.getElementById('llvZoom');if(v)v.remove();return !!v;}
  window.addEventListener('popstate',function(e){if(cerrar()){e.stopImmediatePropagation();return;}var q=[].filter.call(document.querySelectorAll('button,a,div,span'),function(b){return b.textContent.trim()==='Seguir en mi carrito';}).pop();if(q){if(q.offsetWidth){q.click();e.stopImmediatePropagation();return;}}var s=document.getElementById('llvSug2');if(s){s.remove();e.stopImmediatePropagation();}},true);
  window.addEventListener('click',function(e){
    if(cerrar()){e.preventDefault();e.stopImmediatePropagation();return;}
    var panel=document.getElementById('llvSug2');
    if(!panel||!panel.contains(e.target)||e.target.closest('button'))return;
    var src='';
    document.elementsFromPoint(e.clientX,e.clientY).some(function(n){
      if(!panel.contains(n))return false;
      if(n.tagName==='IMG'){src=n.currentSrc||n.src;return true;}
      var m=/url\(["']?(.*?)["']?\)/.exec(getComputedStyle(n).backgroundImage);
      if(m){src=m[1];return true;}
      return false;
    });
    if(!src)return;
    e.preventDefault();e.stopImmediatePropagation();
    var v=document.createElement('div');v.id='llvZoom';
    v.style.cssText='position:fixed;inset:0;z-index:2147483647;background:rgba(5,5,10,.96)';
    var f=document.createElement('div');
    f.style.cssText='position:absolute;inset:76px 14px 14px;background:center/contain no-repeat';
    f.style.backgroundImage='url('+JSON.stringify(src)+')';
    var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Cerrar');
    x.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    x.style.cssText='position:absolute;top:18px;right:16px;width:40px;height:40px;padding:0;display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,255,255,.22);border-radius:50%;background:rgba(255,255,255,.12);backdrop-filter:blur(8px)';
    v.appendChild(f);v.appendChild(x);document.body.appendChild(v);
  },true);
})();
/* =========================================================================
 * LLEVARI - CLIENTE WEB COMPLETO Y CORREGIDO
 * ========================================================================= */

// 1. CONFIGURACIÓN FIREBASE (llevari)
const firebaseConfig = {
  apiKey: "AIzaSyDzzaUVgYblBrrHhizKBGry4RovYsDFFck",
  authDomain: "llevari.firebaseapp.com",
  projectId: "llevari",
  storageBucket: "llevari.firebasestorage.app",
  messagingSenderId: "219910137529",
  appId: "1:219910137529:web:9e8fab72d2db39d89add68"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();
try { db.settings({ experimentalAutoDetectLongPolling: true, merge: true }); } catch (e) {}
// try { db.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (e) {}

// 2. ESTADO GLOBAL
const KM_MIN = 2, KM_MAX = 20;
let cfgTopePct = 35, cfgEnvioMax = 30, cfgGanancia = 5, cfgExtraPct = 3, cfgMinimoLargo = 100, cfgKmMinimo = 5;
let cfgPagoKm = [40, 50, 55, 60, 64, 70, 76, 82, 88, 95, 102, 109, 116, 123, 130, 137, 144, 151, 158];

let miNombre = localStorage.getItem("nombre") || "";
let miTelefono = localStorage.getItem("telefono") || "";
let miCiudad = localStorage.getItem("ciudad") || "Choluteca";
let miLat = parseFloat(localStorage.getItem("lat")) || 13.3024;
let miLon = parseFloat(localStorage.getItem("lon")) || -87.1921;
let miDireccionDesc = localStorage.getItem("dir_desc") || "";

let pedidoActivoId = localStorage.getItem("pedidoActivoId") || "";
let restIdSeleccionadoTemp = localStorage.getItem("restIdActivo") || "";
let rNombreTemp = localStorage.getItem("rNombreActivo") || "";
let restauranteLatTemp = parseFloat(localStorage.getItem("restLatActivo")) || (miLat + 0.003);
let restauranteLonTemp = parseFloat(localStorage.getItem("restLonActivo")) || (miLon + 0.003);

let tempMapaLat = miLat, tempMapaLon = miLon;
let listaDireccionesReg = [];
let indiceDireccionSeleccionada = -1;
let tabActualIndex = 0;
let filtroPedidos = 0;

let platoTemp = "";
let precioPlatoTemp = 0.0;
let extrasPlatoTemp = 0.0;
let extraCarritoTemp = 0;
let imgPlatoTemp = "";
let modalidadDelivery = true;
let tipoServicioElegido = "DELIVERY";
let carritoRestPendiente = null;

let mapPicker = null, mapTracking = null;
let markerRest = null, markerCli = null, markerDrv = null;
let seguimientoListener = null, tarifasListener = null;
let listaPublicitariaGlobal = [];
let todosLosProductosCache = [];
let sliderIndexActual = 0;
let sliderTimer = null;
let cacheKmRuta = {};

// 3. FÓRMULA DE TARIFAS Y DISTANCIA
function calcularDistanciaKm(l1, lo1, l2, lo2) {
  const r = 6371.0;
  const dLa = (l2 - l1) * Math.PI / 180;
  const dLo = (lo2 - lo1) * Math.PI / 180;
  const a = Math.sin(dLa / 2) * Math.sin(dLa / 2) +
            Math.cos(l1 * Math.PI / 180) * Math.cos(l2 * Math.PI / 180) *
            Math.sin(dLo / 2) * Math.sin(dLo / 2);
  return r * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

async function kmRuta(rLat, rLon, cLat, cLon) {
  const k = `${rLat.toFixed(4)},${rLon.toFixed(4)}>${cLat.toFixed(4)},${cLon.toFixed(4)}`;
  if (cacheKmRuta[k]) return cacheKmRuta[k];
  try {
    const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${rLon},${rLat};${cLon},${cLat}?overview=false`);
    const j = await res.json();
    if (j.code === "Ok") {
      const dist = j.routes[0].distance / 1000.0;
      cacheKmRuta[k] = dist;
      return dist;
    }
  } catch (e) {}
  return calcularDistanciaKm(rLat, rLon, cLat, cLon) * 1.3;
}

function calcularTarifa(kmReal, subtotal, ext) {
  const kmCobro = Math.max(KM_MIN, Math.min(KM_MAX, Math.ceil(kmReal)));
  const pago = cfgPagoKm[kmCobro - KM_MIN] || 40;
  const cubrir = pago + (subtotal < 50 ? 0 : cfgGanancia);
  const pMax = Math.max.apply(null, [0].concat(cfgPagoKm)); const envio = pMax > 0 ? Math.min(cfgEnvioMax, Math.round(cfgEnvioMax * pago / pMax)) : cfgEnvioMax;
  const envioF = Math.min(cubrir + envio, cfgEnvioMax), base = cubrir + envio - envioF;
  const minimo = kmCobro >= cfgKmMinimo ? cfgMinimoLargo : 0;
  const sb = Math.max(0, subtotal - (Number(ext) || 0));
  const maximo = Math.round(sb * cfgTopePct / 100.0);
  const holgura = Math.max(0, maximo - cubrir);
  const extra = Math.min(holgura, Math.round(sb * cfgExtraPct / 100.0));
  const aumento = base + extra;
  const ganancia = (subtotal < 50 ? 0 : cfgGanancia) + extra;
  return { kmCobro, pago, envio: envioF, base, minimo, extra, aumento, ganancia };
}

function kmHaciaSync(rLat, rLon) {
  if (!rLat || !rLon) { rLat = miLat + 0.003; rLon = miLon + 0.003; }
  const k = `${rLat.toFixed(4)},${rLon.toFixed(4)}>${miLat.toFixed(4)},${miLon.toFixed(4)}`;
  return cacheKmRuta[k] || (calcularDistanciaKm(rLat, rLon, miLat, miLon) * 1.3);
}

function precioVisible(precioBase, rLat, rLon) {
  const t = calcularTarifa(kmHaciaSync(rLat, rLon), Math.round(precioBase));
  return precioBase + t.aumento;
}

function envioPara(rLat, rLon) {
  return calcularTarifa(kmHaciaSync(rLat, rLon), 0).envio;
}

function formatearImagen(imgStr) {
  if (!imgStr) return "";
  if (imgStr.startsWith("http") || imgStr.startsWith("data:")) return imgStr;
  return `data:image/jpeg;base64,${imgStr}`;
}

// 4. ESCUCHA DE TARIFAS
function escucharTarifas() {
  db.collection("configuracion").doc("tarifas").onSnapshot(doc => {
    if (!doc.exists) return;
    const d = doc.data();
    if (d.tope_aumento_pct) cfgTopePct = d.tope_aumento_pct;
    if (d.envio_visible_max != null) cfgEnvioMax = d.envio_visible_max;
    if (d.ganancia_pedido) cfgGanancia = d.ganancia_pedido;
    if (d.ganancia_extra_pct) cfgExtraPct = d.ganancia_extra_pct;
    if (d.pedido_minimo) cfgMinimoLargo = d.pedido_minimo;
    if (d.km_pedido_minimo) cfgKmMinimo = d.km_pedido_minimo;
    if (Array.isArray(d.pago_km) && d.pago_km.length === (KM_MAX - KM_MIN + 1)) {
      cfgPagoKm = d.pago_km;
    }
  });
}

// 5. INICIALIZACIÓN DE INTERFAZ & NAVEGACIÓN
window.addEventListener("DOMContentLoaded", () => {
  escucharTarifas();
  bindUIEvents();

  auth.onAuthStateChanged(user => {
    if (user && miTelefono) {
      mostrarAppPrincipal();
      if (pedidoActivoId) {
        abrirPantallaSeguimientoEnVivo();
      }
    } else {
      mostrarPantallaLogin();
    }
  });
});

function bindUIEvents() {
  document.querySelectorAll(".nav-item[data-tab]").forEach(btn => {
    btn.addEventListener("click", () => cambiarTab(parseInt(btn.getAttribute("data-tab"))));
  });

  const btnSalir = document.getElementById("btnNavSalir");
  if (btnSalir) {
    btnSalir.addEventListener("click", () => {
      auth.signOut();
      localStorage.clear();
      miTelefono = "";
      mostrarPantallaLogin();
    });
  }

  const colUbi = document.getElementById("colUbi");
  if (colUbi) colUbi.addEventListener("click", mostrarSelectorUbicaciones);

  const btnCart = document.getElementById("btnHeaderCarrito");
  if (btnCart) btnCart.addEventListener("click", () => cambiarTab(1));

  const etBuscador = document.getElementById("etBuscador");
  if (etBuscador) {
    let buscadorTimeout = null;
    etBuscador.addEventListener("input", () => {
      clearTimeout(buscadorTimeout);
      buscadorTimeout = setTimeout(() => {
        const q = etBuscador.value.trim().toLowerCase();
        filtrarResultados(q);
      }, 350);
    });
  }

  const btnLog = document.getElementById("btnIniciarSesion");
  if (btnLog) btnLog.addEventListener("click", iniciarSesion);


  const lnkReg = document.getElementById("lnkIrRegistro");
  if (lnkReg) lnkReg.addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("layoutLogin").classList.add("hidden");
    document.getElementById("layoutRegistro").classList.remove("hidden");
  });

  const lnkRegLog = document.getElementById("lnkRegVolverLog");
  if (lnkRegLog) lnkRegLog.addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("layoutRegistro").classList.add("hidden");
    document.getElementById("layoutLogin").classList.remove("hidden");
  });

  const btnSigu = document.getElementById("btnRegPasoSiguiente");
  if (btnSigu) btnSigu.addEventListener("click", validarPaso1Registro);

  const lnkRegP1 = document.getElementById("lnkRegVolverPaso1");
  if (lnkRegP1) lnkRegP1.addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("layoutRegPaso2").classList.add("hidden");
    document.getElementById("layoutRegPaso1").classList.remove("hidden");
  });

  const btnMapaDir = document.getElementById("btnRegNuevaDirMapa");
  if (btnMapaDir) btnMapaDir.addEventListener("click", abrirMapaNuevaDireccion);

  const btnConfUbi = document.getElementById("btnConfirmarUbiMapa");
  if (btnConfUbi) btnConfUbi.addEventListener("click", () => {
    document.getElementById("modalDetalleDir").classList.remove("hidden");
  });

  const btnGuardarDir = document.getElementById("btnGuardarDirModal");
  if (btnGuardarDir) btnGuardarDir.addEventListener("click", guardarDetalleDireccion);

  const btnCerrMap = document.getElementById("btnCerrarMapa");
  if (btnCerrMap) btnCerrMap.addEventListener("click", volverDeMapa);

  const btnRegFin = document.getElementById("btnRegistrarmeFinal");
  if (btnRegFin) btnRegFin.addEventListener("click", finalizarRegistro);

  const btnVolvServ = document.getElementById("btnVolverServicio");
  if (btnVolvServ) btnVolvServ.addEventListener("click", () => {
    document.getElementById("layoutTipoServicio").classList.add("hidden");
    document.getElementById("layoutAppMain").classList.remove("hidden");
  });

  const lblDel = document.getElementById("svLblDelivery");
  if (lblDel) lblDel.addEventListener("click", () => alternarModalidadServicio(true));

  const lblPic = document.getElementById("svLblPickup");
  if (lblPic) lblPic.addEventListener("click", () => alternarModalidadServicio(false));

  const btnConfPed = document.getElementById("svBtnConfirmar");
  if (btnConfPed) btnConfPed.addEventListener("click", confirmarCreacionPedido);

  const btnCerrSeg = document.getElementById("bCerrarSeg");
  if (btnCerrSeg) btnCerrSeg.addEventListener("click", cerrarPantallaSeguimiento);

  const btnCancPed = document.getElementById("bCancelarPedido");
  if (btnCancPed) btnCancPed.addEventListener("click", cancelarPedidoActivo);

  const btnProc = document.getElementById("btnProc");
  if (btnProc) btnProc.addEventListener("click", () => {
    filtroPedidos = 0;
    btnProc.classList.add("active");
    document.getElementById("btnEnt").classList.remove("active");
    cargarHistorial();
  });

  const btnEnt = document.getElementById("btnEnt");
  if (btnEnt) btnEnt.addEventListener("click", () => {
    filtroPedidos = 1;
    btnEnt.classList.add("active");
    document.getElementById("btnProc").classList.remove("active");
    cargarHistorial();
  });

  const btnCloseMod = document.getElementById("btnCloseModalPlato");
  if (btnCloseMod) btnCloseMod.addEventListener("click", () => {
    document.getElementById("modalPlatoPro").classList.add("hidden");
  });

  const btnCerrUbi = document.getElementById("btnModalCerrarUbi");
  if (btnCerrUbi) btnCerrUbi.addEventListener("click", () => {
    document.getElementById("modalSelectorUbicaciones").classList.add("hidden");
  });
}

// 6. FLUJO DE PANTALLAS
function mostrarPantallaLogin() {
  document.getElementById("layoutAuth").classList.remove("hidden");
  document.getElementById("layoutAppMain").classList.add("hidden");
  document.getElementById("layoutTipoServicio").classList.add("hidden");
  document.getElementById("layoutSeguimiento").classList.add("hidden");
  document.getElementById("layoutMapa").classList.add("hidden");
}

function mostrarAppPrincipal() {
  document.getElementById("layoutAuth").classList.add("hidden");
  document.getElementById("layoutMapa").classList.add("hidden");
  document.getElementById("layoutAppMain").classList.remove("hidden");
  actualizarCabecera();
  cambiarTab(0);
}

function actualizarCabecera() {
  const primer = miNombre.trim().split(" ")[0];
  const tvSal = document.getElementById("tvSaludo");
  const tvUbi = document.getElementById("tvUbicacion");
  if (tvSal) tvSal.textContent = primer ? `Hola, ${primer} 👋 • Entregar en` : "Entregar en";
  if (tvUbi) tvUbi.textContent = `📍 ${miCiudad}${miDireccionDesc ? ' • ' + miDireccionDesc : ''} ⌄`;
}

function cambiarTab(idx) {
  tabActualIndex = idx;
  document.querySelectorAll(".nav-item[data-tab]").forEach(el => {
    el.classList.toggle("active", parseInt(el.getAttribute("data-tab")) === idx);
  });
  document.querySelectorAll(".tab-view").forEach((tab, i) => {
    tab.classList.toggle("active", i === idx);
  });
  actualizarBadgeCarrito();

  if (idx === 0 && !document.querySelector("#contRestaurantes .hero-slider-wrap")) cargarInicioPrincipal();
  else if (idx === 1) dibujarCarrito();
  else if (idx === 2) cargarHistorial();
}

// 7. AUTH Y REGISTRO
async function iniciarSesion() {
  const email = document.getElementById("etLogTelefono").value.trim().toLowerCase();
  const pass = document.getElementById("etLogPin").value.trim();
  if (!email || !pass) return alert("Escribe tu correo y contraseña");

  try {
    await auth.signInWithEmailAndPassword(email, pass);
    const snap = await db.collection("clientes").where("correo", "==", email).get();
    if (snap.empty) {
      await auth.signOut();
      return alert("No encontramos tu perfil de cliente.");
    }
    const doc = snap.docs[0];
    const data = doc.data();
    miNombre = data.nombre || "";
    miTelefono = data.telefono || doc.id;
    miCiudad = data.ciudad || "Choluteca";
    miLat = data.latitud || 13.3024;
    miLon = data.longitud || -87.1921;
    miDireccionDesc = data.direccion_desc || "";

    localStorage.setItem("nombre", miNombre);
    localStorage.setItem("telefono", miTelefono);
    localStorage.setItem("ciudad", miCiudad);
    localStorage.setItem("lat", miLat);
    localStorage.setItem("lon", miLon);
    localStorage.setItem("dir_desc", miDireccionDesc);

    mostrarAppPrincipal();
  } catch (err) {
    alert("Correo o contraseña incorrectos");
  }
}



function abrirMapaNuevaDireccion() {
  document.getElementById("layoutAuth").classList.add("hidden");
  document.getElementById("layoutAppMain").classList.add("hidden");
  document.getElementById("layoutMapa").classList.remove("hidden");
  initMapPicker(tempMapaLat, tempMapaLon);
}

function volverDeMapa() {
  document.getElementById("layoutMapa").classList.add("hidden");
  if (auth.currentUser && miTelefono) {
    document.getElementById("layoutAppMain").classList.remove("hidden");
  } else {
    document.getElementById("layoutAuth").classList.remove("hidden");
  }
}

function guardarDetalleDireccion() {
  const etiqueta = document.querySelector('input[name="rbTipoDir"]:checked').value;
  const desc = document.getElementById("etDescDireccion").value.trim();
  const dir = { etiqueta, desc, lat: tempMapaLat, lon: tempMapaLon };
  listaDireccionesReg.push(dir);
  indiceDireccionSeleccionada = listaDireccionesReg.length - 1;

  document.getElementById("modalDetalleDir").classList.add("hidden");
  volverDeMapa();
  actualizarListaDireccionesReg();
}

function actualizarListaDireccionesReg() {
  const c = document.getElementById("contDireccionesReg");
  if (!c) return;
  c.innerHTML = "";
  listaDireccionesReg.forEach((dir, i) => {
    const sel = (i === indiceDireccionSeleccionada);
    const item = document.createElement("div");
    item.className = "card card-row";
    item.style.padding = "10px 14px";
    item.style.border = sel ? "2px solid var(--c-primary)" : "1px solid #E4DEF5";
    item.style.background = sel ? "var(--c-primary-light)" : "#fff";
    item.innerHTML = `
      <input type="radio" name="rbDirItem" ${sel ? "checked" : ""} style="accent-color: var(--c-primary); margin-right: 12px;" />
      <div style="flex:1">
        <h4 style="font-size:15px">${esc(dir.etiqueta)}</h4>
        ${dir.desc ? `<p class="sub-muted">${esc(dir.desc)}</p>` : ""}
      </div>
    `;
    item.onclick = () => {
      indiceDireccionSeleccionada = i;
      actualizarListaDireccionesReg();
    };
    c.appendChild(item);
  });
  const btnFin = document.getElementById("btnRegistrarmeFinal");
  if (btnFin) btnFin.disabled = indiceDireccionSeleccionada < 0;
}

async function finalizarRegistro() {
  if (indiceDireccionSeleccionada < 0) return;
  const n = document.getElementById("etRegNombre").value.trim();
  const c = document.getElementById("etRegCorreo").value.trim().toLowerCase();
  const t = document.getElementById("spRegPais").value + document.getElementById("etRegTelefono").value.trim();
  const p = document.getElementById("etRegPin").value;
  const ciudad = document.getElementById("spRegCiudad").value;
  const idioma = document.getElementById("spRegIdioma").value;

  const dA = listaDireccionesReg[indiceDireccionSeleccionada];
  miLat = dA.lat; miLon = dA.lon; miDireccionDesc = dA.desc; miCiudad = ciudad;

  try {
    await auth.createUserWithEmailAndPassword(c, p);
    const cli = {
      nombre: n, correo: c, telefono: t, ciudad, idioma,
      latitud: miLat, longitud: miLon, direccion_desc: miDireccionDesc,
      direcciones: listaDireccionesReg, indice_dir_activa: indiceDireccionSeleccionada,
      consentimiento_version: "v2", consentimiento_fecha: new Date().toISOString()
    };
    await db.collection("clientes").doc(t).set(cli);
    miNombre = n; miTelefono = t;
    localStorage.setItem("nombre", n);
    localStorage.setItem("telefono", t);
    localStorage.setItem("ciudad", ciudad);
    localStorage.setItem("lat", miLat);
    localStorage.setItem("lon", miLon);
    localStorage.setItem("dir_desc", miDireccionDesc);
    mostrarAppPrincipal();
  } catch (err) {
    alert("Error al crear cuenta: " + err.message);
  }
}

// 8. MAPLIBRE GL: PICKER
function initMapPicker(lat, lon) {
  if (!mapPicker) {
    mapPicker = new maplibregl.Map({
      container: 'mapContainerPick',
      style: matchMedia("(prefers-color-scheme: dark)").matches ? "https://tiles.openfreemap.org/styles/dark" : "https://tiles.openfreemap.org/styles/liberty",
      center: [lon, lat],
      zoom: 16.5,
      attributionControl: false
    });

    mapPicker.on('move', () => {
      const c = mapPicker.getCenter();
      tempMapaLat = c.lat; tempMapaLon = c.lng;
    });

    const btnMiUbi = document.getElementById("btnMiUbi");
    if (btnMiUbi) {
      btnMiUbi.onclick = () => {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(pos => {
            mapPicker.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 17.5 });
          });
        }
      };
    }
  } else {
    mapPicker.setCenter([lon, lat]);
  }
}

// 9. INICIO Y CATÁLOGO
async function cargarInicioPrincipal() {
  const cont = document.getElementById("contRestaurantes");
  if (!cont) return; if (window.llvRestaurarInicio && window.llvRestaurarInicio(cont)) return;
  cont.innerHTML = `
    <div class="empty-box">
      <div class="empty-emoji">🛵</div>
      <p style="font-weight:700">Preparando tus antojos...</p>
    </div>
  `;


  let snapR;
  try {
    snapR = await restaurantesRapido();
    try { await precargarRutasWeb(snapR.docs.map(d => d.data()).filter(r => !r.ciudad || String(r.ciudad).toLowerCase() === miCiudad.toLowerCase()).map(r => ({ lat: r.latitud, lon: r.longitud })), 2000); } catch (e) {}
  } catch (e) {
    cont.innerHTML = '<div class="empty-box"><div class="empty-emoji">⚠️</div><p style="font-weight:700">No se pudieron cargar los locales</p><p class="empty-text">' + e.message + '</p></div>';
    return;
  }
  cont.innerHTML = "";

  if (pedidoActivoId) {
    const banner = document.createElement("div");
    banner.id = "bannerActivo";
    banner.className = "card card-row";
    banner.style.background = "linear-gradient(to right, var(--c-accent), var(--c-accent-dark))";
    banner.style.color = "#fff";
    banner.style.margin = "14px 16px 0";
    banner.style.cursor = "pointer";
    banner.innerHTML = `
      <div class="cat-chip-ico" style="background:rgba(255,255,255,0.2)">🛵</div>
      <div style="flex:1; padding-left: 12px">
        <h4 style="font-size:16px">¡Pedido en proceso!</h4>
        <span style="font-size:13px; color:#FFE2B8">${esc(rNombreTemp)}</span>
      </div>
      <span style="font-size:20px">➔</span>
    `;
    banner.onclick = abrirPantallaSeguimientoEnVivo;
    cont.appendChild(banner);
  }

  const heroSlider = document.createElement("div");
  heroSlider.className = "hero-slider-wrap";
  heroSlider.innerHTML = `
    <div class="hero-overlay"></div>
    <div class="hero-content">
      <span class="hero-tag">⚡ DESTACADO</span>
      <div class="hero-title" id="heroTitle">¡Pide tus antojos!</div>
      <div class="hero-sub" id="heroSub">Entrega rápida en ${miCiudad}</div>
    </div>
  `;
  cont.appendChild(heroSlider);
  iniciarSliderPublicitario();
  revisarPedidoActivo();

  const bigRow = document.createElement("div");
  bigRow.style.display = "flex";
  bigRow.style.gap = "12px";
  bigRow.style.padding = "10px 16px 0";
  bigRow.innerHTML = `
    <div class="cat-big" style="background: linear-gradient(135deg, #FFF1DC, #FFD6A0);" onclick="alert('Farmacia pronto ✨')">
      <div class="cat-big-icon-wrap">💊</div>
      <span style="font-weight:700; margin-top:8px">Farmacia</span>
    </div>
    <div class="cat-big" style="background: linear-gradient(135deg, #E6EAFF, #CCD5FF);" onclick="verTodosLosRestaurantes()">
      <div class="cat-big-icon-wrap">🍔</div>
      <span style="font-weight:700; margin-top:8px">Restaurantes</span>
    </div>
  `;
  { const h = document.createElement("h3"); h.className = "llv-fila-tit"; h.textContent = "Restaurantes"; cont.appendChild(h);
    const fr = document.createElement("div"); fr.className = "llv-fila-logos";
    snapR.forEach(d => { const r = d.data();
      if (r.ciudad && r.ciudad.toLowerCase() !== miCiudad.toLowerCase()) return;
      const lg = formatearImagen(r.logoUrl), cer = (r.estado || "").toUpperCase() === "CERRADO";
      const it = document.createElement("div"); it.className = "llv-logo-it";
      it.innerHTML = '<div class="llv-logo-box">' + (lg && lg.indexOf("data:image/svg") !== 0 ? '<img src="' + lg + '" class="img-fill" loading="lazy" decoding="async" />' : esc((r.nombre || "?").split(/\s+/).filter(w => /^[a-záéíóúñ]/i.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase())) + '</div><span>' + esc((r.nombre || "").toLowerCase().replace(/(^|\s|\()([a-záéíóúñ])/g, (x, a, b) => a + b.toUpperCase())) + '</span>';
      if (cer) it.classList.add("lv-cerr-it");
      const ic = [[/bakery|pan/i, "🥐"], [/mexican|taco|antojito|birri/i, "🌮"], [/chicken|pollo/i, "🍗"], [/pizza|domino|papa john/i, "🍕"], [/burger|wendy/i, "🍔"], [/coff|caf|espresso|expresso|dunkin/i, "☕"]].find(x => x[0].test(r.nombre || ""));
      if (ic) it.dataset.ico = ic[1];
      it.firstChild.dataset.ini = (r.nombre || "?").split(" ").filter(function (w) { return /^[a-z]/i.test(w); }).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase();
      it.onclick = () => { if (cer) { alert({ titulo: r.nombre || "Local", mensaje: "Este local está cerrado actualmente", imagen: lg }); return; } abrirMenuRestaurante(d.id, r.nombre, r.latitud || 0, r.longitud || 0, r.logoUrl); };
      fr.appendChild(it); });
    cont.appendChild(fr); }
  (function () { var f = cont.querySelector(".llv-fila-logos"); if (f) { f.scrollLeft = 0; setTimeout(function () { f.scrollLeft = 0; }, 400); setTimeout(function () { f.scrollLeft = 0; }, 1500); } })();
  { const sec = document.createElement("div"); sec.className = "llv-masped";
    sec.innerHTML = '<h3>Lo más pedido</h3><p>Los favoritos cerca de ti</p><div class="llv-mp-row"></div>';
    cont.appendChild(sec);
    const row = sec.querySelector(".llv-mp-row"); let n = 0;
    const t = setInterval(() => { n++;
      if (n > 85) { clearInterval(t); if (!row.children.length) sec.remove(); return; }
      var tot = todosLosProductosCache.length + (window.llvPool || []).length; if (!tot || tot === +row.dataset.n) return; row.dataset.n = tot; row.innerHTML = "";
      
      (window.llvElegir || Array.from)(todosLosProductosCache).forEach(p => {
        const k = document.createElement("div"); k.className = "llv-mp-card";
        k.innerHTML = '<div class="llv-mp-img">' + (p.pImg ? '<img src="' + p.pImg + '" class="img-fill" loading="lazy" decoding="async" />' : '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3zM21 15v7"/></svg>') + '</div><b>' + esc(p.pNom) + '</b><small>' + esc((p.rNom || "").toUpperCase()) + '</small><div class="llv-mp-pie"><strong>L. ' + Math.round(precioVisible(p.pPrec, p.rLat, p.rLon)) + '</strong><span class="llv-mp-mas">+</span></div>';
        k.llvP = p; k.onclick = () => llvAbrirPlato(p, k);
        row.appendChild(k); });
    }, 700); }

  const secHead = document.createElement("div");
  secHead.className = "section-header";
  secHead.innerHTML = `<h3>Restaurantes</h3>`;
  cont.appendChild(secHead);

  const bestRow = document.createElement("div");
  bestRow.className = "horizontal-scroller llv-grid-rest";
  cont.appendChild(bestRow);
  { const vb = document.createElement("button"); vb.type = "button"; vb.className = "llv-ver-todos"; vb.textContent = "Ver todos los restaurantes"; vb.onclick = verTodosLosRestaurantes; cont.appendChild(vb); }

  const _hayProd = !!window._prodP && window._prodKey === miCiudad && Date.now() - (window._prodT || 0) < 180000 && (window._prodP.n > 0 || todosLosProductosCache.length > 0);
  if (!_hayProd) { todosLosProductosCache = []; window._prodKey = miCiudad; window._prodT = Date.now(); window._prodP = { n: 0, ids: {} }; }
  const _P = window._prodP;
  if (_hayProd) {
    const _ids = {};
    snapR.forEach(d => { _ids[d.id] = 1; });
    Object.keys(_P.ids).forEach(k => { if (!_ids[k]) delete _P.ids[k]; });
    todosLosProductosCache = todosLosProductosCache.filter(p => _ids[p.rId]);
    todosLosProductosCache.forEach(p => { const e = (window.LLV_ESTADO || {})[p.rId]; if (e) p.rCerrado = e.cerrado; });
  }
  listaPublicitariaGlobal = [];

  snapR.forEach(doc => {
    const r = doc.data();
    if (r.ciudad && r.ciudad.toLowerCase() !== miCiudad.toLowerCase()) return;
    const rLat = r.latitud || 0, rLon = r.longitud || 0;
    const cerrado = (r.estado || "").toUpperCase() === "CERRADO";
    const envio = envioPara(rLat, rLon);
    const logoSrc = formatearImagen(r.logoUrl);

    const card = document.createElement("div");
    card.className = "rest-card-big";
    card.innerHTML = `
      <div class="rest-card-cover">
        ${logoSrc ? `<img src="${logoSrc}" class="img-fill" loading="lazy" decoding="async" />` : '<svg class="ph-svg" viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3zM21 15v7"/></svg>'}
        <span class="badge-status ${cerrado ? 'cerrado' : 'abierto'}">${cerrado ? 'Cerrado' : 'Abierto'}</span>
        <span class="badge-fee">Envío L.${envio}</span>
      </div>
      <div class="rest-card-body">
        <div style="flex:1">
          <h4 style="font-size:16px; font-weight:700">${esc(r.nombre)}</h4>
          <span class="sub-muted">${cerrado ? 'No disponible' : 'Envío L. ' + envio}</span>
        </div>
      </div>
    `;
    card.onclick = () => {
      if (cerrado) { alert({ titulo: r.nombre || "Local", mensaje: "Este local está cerrado actualmente", imagen: logoSrc }); return; }
      abrirMenuRestaurante(doc.id, r.nombre, rLat, rLon, r.logoUrl);
    };
    bestRow.appendChild(card);

    (_P.ids[doc.id] ? Promise.resolve([]) : (_P.ids[doc.id] = 1, _P.n++, colaProductos(() => db.collection("restaurantes").doc(doc.id).collection("productos").get()).finally(() => { _P.n--; }).catch(() => { delete _P.ids[doc.id]; return []; }))).then(pSnap => { if (window._prodP !== _P) return;
      pSnap.forEach(pd => {
        const pData = pd.data();
        if (pData.nombre && pData.precio > 0) {
          const itemProd = {
            rId: doc.id, rNom: r.nombre, rLat, rLon, rLogo: formatearImagen(r.logoUrl), rCerrado: cerrado,
            pComp: pData.complemento === true, pNom: pData.nombre, pDesc: pData.descripcion || "",
            pPrec: pData.precio, pImg: ((pData.imagenHD || pData.imagenUrl) ? formatearImagen(pData.imagenHD || pData.imagenUrl) : llvIcono(pData.nombre)),
            pOps: pData.opciones || ""
          };
          todosLosProductosCache.push(itemProd);
        }
      });
    });
  });
}

function verTodosLosRestaurantes() {
  const cont = document.getElementById("contRestaurantes");
  if (!cont) return;
  cont.innerHTML = `
    <div class="section-header">
      <button class="circle-btn back-btn" onclick="cargarInicioPrincipal()">❮</button>
      <div style="flex:1;margin-left:14px;text-align:left"><h3 style="margin:0 0 6px">Restaurantes</h3><span style="display:inline-block;padding:5px 12px;border-radius:14px;background:rgba(80,110,255,.14);color:#8ea2ff;font-size:12px;font-weight:700">Abiertos ahora en ${esc(miCiudad)}</span></div>
    </div>
    <div id="gridTodosLocales" class="grid-2"></div>
  `;
  const grid = document.getElementById("gridTodosLocales");
  db.collection("restaurantes").get().then(snap => {
    snap.forEach(doc => {
      const r = doc.data();
      if (r.ciudad && r.ciudad.toLowerCase() !== miCiudad.toLowerCase()) return;
      const rLat = r.latitud || 0, rLon = r.longitud || 0;
      const cerrado = (r.estado || "").toUpperCase() === "CERRADO";
      const logoSrc = formatearImagen(r.logoUrl);
      const card = document.createElement("div");
      card.className = "rest-card-grid";
      card.innerHTML = `
        <div class="rest-card-cover">
          ${logoSrc ? `<img src="${logoSrc}" class="img-fill" loading="lazy" decoding="async" />` : '<svg class="ph-svg" viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3zM21 15v7"/></svg>'}
          <span class="badge-status ${cerrado ? 'cerrado' : 'abierto'}">${cerrado ? 'Cerrado' : 'Abierto'}</span>
        </div>
        <div class="rest-card-body">
          <h4>${esc(r.nombre)}</h4>
          <span class="sub-muted">Envío L. ${envioPara(rLat, rLon)}</span>
        </div>
      `;
      card.onclick = () => {
        if (cerrado) { alert({ titulo: r.nombre || "Local", mensaje: "Este local está cerrado actualmente", imagen: logoSrc }); return; }
        abrirMenuRestaurante(doc.id, r.nombre, rLat, rLon, r.logoUrl);
      };
      grid.appendChild(card);
    });
  });
}

// 10. MENÚ DE UN RESTAURANTE

async function abrirMenuRestaurante(rId, rNom, rLat, rLon, logoUrl) {
  // CANDADO DE SEGURIDAD ABSOLUTO: Verificar si está cerrado antes de hacer nada
  try {
    const docCheck = await db.collection("restaurantes").doc(rId).get();
    if (docCheck.exists) {
      const rData = docCheck.data();
      const estadoLocal = String(rData.estado || "").toUpperCase();
      if (estadoLocal === "CERRADO") {
        // Ocultar cualquier loader activo
        if (typeof llvHide === 'function' && window.LLV) {
           Object.keys(window.LLV.activos || {}).forEach(k => llvHide(k));
        }
        alert({ 
          titulo: rData.nombre || rNom || "Local", 
          mensaje: "Este local está cerrado actualmente", 
          imagen: formatearImagen(rData.logoUrl || logoUrl) 
        });
        return; // FRENADO TOTAL: Impide por completo que se abra el menú
      }
    }
  } catch(e) {}

  restIdSeleccionadoTemp = rId; try { window.llvProdsCache(rId).catch(function () {}); } catch (e) {}
  rNombreTemp = rNom;
  restauranteLatTemp = rLat;
  restauranteLonTemp = rLon;

  const cont = document.getElementById("contRestaurantes");
  if (!cont) return;
  cont.innerHTML = `
    <div class="section-header">
      <button class="circle-btn back-btn" onclick="cargarInicioPrincipal()">❮</button>
      <div style="flex:1; margin-left: 14px">
        <h3 style="font-size:18px">${esc(rNom)}</h3>
        <span class="sub-muted">Envío L. ${envioPara(rLat, rLon)}</span>
      </div>
    </div>
    <div id="listMenuPlatos" style="margin-top:10px"></div>
  `;

  const list = document.getElementById("listMenuPlatos");
  const snap = await db.collection("restaurantes").doc(rId).collection("productos").get();
  if (snap.empty) {
    list.innerHTML = `<div class="empty-box"><p>No hay platos registrados</p></div>`;
    return;
  }

  snap.forEach(doc => {
    const p = doc.data();
    const finalPrice = precioVisible(p.precio, rLat, rLon);
    const imgSrc = ((p.imagenHD || p.imagenUrl) ? formatearImagen(p.imagenHD || p.imagenUrl) : llvIcono(p.nombre));
    const row = document.createElement("div");
    row.className = "product-row-card";
    row.innerHTML = `
      <div class="product-info-left">
        <div>
          <h4>${esc(p.nombre)}</h4>
          <p>${esc(p.descripcion || '')}</p>
        </div>
        <div class="lv-pie"><div class="product-price">L. ${finalPrice.toFixed(2)}</div><button type="button" class="lv-agregar"><svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg><span>Agregar</span></button></div>
      </div>
      <div class="product-thumb-box">
        ${imgSrc ? `<img src="${imgSrc}" class="img-fill" loading="lazy" decoding="async" />` : '<svg class="ph-svg" viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3zM21 15v7"/></svg>'}
        
      </div>
    `;
    row.onclick = () => mostrarPlatoPro(rId, rNom, p.nombre, p.descripcion || "", p.precio, imgSrc, p.opciones || "", rLat, rLon);
    list.appendChild(row);
  });
}

// 11. MODAL DETALLE DE PLATO
let currentDishQty = 1;
let currentDishBasePrice = 0;
let currentDishData = {};

function mostrarPlatoPro(rId, rNom, plato, desc, baseP, imgD, opStr, rLat, rLon) {
  currentDishQty = 1;
  currentDishBasePrice = baseP;
  currentDishData = { rId, rNom, plato, desc, baseP, imgD, opStr, rLat, rLon };

  document.getElementById("modalDishTitle").textContent = plato;
  document.getElementById("modalDishDesc").textContent = desc;
  document.getElementById("modalHeroRestChip").textContent = rNom;
  document.getElementById("txtDishQty").textContent = "1";

  const heroImg = document.getElementById("modalHeroImg");
  if (imgD) {
    heroImg.src = imgD;
    heroImg.classList.remove("hidden");
  } else {
    heroImg.classList.add("hidden");
  }

  recalcularModalPlato();

  document.getElementById("btnDishMinus").onclick = () => {
    if (currentDishQty > 1) {
      currentDishQty--;
      document.getElementById("txtDishQty").textContent = currentDishQty;
      recalcularModalPlato();
    }
  };
  document.getElementById("btnDishPlus").onclick = () => {
    currentDishQty++;
    document.getElementById("txtDishQty").textContent = currentDishQty;
    recalcularModalPlato();
  };

  document.getElementById("btnDishAddToCart").onclick = () => {
    agregarAlCarrito(rId, rNom, `${currentDishQty}x ${plato}`, currentDishBasePrice * currentDishQty, "", imgD, rLat, rLon);
    document.getElementById("modalPlatoPro").classList.add("hidden");
  };

  document.getElementById("btnDishOrderNow").onclick = () => {
    carritoRestPendiente = null;
    platoTemp = `${currentDishQty}x ${plato}`;
    precioPlatoTemp = currentDishBasePrice * currentDishQty;
    imgPlatoTemp = imgD;
    document.getElementById("modalPlatoPro").classList.add("hidden");
    abrirPantallaTipoServicio();
  };

  document.getElementById("modalPlatoPro").classList.remove("hidden");
}

function recalcularModalPlato() {
  const sub = currentDishBasePrice * currentDishQty;
  const t = calcularTarifa(kmHaciaSync(currentDishData.rLat, currentDishData.rLon), Math.round(sub));
  const totProd = sub + t.aumento;
  const total = totProd + t.envio;

  document.getElementById("modalDishPrice").textContent = `L. ${(totProd / currentDishQty).toFixed(2)} c/u`;
  document.getElementById("modalDishSubtotal").textContent = `L. ${totProd}`;
  document.getElementById("btnDishAddToCart").textContent = "Agregar L. " + totProd;
}

// 12. CARRITO

function actualizarBadgeCarrito() {
  const car = localStorage.getItem("carrito") || "";
  const count = car.split(";;").filter(x => x.trim()).length;
  const badgeLbl = document.getElementById("lblNavCarrito");
  if (badgeLbl) badgeLbl.textContent = count > 0 ? `Carrito (${count})` : "Carrito";
}


// 13. ELECCIÓN DE SERVICIO
function abrirPantallaTipoServicio() {
  window.llvDesdePlato = 0;
  document.getElementById("layoutAppMain").classList.add("hidden");
  document.getElementById("layoutTipoServicio").classList.remove("hidden");
  document.getElementById("svNombreRest").textContent = rNombreTemp;
  document.getElementById("svItemNombre").textContent = platoTemp;
  alternarModalidadServicio(true);
}

function alternarModalidadServicio(deliv) {
  modalidadDelivery = deliv;
  tipoServicioElegido = deliv ? "DELIVERY" : "PICKUP";

  const ind = document.getElementById("svInd");
  const btnDel = document.getElementById("svLblDelivery");
  const btnPic = document.getElementById("svLblPickup");

  if (ind) ind.style.transform = deliv ? "translateX(0%)" : "translateX(100%)";
  if (btnDel) btnDel.classList.toggle("active", deliv);
  if (btnPic) btnPic.classList.toggle("active", !deliv);

  const sub = Math.round(precioPlatoTemp);
  const t = calcularTarifa(kmHaciaSync(restauranteLatTemp, restauranteLonTemp), sub, extrasPlatoTemp);
  const prods = sub + (deliv ? t.aumento : 0);
  const total = deliv ? (prods + t.envio) : sub;

  document.getElementById("svItemPrecio").textContent = `L. ${prods}`;
  const fProd = document.querySelector("#svFilaProd .val");
  if (fProd) fProd.textContent = `L. ${prods}`;

  const filaEnvio = document.getElementById("svFilaEnvio");
  if (filaEnvio) {
    filaEnvio.style.display = deliv ? "flex" : "none";
    filaEnvio.querySelector(".val").textContent = `L. ${t.envio}`;
  }

  const lblTot = document.getElementById("svFilaTotalLbl");
  if (lblTot) lblTot.textContent = deliv ? "Total a pagar al repartidor" : "Total a pagar en el local";
  const valTot = document.getElementById("svTotalPagarVal");
  if (valTot) valTot.textContent = `L. ${total}`;

  const btnConf = document.getElementById("svBtnConfirmar");
  if (btnConf) btnConf.textContent = `Confirmar pedido • L. ${total}`;
}

// 14. CREACIÓN DE PEDIDO EN FIRESTORE
async function confirmarCreacionPedido() {
  try { llvPushPedir(); } catch (e) {}
  document.getElementById("layoutTipoServicio").classList.add("hidden");
  const animScreen = document.getElementById("layoutAnimacion");
  if (animScreen) animScreen.classList.remove("hidden");

  const deliv = modalidadDelivery;
  const sub = Math.round(precioPlatoTemp);
  const t = calcularTarifa(kmHaciaSync(restauranteLatTemp, restauranteLonTemp), sub, extrasPlatoTemp);
  const envio = deliv ? t.envio : 0.0;
  const aumento = deliv ? t.aumento : 0.0;
  const total = sub + aumento + envio;

  const pedData = {
    estado: "NUEVO",
    subtotal: precioPlatoTemp,
    costo_envio: envio,
    aumento: aumento,
    total: total,
    km_cobro: deliv ? t.kmCobro : 0,
    pago_motorista: deliv ? t.pago : 0.0,
    ganancia: deliv ? t.ganancia : 0.0,
    nombre_plato: platoTemp,
    productos_detalle: armarProductosDetalleWeb(),
    fecha: fechaApp(),
    hora_creacion: horaCreacionApp(),
    cliente_nombre: miNombre,
    cliente_telefono: miTelefono,
    cliente_lat: miLat,
    cliente_lon: miLon,
    cliente_direccion_desc: miDireccionDesc,
    restaurante_nombre: rNombreTemp,
    restaurante_lat: restauranteLatTemp,
    restaurante_lon: restauranteLonTemp,
    tipo_servicio: tipoServicioElegido,
    metodo_pago: "EFECTIVO",
    repartidor_nombre: "",
    repartidor_lat: 0.0,
    repartidor_lon: 0.0,
    repartidor_bearing: 0.0,
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  };

  try {
    const colPed = db.collection("restaurantes").doc(restIdSeleccionadoTemp).collection("pedidos");
    const docRef = await crearPedidoConId(restIdSeleccionadoTemp, pedData);
    pedidoActivoId = docRef.id;

    db.collection("clientes").doc(miTelefono).collection("mis_pedidos").doc(pedidoActivoId).set({
      rId: restIdSeleccionadoTemp,
      pId: pedidoActivoId,
      ...pedData
    }).catch(function () {});

    localStorage.setItem("pedidoActivoId", pedidoActivoId);
    localStorage.setItem("restIdActivo", restIdSeleccionadoTemp);
    localStorage.setItem("rNombreActivo", rNombreTemp);

    if (carritoRestPendiente) {
      const carArr = (localStorage.getItem("carrito") || "").split(";;").filter(x => x.trim() && !x.startsWith(carritoRestPendiente + "||"));
      localStorage.setItem("carrito", carArr.join(";;") + (carArr.length ? ";;" : ""));
      carritoRestPendiente = null;
    }

    setTimeout(() => {
      if (animScreen) animScreen.classList.add("hidden");
      abrirPantallaSeguimientoEnVivo();
    }, 2500);

  } catch (e) {
    if (animScreen) animScreen.classList.add("hidden");
    alert("Error al crear el pedido: " + e.message);
  }
}

// 15. SEGUIMIENTO EN VIVO
function abrirPantallaSeguimientoEnVivo() {
  document.getElementById("layoutAppMain").classList.add("hidden");
  document.getElementById("layoutSeguimiento").classList.remove("hidden");
  document.getElementById("tvNombreRestauranteSeguimiento").textContent = rNombreTemp;

  initTrackingMap();

  if (seguimientoListener) seguimientoListener();
  seguimientoListener = db.collection("restaurantes").doc(restIdSeleccionadoTemp)
    .collection("pedidos").doc(pedidoActivoId)
    .onSnapshot(doc => {
      if (!doc.exists) return;
      const d = doc.data();
      const es = (d.estado || d.status || "NUEVO").toUpperCase();

      if (["ENTREGADO", "COMPLETADO", "FINALIZADO", "CANCELADO"].includes(es)) {
        localStorage.removeItem("pedidoActivoId");
        pedidoActivoId = "";
        alert(es.includes("CANCEL") ? "❌ Pedido Cancelado" : "🎉 ¡Pedido finalizado!");
        cerrarPantallaSeguimiento();
        return;
      }

      const sub = d.subtotal || 0, aum = d.aumento || 0, env = d.costo_envio || 0, tot = d.total || 0;
      const pick = (d.tipo_servicio || "").toUpperCase() === "PICKUP";
      const cobEl = document.getElementById("tvCobroSeguimiento");
      if (cobEl) {
        cobEl.textContent = pick
          ? `💵 Pagas en local: L. ${tot.toFixed(2)}`
          : `💵 Pagas al repartidor: L. ${tot.toFixed(2)} (prod L. ${(sub + aum).toFixed(2)} + envío L. ${env.toFixed(2)})`;
      }

      const rN = d.repartidor_nombre || "";
      const tieneRep = rN && !rN.toLowerCase().includes("buscando");
      const rLa = d.repartidor_lat || 0, rLo = d.repartidor_lon || 0;
      const tieneGps = (rLa !== 0 && rLo !== 0);

      const stEl = document.getElementById("tvEstadoSeguimiento");
      const infEl = document.getElementById("tvInfoRepartidor");

      if (es === "NUEVO" || es === "PENDIENTE") {
        if (stEl) { stEl.textContent = "Enviado al local"; stEl.style.color = "#E11D48"; }
        if (infEl) infEl.textContent = "Esperando confirmación...";
      } else if (es === "ACEPTADO") {
        if (stEl) { stEl.textContent = "Preparando tu pedido"; stEl.style.color = "#D97706"; }
        if (infEl) infEl.textContent = "Cocinando 👨‍🍳";
      } else if (es === "EN_CAMINO") {
        if (stEl) { stEl.textContent = "🛵 En camino"; stEl.style.color = "#059669"; }
        if (infEl) infEl.textContent = `${rN} lleva tu pedido`;
      }

      actualizarMarcadoresTracking(restauranteLatTemp, restauranteLonTemp, miLat, miLon, rLa, rLo, rN, tieneRep && tieneGps);
    });
}

function initTrackingMap() {
  if (!mapTracking) {
    mapTracking = new maplibregl.Map({
      container: 'mapTracking',
      style: 'https://tiles.openfreemap.org/styles/positron',
      center: [miLon, miLat],
      zoom: 14.5,
      attributionControl: false
    });
  }
}

function actualizarMarcadoresTracking(rLa, rLo, cLa, cLo, dLa, dLo, dN, showDrv) {
  if (!mapTracking) return;
  if (!markerRest && rLa && rLo) markerRest = new maplibregl.Marker().setLngLat([rLo, rLa]).addTo(mapTracking);
  if (!markerCli && cLa && cLo) markerCli = new maplibregl.Marker().setLngLat([cLo, cLa]).addTo(mapTracking);
  if (showDrv && dLa && dLo) {
    if (!markerDrv) markerDrv = new maplibregl.Marker().setLngLat([dLo, dLa]).addTo(mapTracking);
    else markerDrv.setLngLat([dLo, dLa]);
  }
}

function cerrarPantallaSeguimiento() {
  if (seguimientoListener) { seguimientoListener(); seguimientoListener = null; }
  document.getElementById("layoutSeguimiento").classList.add("hidden");
  document.getElementById("layoutAppMain").classList.remove("hidden");
  cambiarTab(0);
}

async function cancelarPedidoActivo() {
  if (!confirm("¿Deseas cancelar tu pedido?")) return;
  try {
    await db.collection("restaurantes").doc(restIdSeleccionadoTemp)
      .collection("pedidos").doc(pedidoActivoId).update({ estado: "CANCELADO" });
    alert("Pedido cancelado");
    cerrarPantallaSeguimiento();
  } catch (e) {
    alert("No se pudo cancelar el pedido: " + e.message);
  }
}

// 16. HISTORIAL DE PEDIDOS
async function cargarHistorial() {
  const c = document.getElementById("listContHistorial");
  if (!c) return;
  c.innerHTML = `<div class="empty-box"><p>Cargando pedidos...</p></div>`;
  const snap = await db.collection("clientes").doc(miTelefono).collection("mis_pedidos").get();

  if (snap.empty) {
    c.innerHTML = `<div class="empty-box"><p>Aún no tienes pedidos registrados.</p></div>`;
    return;
  }

  c.innerHTML = "";
  for (const doc of snap.docs) {
    const d = doc.data();
    const rDoc = await db.collection("restaurantes").doc(d.rId).collection("pedidos").doc(d.pId).get();
    if (!rDoc.exists) continue;
    const rData = rDoc.data();
    const es = (rData.estado || "NUEVO").toUpperCase();
    const finalizado = ["ENTREGADO", "COMPLETADO", "FINALIZADO", "CANCELADO"].includes(es);

    if ((filtroPedidos === 0 && !finalizado) || (filtroPedidos === 1 && finalizado)) {
      const card = document.createElement("div");
      card.className = "card card-row";
      card.style.margin = "0 0 12px";
      card.innerHTML = `
        <div style="flex:1">
          <h4 style="font-size:15px">${rData.restaurante_nombre} • L. ${rData.total}</h4>
          <p class="sub-muted">${rData.nombre_plato}</p>
          <span style="font-size:12px; font-weight:700; color:${es.includes("CANCEL") ? '#DC2626' : (finalizado ? '#059669' : '#D97706')}">${es}</span>
        </div>
        <span style="font-size:18px; color:var(--c-primary)">➔</span>
      `;
      card.onclick = () => {
        if (!finalizado) {
          pedidoActivoId = d.pId;
          restIdSeleccionadoTemp = d.rId;
          rNombreTemp = rData.restaurante_nombre;
          restauranteLatTemp = rData.restaurante_lat;
          restauranteLonTemp = rData.restaurante_lon;
          abrirPantallaSeguimientoEnVivo();
        } else {
          alert(`Detalles:\nRestaurante: ${rData.restaurante_nombre}\nTotal: L. ${rData.total}\nFecha: ${rData.fecha}`);
        }
      };
      c.appendChild(card);
    }
  }
}

// 17. UBICACIONES
async function mostrarSelectorUbicaciones() {
  const modal = document.getElementById("modalSelectorUbicaciones");
  const list = document.getElementById("listaMisUbicaciones");
  modal.classList.remove("hidden");
  list.innerHTML = "Cargando...";

  const doc = await db.collection("clientes").doc(miTelefono).get();
  if (!doc.exists) return;
  const dirs = doc.data().direcciones || [];
  list.innerHTML = "";

  dirs.forEach((d) => {
    const sel = (Math.abs(d.lat - miLat) < 0.0001 && Math.abs(d.lon - miLon) < 0.0001);
    const item = document.createElement("div");
    item.className = "card card-row";
    item.style.padding = "10px 14px";
    item.style.border = sel ? "2px solid var(--c-primary)" : "1px solid #E4DEF5";
    item.innerHTML = `
      <input type="radio" name="rbUbis" ${sel ? "checked" : ""} style="accent-color: var(--c-primary); margin-right: 12px;" />
      <div style="flex:1">
        <h4 style="font-size:15px">${d.etiqueta}</h4>
        ${d.desc ? `<p class="sub-muted">${d.desc}</p>` : ""}
      </div>
    `;
    item.onclick = async () => {
      miLat = d.lat; miLon = d.lon; miDireccionDesc = d.desc || d.etiqueta;
      localStorage.setItem("lat", miLat);
      localStorage.setItem("lon", miLon);
      localStorage.setItem("dir_desc", miDireccionDesc);
      await db.collection("clientes").doc(miTelefono).update({ latitud: miLat, longitud: miLon, direccion_desc: miDireccionDesc });
      actualizarCabecera();
      modal.classList.add("hidden");
      cargarInicioPrincipal();
    };
    list.appendChild(item);
  });
}

// 18. BUSCADOR EN VIVO
function filtrarResultados(q) {
  if (!q) {
    cargarInicioPrincipal();
    return;
  }
  const cont = document.getElementById("contRestaurantes");
  if (!cont) return;
  cont.innerHTML = `<h3 style="padding: 16px 16px 8px;">Resultados para “${q}”</h3><div id="resBuscadorList"></div>`;
  const list = document.getElementById("resBuscadorList");

  const matches = todosLosProductosCache.filter(p =>
    p.pNom.toLowerCase().includes(q) ||
    p.rNom.toLowerCase().includes(q) ||
    p.pDesc.toLowerCase().includes(q)
  );

  if (!matches.length) {
    list.innerHTML = `
      <div class="empty-box">
        <div class="empty-emoji">🔍</div>
        <p class="empty-text">No encontramos platos o locales con ese nombre.</p>
      </div>
    `;
    return;
  }

  matches.forEach(p => {
    const finalPrice = precioVisible(p.pPrec, p.rLat, p.rLon);
    const row = document.createElement("div");
    row.className = "product-row-card";
    row.innerHTML = `
      <div class="product-info-left">
        <div>
          <h4>${p.pNom}</h4>
          <p class="sub-muted">De: ${p.rNom} • Envío L. ${envioPara(p.rLat, p.rLon)}</p>
        </div>
        <div class="lv-pie"><div class="product-price">L. ${finalPrice.toFixed(2)}</div><button type="button" class="lv-agregar"><svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg><span>Agregar</span></button></div>
      </div>
      <div class="product-thumb-box">
        ${p.pImg ? `<img src="${p.pImg}" class="img-fill" loading="lazy" decoding="async" />` : '<svg class="ph-svg" viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#9AA3B2" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3zM21 15v7"/></svg>'}
        
      </div>
    `;
    row.onclick = () => mostrarPlatoPro(p.rId, p.rNom, p.pNom, p.pDesc, p.pPrec, p.pImg, p.pOps, p.rLat, p.rLon);
    list.appendChild(row);
  });
}


function fechaApp() {
  const d = new Date(), p = n => String(n).padStart(2, "0");
  const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return p(d.getDate()) + "/" + M[d.getMonth()] + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}

function horaCreacionApp() {
  const d = new Date(), p = n => String(n).padStart(2, "0");
  return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + String(d.getFullYear()).slice(2) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}

async function crearPedidoConId(rId, m) {
  const resRef = db.collection("restaurantes").doc(rId);
  const col = resRef.collection("pedidos");
  const pedRef = col.doc();
  try {
    const _pq = window.llvBaseQ; window.llvBaseQ = null; const q = await ((_pq && _pq.rid === rId && Date.now() - _pq.t < 30000) ? _pq.p.catch(function () { return col.orderBy("id_numerico", "desc").limit(1).get(); }) : col.orderBy("id_numerico", "desc").limit(1).get());
    let base = 1000;
    if (!q.empty) { const x = q.docs[0].data().id_numerico; if (x > base) base = x; }
    const nuevo = await db.runTransaction(async tr => {
      const r = await tr.get(resRef);
      const c = (r.data() || {}).contador_pedidos || 0;
      const n = Math.max(c, base) + 1;
      tr.update(resRef, { contador_pedidos: n });
      tr.set(pedRef, Object.assign({}, m, { id_numerico: n }));
      return n;
    });
    m.id_numerico = nuevo;
    return pedRef;
  } catch (e) {
    alert("ID no asignado: " + e.message);
    return await col.add(m);
  }
}


async function revisarPedidoActivo() {
  if (!miTelefono) return;
  try {
    const snap = await db.collection("clientes").doc(miTelefono).collection("mis_pedidos").get();
    const finales = ["ENTREGADO", "COMPLETADO", "FINALIZADO", "CANCELADO"];
    const res = await Promise.all(snap.docs.map(async d => {
      const p = d.data();
      if (!p.rId || !p.pId) return null;
      if (window._histFin && window._histFin[p.pId]) return null;
      try {
        const r = await db.collection("restaurantes").doc(p.rId).collection("pedidos").doc(p.pId).get();
        if (!r.exists) return null;
        const x = r.data();
        const est = (x.estado || "").toUpperCase();
        if (finales.includes(est)) (window._histFin = window._histFin || {})[p.pId] = x;
        if (est && !finales.includes(est)) return { rId: p.rId, pId: p.pId, nombre: x.restaurante_nombre || "Restaurante", lat: x.restaurante_lat, lon: x.restaurante_lon };
      } catch (e) {}
      return null;
    }));
    const act = res.find(x => x);
    const viejo = document.getElementById("bannerActivo");
    if (!act) {
      pedidoActivoId = "";
      localStorage.removeItem("pedidoActivoId");
      if (viejo) viejo.remove();
      return;
    }
    pedidoActivoId = act.pId; restIdSeleccionadoTemp = act.rId; rNombreTemp = act.nombre;
    if (act.lat) restauranteLatTemp = act.lat;
    if (act.lon) restauranteLonTemp = act.lon;
    localStorage.setItem("pedidoActivoId", pedidoActivoId);
    localStorage.setItem("restIdActivo", restIdSeleccionadoTemp);
    localStorage.setItem("rNombreActivo", rNombreTemp);
    const cont = document.getElementById("contRestaurantes");
    if (viejo || !cont || !cont.querySelector(".hero-slider-wrap")) return;
    const b = document.createElement("div");
    b.id = "bannerActivo";
    b.className = "card card-row";
    b.style.background = "linear-gradient(to right, var(--c-accent), var(--c-accent-dark))";
    b.style.color = "#fff";
    b.style.margin = "14px 16px 0";
    b.style.cursor = "pointer";
    b.innerHTML = '<div class="cat-chip-ico" style="background:rgba(255,255,255,0.2)">🛵</div><div style="flex:1; padding-left: 12px"><h4 style="font-size:16px">¡Pedido en proceso!</h4><span style="font-size:13px; color:#FFE2B8">' + esc(act.nombre) + '</span></div><span style="font-size:20px">➔</span>';
    b.onclick = abrirPantallaSeguimientoEnVivo;
    cont.insertBefore(b, cont.firstChild);
  } catch (e) {}
}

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
    row.innerHTML = '<div class="product-info-left"><div><h4>' + p.pNom + '</h4><p class="sub-muted">De: ' + p.rNom + ' • Envío L. ' + envioPara(p.rLat, p.rLon) + '</p></div><div class="lv-pie"><div class="product-price">L. ' + precioVisible(p.pPrec, p.rLat, p.rLon).toFixed(2) + '</div><button type="button" class="lv-agregar"><svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg><span>Agregar</span></button></div></div><div class="product-thumb-box">' + (p.pImg ? '<img src="' + p.pImg + '" class="img-fill" />' : '🍽️') + '</div>';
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
    '<button class="btn btn-outline-primary" id="ajTer" style="margin-bottom:12px">Términos y Condiciones</button>' +
    '<button class="btn btn-outline-primary" id="ajPol" style="margin-bottom:12px">Política de Privacidad</button>' +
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
    const falta = 0 > 0 && Math.round(g.subtotal) < 0;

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
      w.textContent = "⚠️ Pedido mínimo para delivery: L. " + 0 + " (te faltan L. " + (0 - Math.round(g.subtotal)) + ")";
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
    if (0 > 0 && Math.round(sum) < 0) {
      toast("Pedido mínimo para delivery: L. " + 0 + ". Te faltan L. " + (0 - Math.round(sum)) + ". Agrega más productos.");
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
let ESTILO_CALLE = matchMedia("(prefers-color-scheme: dark)").matches ? "https://tiles.openfreemap.org/styles/dark" : "https://tiles.openfreemap.org/styles/liberty";
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => { ESTILO_CALLE = e.matches ? "https://tiles.openfreemap.org/styles/dark" : "https://tiles.openfreemap.org/styles/liberty"; if (mapPicker && !mapaSat) mapPicker.setStyle(ESTILO_CALLE); });
const ESTILO_SAT = { version: 8, sources: { sat: { type: "raster", tileSize: 256, maxzoom: 17, attribution: "© Esri", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"] } }, layers: [{ id: "sat", type: "raster", source: "sat" }] };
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
  bc.textContent = "Satélite";
  bc.onclick = () => {
    if (!mapPicker) return;
    mapaSat = !mapaSat;
    mapPicker.setStyle(mapaSat ? ESTILO_SAT : ESTILO_CALLE);
    bc.textContent = mapaSat ? "Mapa" : "Satélite";
  };
  lay.appendChild(bc);
  const fab = document.getElementById("btnMiUbi");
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
  [["Términos y Condiciones", "Términos y Condiciones", LEGAL_TERMINOS], ["Política de Privacidad", "Política de Privacidad", LEGAL_POLITICA]].forEach(x => {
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
    '<button class="btn btn-primary" id="ajPol" style="margin-bottom:10px">Política de Privacidad</button>' +
    '<button class="btn btn-primary" id="ajTer" style="margin-bottom:10px">Términos y Condiciones</button>' +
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
  const falta = 0 > 0 && sub < 0;
  const av = document.getElementById("svAviso");
  if (av) {
    if (falta) { av.textContent = "⚠️ Pedido mínimo para delivery: L. " + 0 + " (te faltan L. " + (0 - sub) + ")"; av.classList.remove("hidden"); }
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
    if (0 > 0 && sub < 0) {
      toast("Pedido mínimo para delivery a tu distancia: L. " + 0 + ". Te faltan L. " + (0 - sub) + ".");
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

// ===== BUSCADOR NUEVO: inicio (locales + platos) y dentro de local (solo sus platos) =====
const _vNorm = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const _vCoincide = (texto, palabras) => { const t = _vNorm(texto); return palabras.every(w => t.includes(w)); };
const _vPalabras = q => _vNorm(q).split(/\s+/).filter(Boolean);
let _vLocales = null, _vLocalesT = 0, _vMenuId = null, _vBusqSeq = 0;
const _vMenuItems = {};
const _vSugerencias = ["Buscar locales y platos…", "Hamburguesas, pizza…", "¿Qué se te antoja hoy?", "Tacos, pollo, bebidas…"];
let _vSugIdx = 0;

function _vResaltar(texto, palabras) {
  const chars = Array.from(String(texto == null ? "" : texto));
  let norm = "";
  const map = [];
  chars.forEach((c, i) => {
    const b = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    for (let k = 0; k < b.length; k++) { norm += b[k]; map.push(i); }
  });
  const marca = new Array(chars.length).fill(false);
  palabras.forEach(w => {
    if (!w) return;
    let p = norm.indexOf(w);
    while (p !== -1) { for (let k = p; k < p + w.length; k++) marca[map[k]] = true; p = norm.indexOf(w, p + w.length); }
  });
  let out = "", abierto = false;
  chars.forEach((c, i) => {
    if (marca[i] && !abierto) { out += '<mark class="v-hl">'; abierto = true; }
    if (!marca[i] && abierto) { out += "</mark>"; abierto = false; }
    out += esc(c);
  });
  return abierto ? out + "</mark>" : out;
}

function _vSyncX() {
  const row = document.getElementById("searchRow"), et = document.getElementById("etBuscador");
  if (row && et) row.classList.toggle("v-con-texto", !!et.value);
}

function _vPonerBuscador(enLocal, nombre) {
  const et = document.getElementById("etBuscador");
  if (!et) return;
  et.placeholder = enLocal ? "Buscar platos en " + nombre : _vSugerencias[_vSugIdx];
  const row = document.getElementById("searchRow");
  if (row) {
    row.classList.toggle("v-busq-local", !!enLocal);
    const ic = row.querySelector(".search-icon-badge");
    if (ic) ic.textContent = enLocal ? "🍽️" : "🔍";
  }
  _vSyncX();
}

async function _vLocalesBusqueda() {
  if (_vLocales && Date.now() - _vLocalesT < 60000) return _vLocales;
  const col = db.collection("restaurantes");
  let snap = null;
  try { const c = await col.get({ source: "cache" }); if (!c.empty) snap = c; } catch (e) {}
  if (!snap) snap = await col.get();
  const lista = [];
  snap.forEach(doc => {
    const r = doc.data();
    if (r.ciudad && String(r.ciudad).toLowerCase() !== miCiudad.toLowerCase()) return;
    lista.push({ id: doc.id, nombre: r.nombre || "", lat: r.latitud || 0, lon: r.longitud || 0, cerrado: (r.estado || "").toUpperCase() === "CERRADO", logo: r.logoUrl || "" });
  });
  _vLocales = lista;
  _vLocalesT = Date.now();
  return lista;
}

async function _vProductosLocal(rId) {
  if (_vMenuItems[rId]) return _vMenuItems[rId];
  let items = todosLosProductosCache.filter(p => p.rId === rId);
  if (!items.length) {
    const snap = await db.collection("restaurantes").doc(rId).collection("productos").get();
    items = [];
    snap.forEach(d => {
      const p = d.data();
      if (p.nombre) items.push({ rId: rId, rNom: rNombreTemp, rLat: restauranteLatTemp, rLon: restauranteLonTemp, pComp: p.complemento === true, pNom: p.nombre, pDesc: p.descripcion || "", pPrec: p.precio, pImg: formatearImagen(p.imagenHD || p.imagenUrl || ""), pOps: p.opciones || "" });
    });
  }
  _vMenuItems[rId] = items;
  return items;
}

function _vFilaPlato(p, conLocal, palabras) {
  const row = document.createElement("div");
  row.className = "product-row-card";
  const precio = precioVisible(p.pPrec, p.rLat, p.rLon);
  const sub = conLocal
    ? '<p class="sub-muted">De: ' + _vResaltar(p.rNom, palabras) + " • Envío L. " + envioPara(p.rLat, p.rLon) + "</p>"
    : "<p>" + _vResaltar(p.pDesc, palabras) + "</p>";
  row.innerHTML = '<div class="product-info-left"><div><h4>' + _vResaltar(p.pNom, palabras) + "</h4>" + sub + '</div><div class="lv-pie"><div class="product-price">L. ' + precio.toFixed(2) + '</div><button type="button" class="lv-agregar"><svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg><span>Agregar</span></button></div></div><div class="product-thumb-box">' + (p.pImg ? '<img src="' + p.pImg + '" class="img-fill" />' : "🍽️") + '</div>';
  row.onclick = () => mostrarPlatoPro(p.rId, p.rNom, p.pNom, p.pDesc, p.pPrec, p.pImg, p.pOps, p.rLat, p.rLon);
  return row;
}

async function _vBuscarEnLocal(q) {
  const rId = restIdSeleccionadoTemp;
  const seq = ++_vBusqSeq;
  let items = [];
  try { items = await _vProductosLocal(rId); } catch (e) {}
  const list = document.getElementById("listMenuPlatos");
  if (seq !== _vBusqSeq || !list) return;
  const palabras = _vPalabras(q);
  const res = palabras.length ? items.filter(p => _vCoincide(p.pNom + " " + p.pDesc, palabras)) : items;
  list.innerHTML = "";
  if (!res.length) {
    list.innerHTML = '<div class="empty-box"><div class="empty-emoji">🔍</div><p class="empty-text">Este local no tiene platos con “' + esc(q) + "”.</p></div>";
    return;
  }
  if (palabras.length) {
    const h = document.createElement("div");
    h.className = "v-res-head";
    h.innerHTML = "<span>Platos en <b>" + esc(rNombreTemp) + "</b></span><em>" + res.length + (res.length === 1 ? " plato" : " platos") + "</em>";
    list.appendChild(h);
  }
  res.forEach(p => list.appendChild(_vFilaPlato(p, false, palabras)));
}

filtrarResultados = async function (q) {
  if (document.getElementById("listMenuPlatos")) return _vBuscarEnLocal(q);
  if (!q) { cargarInicioPrincipal(); return; }
  const cont = document.getElementById("contRestaurantes");
  if (!cont) return;
  const seq = ++_vBusqSeq;
  const palabras = _vPalabras(q);
  let locales = [];
  try { locales = await _vLocalesBusqueda(); } catch (e) {}
  if (seq !== _vBusqSeq || document.getElementById("listMenuPlatos")) return;
  const locs = locales.filter(l => _vCoincide(l.nombre, palabras));
  const prods = todosLosProductosCache
    .filter(p => _vCoincide(p.pNom + " " + p.pDesc + " " + p.rNom, palabras))
    .sort((a, b) => (_vCoincide(b.pNom, palabras) ? 1 : 0) - (_vCoincide(a.pNom, palabras) ? 1 : 0));
  cont.innerHTML = '<div class="v-res-head"><span>Resultados para <b>“' + esc(q) + "”</b></span><em>" + locs.length + (locs.length === 1 ? " local" : " locales") + " · " + prods.length + (prods.length === 1 ? " plato" : " platos") + "</em></div>";
  if (!locs.length && !prods.length) {
    cont.insertAdjacentHTML("beforeend", '<div class="empty-box"><div class="empty-emoji">🔍</div><p class="empty-text">No encontramos locales ni platos con ese nombre.</p></div>');
    return;
  }
  if (locs.length) {
    cont.insertAdjacentHTML("beforeend", '<div class="v-sec">Locales</div><div class="grid-2" id="vResLocales"></div>');
    const grid = document.getElementById("vResLocales");
    locs.forEach(l => {
      const logoSrc = formatearImagen(l.logo);
      const card = document.createElement("div");
      card.className = "rest-card-grid";
      card.innerHTML = '<div class="rest-card-cover">' + (logoSrc ? '<img src="' + logoSrc + '" class="img-fill" />' : "🍽️") + '<span class="badge-status ' + (l.cerrado ? "cerrado" : "abierto") + '">' + (l.cerrado ? "🛑 CERRADO" : "🟢 ABIERTO") + '</span></div><div class="rest-card-body"><h4>' + _vResaltar(l.nombre, palabras) + '</h4><span class="sub-muted">🛵 L. ' + envioPara(l.lat, l.lon) + "</span></div>";
      card.onclick = () => {
        if (l.cerrado) { alert({ titulo: l.nombre || "Local", mensaje: "Este local está cerrado actualmente", imagen: logoSrc }); return; }
        abrirMenuRestaurante(l.id, l.nombre, l.lat, l.lon, l.logo);
      };
      grid.appendChild(card);
    });
  }
  if (prods.length) {
    cont.insertAdjacentHTML("beforeend", '<div class="v-sec">🍽️ Platos</div><div id="vResPlatos"></div>');
    const lista = document.getElementById("vResPlatos");
    prods.slice(0, 60).forEach(p => lista.appendChild(_vFilaPlato(p, true, palabras)));
  }
};

const _vAbrirMenuBase = abrirMenuRestaurante;
abrirMenuRestaurante = async function (rId, rNom, rLat, rLon, logoUrl) {
  const et = document.getElementById("etBuscador");
  if (rId !== _vMenuId && et) et.value = "";
  delete _vMenuItems[rId];
  _vMenuId = rId;
  _vPonerBuscador(true, rNom);
  return _vAbrirMenuBase(rId, rNom, rLat, rLon, logoUrl);
};

const _vInicioBase = cargarInicioPrincipal;
cargarInicioPrincipal = function () {
  const et = document.getElementById("etBuscador");
  if (_vMenuId !== null && et) et.value = "";
  _vMenuId = null;
  _vPonerBuscador(false);
  return _vInicioBase.apply(this, arguments);
};

(function () {
  const row = document.getElementById("searchRow"), et = document.getElementById("etBuscador");
  if (!row || !et || document.getElementById("btnLimpiarBusq")) return;
  const x = document.createElement("button");
  x.id = "btnLimpiarBusq";
  x.type = "button";
  x.textContent = "✕";
  x.className = "v-busq-x";
  row.insertBefore(x, row.querySelector(".search-icon-badge"));
  et.setAttribute("enterkeyhint", "search");
  et.setAttribute("autocomplete", "off");
  et.placeholder = _vSugerencias[0];
  et.addEventListener("input", _vSyncX);
  et.addEventListener("keydown", e => { if (e.key === "Enter") { filtrarResultados(et.value.trim()); et.blur(); } });
  x.onclick = () => { et.value = ""; _vSyncX(); filtrarResultados(""); et.focus(); };
  setInterval(() => {
    if (_vMenuId !== null || et.value || document.activeElement === et) return;
    _vSugIdx = (_vSugIdx + 1) % _vSugerencias.length;
    et.placeholder = _vSugerencias[_vSugIdx];
    et.classList.remove("v-ph");
    void et.offsetWidth;
    et.classList.add("v-ph");
  }, 3600);
  et.classList.add("v-ph");
})();

// ===== BANNER INTELIGENTE =====
const BN_MS = 5500;
const _bnN = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const _bn = { gen: 0, lista: [], i: -1, timer: null, ini: 0, resta: BN_MS, pausa: false, ultGancho: "", rot: 0 };

const _bnGenericos = ["Pídelo y llega a tu puerta 🛵", "Hoy te mereces este gusto ✨", "Calientito y directo a ti 🔥", "Tu antojo, sin salir de casa 🏠"];
const _bnGanchos = [
  [/hambur|burger/, ["Jugosa y bien servida 🍔", "La clásica que nunca falla 🍔", "Para los que no se aguantan 🍔"]],
  [/pizza/, ["Queso estirado en cada bocado 🍕", "Compártela (o no) 🍕"]],
  [/pollo|alita|wing|nugget/, ["Doradito y crujiente 🍗", "Para chuparse los dedos 🍗"]],
  [/taco|nacho|burrito|baleada|pupusa|quesadilla/, ["Sabor de casa en cada mordida 🌮", "Antojo hondureño al instante 🌮"]],
  [/postre|pastel|helado|torta|dulce|brownie|flan|crepa/, ["Un gustito dulce te lo mereces 🍰", "Para endulzar tu día 🍰"]],
  [/cafe|frappe|malteada|batido|jugo|licuado|bebida|refresco|te frio/, ["Fresquito para acompañar 🥤", "Para refrescar el día 🥤"]],
  [/desayuno|huevo|tostada|panqueque|omelet/, ["Empieza el día con sabor ☀️", "El mejor inicio de día ☀️"]],
  [/sopa|caldo|mariscos|pescado|camaron|ceviche/, ["Directo del mar a tu mesa 🐟", "Sabroso y bien servido 🍲"]]
];

function _bnVistos() { try { return JSON.parse(localStorage.getItem("bn_vistos") || "{}") || {}; } catch (e) { return {}; } }
function _bnGuardar(v) {
  try {
    const ks = Object.keys(v);
    if (ks.length > 400) ks.forEach(k => { v[k] = Math.floor(v[k] / 2); if (!v[k]) delete v[k]; });
    localStorage.setItem("bn_vistos", JSON.stringify(v));
  } catch (e) {}
}

function _bnMomento() {
  const h = new Date().getHours();
  if (h >= 5 && h < 10) return { id: "desayuno", tag: "☀️ PARA EL DESAYUNO", palabras: ["desayuno", "baleada", "huevo", "pan", "cafe", "jugo", "panqueque", "tostada", "omelet", "sandwich", "licuado"] };
  if (h >= 10 && h < 15) return { id: "almuerzo", tag: "🍽️ HORA DE ALMORZAR", palabras: ["almuerzo", "pollo", "carne", "arroz", "pescado", "res", "cerdo", "pasta", "sopa", "ensalada", "hamburguesa", "combo", "plato"] };
  if (h >= 15 && h < 19) return { id: "tarde", tag: "🧁 ANTOJO DE LA TARDE", palabras: ["postre", "helado", "pastel", "cafe", "frappe", "snack", "nacho", "papas", "malteada", "batido", "crepa", "dulce", "pan"] };
  return { id: "noche", tag: "🌙 CENA DE HOY", palabras: ["pizza", "hamburguesa", "taco", "alitas", "pollo", "burrito", "hot dog", "perro", "wings", "pupusa", "cena", "combo"] };
}

function _bnGancho(nombre) {
  const t = _bnN(nombre);
  let opts = _bnGenericos;
  for (const g of _bnGanchos) { if (g[0].test(t)) { opts = g[1]; break; } }
  let h = opts[Math.floor(Math.random() * opts.length)];
  if (h === _bn.ultGancho && opts.length > 1) h = opts[(opts.indexOf(h) + 1) % opts.length];
  _bn.ultGancho = h;
  return h;
}

function _bnArmar() {
  const base = todosLosProductosCache.filter(p => !p.rCerrado && p.pPrec > 0);
  if (!base.length) return [];
  const vistos = _bnVistos();
  const m = _bnMomento();
  const kP = p => p.rId + "|" + p.pNom;
  const kR = p => "r|" + p.rId;

  let min = Infinity;
  base.forEach(p => { min = Math.min(min, vistos[kP(p)] || 0); });
  if (isFinite(min) && min > 0) { base.forEach(p => { vistos[kP(p)] = (vistos[kP(p)] || 0) - min; }); _bnGuardar(vistos); }

  const pts = base.map(p => {
    const t = _bnN(p.pNom + " " + p.pDesc);
    const coincide = m.palabras.some(w => t.includes(w));
    let s = Math.random() * 1.3 - (vistos[kP(p)] || 0) * 1.6 - (vistos[kR(p)] || 0) * 0.25;
    if (coincide) s += 2;
    if (p.pImg) s += 0.7;
    return { p: p, s: s, coincide: coincide };
  }).sort((a, b) => b.s - a.s);

  const porRest = {}, usados = {}, elegidos = [];
  for (const x of pts) {
    if (elegidos.length >= 8) break;
    const n = porRest[x.p.rId] || 0, nom = _bnN(x.p.pNom).trim();
    if (n >= 2 || usados[nom]) continue;
    porRest[x.p.rId] = n + 1;
    usados[nom] = true;
    elegidos.push(x);
  }
  for (const x of pts) {
    if (elegidos.length >= Math.min(4, pts.length)) break;
    const nom = _bnN(x.p.pNom).trim();
    if (!elegidos.includes(x) && !usados[nom]) { usados[nom] = true; elegidos.push(x); }
  }

  const tagsRot = ["⭐ RECOMENDADO", "😋 PRUÉBALO", "🔥 SE ANTOJA"];
  const lista = elegidos.map(x => {
    const p = x.p;
    return {
      tipo: "plato", mom: x.coincide ? m.id : "",
      tag: x.coincide ? m.tag : tagsRot[(_bn.rot++) % tagsRot.length],
      titulo: p.pNom, sub: _bnGancho(p.pNom), rest: "" + p.rNom,
      precio: Math.round(precioVisible(p.pPrec, p.rLat, p.rLon)), envio: envioPara(p.rLat, p.rLon),
      img: p.pImg, datos: p, claves: [kP(p), kR(p)]
    };
  });

  const esp = [];
  const locales = {};
  base.forEach(p => {
    const l = locales[p.rId] = locales[p.rId] || { rId: p.rId, rNom: p.rNom, rLat: p.rLat, rLon: p.rLon, img: "", n: 0 };
    l.n++;
    if (!l.img && p.pImg) l.img = p.pImg;
  });
  const locs = Object.values(locales).map(l => Object.assign(l, { envio: envioPara(l.rLat, l.rLon) }));
  if (locs.length) {
    const envMin = Math.min(...locs.map(l => l.envio)), envMax = Math.max(...locs.map(l => l.envio));
    const barato = envMax > envMin;
    const pool = (barato ? locs.filter(l => l.envio === envMin) : locs.slice())
      .sort((a, b) => ((vistos["r|" + a.rId] || 0) - (vistos["r|" + b.rId] || 0)) || (Math.random() - 0.5));
    const l = pool[0];
    esp.push({
      tipo: barato ? "barato" : "local",
      tag: barato ? "🚀 ENVÍO MÁS BAJO" : "DESCUBRE",
      titulo: l.rNom,
      sub: barato ? "Envío solo L. " + l.envio : l.n + (l.n === 1 ? " plato" : " platos") + " para elegir",
      rest: "", envio: l.envio, img: l.img, datos: l, claves: ["r|" + l.rId]
    });
  }

  const vis = base.map(p => ({ p: p, v: Math.round(precioVisible(p.pPrec, p.rLat, p.rLon)) })).sort((a, b) => a.v - b.v);
  if (vis.length >= 4) {
    const b = vis.slice(0, 3).sort((a, c) => (vistos[kP(a.p)] || 0) - (vistos[kP(c.p)] || 0))[0];
    if (!lista.some(it => it.tipo === "plato" && _bnN(it.titulo).trim() === _bnN(b.p.pNom).trim())) {
      esp.push({
        tipo: "plato", mom: "", tag: "💸 LO MÁS ECONÓMICO", titulo: b.p.pNom, sub: "Buen precio, mucho sabor",
        rest: "" + b.p.rNom, precio: b.v, envio: envioPara(b.p.rLat, b.p.rLon), img: b.p.pImg, datos: b.p, claves: [kP(b.p), kR(b.p)]
      });
    }
  }
  const tope = [80, 100, 120, 150, 200, 250].find(t => vis.filter(x => x.v <= t).length >= 3);
  if (tope) {
    const sel = vis.filter(x => x.v <= tope);
    if (sel.length < vis.length) {
      esp.push({
        tipo: "hasta", tag: "🏷️ MENOS DE L. " + tope, titulo: "Platillos desde L. " + sel[0].v,
        sub: sel.length + " opciones a buen precio", rest: "", img: sel[0].p.pImg, tope: tope, datos: null, claves: []
      });
    }
  }
  esp.forEach((e, k) => lista.splice(Math.min(2 + k * 3, lista.length), 0, e));

  const rid = it => it.datos ? it.datos.rId : "";
  for (let i = 1; i < lista.length; i++) {
    if (rid(lista[i]) && rid(lista[i]) === rid(lista[i - 1])) {
      for (let j = i + 1; j < lista.length; j++) {
        if (rid(lista[j]) !== rid(lista[i - 1])) { const t = lista[i]; lista[i] = lista[j]; lista[j] = t; break; }
      }
    }
  }
  return lista;
}

function _bnEmoji(it) {
  const e = document.createElement("div");
  e.className = "bn-emoji";
  e.textContent = it.tipo === "plato" ? "🍽️" : it.tipo === "hasta" ? "🏷️" : it.tipo === "barato" ? "🛵" : "";
  return e;
}

function _bnPintar(wrap, it, dir) {
  wrap.querySelectorAll(".hero-overlay, .hero-content, .hero-bg-img").forEach(n => n.remove());
  const viejo = wrap.querySelector(".bn-slide:not(.bn-out)");
  const s = document.createElement("div");
  s.className = "bn-slide" + (it.tipo !== "plato" ? " bn-t-" + it.tipo : "") + (it.mom && it.mom !== "almuerzo" ? " bn-m-" + it.mom : "");
  s.style.setProperty("--bn-dir", dir);
  if (it.img) {
    const im = document.createElement("img");
    im.className = "bn-img";
    im.alt = "";
    im.onerror = () => { im.remove(); s.insertBefore(_bnEmoji(it), s.firstChild); };
    im.src = it.img;
    s.appendChild(im);
  } else s.appendChild(_bnEmoji(it));
  const body = document.createElement("div");
  body.className = "bn-body";
  const add = (cls, txt) => { const d = document.createElement("div"); d.className = cls; d.textContent = txt; body.appendChild(d); return d; };
  const tg = document.createElement("span"); tg.className = "bn-tag"; tg.textContent = it.tag; body.appendChild(tg);
  add("bn-title", it.titulo);
  if (it.sub) add("bn-sub", it.sub);
  if (it.rest) add("bn-rest", it.rest);
  if (it.envio != null) {
    const ch = document.createElement("div"); ch.className = "bn-chips";
    ["Envío L. " + it.envio, "⏱ 20-35 min"].forEach(t => { const c = document.createElement("span"); c.textContent = t; ch.appendChild(c); });
    body.appendChild(ch);
  }
  add("bn-cta", it.tipo === "plato" ? "Pedir ahora ➔" : it.tipo === "hasta" ? "Ver platillos ➔" : "Ver menú ➔");
  s.appendChild(body);
  if (it.tipo === "plato" && it.precio) { const p = document.createElement("div"); p.className = "bn-price"; p.textContent = "L. " + it.precio; s.appendChild(p); }
  wrap.appendChild(s);
  if (viejo) { viejo.classList.add("bn-out"); viejo.style.setProperty("--bn-dir", dir); setTimeout(() => viejo.remove(), 450); }
}

function _bnDots(wrap, i, total) {
  let d = wrap.querySelector(".bn-dots");
  if (!d) { d = document.createElement("div"); d.className = "bn-dots"; wrap.appendChild(d); }
  d.innerHTML = "";
  for (let k = 0; k < total; k++) {
    const sg = document.createElement("span");
    sg.className = "bn-seg" + (k < i ? " hecho" : k === i ? " act" : "");
    const f = document.createElement("i");
    if (k === i) f.style.animationDuration = BN_MS + "ms";
    sg.appendChild(f);
    d.appendChild(sg);
  }
}

function _bnProgramar(wrap) {
  clearTimeout(_bn.timer);
  const gen = _bn.gen;
  _bn.ini = Date.now();
  _bn.timer = setTimeout(() => {
    if (gen !== _bn.gen || !wrap.isConnected) return;
    if (wrap.offsetParent === null || document.hidden) { _bn.resta = 1500; _bnProgramar(wrap); return; }
    _bnSiguiente(wrap, 1);
  }, _bn.resta);
}

function _bnMostrar(wrap, i, dir) {
  const it = _bn.lista[i];
  if (!it) return;
  _bn.i = i;
  _bnPintar(wrap, it, dir);
  _bnDots(wrap, i, _bn.lista.length);
  const v = _bnVistos();
  (it.claves || []).forEach(k => { v[k] = (v[k] || 0) + 1; });
  _bnGuardar(v);
  _bn.resta = BN_MS;
  _bnProgramar(wrap);
}

function _bnSiguiente(wrap, dir) {
  if (!wrap.isConnected) return;
  if (dir > 0) {
    if (_bn.i + 1 >= _bn.lista.length) {
      const ult = _bn.lista[_bn.i];
      const nueva = _bnArmar();
      if (nueva.length) {
        if (nueva.length > 1 && ult && nueva[0].datos && nueva[0].datos === ult.datos) { const t = nueva[0]; nueva[0] = nueva[1]; nueva[1] = t; }
        _bn.lista = nueva;
      }
      _bnMostrar(wrap, 0, 1);
      return;
    }
    _bnMostrar(wrap, _bn.i + 1, 1);
  } else {
    _bnMostrar(wrap, Math.max(0, _bn.i - 1), -1);
  }
}

function _bnPausar(wrap) {
  if (_bn.pausa) return;
  _bn.pausa = true;
  clearTimeout(_bn.timer);
  _bn.resta = Math.max(400, _bn.resta - (Date.now() - _bn.ini));
  wrap.classList.add("bn-pausa");
}

function _bnReanudar(wrap) {
  if (!_bn.pausa) return;
  _bn.pausa = false;
  wrap.classList.remove("bn-pausa");
  _bnProgramar(wrap);
}

function _bnTocar() {
  const it = _bn.lista[_bn.i];
  if (!it) return;
  const d = it.datos;
  if (it.tipo === "plato") mostrarPlatoPro(d.rId, d.rNom, d.pNom, d.pDesc, d.pPrec, d.pImg, d.pOps, d.rLat, d.rLon);
  else if (it.tipo === "hasta") mostrarPlatosHasta(it.tope);
  else abrirMenuRestaurante(d.rId, d.rNom, d.rLat, d.rLon, d.img);
}

function _bnGestos(wrap) {
  let x0 = 0, y0 = 0, t0 = 0, activo = false;
  wrap.addEventListener("pointerdown", e => { activo = true; x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); _bnPausar(wrap); });
  const fin = e => {
    if (!activo) return;
    activo = false;
    _bnReanudar(wrap);
    if (e.type === "pointercancel") return;
    const dx = e.clientX - x0, dy = e.clientY - y0, dt = Date.now() - t0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) { _bnSiguiente(wrap, dx < 0 ? 1 : -1); return; }
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 600) _bnTocar();
  };
  wrap.addEventListener("pointerup", fin);
  wrap.addEventListener("pointercancel", fin);
}

function mostrarPlatosHasta(tope) {
  const cont = document.getElementById("contRestaurantes");
  if (!cont) return;
  cont.innerHTML = '<div class="section-header"><button class="circle-btn back-btn" onclick="cargarInicioPrincipal()">❮</button><div style="flex:1; margin-left:14px"><h3 style="font-size:18px">Platillos hasta L. ' + tope + '</h3><span class="sub-muted">Precio final según tu distancia</span></div></div><div id="listPrecioEsp" style="margin-top:10px"></div>';
  const list = document.getElementById("listPrecioEsp");
  const items = todosLosProductosCache
    .filter(p => !p.rCerrado && p.pPrec > 0 && Math.round(precioVisible(p.pPrec, p.rLat, p.rLon)) <= tope)
    .sort((a, b) => precioVisible(a.pPrec, a.rLat, a.rLon) - precioVisible(b.pPrec, b.rLat, b.rLon));
  if (!items.length) { list.innerHTML = '<div class="empty-box"><p>No encontramos platillos en este rango.</p></div>'; return; }
  items.forEach(p => list.appendChild(_vFilaPlato(p, true, [])));
}

iniciarSliderPublicitario = function () {
  if (sliderTimer) { clearTimeout(sliderTimer); sliderTimer = null; }
  clearTimeout(_bn.timer);
  const gen = ++_bn.gen;
  _bn.pausa = false; _bn.lista = []; _bn.i = -1; _bn.resta = BN_MS;
  const wrap = document.querySelector(".hero-slider-wrap");
  if (!wrap) return;
  wrap.classList.add("bn-wrap");
  _bnGestos(wrap);
  let ultimoN = todosLosProductosCache.length, intentos = 0;
  const espera = () => {
    if (gen !== _bn.gen || !wrap.isConnected) return;
    if (wrap.offsetParent === null) { setTimeout(espera, 1200); return; }
    const n = todosLosProductosCache.length;
    if (n === 0 || (n !== ultimoN && intentos < 8)) { ultimoN = n; if (n) intentos++; setTimeout(espera, 500); return; }
    const lista = _bnArmar();
    if (!lista.length) { setTimeout(espera, 800); return; }
    _bn.lista = lista;
    _bnMostrar(wrap, 0, 1);
  };
  espera();
};

// ===== BANNER TEXTOS POR PRODUCTO =====
function _bnClasif(txt, conBebidas) {
  const t = _bnN(txt);
  if (conBebidas) {
    if (/\b(frappe|malteada|batido|licuado|smoothie|granizada|iced)\b|\b(cafe|te|chocolate)\s+(frio|fria|helado|helada)\b/.test(t)) return "bebidaFria";
    if (/\bagua\b/.test(t)) return "agua";
    if (/\b(cerveza|michelada|vino|tequila|whisky|vodka|coctel|cocktail|margarita|ron)\b/.test(t)) return "alcohol";
  }
  if (/hambur|burger/.test(t)) return "hamburguesa";
  if (/pizza/.test(t)) return "pizza";
  if (/pollo|alita|wing|nugget/.test(t)) return "pollo";
  if (/taco|nacho|burrito|baleada|pupusa|quesadilla/.test(t)) return "mexicana";
  if (/mariscos|pescado|camaron|ceviche|langosta|tilapia|pulpo/.test(t)) return "mar";
  if (/sopa|caldo|consome|sancocho/.test(t)) return "sopa";
  if (/desayuno|huevo|tostada|panqueque|omelet/.test(t)) return "desayuno";
  if (/postre|pastel|helado|dulce|brownie|\bflan\b|\bcrepas?\b|\bdonas?\b|galleta|cheesecake|tres leches|\bpay\b/.test(t)) return "postre";
  if (conBebidas) {
    if (/\bcafe\b|capuchino|cappuccino|\blatte\b|expreso|espresso|chocolate caliente|\bte (caliente|negro|verde|manzanilla)\b|\batol\b/.test(t)) return "bebidaCaliente";
    if (/jugo|limonada|naranjada|refresco|gaseosa|\bsoda\b|\bcoca\b|pepsi|fanta|sprite|\bcola\b(?! de)|energizante|monster|horchata|jamaica|bebida/.test(t)) return "bebidaFria";
  }
  return "general";
}

function _bnTipo(nombre, desc) {
  const a = _bnClasif(nombre, true);
  return a !== "general" ? a : _bnClasif(desc, false);
}

const _bnGanchosTipo = {
  agua: ["Para hidratarte 💧", "Va perfecta con tu pedido 💧"],
  bebidaFria: ["Para acompañar tu pedido 🥤", "El acompañante perfecto 🥤", "Para refrescar el día 🥤"],
  bebidaCaliente: ["Calientito para el antojo ☕", "Un break con sabor ☕"],
  alcohol: ["Para acompañar la ocasión 🍻", "Para brindar con tu pedido 🍻"],
  postre: ["Un gustito dulce te lo mereces 🍰", "Para endulzar tu día 🍰"],
  hamburguesa: ["Jugosa y bien servida 🍔", "La clásica que nunca falla 🍔", "Para los que no se aguantan 🍔"],
  pizza: ["Queso estirado en cada bocado 🍕", "Compártela (o no) 🍕"],
  pollo: ["Para chuparse los dedos 🍗", "Sabroso y bien servido 🍗"],
  mexicana: ["Sabor de casa en cada mordida 🌮", "Un antojo que nunca falla 🌮"],
  mar: ["Sabor de mar en tu mesa 🐟", "Sabroso y bien servido 🐟"],
  sopa: ["Sabrosa y bien servida 🍲", "Para disfrutar sin prisa 🍲"],
  general: ["Pídelo y llega a tu puerta 🛵", "Hoy te mereces este gusto ✨", "Tu antojo, sin salir de casa 🏠", "Directo a tu puerta 🛵"]
};
const _bnTagsTipo = {
  agua: ["💧 PARA HIDRATARTE", "⭐ RECOMENDADO"],
  bebidaFria: ["🥤 PARA REFRESCAR", "⭐ RECOMENDADO"],
  bebidaCaliente: ["☕ PARA ACOMPAÑAR", "⭐ RECOMENDADO"],
  alcohol: ["🍻 PARA LA OCASIÓN", "⭐ RECOMENDADO"],
  postre: ["🍰 GUSTITO DULCE", "⭐ RECOMENDADO"]
};
const _bnTagsComida = ["⭐ RECOMENDADO", "😋 PRUÉBALO", "🔥 SE ANTOJA"];
const _bnIconos = { agua: "💧", bebidaFria: "🥤", bebidaCaliente: "☕", alcohol: "🍻", postre: "🍰", hamburguesa: "🍔", pizza: "🍕", pollo: "🍗", mexicana: "🌮", mar: "🐟", sopa: "🍲", desayuno: "🍳" };
let _bnRotTag = 0;

function _bnGanchoTipo(tipo) {
  let opts = _bnGanchosTipo[tipo];
  if (tipo === "desayuno") {
    const h = new Date().getHours();
    opts = (h >= 5 && h < 11) ? ["Empieza el día con sabor ☀️", "El mejor inicio de día ☀️"] : ["Un desayuno a cualquier hora 🍳", "Para cuando se te antoje 🍳"];
  }
  if (!opts) opts = _bnGanchosTipo.general;
  let h2 = opts[Math.floor(Math.random() * opts.length)];
  if (h2 === _bn.ultGancho && opts.length > 1) h2 = opts[(opts.indexOf(h2) + 1) % opts.length];
  _bn.ultGancho = h2;
  return h2;
}

const _bnArmarBase = _bnArmar;
_bnArmar = function () {
  const lista = _bnArmarBase();
  const m = _bnMomento();
  const rx = new RegExp("\\b(" + m.palabras.join("|") + ")s?\\b");
  lista.forEach(it => {
    if (it.tipo !== "plato" || !it.datos) return;
    const p = it.datos;
    const tipo = _bnTipo(p.pNom, p.pDesc);
    const esBeb = tipo === "agua" || tipo === "bebidaFria" || tipo === "bebidaCaliente" || tipo === "alcohol";
    it.tkn = tipo;
    if (String(it.tag).indexOf("💸") === 0) {
      if (esBeb) it.sub = "Buen precio para acompañar tu pedido";
      return;
    }
    const coincide = rx.test(_bnN(p.pNom + " " + p.pDesc));
    it.mom = coincide ? m.id : "";
    if (coincide) it.tag = m.tag;
    else { const arr = _bnTagsTipo[tipo] || _bnTagsComida; it.tag = arr[(_bnRotTag++) % arr.length]; }
    it.sub = _bnGanchoTipo(tipo);
  });
  return lista;
};

_bnEmoji = function (it) {
  const e = document.createElement("div");
  e.className = "bn-emoji";
  e.textContent = it.tipo === "plato" ? (_bnIconos[it.tkn] || "🍽️") : it.tipo === "hasta" ? "🏷️" : it.tipo === "barato" ? "🛵" : "";
  return e;
};

// ===== BANNER SERIO =====
function _bnExcluido(p) {
  const n = _bnN(p.pNom);
  if (/\bagua\b|botellon|garrafon|\bhielo\b/.test(n)) return true;
  if (/^(extra|adicional|salsa|aderezo|cubierto|servilleta|bolsa|empaque|vaso|tapa|propina)/.test(n) || /\s(extra|adicional)$/.test(n)) return true;
  if (/\b(gaseosa|refresco|soda|coca|pepsi|fanta|sprite|7up|seven up|energizante|monster|red bull|cerveza|michelada|vino|tequila|whisky|vodka|ron|coctel|cocktail|margarita)\b|\bcola\b(?! de)/.test(n)) return true;
  return false;
}

const _bnSerioTags = ["⭐ RECOMENDADO", "🛍️ ORDENA AHORA", "📍 DISPONIBLE HOY", "✅ LISTO PARA PEDIR"];
const _bnSerioTxt = {
  postre: ["Complementa tu pedido con un postre", "Ordena ahora, entrega a domicilio"],
  bebida: ["Agrégalo a tu pedido de hoy", "Ordena ahora, entrega a domicilio"],
  otro: ["Ordena ahora, entrega a domicilio", "Haz tu pedido en segundos", "Disponible ahora para entrega", "Pide hoy y recíbelo en tu puerta"]
};
let _bnSerioRot = 0;

function _bnSerioSub(tipo) {
  const g = tipo === "postre" ? "postre" : (tipo === "bebidaFria" || tipo === "bebidaCaliente") ? "bebida" : "otro";
  const opts = _bnSerioTxt[g];
  let s = opts[Math.floor(Math.random() * opts.length)];
  if (s === _bn.ultGancho && opts.length > 1) s = opts[(opts.indexOf(s) + 1) % opts.length];
  _bn.ultGancho = s;
  return s;
}

const _bnArmarSerio = _bnArmar;
_bnArmar = function () {
  const orig = todosLosProductosCache;
  let lista;
  try {
    const filtrado = orig.filter(p => !_bnExcluido(p));
    todosLosProductosCache = filtrado.length ? filtrado : orig;
    lista = _bnArmarSerio();
  } finally {
    todosLosProductosCache = orig;
  }
  lista.forEach(it => {
    if (it.tipo !== "plato" || !it.datos) return;
    if (String(it.tag).indexOf("💸") === 0) { it.sub = "Buen precio para tu pedido de hoy"; return; }
    if (!it.mom) it.tag = _bnSerioTags[(_bnSerioRot++) % _bnSerioTags.length];
    it.sub = _bnSerioSub(it.tkn || _bnTipo(it.datos.pNom, it.datos.pDesc));
  });
  return lista;
};

// ===== UNA SUCURSAL POR MARCA =====
function unaSucursalPorMarca(docs) {
  const grupos = new Map();
  docs.forEach(d => {
    const m = String((d.data() || {}).marca_id || "").trim().toLowerCase();
    if (!m) return;
    if (!grupos.has(m)) grupos.set(m, []);
    grupos.get(m).push(d);
  });
  if (!grupos.size) return docs;
  const elegida = {};
  grupos.forEach((lista, k) => {
    let mejor = null, mejorKm = Infinity, mejorAbierto = false;
    lista.forEach(d => {
      const x = d.data() || {};
      if (x.ciudad && String(x.ciudad).toLowerCase() !== String(miCiudad).toLowerCase()) return;
      const abierto = String(x.estado || "").toUpperCase() !== "CERRADO";
      const la = Number(x.latitud) || 0, lo = Number(x.longitud) || 0;
      const km = (!la || !lo) ? 1e300 : calcularDistanciaKm(miLat, miLon, la, lo);
      if (!mejor || (abierto && !mejorAbierto) || (abierto === mejorAbierto && km < mejorKm)) {
        mejor = d; mejorKm = km; mejorAbierto = abierto;
      }
    });
    if (mejor) elegida[k] = mejor.id;
  });
  return docs.filter(d => {
    const m = String((d.data() || {}).marca_id || "").trim().toLowerCase();
    if (!m) return true;
    const id = elegida[m];
    return !id || id === d.id;
  });
}

function _vSnapMarca(snap) {
  if (!snap || !snap.docs) return snap;
  const docs = unaSucursalPorMarca(snap.docs);
  return { docs: docs, size: docs.length, empty: docs.length === 0, metadata: snap.metadata, forEach: fn => docs.forEach(d => fn(d)) };
}

(function () {
  const colBase = db.collection.bind(db);
  db.collection = function (path) {
    const c = colBase.apply(null, arguments);
    if (path === "restaurantes") {
      const getBase = c.get.bind(c);
      c.get = function (o) { return getBase(o).then(_vSnapMarca); };
    }
    return c;
  };
})();

firmaRest = function (snap) {
  return snap.docs.map(d => {
    const x = d.data() || {};
    return [d.id, x.nombre, x.latitud, x.longitud, x.marca_id, String(x.logoUrl || "").length].join(":");
  }).sort().join("|");
};

let _vLocKey = "";
const _vLocalesBusquedaBase = _vLocalesBusqueda;
_vLocalesBusqueda = function () {
  const k = miLat + "," + miLon + "," + miCiudad;
  if (k !== _vLocKey) { _vLocKey = k; _vLocales = null; }
  return _vLocalesBusquedaBase();
};

// ===== CANCELAR SOLO SIN REPARTIDOR =====
let _cancelListener = null;

function _repAsignadoCancel(d) {
  const rN = String(d.repartidor_nombre || "").trim();
  return rN !== "" && !/^buscando/i.test(rN);
}

function _puedeCancelar(d) {
  const es = String(d.estado || d.status || d.estatus || "NUEVO").toUpperCase();
  if (ESTADOS_FINALES.includes(es)) return false;
  if (es === "EN_CAMINO" || es === "DESPACHADO") return false;
  return !_repAsignadoCancel(d);
}

const _abrirSegCancel = abrirPantallaSeguimientoEnVivo;
abrirPantallaSeguimientoEnVivo = function () {
  const b = document.getElementById("bCancelarPedido");
  if (b) b.classList.add("hidden");
  const r = _abrirSegCancel.apply(this, arguments);
  if (_cancelListener) { _cancelListener(); _cancelListener = null; }
  if (pedidoActivoId && restIdSeleccionadoTemp) {
    const idPed = pedidoActivoId;
    _cancelListener = db.collection("restaurantes").doc(restIdSeleccionadoTemp).collection("pedidos").doc(idPed).onSnapshot(doc => {
      if (!doc.exists || idPed !== pedidoActivoId) return;
      const b2 = document.getElementById("bCancelarPedido");
      if (b2) b2.classList.toggle("hidden", !_puedeCancelar(doc.data()));
    }, () => {});
  }
  return r;
};

const _cerrarSegCancel = cerrarPantallaSeguimiento;
cerrarPantallaSeguimiento = function () {
  if (_cancelListener) { _cancelListener(); _cancelListener = null; }
  return _cerrarSegCancel.apply(this, arguments);
};

cancelarPedidoActivo = async function () {
  if (!pedidoActivoId || !restIdSeleccionadoTemp) return;
  const ref = db.collection("restaurantes").doc(restIdSeleccionadoTemp).collection("pedidos").doc(pedidoActivoId);
  try {
    const s = await ref.get({ source: "server" });
    if (s.exists && !_puedeCancelar(s.data())) {
      toast("Ya no se puede cancelar: un repartidor tomó tu pedido.");
      return;
    }
  } catch (e) {
    toast("No se pudo verificar el pedido. Revisa tu conexión.");
    return;
  }
  if (!confirm("¿Deseas cancelar tu pedido?")) return;
  try {
    await ref.update({ estado: "CANCELADO" });
    toast("Pedido cancelado");
  } catch (e) {
    toast("No se pudo cancelar el pedido: " + e.message);
  }
};

// Cargas eliminadas: LLV-ESQUELETOS
const LLV = { activos: {} };
function llvShow() { return 0; }
function llvHide() {}
function llvPintar() {}
function llvRotar() {}

(function () {
  var s = document.createElement("style");
  s.textContent = "#llvOverlay{display:none!important}" +
    ".lv-grid{grid-column:1/-1;width:100%;display:grid;grid-template-columns:1fr 1fr;gap:14px}" +
    ".lv-card{border-radius:18px;padding:10px;background:rgba(130,140,170,.08)}" +
    ".lv-s{display:block;border-radius:10px;height:12px;margin:10px auto 0;background:linear-gradient(100deg,rgba(130,140,170,.18) 30%,rgba(130,140,170,.38) 50%,rgba(130,140,170,.18) 70%);background-size:200% 100%;animation:lvBrillo 1.2s linear infinite}" +
    ".lv-img{height:110px;margin:0;border-radius:14px}.w7{width:70%}.w4{width:45%}" +
    ".lv-lista{width:100%;grid-column:1/-1}" +
    "@keyframes lvBrillo{to{background-position:-200% 0}}";
  document.head.appendChild(s);
})();

function llvSkelInicio() {
  var c = '<div class="lv-card"><i class="lv-s lv-img"></i><i class="lv-s w7"></i><i class="lv-s w4"></i></div>';
  return '<div class="lv-grid" data-llv="1">' + c + c + c + c + '</div>';
}
function llvInline() {
  return '<div class="lv-lista" data-llv="1"><i class="lv-s w7"></i><i class="lv-s"></i><i class="lv-s w4"></i></div>';
}

function llvRevisar(n) {
  if (!n || n.nodeType !== 1 || (n.dataset && n.dataset.llv)) return;
  var sel = ".empty-box,.perfil-load,.sub-muted", lista = [];
  if (n.matches(sel)) lista.push(n);
  n.querySelectorAll(sel).forEach(function (x) { lista.push(x); });
  lista.forEach(function (x) {
    if (x.dataset.llv || x.querySelector("[data-llv]")) return;
    var t = (x.textContent || "").replace(/^[^A-Za-zÁ-ú]+/, "").trim();
    if (t.length > 60 || !/^(cargando|preparando)/i.test(t)) return;
    x.dataset.llv = "1";
    if (/antojos/i.test(t)) { x.className = "lv-grid"; x.removeAttribute("style"); x.innerHTML = llvSkelInicio(); }
    else x.innerHTML = llvInline();
  });
}
if (window.MutationObserver) {
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(llvRevisar); }); })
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
      alert({ titulo: _est.nombre || rNom || "Local", mensaje: "Este local está cerrado actualmente", imagen: formatearImagen(_est.logo || logoUrl) });
      return;
    }
    if (!_est) {
      // Estado desconocido: se abre normal y se verifica en segundo plano
      db.collection("restaurantes").doc(rId).get().then(function (d) {
        if (d.exists && String(d.data().estado || "").toUpperCase() === "CERRADO" && document.getElementById("listMenuPlatos") && String(restIdSeleccionadoTemp) === String(rId)) {
          const rd = d.data();
          alert({ titulo: rd.nombre || rNom || "Local", mensaje: "Este local está cerrado actualmente", imagen: formatearImagen(rd.logoUrl || logoUrl) });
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
          <span class="sub-muted">Envío L. ${envioPara(rLat, rLon)}</span>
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
            <div class="lv-pie"><div class="product-price">L. ${finalPrice.toFixed(2)}</div><button type="button" class="lv-agregar"><svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg><span>Agregar</span></button></div>
          </div>
          <div class="product-thumb-box">
            ${imgSrc ? '<img class="img-fill" decoding="async"/>' : '🍽️'}
            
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
             pImg: ((pt.imagenHD || pt.imagenUrl) ? formatearImagen(pt.imagenHD || pt.imagenUrl) : llvIcono(pt.nombre)), pOps: pt.opciones || ""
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
              <span class="sub-muted">Envío L. ${envioPara(rLat, rLon)}</span>
            </div>
          `;
          card.onclick = () => {
            if (cerrado) { alert({ titulo: r.nombre || "Local", mensaje: "Este local está cerrado actualmente", imagen: logoSrc }); return; }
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
        <div class="llv-alert-icon" id="llvAlertIcon"></div>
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
    if (window.llvRecibo) window.llvRecibo(msgEl);
    titleEl.textContent = title;

    // Si pasaron una imagen (como el logo del local cerrado), la mostramos en 3D
    if (imgUrl) {
      iconWrap.innerHTML = '<img src="' + imgUrl + '" class="llv-alert-img-logo" />';
    } else {
      iconWrap.innerHTML = '<div class="llv-alert-icon" id="llvAlertIcon"></div>';
      const iconDiv = document.getElementById("llvAlertIcon");
      if (msg.includes("cerrado") || msg.includes("🛑")) {
        iconDiv.innerHTML = "<span class='badge-closed'>CERRADO</span>";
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
      if ($("llvRec")) L.push({ id: "rec", cerrar: () => window.llvCerrarRec() });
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
          .then(function (b) { return createImageBitmap(b, { resizeWidth: 600, resizeQuality: "medium" }); })
          .then(function (bmp) {
            const c = document.createElement("canvas");
            c.width = bmp.width; c.height = bmp.height;
            const x = c.getContext("2d");
            x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
            x.drawImage(bmp, 0, 0);
            if (bmp.close) bmp.close();
            return new Promise(function (r2) { c.toBlob(function (bl) { r2(bl ? URL.createObjectURL(bl) : src); }, "image/jpeg", 0.88); });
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
/* ===== PUSH FCM WEB + INSTALAR PWA ===== */
const LLV_VAPID = "BAV0edsgJB5Ho1skokgH6mlBmODdTIggx0KflIlvZem97epTj0mX_0SneY-6IkkSNQwBNU_wDmqjniHf1wrIBl4";
let llvPushTok = null, llvMsgFg = false, llvInstEvt = null;
function llvEsIOS() {
  return (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) && /apple/i.test(navigator.vendor || "") && !/android/i.test(navigator.userAgent);
}
function llvStandalone() {
  return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
}
function llvOpcionesNotif(d) {
  return {
    body: d.body || "",
    icon: "logo.png",
    tag: (d.pedidoId || "pedido") + "-" + (d.tipo || "aviso"),
    renotify: true,
    requireInteraction: true,
    vibrate: [600, 200, 600, 200, 600],
    data: { tipo: d.tipo || "", pedidoId: d.pedidoId || "", restId: d.restId || "" }
  };
}
function llvPushPedir() {
  if (!("Notification" in window)) return;
  if (Notification.permission === "default") {
    try { Notification.requestPermission().then(function () { llvPushRegistrar(); }).catch(function () {}); } catch (e) {}
  } else {
    llvPushRegistrar();
  }
}
async function llvPushRegistrar() {
  try {
    if (!miTelefono || !("Notification" in window) || !("serviceWorker" in navigator)) return;
    if (!firebase.messaging) return;
    const ok = await Promise.resolve(firebase.messaging.isSupported());
    if (!ok) return;
    if (Notification.permission !== "granted") return;
    const reg = await navigator.serviceWorker.register("firebase-messaging-sw.js");
    await navigator.serviceWorker.ready;
    const msg = firebase.messaging();
    const token = await msg.getToken({ vapidKey: LLV_VAPID, serviceWorkerRegistration: reg });
    if (!token) return;
    llvPushTok = { tel: miTelefono, token: token };
    if (!llvMsgFg) {
      llvMsgFg = true;
      msg.onMessage(function (p) {
        const d = (p && p.data) || {};
        reg.showNotification(d.title || "LLEVARI", llvOpcionesNotif(d));
      });
    }
    const clave = miTelefono + "|" + token;
    if (localStorage.getItem("llv_push_ok") === clave) return;
    await db.collection("clientes").doc(miTelefono).collection("tokens").doc(token).set({
      plataforma: "web",
      fecha: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    localStorage.setItem("llv_push_ok", clave);
  } catch (e) { console.warn("push:", e); }
}
function llvBannerQuitar() {
  const b = document.getElementById("llvInstBanner");
  if (b) b.remove();
}
const LLV_BCSS = "position:fixed;left:10px;right:10px;bottom:84px;z-index:99999;"
  + "background:#0033ff;color:#fff;border-radius:14px;padding:12px 14px;"
  + "display:flex;align-items:center;gap:10px;"
  + "box-shadow:0 6px 20px rgba(0,0,0,.35);font:600 14px/1.3 system-ui,sans-serif";
const LLV_TXT_IOS = "Instala Llevari para recibir avisos de tu pedido "
  + "aunque tengas el celular bloqueado.";
const LLV_TXT_AND = "Instala Llevari para recibir avisos de tu pedido "
  + "aunque tengas el celular bloqueado.";
function llvBanner() {
  try {
    if (llvStandalone() || !miTelefono) return;
    const cerr = Number(localStorage.getItem("llv_inst_cerrado") || 0);
    if (Date.now() - cerr < 3 * 86400000) return;
    if (document.getElementById("llvInstBanner")) return;
    const ios = llvEsIOS();
    if (!ios && !llvInstEvt && "onbeforeinstallprompt" in window) return;
    const b = document.createElement("div");
    b.id = "llvInstBanner";
    b.style.cssText = LLV_BCSS;
    const t = document.createElement("div");
    t.style.flex = "1";
    t.textContent = ios ? LLV_TXT_IOS : LLV_TXT_AND;
    b.appendChild(t);
    b.appendChild(llvBtnInstalar());
    b.appendChild(llvBtnCerrar());
    document.body.appendChild(b);
  } catch (e) {}
}
function llvBtnInstalar() {
  const bi = document.createElement("button");
  bi.textContent = "Instalar Llevari";
  bi.style.cssText = "background:#fff;color:#0033ff;border:0;"
    + "border-radius:10px;padding:8px 12px;font:700 13px system-ui,sans-serif";
  bi.onclick = async function () {
    if (llvEsIOS()) { llvGuiaIOS(); return; }
    llvGuiaAndroid(); return;
    try { llvInstEvt.prompt(); await llvInstEvt.userChoice; } catch (e) {}
    llvInstEvt = null; llvBannerQuitar();
  };
  return bi;
}
function llvBtnCerrar() {
  const x = document.createElement("button");
  x.textContent = "✕";
  x.style.cssText = "background:transparent;color:#fff;border:0;"
    + "font-size:18px;padding:4px 6px";
  x.onclick = function () {
    localStorage.setItem("llv_inst_cerrado", String(Date.now()));
    llvBannerQuitar();
  };
  return x;
}
window.addEventListener("beforeinstallprompt", function (e) {
  e.preventDefault();
  llvInstEvt = e;
  setTimeout(llvBanner, 1500);
});
window.addEventListener("appinstalled", function () {
  llvInstEvt = null;
  llvBannerQuitar();
});
auth.onAuthStateChanged(function (u) {
  if (u) {
    setTimeout(function () { llvPushRegistrar(); llvBanner(); }, 3500);
    return;
  }
  if (!llvPushTok) return;
  const t = llvPushTok;
  llvPushTok = null;
  try {
    db.collection("clientes").doc(t.tel).collection("tokens")
      .doc(t.token).delete().catch(function () {});
  } catch (e) {}
});
function llvGuiaIOS() {
  if (document.getElementById("llvGuia")) return;
  const g = document.createElement("div");
  g.id = "llvGuia";
  g.style.cssText = "position:fixed;inset:0;z-index:100000;"
    + "background:rgba(0,0,0,.78);display:flex;align-items:center;"
    + "justify-content:center;padding:18px";
  const c = document.createElement("div");
  c.style.cssText = "background:#fff;color:#111;border-radius:20px;"
    + "padding:22px 18px;max-width:340px;width:100%;text-align:left;"
    + "font:600 16px/1.45 system-ui,sans-serif";
  c.innerHTML = "<div style='font-size:20px;font-weight:800;"
    + "text-align:center;margin-bottom:14px'>Instala Llevari en 3 pasos</div>"
    + "<div style='margin-bottom:12px'>1️⃣ Toca el botón <b>Compartir</b> "
    + "⬆️ de Safari (abajo). Si no lo ves, toca <b>⋯</b> o <b>≡</b> y ahí sale.</div>"
    + "<div style='margin-bottom:12px'>2️⃣ Baja y toca <b>Añadir a pantalla "
    + "de inicio</b> ➕ y luego <b>Añadir</b>.</div>"
    + "<div style='margin-bottom:16px'>3️⃣ Abre Llevari desde el ícono nuevo "
    + "y toca <b>Permitir</b> en las notificaciones.</div>";
  const ok = document.createElement("button");
  ok.textContent = "Entendido";
  ok.style.cssText = "width:100%;background:#0033ff;color:#fff;border:0;"
    + "border-radius:12px;padding:12px;font:700 16px system-ui,sans-serif";
  ok.onclick = function () { g.remove(); };
  c.appendChild(ok);
  g.appendChild(c);
  document.body.appendChild(g);
}

function llvGuiaAndroid() {
  if (document.getElementById("llvGuia")) return;
  const ua = navigator.userAgent || "";
  const sam = /SamsungBrowser/i.test(ua);
  const paso1 = sam
    ? "Toca el menú <b>≡</b> (abajo a la derecha) y luego <b>Añadir página a</b>."
    : "Toca el menú <b>⋮</b> (arriba a la derecha del navegador).";
  const paso2 = sam
    ? "Elige <b>Pantalla de inicio</b> y toca <b>Añadir</b>."
    : "Toca <b>Instalar app</b> (o <b>Añadir a la pantalla de inicio</b>) y luego <b>Instalar</b>.";
  const g = document.createElement("div");
  g.id = "llvGuia";
  g.style.cssText = "position:fixed;inset:0;z-index:100000;"
    + "background:rgba(0,0,0,.78);display:flex;align-items:center;"
    + "justify-content:center;padding:18px";
  const c = document.createElement("div");
  c.style.cssText = "background:#fff;color:#111;border-radius:20px;"
    + "padding:22px 18px;max-width:340px;width:100%;text-align:left;"
    + "font:600 16px/1.45 system-ui,sans-serif";
  c.innerHTML = "<div style='font-size:20px;font-weight:800;"
    + "text-align:center;margin-bottom:14px'>Instala Llevari en 3 pasos</div>"
    + "<div style='margin-bottom:12px'>1️⃣ " + paso1 + "</div>"
    + "<div style='margin-bottom:12px'>2️⃣ " + paso2 + "</div>"
    + "<div style='margin-bottom:16px'>3️⃣ Abre Llevari desde el ícono nuevo "
    + "y toca <b>Permitir</b> en las notificaciones.</div>";
  let hayInstalar = false;
  if (llvInstEvt) {
    hayInstalar = true;
    const ins = document.createElement("button");
    ins.textContent = "Instalar ahora";
    ins.style.cssText = "width:100%;background:#0033ff;color:#fff;border:0;"
      + "border-radius:12px;padding:12px;margin-bottom:8px;font:700 16px system-ui,sans-serif";
    ins.onclick = async function () {
      g.remove();
      try { llvInstEvt.prompt(); await llvInstEvt.userChoice; } catch (e) {}
      llvInstEvt = null; llvBannerQuitar();
    };
    c.appendChild(ins);
  }
  const ok = document.createElement("button");
  ok.textContent = "Entendido";
  ok.style.cssText = hayInstalar
    ? "width:100%;background:#eef2ff;color:#0033ff;border:0;border-radius:12px;padding:12px;font:700 16px system-ui,sans-serif"
    : "width:100%;background:#0033ff;color:#fff;border:0;border-radius:12px;padding:12px;font:700 16px system-ui,sans-serif";
  ok.onclick = function () { g.remove(); };
  c.appendChild(ok);
  g.appendChild(c);
  document.body.appendChild(g);
}

// Pantalla de arranque: no mostrar el login hasta saber si ya hay sesión
(function () {
  var h = document.documentElement, listo = false;
  function quitar() {
    if (listo) return;
    listo = true;
    setTimeout(function () { h.classList.remove("llv-boot"); }, 120);
  }
  try { auth.onAuthStateChanged(quitar); } catch (e) { quitar(); }
  setTimeout(function () { h.classList.remove("llv-boot"); }, 6000);
})();


// ===== LLV-SUMA: sugerencias seleccionables con precios consistentes =====
(function () {
  let combos = [], filas = [];
  const $ = id => document.getElementById(id);

  function extraDe(c) {
    let e = 0;
    c.grupos.forEach((g, gi) => { const o = g.ops[c.sel[gi]]; if (o) e += o.precio || 0; });
    return e;
  }
  function unit(c) { return Number(c.s.pPrec) + extraDe(c); }
  function textoOps(c) {
    const p = [];
    c.grupos.forEach((g, gi) => {
      const o = g.ops[c.sel[gi]];
      if (o && String(o.nombre).toLowerCase() !== "no gracias") p.push(g.nombre + ": " + o.nombre);
    });
    return p.join(" / ");
  }

  // Total de productos (con el aumento de las reglas) para una suma cruda dada
  function beb() { return Object.values(window.llvSelGet()).reduce((a, v) => a + Number(v), 0); }
  function extrasMain() { return (currentDishExtra - beb()) * currentDishQty + beb(); }
  function T(raw, ext) {
    const d = currentDishData;
    const sub = Math.round(raw);
    const t = calcularTarifa(kmHaciaSync(d.rLat, d.rLon), sub, ext || 0);
    return { sub: sub, t: t, totProd: sub + t.aumento };
  }

  function totales() {
    const mainSub = currentDishBasePrice * currentDishQty + extrasMain();
    let raw = mainSub, ext = extrasMain();
    combos.forEach(c => { raw += unit(c) * c.qty; ext += unit(c) * c.qty; });
    const f = T(raw, ext);
    return { mainSub: mainSub, raw: raw, ext: ext, sub: f.sub, t: f.t, totProd: f.totProd, total: f.totProd + f.t.envio };
  }

  // Cada producto sale con su precio CON aumento (como si fuera solo).
  // El plato principal NUNCA cambia de precio por lo que se agregue.
  // Cada sugerencia seleccionada cuesta lo que realmente sube el total al
  // sumarla (el aumento fijo ya lo paga el principal), y el precio "solo"
  // queda tachado. Nada sube al agregar: solo baja o se queda igual.
  const r2 = x => Math.round(x * 100) / 100;

  function repartir() {
    const mainSub = currentDishBasePrice * currentDishQty + extrasMain();
    const mainE = extrasMain();
    const mainT = T(mainSub, mainE).totProd;
    const items = [{ raw: mainSub, c: null, solo: mainT, mostrado: mainT }];
    let acc = mainSub, accE = mainE, prev = mainT;
    combos.forEach(c => {
      const raw = unit(c) * c.qty, e = raw;
      acc += raw; accE += e;
      const t = T(acc, accE).totProd;
      items.push({ raw: raw, c: c, solo: T(raw, e).totProd, mostrado: r2(t - prev) });
      prev = t;
    });
    return { items: items, tot: prev, acc: acc, accE: accE };
  }

  function htmlPrecio(solo, mostrado) {
    const m = "L. " + mostrado.toFixed(2);
    if (mostrado >= solo - 0.005) return m;
    return "<s style='opacity:.55;font-weight:500;font-size:.75em;margin-right:6px'>L. " + solo.toFixed(2) + "</s>" + m;
  }

  function pintarPrecios() {
    const rp = repartir();
    filas.forEach(f => {
      const it = rp.items.find(x => x.c && x.c.s.pNom === f.s.pNom);
      if (it) f.pv.textContent = "L. " + Number(f.s.pPrec).toFixed(2);
      else f.pv.textContent = "L. " + Number(f.s.pPrec).toFixed(2);
    });
    return rp;
  }

  // Resumen claro de lo que el cliente va a pagar (lista + envío + total)
  function pintarResumen(r, rp) {
    const d = currentDishData;
    const bar = document.querySelector("#modalPlatoPro .modal-bottom-bar");
    const ar = bar && bar.querySelector(".actions-row");
    if (!bar || !ar) return;
    let box = $("dishResumen");
    if (!box) {
      box = document.createElement("div");
      box.id = "dishResumen";
      box.className = "dish-resumen";
      bar.insertBefore(box, ar);
      const tg = document.createElement("button");
      tg.id = "dishResumenBtn";
      tg.type = "button";
      tg.className = "dish-res-btn";
      tg.onclick = () => { box.classList.toggle("abierto"); recalcularModalPlato(); };
      bar.insertBefore(tg, box);
    }
    const money = x => "L. " + Number(x).toFixed(2);
    const fila = (q, nombre, detalle, precio) =>
      '<div class="res-fila"><span class="res-q">' + q + 'x</span><div class="res-info"><b>' + esc(nombre) + '</b>' +
      (detalle ? '<small>' + esc(detalle).replace(/ \/ /g, '<br>') + '</small>' : '') +
      '</div><span class="res-precio">' + money(precio) + '</span></div>';
    let h = '<div class="res-title">🧾 Esto es lo que vas a pedir</div><div class="res-lista">';
    h += fila(currentDishQty, d.plato, opcionesElegidasTexto(), rp.items[0].mostrado - beb());
    combos.forEach((c, i) => { h += fila(c.qty, c.s.pNom, textoOps(c), rp.items[i + 1].mostrado); });
    h += '</div><div class="res-sep"></div>';
    h += '<div class="res-tot"><span>Productos</span><span>' + money(r.totProd) + '</span></div>';
    h += '<div class="res-tot"><span>🛵 Envío</span><span>' + money(r.t.envio) + '</span></div>';
    h += '<div class="res-tot final"><span>Total a pagar</span><span>' + money(r.total) + '</span></div>';
    h += '<div class="res-nota">Lo que escojas + L. ' + r.t.envio + ' del envío. No hay otros cargos.</div>';
    box.innerHTML = h;
    const tb = $("dishResumenBtn");
    if (tb) {
      const ab = box.classList.contains("abierto");
      tb.classList.toggle("abierto", ab);
      tb.innerHTML = '<span>🧾 ' + (ab ? 'Ocultar resumen' : 'Ver resumen del pedido') + '</span><b>L. ' + r.total + '</b><i>' + (ab ? '▾' : '▴') + '</i>';
    }

    let nb = $("modalDishNota");
    if (!nb) {
      const fila0 = $("modalDishSubtotal") && $("modalDishSubtotal").parentNode;
      if (fila0 && fila0.parentNode) {
        nb = document.createElement("div");
        nb.id = "modalDishNota";
        nb.className = "dish-nota-envio";
        fila0.parentNode.insertBefore(nb, fila0.nextSibling);
      }
    }
    if (nb) nb.textContent = "+ L. " + r.t.envio + " de envío = L. " + r.total + " en total";
  }

  recalcularModalPlato = function () {
    if (!currentDishData || !currentDishData.rId) return;
    const r = totales();
    const rp = pintarPrecios();
    const m = rp.items[0], q = currentDishQty;
    (function(){var d=$("modalDishPrice"),x=q>1?extrasMain():0,p=(m.mostrado-x)/q,u=q>1?T(currentDishBasePrice,0).totProd:0,a=u>p?Math.floor((1-p/u)*100+1e-9):0,n=d.dataset.x!=String(x),k=d.dataset.a!=String(a);d.dataset.x=x;d.dataset.a=a;d.innerHTML=htmlPrecio((m.solo-x)/q,p)+(q>1?"<span class=llv-cu>c/u</span>":"")+(a>0?"<span class=llv-ahorro data-n="+(k?1:0)+">Ahorras "+a+"% por llevar "+q+"</span>":"")+(x?"<span class=llv-extra data-n="+(n?1:0)+">+ L. "+x+" en extras</span>":"");})();
    $("modalDishSubtotal").textContent = "L. " + r.totProd;
    $("btnDishAddToCart").textContent = "Agregar L. " + r.totProd;
    try { pintarResumen(r, rp); } catch (e) {}
  };

  function pedirAhora() {
    const d = currentDishData, r = totales();
    window.llvSinBeb = 1; const ops = opcionesElegidasTexto(); window.llvSinBeb = 0;
    const lineas = [currentDishQty + "x " + d.plato + (ops ? " (" + ops + ")" : "")];
    const descs = [String(d.desc || "").replace(/\n/g, " ")];
    combos.forEach(c => {
      const o = textoOps(c);
      lineas.push(c.qty + "x " + c.s.pNom + (o ? " (" + o + ")" : ""));
      descs.push(String(c.s.pDesc || "").replace(/\n/g, " "));
    });
    Object.keys(window.llvSelGet()).forEach(k => { lineas.push(((window.llvQ || {})[k] || 1) + "x " + k); descs.push(""); });
    carritoRestPendiente = null;
    restIdSeleccionadoTemp = d.rId;
    rNombreTemp = d.rNom;
    imgPlatoTemp = d.imgD;
    platoTemp = lineas.join("\n");
    descPlatoTemp = descs.join("\n");
    precioPlatoTemp = r.sub;
    extrasPlatoTemp = r.ext;
    restauranteLatTemp = (d.rLat && d.rLon) ? d.rLat : (miLat + 0.003);
    restauranteLonTemp = (d.rLat && d.rLon) ? d.rLon : (miLon + 0.003);
    $("modalPlatoPro").classList.add("hidden");
    abrirPantallaTipoServicio(); window.llvDesdePlato = 1;
    const nom = $("svItemNombre");
    if (nom) nom.style.whiteSpace = "pre-line";
  }

  function agregarTodo() {
    const d = currentDishData;
    try {
      descCarritoTemp = String(d.desc || "");
      extraCarritoTemp = extrasMain() - beb(); window.llvSinBeb = 1;
      agregarAlCarrito(d.rId, d.rNom, currentDishQty + "x " + d.plato, currentDishBasePrice * currentDishQty + extrasMain() - beb(), opcionesElegidasTexto(), d.imgD, d.rLat, d.rLon);
      combos.forEach(c => {
        descCarritoTemp = String(c.s.pDesc || "");
        extraCarritoTemp = extraDe(c) * c.qty;
        agregarAlCarrito(d.rId, d.rNom, c.qty + "x " + c.s.pNom, unit(c) * c.qty, textoOps(c), c.s.pImg, d.rLat, d.rLon);
      });
      Object.entries(window.llvSelGet()).forEach(([k, v]) => { descCarritoTemp = ""; extraCarritoTemp = Number(v); agregarAlCarrito(d.rId, d.rNom, ((window.llvQ || {})[k] || 1) + "x " + k, Number(v), "", d.imgD, d.rLat, d.rLon); });
    } finally { extraCarritoTemp = 0; window.llvSinBeb = 0; }
    $("modalPlatoPro").classList.add("hidden");
  }

  const _mostrarBase = mostrarPlatoPro;
  mostrarPlatoPro = function () {
    combos = [];
    filas = [];
    const rz = $("dishResumen");
    if (rz) rz.classList.remove("abierto");
    const r = _mostrarBase.apply(this, arguments);
    $("btnDishOrderNow").onclick = pedirAhora;
    $("btnDishAddToCart").onclick = agregarTodo;
    return r;
  };

  function rotarSug(l) {
    const t = l.slice(0, 6), r = l.slice(6);
    for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = t[i]; t[i] = t[j]; t[j] = x; }
    return t.concat(r);
  }
  function ordenarSug(items, d) {
    const N = x => String(x == null ? "" : x).normalize("NFD").toLowerCase().replace(/[^a-z0-9 ]/g, "");
    const cat = t => /hamburg|burger|stacker|whopper/.test(t) ? "hamb" : /pizza/.test(t) ? "pizza" : /pollo|alitas|tender|nugget/.test(t) ? "pollo" : /taco|burrito|baleada|pupusa|nacho/.test(t) ? "taco" : /helado|postre|pastel|malteada|frappe|crepa/.test(t) ? "dulce" : /cafe|desayuno|huevo|panqueque/.test(t) ? "cafe" : "gen";
    const AF = {
      hamb: /papa|aros|cebolla|nugget|alita|fries|onion|malteada|helado|refresco|bebida|soda/,
      pizza: /alita|palito|pan de ajo|twist|cheese|stick|postre|brownie|helado|canela|cinnamon/,
      pollo: /papa|aros|cebolla|ensalada|pure|arroz|tajada|pan|slaw|frijol/,
      taco: /nacho|quesadilla|guacamole|churro|queso|arroz|frijol/,
      dulce: /cafe|helado|malteada|frappe|galleta|brownie/,
      cafe: /pan|pastel|croissant|galleta|jugo|fruta|tostada/,
      gen: /papa|aros|ensalada|postre|helado|alita|nacho/
    };
    const dc = cat(N(d.plato));
    const re = AF[dc] || AF.gen;
    return rotarSug(items.map((p, i) => {
      const nm = N(p.pNom), ds = N(p.pDesc);
      let sc = (re.test(nm) ? 3 : 0) + (re.test(ds) ? 1 : 0) + (p.pImg ? 0.5 : 0) - (Number(p.pPrec) || 0) / 1000;
      if (dc !== "gen" && cat(nm) === dc) sc -= 4;
      return { p: p, i: i, s: sc };
    }).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.p));
  }
  cargarSugerenciasPlato = async function (token) {
    const d = currentDishData;
    let items = todosLosProductosCache.filter(p => p.rId === d.rId).map(p => ({ pNom: p.pNom, pDesc: p.pDesc || "", pPrec: Number(p.pPrec) || 0, pImg: p.pImg || "", pOps: p.pOps || "" }));
    if (!items.length) {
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
    const lista = ordenarSug(items, d).filter(p => {
      if (!p.pNom || p.pComp || p.pNom === d.plato || p.pPrec <= 0 || vistos[p.pNom]) return false;
      vistos[p.pNom] = true;
      return true;
    }).slice(0, 4);
    if (!lista.length) return;
    const cont = $("modalDishOptions");
    if (!cont || $("dishSugs")) return;
    filas = [];
    const wrap = document.createElement("div");
    wrap.id = "dishSugs";
    const tt = document.createElement("div");
    tt.className = "sug-title";
    tt.textContent = "Otras personas lo combinaron con";
    wrap.appendChild(tt);
    const st = document.createElement("div");
    st.className = "sug-sub";
    st.textContent = "Toca para agregarlo a tu pedido";
    wrap.appendChild(st);

    lista.forEach(s => {
      const item = document.createElement("div");
      item.className = "sug-item";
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
      info.appendChild(nb); info.appendChild(pv);
      filas.push({ s: s, pv: pv });
      const bt = document.createElement("button");
      bt.className = "sug-plus";
      bt.textContent = "+";
      row.appendChild(th); row.appendChild(info); row.appendChild(bt);
      const opts = document.createElement("div");
      opts.className = "sug-opts";
      item.appendChild(row); item.appendChild(opts);

      const buscar = () => combos.find(c => c.s.pNom === s.pNom);

      function pintar() {
        const c = buscar();
        bt.textContent = c ? "✓" : "+"; bt.style.display = c ? "none" : ""; const vm = row.querySelector(".sug-mini"); if (vm) vm.remove();
        bt.classList.toggle("on", !!c);
        opts.innerHTML = "";
        if (!c) return;
        const q = document.createElement("div");
        q.className = "sug-qty";
        const mi = document.createElement("button"); mi.textContent = "－";
        const nq = document.createElement("span"); nq.textContent = c.qty;
        const ma = document.createElement("button"); ma.textContent = "＋";
        mi.onclick = e => { e.stopPropagation(); if (c.qty > 1) { c.qty--; nq.textContent = c.qty; recalcularModalPlato(); } };
        ma.onclick = e => { e.stopPropagation(); c.qty++; nq.textContent = c.qty; recalcularModalPlato(); };
        q.appendChild(mi); q.appendChild(nq); q.appendChild(ma);
        opts.appendChild(q);
        const mini = document.createElement("div"); mini.className = "sug-mini";
        const m1 = document.createElement("button"); m1.type = "button"; m1.textContent = "−";
        const mn = document.createElement("span"); mn.textContent = c.qty;
        const m2 = document.createElement("button"); m2.type = "button"; m2.textContent = "+";
        m1.onclick = e => { e.stopPropagation(); if (c.qty > 1) { c.qty--; mn.textContent = c.qty; nq.textContent = c.qty; } else { combos.splice(combos.indexOf(c), 1); pintar(); } recalcularModalPlato(); };
        m2.onclick = e => { e.stopPropagation(); c.qty++; mn.textContent = c.qty; nq.textContent = c.qty; recalcularModalPlato(); };
        mini.onclick = e => e.stopPropagation();
        mini.appendChild(m1); mini.appendChild(mn); mini.appendChild(m2); row.appendChild(mini);
        c.grupos.forEach((g, gi) => {
          const gc = document.createElement("div");
          gc.className = "sug-og";
          const h = document.createElement("h5");
          h.textContent = g.nombre;
          gc.appendChild(h);
          g.ops.forEach((o, oi) => {
            const r = document.createElement("div");
            r.className = "sug-or" + (c.sel[gi] === oi ? " sel" : "");
            const rd = document.createElement("span"); rd.className = "r";
            const n = document.createElement("span"); n.className = "n"; n.textContent = o.nombre;
            r.appendChild(rd); r.appendChild(n);
            if (o.precio > 0) {
              const p = document.createElement("span"); p.className = "p"; p.textContent = "+ L. " + o.precio.toFixed(2);
              r.appendChild(p);
            }
            r.onclick = e => {
              e.stopPropagation();
              c.sel[gi] = oi;
              gc.querySelectorAll(".sug-or").forEach(x => x.classList.remove("sel"));
              r.classList.add("sel");
              recalcularModalPlato();
            };
            gc.appendChild(r);
          });
          opts.appendChild(gc);
        });
      }

      row.onclick = () => {
        const c = buscar();
        if (c) combos.splice(combos.indexOf(c), 1);
        else {
          const grupos = parsearOpciones(s.pOps);
          combos.push({ s: s, qty: 1, grupos: grupos, sel: grupos.map(() => 0) });
        }
        pintar();
        recalcularModalPlato();
      };
      wrap.appendChild(item);
    });
    cont.appendChild(wrap);
    pintarPrecios();
  };
})();

/* LLV-ROTACION: al girar el celular, regresa la pantalla a su posición */
(function () {
  function reset() {
    try {
      window.scrollTo(0, 0);
      [document.documentElement, document.body, document.getElementById("appRoot"), document.getElementById("layoutAppMain")].forEach(function (el) {
        if (el) { el.scrollTop = 0; el.scrollLeft = 0; }
      });
    } catch (e) {}
  }
  function tras() { reset(); [60, 200, 450, 900].forEach(function (ms) { setTimeout(reset, ms); }); }
  window.addEventListener("orientationchange", tras);
  window.addEventListener("resize", tras);
  window.addEventListener("pageshow", tras);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", tras);
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", tras);
})();

/* LLV-PRESENCIA: cliente en línea (igual que la app) */
(function () {
  let ultimo = 0, tel = "", ref = null;
  function visible() { return document.visibilityState !== "hidden"; }
  async function resolverRef() {
    if (ref && tel === miTelefono) return ref;
    tel = miTelefono; ref = null;
    const col = db.collection("clientes");
    try {
      const d = await col.doc(miTelefono).get();
      if (d.exists) { ref = d.ref; return ref; }
      const u = auth.currentUser;
      if (u && u.email) {
        const s = await col.where("correo", "==", u.email).limit(1).get();
        if (!s.empty) { ref = s.docs[0].ref; return ref; }
      }
      const s2 = await col.where("telefono", "==", miTelefono).limit(1).get();
      if (!s2.empty) { ref = s2.docs[0].ref; return ref; }
    } catch (e) { console.log("presencia:", e); }
    return null;
  }
  async function escribir(on) {
    try {
      if (!miTelefono || !auth.currentUser) return;
      const ahora = Date.now();
      if (on) { if (ahora - ultimo < 20000) return; ultimo = ahora; } else ultimo = 0;
      const r = await resolverRef();
      if (!r) return;
      await r.update({
        en_linea: on,
        ultima_actividad: firebase.firestore.FieldValue.serverTimestamp()
      }).catch(function (e) { console.log("presencia:", e); });
    } catch (e) {}
  }
  function tick() {
    if (!visible() || !miTelefono || !auth.currentUser) return;
    if (tel !== miTelefono) { tel = miTelefono; ref = null; ultimo = 0; }
    if (Date.now() - ultimo >= 45000) escribir(true);
  }
  setInterval(tick, 5000);
  document.addEventListener("visibilitychange", function () { if (visible()) tick(); else escribir(false); });
  window.addEventListener("pagehide", function () { escribir(false); });
  window.addEventListener("online", function () { ultimo = 0; tick(); });
  try {
    const so = auth.signOut.bind(auth);
    auth.signOut = function () {
      const p = escribir(false); tel = "";
      return Promise.race([p, new Promise(function (r) { setTimeout(r, 1500); })]).then(function () { return so(); });
    };
  } catch (e) {}
})();
/* LLV-BANNER-APP: banner de la app (campañas, arco, animado) */
(function () {
  const BASE_MS = 5200;
  const nrm = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];
  const num = v => { const n = Number(v); return isFinite(n) ? n : 0; };
  const hora = () => new Date().getHours();
  const hash = s => { let h = 0; s = String(s); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
  const reducir = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const S = { vistas: null, kinds: [], rids: [], paso: 0, hist: [], idx: -1, pos: 0, camp: [], platos: [], campT: 0, campN: -1, item: null, timer: null, gen: 0, ini: 0, resta: BASE_MS, pausa: false };

  function lsGet(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function cargarVistas() {
    if (S.vistas) return;
    S.vistas = {};
    let nuevo = false;
    const hoy = new Date().toISOString().slice(0, 10);
    try { nuevo = localStorage.getItem("cb_dia") !== hoy; } catch (e) {}
    const raw = lsGet("cb_v", {});
    Object.keys(raw).forEach(k => { let n = raw[k] | 0; if (nuevo) n = Math.floor(n / 2); if (n > 0) S.vistas[k] = n; });
    if (nuevo) { try { localStorage.setItem("cb_dia", hoy); } catch (e) {} }
  }
  function guardarVistas() {
    let ks = Object.keys(S.vistas);
    if (ks.length > 500) { let n = ks.length; for (const k of ks) { if (n <= 350) break; if (S.vistas[k] <= 1) { delete S.vistas[k]; n--; } } }
    lsSet("cb_v", S.vistas);
  }

  function nombrePila() {
    const n = (typeof miNombre === "string" ? miNombre : "").trim();
    if (!n) return "";
    const p = n.split(/\s+/)[0];
    return p.charAt(0).toUpperCase() + p.slice(1);
  }
  function saludoMomento() { const h = hora(); return h >= 5 && h < 12 ? "☀️ BUEN DÍA" : h >= 12 && h < 19 ? "🌤️ BUENA TARDE" : "🌙 BUENA NOCHE"; }
  function saludoTitulo() { const n = nombrePila(); return n ? "¿Qué se te antoja, " + n + "?" : "¿Qué se te antoja hoy?"; }
  function periodo() { const h = hora(); return h >= 5 && h < 10 ? 0 : h >= 10 && h < 15 ? 1 : h >= 15 && h < 19 ? 2 : 3; }
  function tagHora(h) {
    if (h >= 5 && h < 10) return "☀️ PARA EMPEZAR EL DÍA";
    if (h >= 10 && h < 15) return "🍽️ HORA DE ALMORZAR";
    if (h >= 15 && h < 19) return "🧁 ANTOJO DE LA TARDE";
    return "🌙 CENA DE HOY";
  }
  function momento(nom, desc) {
    const h = hora(), t = nrm((nom || "") + " " + (desc || ""));
    if (h >= 5 && h < 10 && /(desayuno|baleada|huevo|pan|cafe|jugo|panqueque|tostada|omelet|sandwich|licuado)/.test(t)) return true;
    if (h >= 10 && h < 15 && /(almuerzo|pollo|carne|arroz|pescado|res|cerdo|pasta|sopa|ensalada|hamburguesa|combo|plato)/.test(t)) return true;
    if (h >= 15 && h < 19 && /(postre|helado|pastel|cafe|frappe|snack|nacho|papas|malteada|batido|crepa|dulce)/.test(t)) return true;
    if ((h >= 19 || h < 5) && /(pizza|hamburguesa|taco|alitas|pollo|burrito|hot dog|perro|wings|pupusa|cena|combo)/.test(t)) return true;
    return false;
  }

  const HOOKS = {
    hamb: ["Jugosa y calientita", "Para agarrarla con las dos manos", "Una hamburguesa que sí llena", "Doble sabor en cada mordida", "Queso, carne y mucho sabor", "Esa hamburguesa te está esperando", "De las que se disfrutan despacio", "Con todo lo que te gusta", "Bien cargada de sabor", "Antojo de hamburguesa resuelto"],
    pizza: ["Queso derretido en cada rebanada", "Pizza calientita y recién hecha", "Para compartir o para ti solo", "Masa suave y mucho sabor", "Una pizza que se acaba rápido", "Con ese queso que estira", "Pizza para el antojo de hoy", "Cada rebanada vale la pena", "Calientita y llena de sabor", "El plan perfecto es una pizza"],
    pollo: ["Crujiente por fuera, jugoso por dentro", "Pollo bien dorado y recién hecho", "Para chuparse los dedos", "Ese crujido que tanto te gusta", "Pollo con sabor de verdad", "Dorado, calientito y rico", "Sazonado como debe ser", "Para repetir sin culpa", "Pollo que se acaba en un ratito", "Un clásico que nunca falla"],
    taco: ["Sabor de verdad, bien calientito", "Antojito rico para cualquier hora", "Hecho al momento, lleno de sabor", "Sabe a lo de siempre, pero mejor", "Para ese antojo que no se quita", "Bien servido y con buen sazón", "Un bocado y ya quieres otro", "Tradición en cada mordida", "Calientito y con todo", "El antojito perfecto"],
    dulce: ["El final dulce que mereces", "Un gustito dulce, sin salir de casa", "Para endulzar el día", "Dulce, fresco y bien rico", "Ese postre que te levanta el ánimo", "Date un gusto que sí vale la pena", "Un antojo dulce a un toque", "Cuando se antoja algo dulce", "Para cerrar con broche de oro", "Dulce tentación, a tu puerta"],
    cafe: ["Para arrancar con buena energía", "Un desayuno que sí te anima", "Recién hecho para empezar bien", "Buen sabor desde temprano", "Para despertar con ganas", "Sencillo, rico y bien servido", "Empieza el día con gusto", "Calientito y recién preparado", "Un buen comienzo de día", "El desayuno que se antoja"],
    gen: ["Se ve buenísimo, ¿verdad?", "Este antojo no se va a quitar solo", "Hecho para que lo disfrutes", "Rico, bien servido y calientito", "Una opción que no falla", "Tiene todo para gustarte", "Pruébalo, te va a encantar", "Eso se te antoja, admítelo", "De lo mejor del menú", "Para darte un buen gusto"]
  };
  const CI = ["pídelo y relájate", "tú pides, nosotros lo llevamos", "llega directo a tu puerta", "sin salir de casa", "en un toque lo tienes", "hoy te lo mereces", "llega a donde estés", "sin filas y sin esperas", "tú solo disfrútalo", "tu antojo, resuelto"];
  function categoria(n) {
    if (/hamburg|burger|stacker|whopper/.test(n)) return "hamb";
    if (/pizza/.test(n)) return "pizza";
    if (/pollo|alitas|tender|nugget/.test(n)) return "pollo";
    if (/taco|burrito|baleada|pupusa|nacho/.test(n)) return "taco";
    if (/helado|postre|pastel|malteada|frappe|crepa/.test(n)) return "dulce";
    if (/cafe|desayuno|huevo|panqueque/.test(n)) return "cafe";
    return "gen";
  }
  var _hbMem = { t: 0, avg: 0, envMin: 0, nL: 0 };
  function datosHabla() {
    const ahora = Date.now();
    if (ahora - _hbMem.t < 60000 && _hbMem.avg) return _hbMem;
    const ps = abiertos(); let suma = 0, n = 0, envMin = 1e9; const locs = {};
    ps.forEach(p => { const la = num(p.rLat), lo = num(p.rLon); suma += precioVisible(p.pPrec, la, lo); n++; if (!locs[p.rId]) { locs[p.rId] = 1; const e = Math.round(envioPara(la, lo)); if (e < envMin) envMin = e; } });
    _hbMem = { t: ahora, avg: n ? suma / n : 0, envMin: envMin, nL: Object.keys(locs).length };
    return _hbMem;
  }
  function descCorta(desc, nom) {
    let d = String(desc || "").replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "");
    if (d.length < 14 || nrm(d) === nrm(nom)) return "";
    if (d.length > 64) { const c = d.slice(0, 64), i = c.lastIndexOf(" "); d = (i > 30 ? c.slice(0, i) : c) + "…"; }
    return d.charAt(0).toUpperCase() + d.slice(1);
  }
  function habla(nom, pv, env, h) {
    try {
      const prod = todosLosProductosCache.find(p => p.pNom === nom && !p.rCerrado) || todosLosProductosCache.find(p => p.pNom === nom) || {};
      const D = datosHabla(), opts = [];
      const dc = descCorta(prod.pDesc, nom);
      if (dc) opts.push({ k: "desc", t: dc });
      if (D.avg && pv > 0 && pv <= D.avg * 0.8) opts.push({ k: "precio", t: "Solo L. " + Math.round(pv) + ", bajo el promedio de lo que hay hoy" });
      if (D.nL >= 2 && env <= D.envMin) opts.push({ k: "envio", t: "Con el envío más bajo de hoy: L. " + Math.round(env) });
      const km = prod.rLat ? num(kmHaciaSync(num(prod.rLat), num(prod.rLon))) : 99;
      if (km < 3) opts.push({ k: "cerca", t: km < 0.15 ? "Está a un paso de ti" : "A solo " + km.toFixed(1) + " km de ti" });
      if (momento(nom, prod.pDesc)) opts.push({ k: "hora", t: ["Justo para el desayuno", "Justo para el almuerzo", "Ideal para la tarde", "Ideal para la cena"][periodo()] });
      if (!opts.length) { window.llvHablaK = ""; return habla0(nom, pv, env, h); }
      const ult = lsGet("cb_ft", []);
      const libres = opts.filter(o => ult.indexOf(o.k) < 0);
      const ele = pick(libres.length ? libres : opts); window.llvHablaK = ele.k;
      ult.push(ele.k); while (ult.length > 2) ult.shift(); lsSet("cb_ft", ult);
      let res = ele.t;
      if (ele.k === "hora" && nombrePila()) res = nombrePila() + ", " + res.charAt(0).toLowerCase() + res.slice(1);
      const resto = opts.filter(o => o.k !== ele.k && o.k !== "desc" && o.k !== "hora");
      if (resto.length && rnd(2) === 0) { const x = pick(resto); if (res.length + x.t.length < 56) res += " • " + x.t; }
      return res;
    } catch (e) { window.llvHablaK = ""; return habla0(nom, pv, env, h); }
  }
  function habla0(nom, pv, env, h) {
    try {
      const hook = HOOKS[categoria(nrm(nom))];
      const ci = CI.slice();
      if (h >= 5 && h < 10) ci.push("y la mañana sale mejor", "para empezar el día bien");
      else if (h >= 10 && h < 15) ci.push("y el almuerzo queda listo", "almuerzo resuelto sin cocinar");
      else if (h >= 15 && h < 19) ci.push("y la tarde se pone buena", "un gustito para la tarde");
      else ci.push("y la cena queda resuelta", "hoy no hay que cocinar");
      ci.push("llega por L. " + Math.round(env) + " de envío");
      if (pv > 0 && pv <= 180) ci.push("por L. " + Math.round(pv) + " te das el gusto");
      const uh = lsGet("cb_fh", []), uc = lsGet("cb_fc", []);
      const nombre = nombrePila();
      let res = null, hkS = "", ciS = "";
      for (let i = 0; i < 20; i++) {
        const hk = pick(hook), cl = pick(ci);
        if (uh.indexOf(hk) >= 0 || uc.indexOf(cl) >= 0) continue;
        const conN = nombre && rnd(3) === 0;
        res = conN ? nombre + ", " + hk.charAt(0).toLowerCase() + hk.slice(1) + ", " + cl : hk + ", " + cl;
        hkS = hk; ciS = cl; break;
      }
      if (res == null) { hkS = pick(hook); ciS = pick(ci); res = hkS + ", " + ciS; }
      uh.push(hkS); while (uh.length > 5) uh.shift();
      uc.push(ciS); while (uc.length > 8) uc.shift();
      lsSet("cb_fh", uh); lsSet("cb_fc", uc);
      return res;
    } catch (e) { return "Pídelo ahora, llega a tu puerta"; }
  }
  const POOL = {
    hamb: ["Jugosa, calientita y lista para morderla", "Para agarrarla con las dos manos", "Una hamburguesa que sí llena"],
    pizza: ["Queso derretido, directo a tu mesa", "Compártela o no, tú decides", "Calientita y con todo el sabor"],
    pollo: ["Crujiente por fuera, jugoso por dentro", "Pollo bien dorado, recién hecho", "Para chuparse los dedos"],
    taco: ["Sabor de verdad, bien calientito", "Antojito rico para cualquier hora", "Lleno de sabor, hecho al momento"],
    dulce: ["El final dulce que te mereces", "Un gustito dulce, sin salir de casa", "Para endulzar el día"],
    cafe: ["Empieza el día con buen sabor", "Un desayuno que sí te anima", "Recién hecho, para arrancar bien"]
  };
  function fraseVenta(nom, env, h, v) {
    const k = window.llvHablaK || "";
    if (k === "precio") return "💸 BUEN PRECIO";
    if (k === "envio") return "🛵 ENVÍO MÁS BAJO";
    if (k === "cerca") return "📍 CERCA DE TI";
    if (k === "hora") return tagHora(h);
    if (k === "desc") {
      const T = { hamb: "🍔 ANTOJO DE HAMBURGUESA", pizza: "🍕 ANTOJO DE PIZZA", pollo: "🍗 ANTOJO DE POLLO", taco: "🌮 ANTOJITO", dulce: "🍰 UN GUSTITO DULCE", cafe: "☕ PARA ARRANCAR", gen: "🔥 SE ANTOJA" };
      return T[categoria(nrm(nom))] || "🔥 SE ANTOJA";
    }
    return fraseVenta0(nom, env, h, v);
  }
  function fraseVenta0(nom, env, h, v) {
    const pool = POOL[categoria(nrm(nom))];
    const modo = v % 3;
    if (modo === 2) return "🛵 A TU PUERTA";
    if (modo === 0 && pool) return "🔥 SE ANTOJA";
    return tagHora(h);
  }

  const CATS = [
    ["hamburguesa", "🍔", "hamburguesa", [1, 3, 2, 3]], ["pizza", "🍕", "pizza", [0, 2, 2, 3]], ["pollo", "🍗", "pollo", [0, 3, 2, 3]],
    ["taco", "🌮", "tacos", [0, 2, 2, 3]], ["baleada", "🌯", "baleadas", [3, 2, 1, 1]], ["desayuno", "🍳", "desayuno", [3, 1, 0, 0]],
    ["cafe", "☕", "café", [3, 1, 3, 1]], ["helado", "🍦", "helado", [0, 1, 3, 1]], ["postre", "🍰", "postre", [0, 1, 3, 2]]
  ];

  function abiertos() { return todosLosProductosCache.filter(p => !p.rCerrado && p.pPrec > 0 && !p.pComp); }
  function fichas(prods) {
    const m = {};
    prods.forEach(p => { (m[p.rId] = m[p.rId] || []).push(p); });
    return Object.keys(m).map(id => {
      const l = m[id], p0 = l[0], la = num(p0.rLat), lo = num(p0.rLon);
      let minP = 1e9; const imgs = [];
      l.forEach(p => { const pv = precioVisible(p.pPrec, la, lo); if (pv < minP) minP = pv; if (p.pImg && imgs.length < 3 && imgs.indexOf(p.pImg) < 0) imgs.push(p.pImg); });
      return { rId: id, rLogo: ((l.find(p => p.rLogo) || {}).rLogo || ""), rNom: p0.rNom, rLat: la, rLon: lo, km: num(kmHaciaSync(la, lo)), env: Math.round(envioPara(la, lo)), minP: minP, n: l.length, imgs: imgs };
    });
  }
  function mk(li, kind) {
    return { kind: kind, key: kind + "|" + li.rId, rId: li.rId, rLogo: li.rLogo, rNom: li.rNom, rLat: li.rLat, rLon: li.rLon, env: li.env, imgs: li.imgs.slice(), emoji: "🍽️", grad: Math.abs(hash(li.rId)) % 6, score: 1, chip: "🛵 L. " + li.env };
  }
  function top(arr, n) { return arr.sort((a, b) => b.score - a.score).slice(0, n); }

  function construir() {
    const out = [], prods = abiertos();
    const L = fichas(prods);
    if (!L.length) { S.platos = []; return out; }
    const per = periodo();
    let tmp = [];
    L.forEach(li => {
      const c = mk(li, "local");
      c.tag = "🟢 ABIERTO AHORA"; c.titulo = li.rNom; c.n = li.n; c.subFmt = "{n} platillos • desde L. " + Math.round(li.minP);
      c.emoji = ""; c.cta = "Ver menú ➔"; c.grad = 1;
      c.score = 2.0 + Math.max(0, 2 - li.km * 0.5) + Math.min(1, li.n / 10);
      tmp.push(c);
    });
    top(tmp, 2).forEach(c => out.push(c));

    let cerca = null;
    L.forEach(li => { if (!cerca || li.km < cerca.km) cerca = li; });
    if (cerca && cerca.km < 30) {
      const c = mk(cerca, "cercano");
      c.tag = "📍 EL MÁS CERCANO"; c.titulo = cerca.rNom;
      c.subtitulo = (cerca.km < 0.15 ? "Está a un paso de ti" : "A solo " + cerca.km.toFixed(1) + " km de ti") + " • abierto ahora";
      c.emoji = "📍"; c.cta = "Ver menú ➔"; c.grad = 4; c.score = 2.4;
      out.push(c);
    }

    if (L.length >= 2) {
      let rE = L[0];
      L.forEach(li => { if (li.env < rE.env) rE = li; });
      const c = mk(rE, "envio");
      c.tag = "🛵 ENVÍO MÁS BAJO"; c.titulo = rE.rNom; c.subtitulo = "Solo L. " + rE.env + " de envío • abierto ahora"; c.emoji = "🛵"; c.cta = "Ver menú ➔"; c.score = 2.2;
      out.push(c);
      let rV = L[0];
      L.forEach(li => { if (li.n > rV.n) rV = li; });
      if (rV.rId !== rE.rId && rV.n >= 8) {
        const v = mk(rV, "variedad");
        v.tag = "🏆 MÁS VARIEDAD"; v.titulo = rV.rNom; v.subtitulo = rV.n + " platillos para elegir • abierto ahora"; v.emoji = "🏆"; v.cta = "Ver menú ➔"; v.score = 2.0;
        out.push(v);
      }
    }

    const platos = prods.filter(p => !_bnExcluido(p));
    tmp = [];
    for (let ci = 0; ci < CATS.length; ci++) {
      const term = CATS[ci][0], w = CATS[ci][3][per];
      let nd = 0; const locs = {}, imgs = [];
      platos.forEach(p => {
        if (nrm(p.pNom + " " + p.pDesc).indexOf(term) < 0) return;
        nd++; locs[p.rId] = 1;
        if (p.pImg && imgs.length < 3 && imgs.indexOf(p.pImg) < 0) imgs.push(p.pImg);
      });
      if (nd < 2 || w < 1) continue;
      const nl = Object.keys(locs).length;
      tmp.push({
        kind: "antojo", key: "antojo|" + term, term: term,
        tag: w >= 2.5 ? ["☀️ PARA EL DESAYUNO", "🍽️ HORA DE ALMORZAR", "🧁 ANTOJO DE LA TARDE", "🌙 PARA LA NOCHE"][per] : "🔥 SE ANTOJA",
        titulo: "¿Antojo de " + CATS[ci][2] + "?", n: nd, subFmt: "{n} opciones abiertas ahora en " + nl + (nl === 1 ? " local" : " locales"),
        imgs: imgs, emoji: CATS[ci][1], cta: "Ver opciones ➔", grad: 2, score: 1.5 + w * 0.9 + Math.min(nd, 10) / 10
      });
    }
    top(tmp, 3).forEach(c => out.push(c));

    const porPrecio = {}; let barato = null, baratoPv = 1e9;
    platos.forEach(p => {
      if (p.pPrec < 20) return;
      (porPrecio[p.pPrec] = porPrecio[p.pPrec] || []).push(p);
      const pv = precioVisible(p.pPrec, num(p.rLat), num(p.rLon));
      if (pv < baratoPv && p.pImg) { baratoPv = pv; barato = p; }
    });
    let mejorG = null, mejorPr = 0;
    Object.keys(porPrecio).forEach(k => {
      const g = porPrecio[k], ls = {};
      g.forEach(p => { ls[p.rId] = 1; });
      if (Object.keys(ls).length >= 2 && g.length >= 3 && (!mejorG || g.length > mejorG.length)) { mejorG = g; mejorPr = parseFloat(k); }
    });
    if (mejorG) {
      let minV = 1e9; const imgs = [], ls = {};
      mejorG.forEach(p => {
        const pv = precioVisible(p.pPrec, num(p.rLat), num(p.rLon)); if (pv < minV) minV = pv;
        ls[p.rId] = 1; if (p.pImg && imgs.length < 3 && imgs.indexOf(p.pImg) < 0) imgs.push(p.pImg);
      });
      out.push({ kind: "precio", key: "precio|" + mejorPr, precioObj: mejorPr, tag: "💸 PRECIO ESPECIAL", titulo: "Platillos desde L. " + Math.round(minV), n: mejorG.length, subFmt: "{n} opciones en " + Object.keys(ls).length + " locales abiertos", imgs: imgs, emoji: "🎯", cta: "Ver todos ➔", grad: 3, score: 2.5 });
    }
    if (barato && platos.length >= 6) {
      const p = barato, la = num(p.rLat), lo = num(p.rLon), env = Math.round(envioPara(la, lo));
      out.push({ kind: "economico", key: "eco|" + p.rId + "|" + p.pNom, rId: p.rId, rLogo: p.rLogo, rNom: p.rNom, rLat: la, rLon: lo, env: env, tag: "💸 LO MÁS ECONÓMICO", titulo: p.pNom, subtitulo: "En " + p.rNom + " • abierto ahora", img: p.pImg, imgs: [p.pImg], precioVis: Math.round(baratoPv), cta: "Pedir ahora ➔", chip: "🛵 L. " + env, emoji: "💸", grad: 3, score: 2.6, prod: p });
    }
    const conImg = platos.filter(p => p.pImg);
    if (L.length >= 2 && conImg.length) {
      const p = pick(conImg), la = num(p.rLat), lo = num(p.rLon), env = Math.round(envioPara(la, lo));
      out.push({ kind: "sorpresa", key: "sorpresa|" + p.rId + "|" + p.pNom, rId: p.rId, rLogo: p.rLogo, rNom: p.rNom, rLat: la, rLon: lo, env: env, tag: "🎲 SORPRÉNDEME", titulo: p.pNom, subtitulo: "Prueba algo nuevo • " + p.rNom, img: p.pImg, imgs: [p.pImg], precioVis: Math.round(precioVisible(p.pPrec, la, lo)), cta: "Pedir ahora ➔", chip: "🛵 L. " + env, emoji: "🎲", grad: Math.abs(hash(p.rId)) % 6, score: 1.8, prod: p });
    }
    try {
      const vistos = {};
      leerCarrito().forEach(it => {
        if (!it.rId || vistos[it.rId]) return; vistos[it.rId] = 1;
        const li = L.find(x => x.rId === it.rId); if (!li) return;
        const c = mk(li, "carrito");
        c.tag = "🛒 ¡TE FALTA POCO!"; c.titulo = "Termina tu pedido"; c.subtitulo = "Tu pedido te espera en " + li.rNom; c.emoji = "🛒"; c.cta = "Terminar pedido ➔"; c.grad = 5; c.score = 99;
        out.push(c);
      });
    } catch (e) {}

    const envR = {}; let suma = 0, envMin = 1e9;
    let cand = prods.filter(p => p.pImg && !_bnExcluido(p) && p.pPrec >= 30);
    cand.forEach(p => {
      const la = num(p.rLat), lo = num(p.rLon);
      if (envR[p.rId] == null) { envR[p.rId] = Math.round(envioPara(la, lo)); if (envR[p.rId] < envMin) envMin = envR[p.rId]; }
      p._cbPv = Math.round(precioVisible(p.pPrec, la, lo)); suma += p._cbPv;
    });
    const prom = cand.length ? suma / cand.length : 0;
    cand = cand.sort(() => Math.random() - 0.5).slice(0, 120);
    S.platos = cand.map(p => {
      const env = envR[p.rId], pv = p._cbPv;
      const sc = 1 + (momento(p.pNom, p.pDesc) ? 2.5 : 0) + (pv <= prom * 0.75 ? 1.5 : 0) + (env <= envMin ? 1 : 0);
      return { kind: "plato", key: "plato|" + p.rId + "|" + p.pNom, lazy: true, rId: p.rId, rLogo: p.rLogo, rNom: p.rNom, rLat: num(p.rLat), rLon: num(p.rLon), env: env, titulo: p.pNom, img: p.pImg, imgs: [p.pImg], precioVis: pv, pv: pv, cta: ["Lo quiero ➔", "Pídelo ya ➔", "Antojárme ➔", "Pedir ahora ➔"][rnd(4)], chip: "🛵 L. " + env, emoji: "🍽️", grad: Math.abs(hash(p.rId)) % 6, score: sc, prod: p };
    });
    return out;
  }
  function asegurar() {
    const n = todosLosProductosCache.length, ahora = Date.now();
    if (n !== S.campN || ahora - S.campT > 30000) { S.campN = n; S.campT = ahora; try { S.camp = construir(); } catch (e) { S.camp = []; S.platos = []; } }
  }

  function grupo(k) {
    if (k === "plato" || k === "gusto" || k === "sorpresa") return "plato";
    if (k === "envio" || k === "economico" || k === "precio") return "valor";
    if (k === "carrito" || k === "repetir" || k === "favorito" || k === "habitual") return "accion";
    return "local";
  }
  function elegir() {
    try { if (!window.llvBanHist) window.llvBanHist = JSON.parse(localStorage.getItem("llv_ban_hist") || "[]"); } catch (x) { window.llvBanHist = []; }
    cargarVistas(); asegurar();
    if (!S.hist.length) S.paso = 0;
    const pool = S.camp.concat(S.platos);
    if (!pool.length) return null;
    const arco = ["plato", "valor", "plato", "accion", "plato", "local"];
    const quiero = arco[S.paso % arco.length];
    const ult = S.kinds.length ? S.kinds[S.kinds.length - 1] : "";
    let mejor = null, mejorP = -1e9;
    pool.forEach(it => {
      const key = it.key, kind = it.kind, rid = it.rId || "";
      const s = S.vistas[key] || 0;
      let p = Math.min(it.score, 8) * 0.35 + Math.random() * 0.6; try { const H = window.llvBanHist || []; const kp = String(it.key || ""); const pl = kp.indexOf("plato|") === 0 || kp.indexOf("sorpresa|") === 0 || kp.indexOf("eco|") === 0 ? "P|" + (it.rId || "") + "|" + (it.titulo || "") : ""; for (let q = 0; q < H.length; q++) { const e = H[q]; const rec = H.length - q; if (pl && e.p === pl) p -= 40; if (rid && e.r === rid && it.kind !== "carrito") p -= rec > H.length - 4 ? 12 : 5; } } catch (x) {}
      p -= s * (kind === "carrito" ? 1.5 : 4);
      if (grupo(kind) === quiero) p += 4;
      if (kind === "carrito") p += S.paso <= 1 ? 9 : 3;
      if (kind === ult) p -= 5;
      if (rid) { let rr = 0; for (let k = 0; k < S.rids.length; k++) if (S.rids[k] === rid) rr += (k === S.rids.length - 1) ? 3 : 1; p -= rr * 3; }
      if (p > mejorP) { mejorP = p; mejor = it; }
    });
    if (!mejor) return null;
    S.vistas[mejor.key] = (S.vistas[mejor.key] || 0) + 1; try { const kp2 = String(mejor.key || ""); const pl2 = kp2.indexOf("plato|") === 0 || kp2.indexOf("sorpresa|") === 0 || kp2.indexOf("eco|") === 0 ? "P|" + (mejor.rId || "") + "|" + (mejor.titulo || "") : ""; window.llvBanHist = window.llvBanHist || JSON.parse(localStorage.getItem("llv_ban_hist") || "[]"); window.llvBanHist.push({ r: mejor.rId || "", p: pl2 }); while (window.llvBanHist.length > 10) window.llvBanHist.shift(); localStorage.setItem("llv_ban_hist", JSON.stringify(window.llvBanHist)); } catch (x) {}
    S.kinds.push(mejor.kind); while (S.kinds.length > 5) S.kinds.shift();
    if (mejor.rId) { S.rids.push(mejor.rId); while (S.rids.length > 6) S.rids.shift(); }
    S.paso++;
    guardarVistas();
    if (mejor.lazy) {
      const h = hora(), v = (Math.abs(hash(mejor.titulo + mejor.rId)) & 0x7fffffff) + S.paso + Math.floor(Date.now() / 3600000);
      
      mejor.subtitulo = habla(mejor.titulo, mejor.pv, mejor.env, h) + " • " + mejor.rNom; mejor.tag = fraseVenta(mejor.titulo, mejor.env, h, v);
    }
    return mejor;
  }

  function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function escribir(node, full, delay, gen) {
    if (reducir() || full.length < 3) { node.textContent = full; return; }
    const a = el("span"), b = el("span", "cb-ghost", full);
    node.textContent = ""; node.appendChild(a); node.appendChild(b);
    const dur = Math.min(800, 28 * full.length), t0 = performance.now() + delay;
    const paso = t => {
      if (!node.isConnected || gen !== S.gen) return;
      const k = Math.max(0, Math.min(full.length, Math.floor(((t - t0) / dur) * full.length)));
      a.textContent = full.slice(0, k); b.textContent = full.slice(k);
      if (k < full.length) requestAnimationFrame(paso); else node.textContent = full;
    };
    requestAnimationFrame(paso);
  }
  function animar(ms, delay, fn, gen, nodo) {
    if (reducir()) { fn(1); return; }
    const t0 = performance.now() + delay;
    const paso = t => {
      if (!nodo.isConnected || gen !== S.gen) return;
      const x = Math.max(0, Math.min(1, (t - t0) / ms)), e = 1 - Math.pow(1 - x, 3);
      fn(e);
      if (x < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  function chispas(s, derecha, arriba) {
    if (reducir() || !s.animate) return;
    for (let i = 0; i < 10; i++) {
      const sp = el("i", "cb-sp"); sp.style.right = derecha + "px"; sp.style.top = arriba + "px";
      s.appendChild(sp);
      const ang = Math.random() * Math.PI * 2, d = 24 + Math.random() * 36;
      sp.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: "translate(" + Math.cos(ang) * d + "px," + Math.sin(ang) * d + "px) scale(.2)", opacity: 0 }], { duration: 700 + Math.random() * 300, delay: 350, easing: "ease-out", fill: "backwards" }).onfinish = () => sp.remove();
      setTimeout(() => sp.remove(), 1600);
    }
  }
  function insignia(logo, emoji, size) {
    const w = el("div", "cb-ins"); w.style.width = w.style.height = size + "px";
    w.appendChild(el("i", "cb-ring"));
    if (logo) {
      w.classList.add("cb-ins-logo");
      const im = el("img"); im.alt = "";
      im.onerror = () => { im.remove(); w.classList.remove("cb-ins-logo"); w.appendChild(el("span", "", emoji)); };
      im.src = logo; w.appendChild(im);
    } else w.appendChild(el("span", "", emoji));
    return w;
  }
  function abanico(s, it) {
    const f = el("div", "cb-fan");
    const imgs = (it.imgs || []).filter(Boolean).slice(0, 3);
    const soloEmoji = it.kind === "antojo" || it.kind === "precio";
    const logo = soloEmoji ? "" : (it.rLogo || "");
    if (!imgs.length) {
      if (logo) {
        const b = el("div", "cb-biglogo"), im = el("img"); im.alt = "";
        im.onerror = () => { b.remove(); const e = el("div", "cb-bigemo"); e.appendChild(el("span", "", it.emoji || "🍽️")); f.appendChild(e); };
        im.src = logo; b.appendChild(im); f.appendChild(b);
      } else {
        const b = el("div", "cb-bigemo"); b.appendChild(el("span", "", it.emoji || "🍽️")); f.appendChild(b);
      }
    } else {
      const orden = imgs.length === 3 ? [0, 2, 1] : imgs.length === 2 ? [0, 1] : [0];
      orden.forEach((i, oi) => {
        const rel = i - (imgs.length - 1) / 2, c = el("div", "cb-card");
        c.style.setProperty("--r", (rel * 16) + "deg"); c.style.setProperty("--x", (rel * 34) + "px");
        c.style.setProperty("--d", (0.26 + oi * 0.12) + "s"); c.style.setProperty("--f", (1.9 + i * 0.35) + "s");
        if (i % 2 === 0) c.style.marginTop = "-41px";
        const im = el("img"); im.alt = ""; im.onerror = () => c.remove(); im.src = imgs[i]; c.appendChild(im); f.appendChild(c);
      });
      f.appendChild(insignia(logo, it.emoji || "🍽️", soloEmoji ? 46 : 42));
    }
    s.appendChild(f);
  }
  function construirSlide(it, gen) {
    const s = el("div", "bn-slide cb-slide cb-p" + ((((it.grad | 0) % 6) + 6) % 6));
    s.appendChild(el("i", "cb-aur cb-aur1")); s.appendChild(el("i", "cb-aur cb-aur2"));
    for (let i = 0; i < 3; i++) {
      const b = el("i", "cb-bub"), sz = 30 + i * 16;
      b.style.width = b.style.height = sz + "px"; b.style.left = (18 + i * 32) + "%"; b.style.top = (10 + (i % 2) * 48) + "%"; b.style.animationDuration = (2.3 + i * 0.65) + "s";
      s.appendChild(b);
    }
    const hero = (it.kind === "plato" || it.kind === "economico") && it.img;
    if (hero) {
      s.classList.add("cb-hero-on");
      const im = el("img", "cb-hero"); im.alt = "";
      im.style.setProperty("--kx", (Math.random() < 0.5 ? -10 : 10) + "px");
      const os = el("div", "cb-hero-os");
      im.onerror = () => { im.remove(); os.remove(); s.classList.remove("cb-hero-on"); abanico(s, it); };
      im.src = it.img; s.appendChild(im); s.appendChild(os);
    } else abanico(s, it);
    s.appendChild(el("div", "cb-ob"));
    const body = el("div", "cb-body");
    body.appendChild(el("span", "cb-tag", String(it.tag || "").replace(/^[^A-Za-zÁÉÍÓÚÑ¿¡0-9]+/, "")));
    const tt = el("div", "cb-title", it.titulo || ""); body.appendChild(tt);
    const ts = el("div", "cb-sub");
    if (it.subFmt && it.n > 0) {
      ts.textContent = it.subFmt.replace("{n}", "0");
      animar(900, 420, e => { ts.textContent = it.subFmt.replace("{n}", String(Math.round(it.n * e))); }, gen, ts);
    } else ts.textContent = it.subtitulo || "";
    body.appendChild(ts);
    if (it.cta) {
      const row = el("div", "cb-row"); row.appendChild(el("span", "cb-cta", String(it.cta).replace(/\s*[➔→➜].*$/, "")));
      if (it.chip) { const ch = el("span", "cb-chip", String(it.chip).replace(/^[^A-Za-z0-9]*(?=L\.)/, "Envío ")); if (ch.textContent.indexOf("Envío") === 0) ch.dataset.envio = "1"; row.appendChild(ch); }
      body.appendChild(row);
    }
    s.appendChild(body);
    if (hero && it.rLogo) { const ih = insignia(it.rLogo, "", 40); ih.classList.add("cb-ins-h"); s.appendChild(ih); }
    escribir(tt, it.titulo || "", 220, gen);
    if (typeof it.precioVis === "number" && it.precioVis > 0) {
      const pr = el("div", "cb-price", "L. 0"); s.appendChild(pr);
      animar(850, 380, e => { pr.textContent = window.llvBanPrecio(it, e); }, gen, pr);
    }
    if (it.kind !== "saludo") chispas(s, hero ? 56 : 76, hero ? 52 : 98);
    return s;
  }
  function dots(wrap, ms) {
    let d = wrap.querySelector(".bn-dots");
    if (!d) { d = el("div", "bn-dots"); wrap.appendChild(d); }
    d.innerHTML = "";
    const total = Math.min(Math.max(S.camp.length, 1), 6), act = ((S.pos % total) + total) % total;
    for (let k = 0; k < total; k++) {
      const sg = el("span", "bn-seg" + (k < act ? " hecho" : k === act ? " act" : "")), f = el("i");
      if (k === act) f.style.animationDuration = ms + "ms";
      sg.appendChild(f); d.appendChild(sg);
    }
  }
  function durDe(it) { return BASE_MS + (it && it.kind === "plato" ? 1500 : 0); }
  function programar(wrap, ms) {
    clearTimeout(S.timer);
    const gen = S.gen;
    S.ini = Date.now(); S.resta = ms;
    S.timer = setTimeout(() => {
      if (gen !== S.gen || !wrap.isConnected) return;
      if (document.hidden || wrap.offsetParent === null) { programar(wrap, 1500); return; }
      avanzar(wrap, 1);
    }, ms);
  }
  function mostrar(wrap, it, dir, ms) {
    S.item = it;
    const gen = S.gen, dur = ms || durDe(it);
    const old = wrap.querySelector(".cb-slide:not(.bn-out)");
    wrap.querySelectorAll(".cb-slide").forEach(n => { if (n !== old) n.remove(); });
    const s = construirSlide(it, gen);
    s.style.setProperty("--bn-dir", dir);
    wrap.appendChild(s);
    if (old) {
      if (old.style.transform) {
        old.style.transition = "transform .32s ease, opacity .32s ease";
        old.style.transform = "translateX(" + (-dir * wrap.offsetWidth * 0.9) + "px)"; old.style.opacity = "0";
      } else { old.style.setProperty("--bn-dir", dir); old.classList.add("bn-out"); }
      setTimeout(() => old.remove(), 460);
    }
    dots(wrap, dur);
    programar(wrap, dur);
  }
  function avanzar(wrap, dir) {
    if (!wrap.isConnected) return;
    let it = null;
    if (dir < 0) { if (S.idx > 0) { S.idx--; it = S.hist[S.idx]; } }
    else if (S.idx < S.hist.length - 1) { S.idx++; it = S.hist[S.idx]; }
    else { it = elegir(); if (it) { S.hist.push(it); while (S.hist.length > 12) S.hist.shift(); S.idx = S.hist.length - 1; } }
    if (!it) { rebotar(wrap); programar(wrap, 1200); return; }
    S.pos += dir > 0 ? 1 : -1;
    mostrar(wrap, it, dir);
  }
  function rebotar(wrap) {
    const s = wrap.querySelector(".cb-slide:not(.bn-out)"); if (!s) return;
    s.style.transition = "transform .35s cubic-bezier(.3,1.6,.5,1), opacity .25s";
    s.style.transform = "translateX(0)"; s.style.opacity = "1";
    const f = s.querySelector(".cb-fan"); if (f) f.style.setProperty("--px", "0px");
    setTimeout(() => { s.style.transition = ""; }, 400);
  }
  function pausar(wrap) {
    if (S.pausa) return;
    S.pausa = true; clearTimeout(S.timer);
    S.resta = Math.max(400, S.resta - (Date.now() - S.ini));
    wrap.classList.add("bn-pausa");
  }
  function reanudar(wrap, sinProgramar) {
    if (!S.pausa) return;
    S.pausa = false; wrap.classList.remove("bn-pausa");
    if (!sinProgramar) programar(wrap, S.resta);
  }
  function tocar() {
    const it = S.item;
    if (!it || it.kind === "saludo") return;
    try {
      const p = it.prod;
      if (p && !p.rCerrado) { mostrarPlatoPro(p.rId, p.rNom, p.pNom, p.pDesc, p.pPrec, p.pImg, p.pOps, p.rLat, p.rLon); return; }
      if (it.kind === "antojo") { const et = document.getElementById("etBuscador"); if (et) { et.value = it.term; et.dispatchEvent(new Event("input", { bubbles: true })); } return; }
      if (it.kind === "precio") { mostrarPlatosPorPrecio(it.precioObj); return; }
      if (it.kind === "carrito") { cambiarTab(1); return; }
      if (it.rId) abrirMenuRestaurante(it.rId, it.rNom, it.rLat, it.rLon, (it.imgs && it.imgs[0]) || "");
    } catch (e) {}
  }
  function gestos(wrap) {
    if (wrap._cbG) return;
    wrap._cbG = true;
    let x0 = 0, y0 = 0, t0 = 0, activo = false, arr = false, tapOk = false;
    const cur = () => wrap.querySelector(".cb-slide:not(.bn-out)");
    wrap.addEventListener("pointerdown", e => {
      activo = true; arr = false; tapOk = false; x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); pausar(wrap);
      const s = cur(); if (s) s.style.transition = "none";
    });
    wrap.addEventListener("pointermove", e => {
      if (!activo) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!arr && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) arr = true;
      if (!arr) return;
      const s = cur(); if (!s) return;
      s.style.animation = "none";
      s.style.transform = "translateX(" + (dx * 0.85) + "px)";
      s.style.opacity = String(1 - Math.min(0.5, Math.abs(dx) / Math.max(1, wrap.offsetWidth)));
      const f = s.querySelector(".cb-fan"); if (f) f.style.setProperty("--px", (dx * 0.3) + "px");
    });
    const fin = e => {
      if (!activo) return;
      activo = false;
      const cancel = e.type === "pointercancel", dx = e.clientX - x0, dy = e.clientY - y0, dt = Date.now() - t0;
      if (arr && !cancel && Math.abs(dx) > Math.min(70, wrap.offsetWidth * 0.2)) { reanudar(wrap, true); avanzar(wrap, dx < 0 ? 1 : -1); return; }
      if (arr) { rebotar(wrap); reanudar(wrap); return; }
      reanudar(wrap);
      if (!cancel && Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 600) tapOk = true;
    };
    wrap.addEventListener("pointerup", fin);
    wrap.addEventListener("pointercancel", fin);
    wrap.addEventListener("click", e => { if (tapOk) { tapOk = false; e.preventDefault(); tocar(); } });
  }
  function iniciar() {
    try { if (typeof sliderTimer !== "undefined" && sliderTimer) { clearTimeout(sliderTimer); sliderTimer = null; } } catch (e) {}
    try { clearTimeout(_bn.timer); _bn.gen++; } catch (e) {}
    clearTimeout(S.timer);
    ++S.gen;
    S.pausa = false; S.hist = []; S.idx = -1; S.pos = 0; S.kinds = []; S.rids = []; S.paso = 0; S.campT = 0; S.campN = -1; S.item = null;
    const wrap = document.querySelector(".hero-slider-wrap");
    if (!wrap) return;
    wrap.classList.add("bn-wrap", "cb-wrap");
    wrap.querySelectorAll(".hero-overlay, .hero-content, .hero-bg-img, .bn-slide").forEach(n => n.remove());
    gestos(wrap);
    mostrar(wrap, { kind: "saludo", key: "saludo", tag: saludoMomento(), titulo: saludoTitulo(), subtitulo: "Estamos buscando lo mejor cerca de ti ✨", emoji: "🍽️", grad: 0, imgs: [] }, 1, 2600);
  }
  iniciarSliderPublicitario = iniciar;
  window._cbDbg = { S: S, elegir: elegir, asegurar: asegurar };
})();

/* LLV-PRECIO-FIX: lista de precio especial igual al banner */
(function () {
  const _p = mostrarPlatosPorPrecio;
  mostrarPlatosPorPrecio = function (pO) {
    const orig = todosLosProductosCache;
    const filt = orig.filter(p => !p.rCerrado && !_bnExcluido(p));
    todosLosProductosCache = filt;
    try { _p.apply(this, arguments); } finally { todosLosProductosCache = orig; }
    try {
      let min = Infinity;
      filt.forEach(p => { if (p.pPrec === pO) min = Math.min(min, precioVisible(p.pPrec, p.rLat, p.rLon)); });
      const h = document.querySelector("#contRestaurantes .section-header h3");
      if (h && isFinite(min)) h.textContent = "Especiales desde L. " + Math.round(min);
    } catch (e) {}
  };
})();


/* LLV-MODERNO-V2: ajustes y perfil, diseño limpio a pantalla completa */
(function () {
  const svg = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  const IC = {
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    right: '<path d="M9 6l6 6-6 6"/>',
    left: '<path d="M15 6l-6 6 6 6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    pencil: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
  };
  const el = (tag, cls, html) => { const d = document.createElement(tag); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; };
  const g = id => document.getElementById(id);
  const sinEmoji = t => String(t || "").replace(/^\S+\s+/, "");
  const limpiaFull = () => {
    const m = g("modalAjustes");
    if (m && !m.querySelector(".aj-mod, .perfil-card")) m.classList.remove("aj-full");
  };

  /* ---------- AJUSTES ---------- */
  const _prevAj = abrirAjustes;
  abrirAjustes = function () {
    _prevAj.apply(this, arguments);
    const m = g("modalAjustes");
    const card = m && m.querySelector(".dialog-card");
    if (!card || card.classList.contains("aj-mod") || !g("ajPol")) return;
    const fila = (id, ico, tit, sub, extra) => {
      const b = g(id);
      if (!b) return null;
      b.className = "aj-row" + (extra ? " " + extra : "");
      b.removeAttribute("style");
      b.innerHTML = '<span class="aj-ico">' + svg(ico) + '</span><span class="aj-txt"><b>' + tit + '</b><small>' + sub + '</small></span><span class="aj-chev">' + svg(IC.right) + '</span>';
      return b;
    };
    const rPol = fila("ajPol", IC.shield, "Política de Privacidad", "Cómo cuidamos tus datos");
    const rTer = fila("ajTer", IC.doc, "Términos y Condiciones", "Reglas de uso del servicio");
    const rCon = fila("ajCon", IC.mail, "Contacto y soporte", CORREO_SOPORTE);
    const rEli = fila("ajEli", IC.trash, "Eliminar mi cuenta", "Borra tus datos de forma permanente", "peligro");
    const rPerfil = g("ajPerfil");
    if (rPerfil) {
      const nom = miNombre || "";
      const cor = (auth.currentUser && auth.currentUser.email) || "Ver y editar mi perfil";
      rPerfil.className = "aj-perfil";
      rPerfil.removeAttribute("style");
      rPerfil.innerHTML = '<span class="aj-av">' + esc(inicialPerfil(nom)) + '</span><span class="aj-txt"><b>' + esc(nom || "Mi perfil") + '</b><small>' + esc(cor) + '</small></span><span class="aj-chev">' + svg(IC.right) + '</span>';
    }
    const cer = g("ajCer");
    const nota = card.querySelector("p.sub-muted");
    const notaTxt = nota ? nota.textContent : "";
    card.textContent = "";
    card.classList.add("aj-mod");
    m.classList.add("aj-full");
    const top = el("div", "aj-top", "<h3>Ajustes</h3>");
    if (cer) { cer.className = "aj-x"; cer.removeAttribute("style"); cer.innerHTML = svg(IC.x); cer.setAttribute("aria-label", "Cerrar"); top.appendChild(cer); }
    card.appendChild(top);
    const body = el("div", "aj-body");
    if (rPerfil) body.appendChild(rPerfil);
    const grupo = (titulo, filas) => {
      const fs = filas.filter(Boolean);
      if (!fs.length) return;
      body.appendChild(el("div", "aj-lbl", titulo));
      const gr = el("div", "aj-group");
      fs.forEach(f => gr.appendChild(f));
      body.appendChild(gr);
    };
    grupo("Legal y ayuda", [rPol, rTer, rCon]);
    grupo("Cuenta", [rEli]);
    if (rEli && notaTxt) { const n = el("p", "aj-nota", ""); n.textContent = notaTxt; body.appendChild(n); }
    body.appendChild(el("div", "aj-pie", "LLEVARI"));
    card.appendChild(body);
  };
  const bc = g("btnHeaderConfig");
  if (bc) bc.onclick = abrirAjustes;

  /* ---------- PERFIL ---------- */
  const _prevAp = abrirPerfil;
  abrirPerfil = function () {
    crearModalAjustes().classList.add("aj-full");
    return _prevAp.apply(this, arguments);
  };

  const _prevPf = pintarPerfil;
  pintarPerfil = function () {
    crearModalAjustes().classList.add("aj-full");
    _prevPf.apply(this, arguments);
    const card = document.querySelector("#modalAjustes .perfil-card");
    const body = card && card.querySelector(".perfil-body");
    const head = card && card.querySelector(".perfil-head");
    const volver = g("pfVolver");
    if (!card || !body || !head || !volver || card.dataset.mod) return;
    card.dataset.mod = "1";
    volver.className = "pf-back";
    volver.removeAttribute("style");
    volver.innerHTML = svg(IC.left);
    volver.setAttribute("aria-label", "Volver");
    const top = el("div", "pf-top");
    top.appendChild(volver);
    top.appendChild(el("h3", "", "Mi perfil"));
    top.appendChild(el("span", "pf-sp"));
    card.insertBefore(top, head);
    let gr = null;
    Array.from(body.children).forEach(k => {
      if (k.classList.contains("perfil-sec")) {
        k.textContent = sinEmoji(k.textContent);
        gr = el("div", "pf-grupo");
        body.insertBefore(gr, k.nextSibling);
        return;
      }
      if (gr) gr.appendChild(k);
    });
    body.querySelectorAll(".perfil-lock").forEach(l => {
      const sp = l.querySelectorAll("span");
      if (sp[0]) sp[0].textContent = sinEmoji(sp[0].textContent);
      if (sp[1]) sp[1].innerHTML = svg(IC.lock);
    });
    const gu = g("pfGuardar"); if (gu) gu.textContent = "Guardar cambios";
    const nu = g("pfNuevaDir"); if (nu) nu.innerHTML = svg(IC.plus) + "<span>Agregar ubicación</span>";
  };

  const _prevPd = pintarDirsPerfil;
  pintarDirsPerfil = function () {
    _prevPd.apply(this, arguments);
    document.querySelectorAll("#pfDirs .perfil-mini").forEach(b => {
      const del = b.getAttribute("data-a") === "del";
      b.innerHTML = svg(del ? IC.trash : IC.pencil);
      b.setAttribute("aria-label", del ? "Eliminar" : "Editar");
    });
  };

  /* Las demás pantallas del modal (legal, eliminar) mantienen su formato centrado */
  const _vl = verLegal;
  verLegal = function () { const r = _vl.apply(this, arguments); const m = g("modalAjustes"); if (m) m.classList.remove("aj-full"); return r; };
  const _ce = confirmarEliminarCuenta;
  confirmarEliminarCuenta = function () { const r = _ce.apply(this, arguments); limpiaFull(); return r; };
})();

/* LLV-MODERNO-V3: términos, política y eliminar cuenta con el mismo estilo */
(function () {
  const svg = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  const IC = {
    left: '<path d="M15 6l-6 6 6 6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.5v.01"/>'
  };
  const el = (tag, cls, html) => { const d = document.createElement(tag); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; };
  const tx = (tag, cls, txt) => { const d = el(tag, cls); d.textContent = txt; return d; };
  const g = id => document.getElementById(id);

  /* ---------- TÉRMINOS Y POLÍTICA ---------- */
  const _vl = verLegal;
  verLegal = function () {
    const r = _vl.apply(this, arguments);
    const m = g("modalAjustes");
    const card = m && m.querySelector(".dialog-card");
    const volver = g("legVol");
    if (!card || !volver || card.classList.contains("lg-mod")) return r;
    const h = card.querySelector("h3");
    const titulo = h ? h.textContent : "";
    const cuerpo = Array.from(card.children).find(c => c.tagName === "DIV");
    const texto = cuerpo ? cuerpo.textContent : "";
    const esVolver = /volver/i.test(volver.textContent);
    card.textContent = "";
    card.removeAttribute("style");
    card.classList.add("lg-mod");
    volver.className = "pf-back";
    volver.removeAttribute("style");
    volver.innerHTML = svg(esVolver ? IC.left : IC.x);
    volver.setAttribute("aria-label", esVolver ? "Volver" : "Cerrar");
    const top = el("div", "pf-top");
    top.appendChild(volver);
    top.appendChild(tx("h3", "", titulo));
    top.appendChild(el("span", "pf-sp"));
    const body = el("div", "lg-body");
    const lc = el("div", "lg-card");
    texto.split("\n").map(s => s.trim()).filter(Boolean).forEach(ln => {
      const mt = ln.match(/^(\d+)\.\s+(.+)$/);
      if (mt && mt[2] === mt[2].toUpperCase() && mt[2].length < 60) {
        const hh = el("h4");
        hh.appendChild(tx("i", "", mt[1]));
        hh.appendChild(tx("b", "", mt[2].charAt(0) + mt[2].slice(1).toLowerCase()));
        lc.appendChild(hh);
      } else if (/^Última actualización/i.test(ln)) {
        lc.appendChild(tx("div", "lg-fecha", ln));
      } else {
        lc.appendChild(tx("p", ln.charAt(0) === "•" ? "lg-li" : "", ln));
      }
    });
    body.appendChild(lc);
    card.appendChild(top);
    card.appendChild(body);
    m.classList.add("aj-full");
    return r;
  };

  /* ---------- ELIMINAR CUENTA ---------- */
  const _ce = confirmarEliminarCuenta;
  confirmarEliminarCuenta = function () {
    const r = _ce.apply(this, arguments);
    const m = g("modalAjustes");
    const card = m && m.querySelector(".dialog-card");
    const ok = g("elOk"), no = g("elNo"), pass = g("elPass");
    if (!card || !ok || !no || !pass || card.classList.contains("el-mod")) return r;
    const desc = card.querySelector("p.card-desc");
    const descHtml = desc ? desc.innerHTML : "";
    card.textContent = "";
    card.removeAttribute("style");
    card.classList.add("el-mod");
    const back = el("button", "pf-back", svg(IC.left));
    back.setAttribute("aria-label", "Volver");
    back.onclick = abrirAjustes;
    const top = el("div", "pf-top");
    top.appendChild(back);
    top.appendChild(tx("h3", "", "Eliminar cuenta"));
    top.appendChild(el("span", "pf-sp"));
    const body = el("div", "el-body");
    body.appendChild(el("div", "el-card", '<div class="el-ico">' + svg(IC.warn) + '</div><h3>¿Eliminar tu cuenta?</h3><p>' + descHtml + '</p>'));
    const gr = el("div", "pf-grupo");
    gr.style.marginTop = "14px";
    gr.appendChild(tx("label", "perfil-lbl", "Contraseña"));
    pass.className = "perfil-inp";
    pass.removeAttribute("style");
    gr.appendChild(pass);
    body.appendChild(gr);
    ok.className = "el-ok"; ok.removeAttribute("style"); ok.textContent = "Sí, eliminar mi cuenta";
    no.className = "el-no"; no.removeAttribute("style"); no.textContent = "Cancelar";
    body.appendChild(ok);
    body.appendChild(no);
    card.appendChild(top);
    card.appendChild(body);
    m.classList.add("aj-full");
    return r;
  };
})();



/* LLV-ESTADO-FIX: el abierto/cerrado de las tarjetas siempre sigue al dato en vivo (pocas lecturas) */
(function () {
  const RD = {};
  let tCam = null;
  window.llvLocalesCambiaron = function () { clearTimeout(tCam); tCam = setTimeout(function () { try { sincronizar(); } catch (e) {} }, 600); };
  const norm = s => String(s || "").trim().toLowerCase();

  function poblar(snap, parcial) {
    const ids = {};
    let cambios = 0;
    window.LLV_ESTADO = window.LLV_ESTADO || {};
    snap.forEach(d => {
      const x = d.data() || {};
      ids[d.id] = 1;
      const antes = RD[d.id];
      if (antes && antes.cerrado !== (String(x.estado || "").toUpperCase() === "CERRADO")) cambios++;
      RD[d.id] = { id: d.id, nombre: x.nombre || "", lat: x.latitud || 0, lon: x.longitud || 0, logo: x.logoUrl || "", cerrado: String(x.estado || "").toUpperCase() === "CERRADO" };
      window.LLV_ESTADO[d.id] = { cerrado: RD[d.id].cerrado, nombre: RD[d.id].nombre, logo: RD[d.id].logo };
    });
    if (!parcial) Object.keys(RD).forEach(k => { if (!ids[k]) delete RD[k]; });
    try { (todosLosProductosCache || []).forEach(p => { const e = RD[p.rId]; if (e) p.rCerrado = e.cerrado; }); } catch (e) {}
    return cambios;
  }

  function buscar(card) {
    if (!card.querySelector(".rest-card-cover .badge-status")) return null;
    const h = card.querySelector("h4");
    if (!h) return null;
    const n = norm(h.textContent);
    let r = null, c = 0;
    for (const k in RD) if (norm(RD[k].nombre) === n) { r = RD[k]; c++; }
    return c === 1 ? r : null;
  }

  function sincronizar() {
    document.querySelectorAll(".rest-card-big, .rest-card-grid").forEach(card => {
      const r = buscar(card);
      if (!r) return;
      const b = card.querySelector(".badge-status");
      if (b) {
        const cls = "badge-status " + (r.cerrado ? "cerrado" : "abierto");
        const txt = r.cerrado ? "🛑 CERRADO" : "🟢 ABIERTO";
        if (b.className !== cls) b.className = cls;
        if (b.textContent !== txt) b.textContent = txt;
      }
      if (card.classList.contains("rest-card-big")) {
        const sub = card.querySelector(".rest-card-body .sub-muted");
        const fee = card.querySelector(".badge-fee");
        if (sub && (r.cerrado || fee)) {
          const t = r.cerrado ? "No disponible" : fee.textContent.trim().replace("L.", "L. ");
          if (sub.textContent !== t) sub.textContent = t;
        }
      }
    });
  }

  let pend = 0;
  function agendar() {
    if (pend) return;
    pend = setTimeout(() => { pend = 0; try { sincronizar(); } catch (e) {} }, 600);
  }

  /* 1 sola lectura del local tocado, con tope de 2.5 s */
  function docServidor(id) {
    return Promise.race([
      db.collection("restaurantes").doc(id).get({ source: "server" }),
      new Promise((_, rej) => setTimeout(() => rej(new Error("t")), 2500))
    ]);
  }

  /* al tocar una tarjeta se usa el estado real, no el que traía al dibujarse */
  document.addEventListener("click", function (e) {
    const card = e.target && e.target.closest ? e.target.closest(".rest-card-big, .rest-card-grid") : null;
    if (!card) return;
    const r = buscar(card);
    if (!r) return;
    e.stopPropagation();
    e.preventDefault();
    const abrir = () => abrirMenuRestaurante(r.id, r.nombre, r.lat, r.lon, r.logo);
    const avisar = () => alert({ titulo: r.nombre || "Local", mensaje: "Este local está cerrado actualmente", imagen: formatearImagen(r.logo) });
    if (!r.cerrado) { abrir(); return; }
    avisar();
    docServidor(r.id).then(d => {
      if (d && d.exists) { poblar({ forEach: fn => fn(d) }, true); agendar(); }
      if (!(RD[r.id] || r).cerrado) {
        const o = document.getElementById("llvAlertOverlay");
        if (o && !o.classList.contains("hidden")) { o.classList.add("hidden"); abrir(); }
      }
    }).catch(function () {});
  }, true);

  try { new MutationObserver(agendar).observe(document.body, { childList: true, subtree: true }); } catch (e) {}

  /* aviso en vivo: misma conexión que ya usa la app, sin lecturas extra */
  let un = null;
  function iniciar() {
    if (un) return;
    try {
      un = db.collection("restaurantes").onSnapshot(function (snap) {
        if (snap.empty && snap.metadata.fromCache) return;
        if (poblar(snap)) window.llvLocalesCambiaron();
        agendar();
      }, function () {});
    } catch (e) { un = null; }
  }
  function detener() { if (un) { try { un(); } catch (e) {} } un = null; }

  /* respaldo: revisa TODOS los locales; si el aviso en vivo funciona bien, se va espaciando solo */
  let enCurso = false, espera = 60000, tm = null, ocultoDesde = 0;
  function hayLista() {
    const cs = document.querySelectorAll(".rest-card-big, .rest-card-grid");
    for (let i = 0; i < cs.length; i++) {
      const b = cs[i].getBoundingClientRect();
      if (b.width > 0 && b.height > 0) return true;
    }
    return false;
  }
  function revisar() {
    if (!un || enCurso || document.visibilityState !== "visible" || !hayLista()) return Promise.resolve();
    enCurso = true;
    try { db.enableNetwork(); } catch (e) {}
    return db.collection("restaurantes").limit(1000).get({ source: "server" })
      .then(function (s) {
        const cambios = poblar(s);
        if (cambios) window.llvLocalesCambiaron();
        agendar();
        espera = cambios ? 30000 : Math.min(espera * 2, 180000);
      })
      .catch(function () {})
      .then(function () { enCurso = false; });
  }
  function programar() { clearTimeout(tm); tm = setTimeout(function () { revisar().then(programar); }, espera); }
  programar();
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") { ocultoDesde = Date.now(); return; }
    if (Date.now() - ocultoDesde > 20000) { espera = 60000; revisar().then(programar); }
  });
  window.addEventListener("online", function () { espera = 60000; revisar().then(programar); });
  try { auth.onAuthStateChanged(function (u) { if (u) iniciar(); else detener(); }); } catch (e) {}
})();

/* LLV-NOTIFS: bandeja de notificaciones (igual que LlevariNotifs de la app) */
(function () {
  const MAX = 50;
  function tel() { try { return miTelefono || ""; } catch (e) { return ""; } }
  function K() { return "llv_notifs_" + tel(); }
  function leer() {
    if (!tel()) return [];
    try { const a = JSON.parse(localStorage.getItem(K()) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function gl(a) { try { localStorage.setItem(K(), JSON.stringify(a)); } catch (e) {} pintar(); }
  function sinLeer() { return leer().filter(function (n) { return !n.leida; }).length; }
  function guardar(titulo, cuerpo, imagen, enlace, ts) {
    if (!tel()) return;
    ts = ts || Date.now();
    const a = leer();
    for (let i = 0; i < a.length; i++) if (a[i].titulo === titulo && a[i].cuerpo === cuerpo && Math.abs(a[i].ts - ts) < 120000) return;
    a.push({ titulo: titulo, cuerpo: cuerpo, imagen: imagen || "", enlace: enlace || "", ts: ts, leida: false });
    a.sort(function (x, y) { return y.ts - x.ts; });
    gl(a.slice(0, MAX));
  }
  function el(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function tiempo(ts) {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return "ahora";
    if (s < 3600) return "hace " + Math.floor(s / 60) + " min";
    if (s < 86400) return "hace " + Math.floor(s / 3600) + " h";
    return new Date(ts).toLocaleDateString("es", { day: "numeric", month: "short" });
  }

  /* avisos que la web muestra con la app abierta */
  try {
    const orig = ServiceWorkerRegistration.prototype.showNotification;
    ServiceWorkerRegistration.prototype.showNotification = function (t, o) {
      try { o = o || {}; guardar(String(t || "LLEVARI"), String(o.body || ""), o.image || "", ""); } catch (e) {}
      return orig.apply(this, arguments);
    };
  } catch (e) {}

  /* avisos que llegaron con la app cerrada y siguen en la barra del celular */
  function revisarBandeja() {
    if (!tel() || !navigator.serviceWorker) return;
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg || !reg.getNotifications) return;
      return reg.getNotifications().then(function (ns) {
        ns.forEach(function (n) { guardar(n.title || "LLEVARI", n.body || "", n.image || "", "", n.timestamp || Date.now()); });
      });
    }).catch(function () {});
  }

  function lista() {
    const l = document.getElementById("llvNList");
    if (!l) return;
    var sig = JSON.stringify(leer().map(function (n) { return [n.titulo, n.cuerpo, n.ts, n.leida]; })); if (l.dataset.sig === sig) { if (l.firstChild) return; } l.dataset.sig = sig; l.textContent = "";
    const a = leer();
    if (!a.length) { l.appendChild(el("div", "llv-nvacio", "No tienes notificaciones")); return; }
    a.forEach(function (n, i) {
      const it = el("div", "llv-nitem" + (n.leida ? "" : " nueva"));
      if (/^https?:/i.test(n.imagen || "")) { const im = el("img", "llv-nimg"); im.src = n.imagen; im.alt = ""; it.appendChild(im); }
      const c = el("div", "llv-ncuerpo");
      c.appendChild(el("div", "llv-ntit", n.titulo || "LLEVARI"));
      c.appendChild(el("div", "llv-ntxt", n.cuerpo || ""));
      c.appendChild(el("div", "llv-nhora", tiempo(n.ts)));
      const d = el("button", "llv-ndel", "");
      d.onclick = function (e) { e.stopPropagation(); const b = leer(); b.splice(i, 1); gl(b); };
      it.appendChild(c);
      it.appendChild(d);
      it.onclick = function () {
        const b = leer();
        if (b[i]) { b[i].leida = true; gl(b); }
        if (window.llvVerNotif) window.llvVerNotif(n);
      };
      l.appendChild(it);
    });
  }

  function pintar() {
    const bd = document.getElementById("llvNBadge");
    if (bd) { const n = sinLeer(); bd.textContent = n > 9 ? "9+" : String(n); bd.classList.toggle("hidden", !n); }
    const p = document.getElementById("llvNotifPanel");
    if (p && !p.classList.contains("hidden")) lista();
  }

  function cerrar() { const p = document.getElementById("llvNotifPanel"); if (p) p.classList.add("hidden"); }

  function abrir() {
    let p = document.getElementById("llvNotifPanel");
    if (!p) {
      p = el("div", "llv-npanel");
      p.id = "llvNotifPanel";
      const top = el("div", "llv-ntop");
      const bt = el("button", "llv-nbtxt", "Borrar todas");
      bt.onclick = function () { gl([]); };
      const x = el("button", "llv-nx", "");
      x.onclick = cerrar;
      top.appendChild(el("h3", null, "Notificaciones"));
      top.appendChild(bt);
      top.appendChild(x);
      const l = el("div", "llv-nlist");
      l.id = "llvNList";
      p.appendChild(top);
      p.appendChild(l);
      document.body.appendChild(p);
    }
    p.classList.remove("hidden");
    revisarBandeja();
    var lx = document.getElementById("llvNList"); if (lx) lx.dataset.sig = ""; lista();
  }

  function crearCampana() {
    if (document.getElementById("btnHeaderNotifs")) return;
    const cont = document.querySelector(".header-actions");
    if (!cont) return;
    const b = el("button", "circle-btn", "🔔");
    b.id = "btnHeaderNotifs";
    b.setAttribute("aria-label", "Notificaciones");
    const bd = el("span", "llv-nbadge hidden");
    bd.id = "llvNBadge";
    b.appendChild(bd);
    b.onclick = abrir;
    cont.insertBefore(b, document.getElementById("btnHeaderConfig"));
    pintar();
  }

  crearCampana();
  window.addEventListener("storage", pintar);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { pintar(); revisarBandeja(); } });
  try { auth.onAuthStateChanged(function (u) { cerrar(); setTimeout(function () { pintar(); if (u) revisarBandeja(); }, 4000); }); } catch (e) {}
  setTimeout(function () { pintar(); revisarBandeja(); }, 4000);
})();

/* LLV-NOTIFS-SW: pasa a la bandeja los avisos que recibió el service worker */
(function () {
  const MAX = 50;
  function tel() { try { return miTelefono || ""; } catch (e) { return ""; } }
  function drenar() {
    const t = tel();
    if (!t || !window.indexedDB) return;
    try {
      const r = indexedDB.open("llv_notifs_sw", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("cola", { autoIncrement: true }); };
      r.onsuccess = function () {
        const db0 = r.result;
        try {
          const tx = db0.transaction("cola", "readwrite");
          const st = tx.objectStore("cola");
          const rq = st.getAll();
          rq.onsuccess = function () {
            const nuevos = rq.result || [];
            if (!nuevos.length) return;
            st.clear();
            try {
              const k = "llv_notifs_" + t;
              let a = [];
              try { a = JSON.parse(localStorage.getItem(k) || "[]"); if (!Array.isArray(a)) a = []; } catch (e) { a = []; }
              nuevos.forEach(function (n) {
                for (let i = 0; i < a.length; i++) if (a[i].titulo === n.titulo && a[i].cuerpo === n.cuerpo && Math.abs(a[i].ts - n.ts) < 120000) return;
                a.push({ titulo: n.titulo, cuerpo: n.cuerpo, imagen: n.imagen || "", enlace: n.enlace || "", ts: n.ts, leida: false });
              });
              a.sort(function (x, y) { return y.ts - x.ts; });
              localStorage.setItem(k, JSON.stringify(a.slice(0, MAX)));
              window.dispatchEvent(new Event("storage"));
            } catch (e) {}
          };
          tx.oncomplete = function () { db0.close(); };
        } catch (e) { try { db0.close(); } catch (e2) {} }
      };
    } catch (e) {}
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") drenar(); });
  document.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest("#btnHeaderNotifs")) drenar(); }, true);
  try { auth.onAuthStateChanged(function () { setTimeout(drenar, 4000); }); } catch (e) {}
  setTimeout(drenar, 4000);
})();

/* LLV-SALIR-AJUSTES: botón "Cerrar sesión" en la pantalla de ajustes nueva */
(function () {
  const prev = abrirAjustes;
  abrirAjustes = function () {
    prev.apply(this, arguments);
    try {
      const m = document.getElementById("modalAjustes");
      const card = m && m.querySelector(".dialog-card.aj-mod");
      const eli = document.getElementById("ajEli");
      if (!card || !eli || document.getElementById("ajSalir")) return;
      const b = document.createElement("button");
      b.id = "ajSalir";
      b.className = "aj-row";
      b.innerHTML = '<span class="aj-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M16 8l4 4-4 4M20 12H9"/></svg></span><span class="aj-txt"><b>Cerrar sesión</b><small>Salir de esta cuenta</small></span><span class="aj-chev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></span>';
      b.onclick = function () {
        if (!confirm("¿Cerrar sesión?")) return;
        m.classList.add("hidden");
        auth.signOut();
        localStorage.clear();
        miTelefono = "";
        mostrarPantallaLogin();
      };
      eli.parentNode.insertBefore(b, eli);
    } catch (e) {}
  };
  const bc = document.getElementById("btnHeaderConfig");
  if (bc) bc.onclick = abrirAjustes;
})();


/* LLV-PERMISOS: pide los permisos necesarios al primer toque con sesión iniciada */
(function () {
  var hecho = false;
  function pedir() {
    if (hecho || !miTelefono || !auth.currentUser) return;
    hecho = true;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    try {
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission().then(function () { llvPushRegistrar(); }).catch(function () {});
      } else { llvPushRegistrar(); }
    } catch (e) {}
    try {
      if (navigator.permissions && navigator.geolocation) {
        navigator.permissions.query({ name: "geolocation" }).then(function (r) {
          if (r.state === "prompt") setTimeout(function () { navigator.geolocation.getCurrentPosition(function () {}, function () {}, { timeout: 10000 }); }, 2500);
        }).catch(function () {});
      }
    } catch (e) {}
  }
  document.addEventListener("pointerdown", pedir, true);
})();

/* LLV-BATERIA: guía única para quitar la optimización de batería (Android) */
(function () {
  if (!/android/i.test(navigator.userAgent)) return;
  function mostrar() {
    if (document.getElementById("llvBatGuia")) return;
    var g = document.createElement("div");
    g.id = "llvBatGuia";
    g.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;padding:18px";
    var c = document.createElement("div");
    c.style.cssText = "background:#fff;color:#111;border-radius:20px;padding:22px 18px;max-width:340px;width:100%;text-align:left;font:600 15px/1.45 system-ui,sans-serif";
    c.innerHTML = "<div style='font-size:19px;font-weight:800;text-align:center;margin-bottom:12px'>🔔 Para recibir tus avisos</div>"
      + "<div style='margin-bottom:10px;font-weight:500'>Si tu celular duerme la app, no te llegarán los avisos de tu pedido. Haz esto una vez:</div>"
      + "<div style='margin-bottom:10px'>1️⃣ Mantén presionado el ícono de <b>Chrome</b> (o de Llevari) y toca <b>ⓘ Información de la app</b>.</div>"
      + "<div style='margin-bottom:10px'>2️⃣ Entra a <b>Batería</b> y elige <b>Sin restricciones</b>.</div>"
      + "<div style='margin-bottom:16px'>3️⃣ En Samsung: <b>Ajustes › Batería › Límites de uso en segundo plano</b> y quita Chrome de <b>Apps en suspensión</b>.</div>";
    var ok = document.createElement("button");
    ok.textContent = "Listo, ya lo hice";
    ok.style.cssText = "width:100%;background:#0033ff;color:#fff;border:0;border-radius:12px;padding:12px;margin-bottom:8px;font:700 15px system-ui,sans-serif";
    ok.onclick = function () { try { localStorage.setItem("llv_bat_ok", "1"); } catch (e) {} g.remove(); };
    var lu = document.createElement("button");
    lu.textContent = "Recordármelo después";
    lu.style.cssText = "width:100%;background:#eef2ff;color:#0033ff;border:0;border-radius:12px;padding:12px;font:700 14px system-ui,sans-serif";
    lu.onclick = function () { try { localStorage.setItem("llv_bat_luego", String(Date.now())); } catch (e) {} g.remove(); };
    c.appendChild(ok); c.appendChild(lu); g.appendChild(c); document.body.appendChild(g);
  }
  setInterval(function () {
    try {
      if (localStorage.getItem("llv_bat_ok")) return;
      if (Date.now() - Number(localStorage.getItem("llv_bat_luego") || 0) < 3 * 86400000) return;
      if (!miTelefono || !auth.currentUser) return;
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      if (document.getElementById("llvAlertOverlay") && !document.getElementById("llvAlertOverlay").classList.contains("hidden")) return;
      mostrar();
    } catch (e) {}
  }, 6000);
})();

/* LLV-NOTIFS-PERSIST: las notificaciones solo se borran con los botones de borrar */
(function () {
  try {
    const orig = Storage.prototype.clear;
    Storage.prototype.clear = function () {
      if (this !== window.localStorage) return orig.call(this);
      const keep = [];
      try { for (let i = 0; i < this.length; i++) { const k = this.key(i); if (k && k.indexOf("llv_notifs_") === 0) keep.push([k, this.getItem(k)]); } } catch (e) {}
      orig.call(this);
      keep.forEach(function (p) { try { window.localStorage.setItem(p[0], p[1]); } catch (e) {} });
    };
  } catch (e) {}
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  document.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest(".llv-nbtxt") && !confirm("¿Borrar todas las notificaciones?")) {
      e.stopPropagation(); e.preventDefault();
    }
  }, true);
})();

/* LLV-NOTIFS-CONFIRMAR-X: pide confirmación al borrar un aviso con la ✕ */
document.addEventListener("click", function (e) {
  if (e.target && e.target.closest && e.target.closest(".llv-ndel") && !confirm("¿Borrar esta notificación?")) {
    e.stopPropagation(); e.preventDefault();
  }
}, true);

/* LLV-CARGA-ANDROID: carga inteligente solo en Android (ubicaciones y pedidos): muestra lo guardado al instante y solo repinta si hay cambios */
(function () {
  window.llvAndroid = /android/i.test(navigator.userAgent);
  window._llvCritico = 0;
  function llvUtil(v) { return !!v && (v.exists === true || v.empty === false); }
  function llvFin() {
    window._llvCritico = Math.max(0, (window._llvCritico || 1) - 1);
    if (!window._llvCritico && typeof siguienteProd === "function") { try { siguienteProd(); } catch (e) {} }
  }
  window.llvGetCrit = function (ref, ms) {
    if (!window.llvAndroid) return ref.get();
    ms = ms || 3500;
    window._llvCritico = (window._llvCritico || 0) + 1;
    return new Promise(function (resolve, reject) {
      let listo = false, t1 = null, t2 = null;
      const limpiar = function () { clearTimeout(t1); clearTimeout(t2); };
      const ok = function (v) { if (!listo) { listo = true; limpiar(); resolve(v); } };
      const ko = function (e) { if (!listo) { listo = true; limpiar(); reject(e); } };
      const cache = function () {
        return ref.get({ source: "cache" }).then(function (v) { return llvUtil(v) ? v : Promise.reject(new Error("SIN_CACHE")); });
      };
      t1 = setTimeout(function () { cache().then(ok, function () {}); }, ms);
      t2 = setTimeout(function () { ko(new Error("TIMEOUT")); }, 15000);
      ref.get({ source: "server" }).then(ok, function (e) { cache().then(ok, function () { ko(e); }); });
    }).then(function (v) { llvFin(); return v; }, function (e) { llvFin(); throw e; });
  };
  window.llvHistLeer = function () { try { return JSON.parse(localStorage.getItem("llv_histfin") || "{}") || {}; } catch (e) { return {}; } };
  window.llvHistGuardar = function () {
    if (!window.llvAndroid) return;
    try {
      const h = window._histFin || {}, o = {};
      Object.keys(h).slice(-40).forEach(function (k) { o[k] = h[k]; });
      localStorage.setItem("llv_histfin", JSON.stringify(o));
    } catch (e) {}
  };
  if (!window.llvAndroid) return;
  window._histFin = window._histFin || window.llvHistLeer();

  // ---- Mis ubicaciones: sale al instante con lo guardado y solo se repinta si algo cambió ----
  function firmaDirs(d) {
    try { return JSON.stringify((d || []).map(function (x) { return [x && x.etiqueta, x && x.desc, x && x.lat, x && x.lon]; })); } catch (e) { return ""; }
  }
  window.llvUbiRapido = async function () {
    const modal = document.getElementById("modalSelectorUbicaciones");
    const list = document.getElementById("listaMisUbicaciones");
    if (!modal || !list) return;
    modal.classList.remove("hidden");
    list.style.cssText = "max-height:40vh;overflow-y:auto;margin-bottom:12px";
    const clave = "llv_dirs_" + miTelefono;
    let local = null;
    try { local = JSON.parse(localStorage.getItem(clave) || "null"); } catch (e) {}
    function pintar(dirs) {
      list.innerHTML = "";
      const validas = dirs.map(function (d, i) { return { d: d, i: i }; }).filter(function (x) { return x.d && x.d.lat && x.d.lon; });
      if (!validas.length) { list.innerHTML = '<p class="sub-muted">Aún no tienes ubicaciones guardadas.</p>'; return; }
      validas.forEach(function (x) {
        const d = x.d, i = x.i;
        const sel = Math.abs(d.lat - miLat) < 0.0001 && Math.abs(d.lon - miLon) < 0.0001;
        const ico = d.etiqueta === "Casa" ? "🏠" : d.etiqueta === "Trabajo" ? "💼" : "📍";
        const item = document.createElement("div");
        item.className = "card card-row";
        item.style.cssText = "padding:10px 14px;margin-bottom:10px;border:" + (sel ? "2px solid var(--c-primary)" : "1px solid #E4DEF5") + ";background:" + (sel ? "var(--c-primary-light)" : "#fff");
        item.innerHTML = '<input type="radio" ' + (sel ? "checked" : "") + ' style="accent-color: var(--c-primary); margin-right: 12px; pointer-events:none" /><div style="flex:1"><h4 style="font-size:15px">' + ico + " " + esc(d.etiqueta) + "</h4>" + (d.desc ? '<p class="sub-muted">' + esc(d.desc) + "</p>" : "") + "</div>";
        item.onclick = function () { modal.classList.add("hidden"); seleccionarUbicacion(d.lat, d.lon, d.etiqueta, d.desc, i); };
        list.appendChild(item);
      });
    }
    if (local) pintar(local); else list.innerHTML = '<p class="sub-muted">Cargando...</p>';
    try {
      const doc = await llvGetCrit(db.collection("clientes").doc(miTelefono), 3000);
      const dirs = doc.exists ? (doc.data().direcciones || []) : [];
      try { localStorage.setItem(clave, JSON.stringify(dirs)); } catch (e) {}
      if (!local || firmaDirs(dirs) !== firmaDirs(local)) pintar(dirs);
    } catch (e) {
      if (!local) list.innerHTML = '<p class="sub-muted" style="color:#DC2626">No se pudieron cargar tus ubicaciones.</p><button class="btn btn-primary" style="margin-top:8px" onclick="mostrarSelectorUbicaciones()">Reintentar</button>';
    }
  };

  // ---- Pedidos (En proceso / Historial): al instante, sin recargar si no hay cambios ----
  const PED = { tel: null, rows: null, firma: "", ts: 0, vuelo: null };
  function firmaPed(rows) {
    return rows.map(function (x) { return x.d.pId + ":" + x.es + ":" + (x.r.total || 0) + ":" + (x.r.id_numerico || 0); }).sort().join("|");
  }
  function leerLocal() {
    try {
      const g = JSON.parse(localStorage.getItem("llv_pedidos") || "null");
      if (g && g.tel === miTelefono && Array.isArray(g.rows)) { PED.rows = g.rows; PED.firma = firmaPed(g.rows); }
    } catch (e) {}
  }
  function guardarLocal() {
    try {
      const act = PED.rows.filter(function (x) { return !x.fin; });
      const fin = PED.rows.filter(function (x) { return x.fin; }).sort(function (a, b) { return (b.r.id_numerico || 0) - (a.r.id_numerico || 0); }).slice(0, 40);
      localStorage.setItem("llv_pedidos", JSON.stringify({ tel: miTelefono, rows: act.concat(fin) }));
    } catch (e) {}
  }
  function pintarPed() {
    const c = document.getElementById("listContHistorial");
    if (!c || !PED.rows) return;
    const miFiltro = filtroPedidos;
    const llave = miFiltro + "|" + PED.firma;
    if (c.getAttribute("data-llv") === llave && c.firstChild) return;
    c.setAttribute("data-llv", llave);
    const filas = PED.rows.filter(function (x) { return miFiltro === 0 ? !x.fin : x.fin; });
    c.innerHTML = "";
    if (!filas.length) {
      c.innerHTML = '<div class="empty-box"><p>' + (miFiltro === 0 ? "No tienes pedidos en curso ahora." : "Aún no tienes pedidos finalizados.") + "</p></div>";
      return;
    }
    filas.sort(function (a, b) { return (b.r.id_numerico || 0) - (a.r.id_numerico || 0); });
    filas.forEach(function (x) {
      const r = x.r, et = etiquetaEstado(x.es);
      const card = document.createElement("div");
      card.className = "card card-row";
      card.style.margin = "0 0 12px";
      card.style.cursor = "pointer";
      card.innerHTML = '<div style="flex:1;min-width:0"><h4 style="font-size:15px">' + esc(r.restaurante_nombre) + " • L. " + Number(r.total || 0).toFixed(2) + '</h4><p class="sub-muted" style="white-space:pre-line;margin:3px 0 8px">' + esc(r.nombre_plato) + '</p><span style="font-size:12px;font-weight:700;color:' + et[1] + '">' + et[0] + '</span></div><span style="font-size:18px;color:var(--c-primary)">➔</span>';
      card.onclick = function () {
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
  function refrescarPed() {
    if (PED.vuelo) return PED.vuelo;
    PED.vuelo = (async function () {
      const snap = await llvGetCrit(db.collection("clientes").doc(miTelefono).collection("mis_pedidos"), 3500);
      const hist = window._histFin || {};
      const previos = {};
      (PED.rows || []).forEach(function (x) { previos[x.d.pId] = x; });
      const res = await Promise.all(snap.docs.map(async function (doc) {
        const d = doc.data();
        if (!d.rId || !d.pId) return null;
        if (hist[d.pId]) return { d: d, r: hist[d.pId] };
        try {
          const r = await llvGetCrit(db.collection("restaurantes").doc(d.rId).collection("pedidos").doc(d.pId), 3500);
          if (!r.exists) return null;
          const rd = r.data();
          if (ESTADOS_FINALES.includes(String(rd.estado || "NUEVO").toUpperCase())) { (window._histFin = window._histFin || {})[d.pId] = rd; llvHistGuardar(); }
          return { d: d, r: rd };
        } catch (e) { return previos[d.pId] ? { d: d, r: previos[d.pId].r } : null; }
      }));
      const rows = res.filter(Boolean).map(function (x) {
        const es = String(x.r.estado || "NUEVO").toUpperCase();
        return Object.assign(x, { es: es, fin: ESTADOS_FINALES.includes(es) });
      });
      PED.ts = Date.now();
      const f = firmaPed(rows);
      if (!PED.rows || f !== PED.firma) { PED.rows = rows; PED.firma = f; guardarLocal(); pintarPed(); }
    })().finally(function () { PED.vuelo = null; });
    return PED.vuelo;
  }
  window.llvPedidosRapido = function () {
    const c = document.getElementById("listContHistorial");
    if (!c) return;
    if (PED.tel !== miTelefono) { PED.tel = miTelefono; PED.rows = null; PED.firma = ""; PED.ts = 0; }
    if (!PED.rows) leerLocal();
    if (PED.rows) pintarPed();
    else { c.setAttribute("data-llv", ""); c.innerHTML = '<div class="empty-box"><p>Cargando pedidos...</p></div>'; }
    if (!PED.rows || Date.now() - PED.ts > 6000) {
      return refrescarPed().catch(function () {
        if (!PED.rows) { c.setAttribute("data-llv", ""); c.innerHTML = '<div class="empty-box"><p>No se pudieron cargar tus pedidos.</p><button class="btn btn-primary" style="margin-top:10px" onclick="cargarHistorial()">Reintentar</button></div>'; }
      });
    }
  };
  setInterval(function () {
    try {
      if (document.hidden || typeof tabActualIndex === "undefined" || tabActualIndex !== 2) return;
      if (PED.rows && PED.rows.some(function (x) { return !x.fin; })) refrescarPed().catch(function () {});
    } catch (e) {}
  }, 12000);
  document.addEventListener("visibilitychange", function () {
    try { if (!document.hidden && typeof tabActualIndex !== "undefined" && tabActualIndex === 2 && PED.rows) { PED.ts = 0; window.llvPedidosRapido(); } } catch (e) {}
  });
  ["pedirDesdeCarrito", "cancelarPedidoActivo"].forEach(function (n) {
    const o = window[n];
    if (typeof o !== "function") return;
    window[n] = function () {
      const r = o.apply(this, arguments);
      PED.ts = 0;
      Promise.resolve(r).then(function () {
        PED.ts = 0;
        try { if (typeof tabActualIndex !== "undefined" && tabActualIndex === 2) window.llvPedidosRapido(); } catch (e) {}
      }, function () {});
      return r;
    };
  });
})();
/* /LLV-CARGA-ANDROID */




/* LLV-TUT */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function LS(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function mainVisible() { var m = $("layoutAppMain"); return !!m && !m.classList.contains("hidden"); }
  function modalAbierto() { var m = $("modalPlatoPro"); return !!m && !m.classList.contains("hidden"); }
  function nCarrito() { try { return leerCarrito().length; } catch (e) { return 0; } }
  function okCard(el) { var r = el.getBoundingClientRect(); return r.width > 30 && r.height > 30 && r.top >= 56 && r.top < window.innerHeight - 150 && r.left >= -2 && r.right <= window.innerWidth + 2; }
  function okBtn(el) { var r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20 && r.bottom > 0 && r.top < window.innerHeight; }
  function primero(sel, ok, filtro) {
    var l = document.querySelectorAll(sel);
    for (var i = 0; i < l.length; i++) { if (ok(l[i]) && (!filtro || filtro(l[i]))) return l[i]; }
    return null;
  }
  function preciosC() {
    try {
      var d = currentDishData, km = kmHaciaSync(d.rLat, d.rLon);
      var b = Number(currentDishBasePrice) || 0, e = Number(currentDishExtra) || 0, out = [];
      for (var q = 1; q <= 3; q++) {
        var sub = Math.round((b + e) * q), t = calcularTarifa(km, sub, e * q);
        out.push((sub + t.aumento) / q);
      }
      return out;
    } catch (x) { return null; }
  }
  function hayDescuento() {
    var p = preciosC();
    return p ? p[1] < p[0] - 0.005 : true;
  }
  function demoDescuento() {
    var p = preciosC();
    if (!p || !(p[1] < p[0] - 0.005)) return "";
    var m = function (x) { return "L. " + x.toFixed(2); };
    var fila = function (q, precio, base) {
      return '<div class="llvd-fila' + (base ? "" : " baja") + '"><span class="llvd-q">－ ' + q + ' ＋</span><span class="llvd-p">' + m(precio) + (q > 1 ? " c/u" : "") + '</span>' +
        (base ? "" : '<span class="llvd-d">⬇ −' + m(p[0] - precio) + '</span>') + '</div>';
    };
    return '<div class="llvd"><div class="llvd-cab">ASÍ SE VE EN TU PANTALLA</div>' + fila(1, p[0], true) + fila(2, p[1], false) + (p[2] < p[1] - 0.005 ? fila(3, p[2], false) : "") + '</div>';
  }
  var PASOS = [
    { t: "¡Te enseño a pedir! 🛵", x: "Paso 1: toca un local que diga 🟢 ABIERTO", modo: "tocar", modal: false,
      find: function () { return primero(".rest-card-big", okCard, function (c) { return !!c.querySelector(".badge-status.abierto"); }); } },
    { t: "Muy bien 👏", x: "Paso 2: toca el platillo que quieras 😋", modo: "tocar", modal: false,
      find: function () { return primero(".product-row-card", okCard); } },
    { t: "Elige cuántos", x: "Paso 3: toca ＋ para pedir más de uno 👆", modo: "tocar", modal: true,
      find: function () { return primero("#btnDishPlus", okBtn); } },
    { t: "💸 Aquí verás cómo baja el precio si compras más de una unidad", x: "Cada vez que subes la cantidad, cada unidad te sale más barata. Mira cómo se ve:", modo: "sig", modal: true,
      demo: demoDescuento,
      skip: function () { return !hayDescuento(); },
      find: function () { return primero("#modalDishPrice", okBtn); } },
    { t: "Para pedir más cosas 🛒", x: "Paso 4: «Agregar» guarda este platillo en tu carrito", modo: "sig", modal: true,
      find: function () { return primero("#btnDishAddToCart", okBtn); } },
    { t: "Para pedir solo esto ✅", x: "Después abre tu carrito para hacer el pedido", modo: "sig", modal: true,
      find: function () { return primero("#btnDishOrderNow", okBtn); } },
    { t: "¡Último paso! 🎯", x: "Cuando termines de agregar, toca 🛒 Carrito para revisar y confirmar tu pedido", modo: "tocar", modal: false, carrito: true,
      find: function () { return primero('.nav-item[data-tab="1"]', okBtn); } }
  ];
  var paso = parseInt(LS("llv_tut_paso"), 10) || 0;
  var D = null, cur = { el: null, modo: "" }, mostrado = -1;

  function armar() {
    if (D) return D;
    var o = document.createElement("div");
    o.id = "llvTut"; o.className = "llvt hidden";
    o.innerHTML = '<div class="llvt-b"></div><div class="llvt-b"></div><div class="llvt-b"></div><div class="llvt-b"></div>' +
      '<div class="llvt-cover"></div><div class="llvt-ring"></div><div class="llvt-hand">👆</div>' +
      '<div class="llvt-bubble"><div class="llvt-tit"></div><div class="llvt-tx"></div><div class="llvt-demo"></div>' +
      '<div class="llvt-pie"><span class="llvt-dots"></span><button type="button" class="llvt-skip">Saltar</button><button type="button" class="llvt-next">Siguiente ▶</button></div></div>';
    document.body.appendChild(o);
    D = {
      o: o, b: o.querySelectorAll(".llvt-b"), cov: o.querySelector(".llvt-cover"), ring: o.querySelector(".llvt-ring"),
      hand: o.querySelector(".llvt-hand"), bub: o.querySelector(".llvt-bubble"), tit: o.querySelector(".llvt-tit"),
      tx: o.querySelector(".llvt-tx"), demo: o.querySelector(".llvt-demo"), dots: o.querySelector(".llvt-dots"), sk: o.querySelector(".llvt-skip"), nx: o.querySelector(".llvt-next")
    };
    D.sk.onclick = function () { terminar(false); };
    D.nx.onclick = function () { avanzar(); };
    return D;
  }
  function ocultar() { if (D) D.o.classList.add("hidden"); cur.el = null; }
  function avanzar() {
    paso++; LS("llv_tut_paso", String(paso)); mostrado = -1;
    if (paso >= PASOS.length) terminar(true); else ocultar();
  }
  function terminar(ok) {
    LS("llv_tut_fin", "1"); ocultar();
    if (ok && typeof toast === "function") toast("🎉 ¡Listo! Ya sabes pedir");
  }
  function px(e, l, t, w, h) { e.style.left = l + "px"; e.style.top = t + "px"; e.style.width = w + "px"; e.style.height = h + "px"; }
  function poner(el, s) {
    var d = armar(), W = window.innerWidth, H = window.innerHeight, r = el.getBoundingClientRect(), p = 8;
    var x1 = Math.max(0, r.left - p), y1 = Math.max(0, r.top - p), x2 = Math.min(W, r.right + p), y2 = Math.min(H, r.bottom + p);
    var clave = paso + "|" + (s.demo ? String(currentDishData && currentDishData.plato) : "");
    if (mostrado !== clave) {
      mostrado = clave;
      d.tit.textContent = s.t; d.tx.textContent = s.x;
      d.demo.innerHTML = s.demo ? s.demo() : "";
      var h = ""; for (var i = 0; i < PASOS.length; i++) h += '<i class="' + (i === paso ? "on" : (i < paso ? "ok" : "")) + '"></i>';
      d.dots.innerHTML = h;
      d.nx.style.display = s.modo === "sig" ? "" : "none";
      d.cov.style.display = s.modo === "sig" ? "block" : "none";
    }
    d.o.classList.remove("hidden");
    px(d.b[0], 0, 0, W, y1); px(d.b[1], 0, y2, W, H - y2); px(d.b[2], 0, y1, x1, y2 - y1); px(d.b[3], x2, y1, W - x2, y2 - y1);
    px(d.ring, x1, y1, x2 - x1, y2 - y1); px(d.cov, x1, y1, x2 - x1, y2 - y1);
    d.bub.classList.remove("compacto");
    var bh = d.bub.offsetHeight || 150, hx = Math.min(W - 44, Math.max(4, (x1 + x2) / 2 - 20));
    var abajo = H - y2, arriba = y1;
    if (abajo < bh + 54 && arriba < bh + 54 && Math.max(abajo, arriba) < bh + 8) { d.bub.classList.add("compacto"); bh = d.bub.offsetHeight || bh; }
    d.hand.style.left = hx + "px";
    if (abajo >= bh + 54) { d.hand.textContent = "👆"; d.hand.style.top = (y2 + 2) + "px"; d.bub.style.top = (y2 + 46) + "px"; }
    else if (arriba >= bh + 54) { d.hand.textContent = "👇"; d.hand.style.top = (y1 - 44) + "px"; d.bub.style.top = (y1 - 46 - bh) + "px"; }
    else {
      d.hand.textContent = "👆"; d.hand.style.top = (y1 + (y2 - y1) * 0.5 - 6) + "px"; d.hand.style.left = Math.min(W - 44, Math.max(4, x2 - 56)) + "px";
      d.bub.style.top = (abajo >= arriba ? Math.min(H - bh - 8, y2 + 8) : Math.max(8, y1 - bh - 8)) + "px";
    }
    cur.el = el; cur.modo = s.modo;
  }
  function tick() {
    try {
      if (LS("llv_tut_fin") === "1") { ocultar(); return; }
      if (paso >= PASOS.length) { terminar(true); return; }
      if (!mainVisible() || document.documentElement.classList.contains("llv-boot")) { ocultar(); return; }
      var tc = $("tabCarrito");
      var s = PASOS[paso];
      if (s.carrito && tc && tc.classList.contains("active")) { terminar(true); return; }
      if (s.modal !== modalAbierto() || (s.carrito && nCarrito() < 1)) { ocultar(); return; }
      if (s.skip && s.skip()) { avanzar(); return; }
      var el = s.find();
      if (!el) { ocultar(); return; }
      poner(el, s);
    } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    if (!cur.el || cur.modo !== "tocar") return;
    if (cur.el.contains(e.target)) { var pp = paso; setTimeout(function () { if (paso === pp) avanzar(); }, 60); }
  }, true);

  function reiniciar() {
    LS("llv_tut_fin", "0"); paso = 0; mostrado = -1;
    for (var i = 0; i < PASOS.length; i++) {
      var s = PASOS[i];
      if (s.modal === modalAbierto() && (!s.carrito || nCarrito() > 0) && s.find()) { paso = i; break; }
    }
    LS("llv_tut_paso", String(paso));
  }
  function ponerBoton() {
    var ac = document.querySelector("#headerBar .header-actions");
    if (!ac || $("btnHeaderGuia")) return;
    var b = document.createElement("button");
    b.id = "btnHeaderGuia"; b.type = "button"; b.className = "circle-btn";
    b.textContent = "❓"; b.setAttribute("aria-label", "Ver tutorial");
    b.onclick = reiniciar;
    ac.insertBefore(b, $("btnHeaderConfig") || ac.firstChild);
  }
  function ponerBarra() {
    var main = $("layoutAppMain");
    if (!main || $("llvBarraCarrito")) return;
    var b = document.createElement("button");
    b.id = "llvBarraCarrito"; b.type = "button"; b.className = "llvb hidden";
    b.onclick = function () { var n = document.querySelector('.nav-item[data-tab="1"]'); if (n) n.click(); };
    main.appendChild(b);
  }
  function barra() {
    var b = $("llvBarraCarrito"); if (!b) return;
    var n = nCarrito(), ini = $("tabInicio") && $("tabInicio").classList.contains("active");
    if (mainVisible() && n > 0 && ini) { b.textContent = "🛒 Ver mi carrito y pedir (" + n + ")"; b.classList.remove("hidden"); }
    else b.classList.add("hidden");
  }
  setInterval(function () { try { ponerBoton(); ponerBarra(); barra(); } catch (e) {} }, 800);
  setInterval(tick, 1000);
})();
/* /LLV-TUT */

/* LLV-NOTIF-DET */
window.llvVerNotif = function (n) {
  try {
    var old = document.getElementById("llvNDet"); if (old) old.remove();
    var o = document.createElement("div"); o.id = "llvNDet"; o.className = "llv-ndet";
    var c = document.createElement("div"); c.className = "llv-ndet-card";
    if (/^https?:/i.test(n.imagen || "")) { var im = document.createElement("img"); im.src = n.imagen; im.alt = ""; c.appendChild(im); }
    var t = document.createElement("div"); t.className = "llv-ndet-tit"; t.textContent = n.titulo || "LLEVARI"; c.appendChild(t);
    var x = document.createElement("div"); x.className = "llv-ndet-txt"; x.textContent = n.cuerpo || ""; c.appendChild(x);
    var f = document.createElement("div"); f.className = "llv-ndet-fecha";
    f.textContent = new Date(n.ts).toLocaleString("es", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); c.appendChild(f);
    var bs = document.createElement("div"); bs.className = "llv-ndet-bs";
    if (/^https?:/i.test(n.enlace || "")) {
      var a = document.createElement("button"); a.type = "button"; a.className = "llv-ndet-ir"; a.textContent = "Abrir";
      a.onclick = function () { window.open(n.enlace, "_blank"); }; bs.appendChild(a);
    }
    var k = document.createElement("button"); k.type = "button"; k.className = "llv-ndet-ok"; k.textContent = "Cerrar";
    k.onclick = function () { o.remove(); }; bs.appendChild(k);
    c.appendChild(bs); o.appendChild(c);
    o.addEventListener("click", function (e) { if (e.target === o) o.remove(); });
    document.body.appendChild(o);
  } catch (e) {}
};
/* /LLV-NOTIF-DET */

/* LLV-ATRAS-PLATO */
document.addEventListener("click", function (e) {
  if (!window.llvDesdePlato) return;
  if (!e.target.closest("#btnVolverServicio")) return;
  window.llvDesdePlato = 0;
  setTimeout(function () {
    document.getElementById("modalPlatoPro").classList.remove("hidden");
  }, 0);
}, true);

document.getElementById("btnDishAddToCart").addEventListener("click", function () {
  setTimeout(function () {
    if (document.getElementById("modalPlatoPro").classList.contains("hidden")) document.getElementById("btnHeaderCarrito").click();
  }, 50);
});

/* ===== Carrito como la app ===== */
(function () {
  var reemplazo = null;
  var st = document.createElement("style");
  st.textContent = "#contCarrito .llc-top{display:flex;align-items:center;gap:18px;font-size:21px;font-weight:800;margin:4px 0 20px}#contCarrito .llc-rest{color:#6C8BFF;font-size:22px;font-weight:800;margin:0 0 12px}#contCarrito .llc-card{display:flex;gap:12px;align-items:center;background:#F1F5F9;border-radius:24px;padding:12px;margin-bottom:12px}#contCarrito .llc-img{width:82px;height:82px;border-radius:16px;object-fit:cover;flex:none}#contCarrito .llc-info{flex:1;min-width:0}#contCarrito .llc-line{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px}#contCarrito button{font-family:inherit;border:0;background:none;color:inherit;cursor:pointer}#contCarrito .llc-qty{display:flex;align-items:center;background:rgba(127,127,127,.15);border-radius:20px}#contCarrito .llc-qty button{width:34px;height:36px;font-size:20px}#contCarrito .llc-pill{border:2px solid #0028FF;border-radius:20px;padding:6px 10px;color:#6C8BFF;font-weight:700;font-size:12px}#contCarrito .llc-del{width:40px;height:40px;border-radius:14px;background:#FEE2E2;flex:none}#contCarrito .llc-row{display:flex;justify-content:space-between;margin:8px 4px;color:#94A3B8}#contCarrito .llc-pay{display:flex;justify-content:space-between;align-items:center;margin:18px 4px;font-size:25px;font-weight:800}#contCarrito .llc-go{width:55%;height:60px;border-radius:18px;background:#0028FF;color:#fff;font-size:17px;font-weight:800}#contCarrito .llc-empty{display:block;margin:10px auto 24px;color:#DC2626;font-weight:700;font-size:16px}@media (prefers-color-scheme:dark){#contCarrito .llc-card{background:#2A2A2E}}";
  document.head.appendChild(st);

  function partes(it) { var m = /^(\d+)x\s*(.*)$/.exec(it.nombre); return m ? { q: +m[1], n: m[2] } : { q: 1, n: it.nombre }; }
  function el(tag, cls, html) { var e = document.createElement(tag); e.className = cls; e.innerHTML = html || ""; return e; }
  function cambiar(idx, d) {
    var a = leerCarrito(), it = a[idx], x = partes(it), q = x.q + d;
    if (q < 1) return;
    var p = it.raw.split("||");
    p[2] = q + "x " + x.n; if (p[4]) p[4] = llvAjustaOps(p[4], q);
    p[3] = (it.precio / x.q * q).toFixed(2);
    if (p.length > 9) p[9] = String((it.ext || 0) / x.q * q);
    it.raw = p.join("||");
    guardarCarrito(a); dibujarCarrito();
  }
  function quitar(idx) { var a = leerCarrito(); a.splice(idx, 1); guardarCarrito(a); dibujarCarrito(); }

  var agregarAntes = agregarAlCarrito;
  agregarAlCarrito = function (rId) {
    var antes = leerCarrito().length;
    agregarAntes.apply(this, arguments);
    if (reemplazo && reemplazo.rId === rId && leerCarrito().length > antes) {
      var a = leerCarrito(), i = a.findIndex(function (x) { return x.raw === reemplazo.raw; });
      if (i >= 0) { a.splice(i, 1); guardarCarrito(a); actualizarBadgeCarrito(); }
      reemplazo = null;
    }
  };

  dibujarCarrito = function () {
    var cont = document.getElementById("contCarrito");
    if (!cont) return;
    reemplazo = null;
    actualizarBadgeCarrito();
    cont.innerHTML = "";
    var top = el("div", "llc-top", "<button>←</button><span>Carrito de compras</span>");
    top.querySelector("button").onclick = mostrarTabInicioSinRecargar;
    cont.appendChild(top);
    var items = leerCarrito(), grupos = {};
    if (!items.length) { cont.appendChild(el("div", "llc-row", "Tu carrito está vacío")); return; }
    items.forEach(function (it, i) {
      it.idx = i;
      var g = grupos[it.rId] = grupos[it.rId] || { rId: it.rId, rNom: it.rNom, lat: it.lat, lon: it.lon, sub: 0, ext: 0, items: [] };
      g.sub += it.precio; g.ext += it.ext || 0; g.items.push(it);
    });
    Object.values(grupos).forEach(function (g) {
      var A = sumaAntojos(g.items), P = g.sub - A.s > 0; var t = calcularTarifa(kmHaciaSync(g.lat, g.lon), Math.round(P ? g.sub - A.s : g.sub), P ? g.ext - A.e : g.ext);
      var base = P ? g.sub - A.s - (g.ext - A.e) : g.sub - g.ext, resumen = "";
      cont.appendChild(el("div", "llc-rest", esc(g.rNom)));
      g.items.forEach(function (it) {
        var x = partes(it);
        var v = it.precio + (!(P && esAntojo(it)) && base > 0 ? t.aumento * Math.max(0, it.precio - (it.ext || 0)) / base : 0);
        resumen += '<div class="llc-row"><span>' + esc(x.n) + " x" + x.q + "</span><b>L. " + v.toFixed(2) + "</b></div>";
        var c = el("div", "llc-card", (it.img ? '<img class="llc-img" alt="">' : "") +
          '<div class="llc-info"><b style="color:#6C8BFF">' + esc(x.n) + "</b>" + (it.ops ? "<br><small>" + esc(it.ops).split(" + ").join("<br>").split(" / ").join(", ") + "</small>" : "") +
          '<div class="llc-line"><b>L. ' + v.toFixed(2) + '</b><span class="llc-qty"><button class="m">−</button><b>' + x.q + '</b><button class="p">+</button></span></div>' +
          '<div class="llc-line"><button class="llc-pill r">↻ Reemplazar</button><button class="llc-pill d">Descripción</button></div></div>');
        if (it.img) c.querySelector("img").src = it.img;
        c.querySelector(".m").onclick = function () { cambiar(it.idx, -1); };
        c.querySelector(".p").onclick = function () { cambiar(it.idx, 1); };
        c.querySelector(".d").onclick = function () { alert(it.desc || it.ops || "Sin descripción"); };
        c.querySelector(".r").onclick = function () {
          reemplazo = { rId: it.rId, raw: it.raw };
          mostrarTabInicioSinRecargar();
          abrirMenuRestaurante(g.rId, g.rNom, g.lat, g.lon, "");
        };
        cont.appendChild(c);
      });
      cont.appendChild(el("div", "", resumen + '<div class="llc-row"><span>Envío</span><b>L. ' + t.envio.toFixed(2) + "</b></div>"));
      var falta = 0 > 0 && Math.round(g.sub) < 0;
      var pay = el("div", "llc-pay", "<span>L. " + (g.sub + t.aumento + t.envio).toFixed(2) + '</span><button class="llc-go">Continuar</button>');
      if (falta) pay.querySelector("button").style.opacity = "0.55";
      pay.querySelector("button").onclick = function () { pedirDesdeCarrito(g.rId); };
      cont.appendChild(pay);
    });
    var vaciar = el("button", "llc-empty", "<svg viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" fill=\"none\" stroke=\"#DC2626\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"vertical-align:middle\"><path d=\"M4 6.5h16M9 6.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v1.5M6 6.5V18a2.5 2.5 0 0 0 2.5 2.5h7A2.5 2.5 0 0 0 18 18V6.5M10 10.5v6M14 10.5v6\"/></svg> Vaciar carrito");
    vaciar.onclick = function () { if (confirm("¿Vaciar el carrito?")) { guardarCarrito([]); dibujarCarrito(); } };
    cont.appendChild(vaciar);
  };
})();

/* ===== Antojos a precio base, como la app ===== */
function claveAntojo(rId, n) { return rId + "##" + String(n).replace(/^\d+x\s*/, "").trim().toLowerCase(); }
function listaAntojos() { try { return JSON.parse(localStorage.getItem("lv_antojos")) || []; } catch (e) { return []; } }
function marcarAntojo(rId, n) { localStorage.setItem("lv_antojos", JSON.stringify(listaAntojos().concat(claveAntojo(rId, n)))); }
function esAntojo(it) { return listaAntojos().indexOf(claveAntojo(it.rId, it.nombre)) >= 0; }
function sumaAntojos(items) { return items.reduce(function (a, it) { if (esAntojo(it)) { a.s += it.precio; a.e += it.ext || 0; } return a; }, { s: 0, e: 0 }); }
(function () {
  var tarifa = calcularTarifa, dibujar = dibujarCarrito;
  calcularTarifa = function (km, sub, ext) {
    if (carritoRestPendiente) {
      var items = leerCarrito().filter(function (i) { return i.rId === carritoRestPendiente; });
      var tot = items.reduce(function (a, i) { return a + i.precio; }, 0), A = sumaAntojos(items);
      if (A.s > 0 && tot > A.s && Math.round(sub) === Math.round(tot)) return tarifa.call(this, km, Math.round(tot - A.s), Math.max(0, (ext || 0) - A.e));
    }
    return tarifa.apply(this, arguments);
  };
  dibujarCarrito = function () { if (!leerCarrito().length) localStorage.removeItem("lv_antojos"); return dibujar.apply(this, arguments); };
})();

/* ===== Hoja de sugerencias v2 ===== */
(function () {
  var seguir = pedirDesdeCarrito, dibujar = dibujarCarrito, ocupado = false;
  window.llvIrComprar = function (id) { return seguir(id); };
  seguir = llvConCarga(seguir);
  var st = document.createElement("style");
  st.textContent = "#llvSug2{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.7);display:flex;align-items:flex-end}#llvSug2 .h{width:100%;height:87%;display:flex;flex-direction:column;background:#fff;color:#111;border-radius:32px 32px 0 0;padding:18px 18px 8px;box-sizing:border-box}#llvSug2 .sc{flex:1;overflow-y:auto}#llvSug2 button{font-family:inherit;border:0;cursor:pointer;color:inherit}#llvSug2 .t{display:flex;justify-content:space-between;align-items:center;font-size:21px;font-weight:800;margin-bottom:12px}#llvSug2 .x{width:46px;height:46px;border-radius:50%;background:rgba(127,127,127,.18);font-size:26px}#llvSug2 .ban{background:#DCFCE7;color:#166534;border-radius:16px;padding:12px;font-weight:700;font-size:13px}#llvSug2 .lb{display:flex;justify-content:space-between;margin:18px 2px 10px;font-weight:800}#llvSug2 .lb span{color:#2563EB;font-size:13px}#llvSug2 .c{display:flex;gap:12px;overflow-x:auto;margin-bottom:14px}#llvSug2 .k{flex:0 0 46%;min-width:0;box-sizing:border-box;border:2px solid #E2E8F0;border-radius:24px;padding:10px;display:flex;flex-direction:column}#llvSug2 .k .ph{height:120px;border-radius:18px}#llvSug2 .ph{display:block;flex:none;background:rgba(127,127,127,.18);object-fit:cover}#llvSug2 .i{flex:1;min-width:0}#llvSug2 .n{color:#4F6BFF;font-weight:700;font-size:14px;margin-top:6px}#llvSug2 .k .n{min-height:36px;overflow:hidden}#llvSug2 small{display:block;color:#94A3B8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#llvSug2 s{color:#94A3B8;font-size:12px;margin-left:8px}#llvSug2 em,#contCarrito .llc-card em{background:#E11D48;color:#fff;border-radius:14px;padding:5px 11px;font-style:normal;font-weight:800;font-size:12px}#contCarrito .llc-card s{color:#94A3B8;font-size:12px}#llvSug2 .pie{display:flex;justify-content:space-between;align-items:center;margin-top:8px;min-height:44px}#llvSug2 .ctl{display:flex;align-items:center;background:#0028FF;color:#fff;border-radius:22px;margin-left:auto;flex:none}#llvSug2 .ctl button{background:none;color:#fff;width:34px;height:44px;font-size:22px}#llvSug2 .ctl .m{width:44px}#llvSug2 .l{background:rgba(127,127,127,.12);border-radius:24px;padding:0 14px}#llvSug2 .f{display:flex;gap:12px;align-items:center;padding:12px 0}#llvSug2 .f+.f{border-top:1px solid rgba(127,127,127,.2)}#llvSug2 .f .ph{width:68px;height:68px;border-radius:16px}#llvSug2 .no{background:none;font-weight:800;font-size:16px;padding:14px}#llvSug2 button:not(.x):not(.m):not(.no):not(.q){display:none!important}@media (prefers-color-scheme:dark){#llvSug2 .h{background:#1C1C1E;color:#F5F5F7}}";
  document.head.appendChild(st);

  function lim(s) { return String(s).replace(/\|/g, "/").replace(/;/g, ","); }
  function solo(n) { return n.replace(/^\d+x\s*/, ""); }
  function cant(n) { var m = /^(\d+)x/.exec(n); return m ? +m[1] : 1; }
  function lista(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } }
  function aum(it, precio) { return calcularTarifa(kmHaciaSync(it.lat, it.lon), Math.round(precio)).aumento; }

  dibujarCarrito = function () {
    dibujar.apply(this, arguments);
    var g = {};
    leerCarrito().forEach(function (it) { (g[it.rId] = g[it.rId] || []).push(it); });
    var items = [].concat.apply([], Object.values(g)), cards = document.querySelectorAll("#contCarrito .llc-card");
    items.forEach(function (it, i) {
      if (!cards[i] || !esAntojo(it)) return;
      var r = cards[i].querySelector(".r"); if (r) r.remove();
      if (lista("lv_comps").indexOf(claveAntojo(it.rId, it.nombre)) >= 0 || !g[it.rId].some(function (x) { return !esAntojo(x); })) return;
      var q = cant(it.nombre), a = aum(it, it.precio / q) * q;
      if (a > 0) cards[i].querySelector(".llc-line b").insertAdjacentHTML("afterend", "<s>L. " + (it.precio + a).toFixed(2) + "</s><em>-" + Math.round(a * 100 / (it.precio + a)) + "%</em>");
    });
  };

  async function productos(rId) { for (var n = 0; n < 4; n++) { var r = await productos1(rId); if (r.length) return r; await new Promise(function (ok) { setTimeout(ok, 800); }); } return []; }
  async function productos1(rId) {
    try {
      var snap = await Promise.race([window.llvProdsCache(rId), new Promise(function (_, no) { setTimeout(function () { no(new Error("lento")); }, 6000); })]);
      var l = [];
      snap.forEach(function (doc) {
        var x = doc.data() || {};
        if (x.nombre && Number(x.precio) > 0) l.push({ o: x.opciones || "", comp: x.complemento === true, n: x.nombre, d: x.descripcion || "", p: Number(x.precio), img: ((x.imagenHD || x.imagenUrl) ? formatearImagen(x.imagenHD || x.imagenUrl) : llvIcono(x.nombre)) });
      });
      return l;
    } catch (e) { toast("No se pudieron cargar las sugerencias"); return []; }
  }

  pedirDesdeCarrito = async function (rId) {
    if (ocupado || document.getElementById("llvSug2")) return;
    ocupado = true; var marca = window.llvCancel || 0;
    var bt = document.querySelector("#contCarrito .llc-go"); if (bt) bt.textContent = "Un momento…"; var todos = await productos(rId); if (bt) bt.textContent = "Continuar";
    ocupado = false; if ((window.llvCancel || 0) !== marca) return;
    var mios = leerCarrito().filter(function (i) { return i.rId === rId; });
    if (!mios.length) return;
    var base = mios[0], principales = mios.filter(function (i) { return !esAntojo(i); });
    var nombres = principales.map(function (i) { return solo(i.nombre); });
    var libres = todos.filter(function (p) { return nombres.indexOf(lim(p.n)) < 0; });
    var sug = libres.filter(function (p) { return !p.comp; }).slice(0, 12), com = libres.filter(function (p) { return p.comp; }).slice(0, 6);
    if (!sug.length && !com.length) return seguir(rId);

    var fondo = document.createElement("div");
    fondo.id = "llvSug2";
    fondo.innerHTML = '<div class="h"><div class="t"><span>¿Una última sugerencia?</span><button class="x">×</button></div><div class="sc"></div><button class="no"></button></div>';
    var sc = fondo.querySelector(".sc"), no = fondo.querySelector(".no");
    function caja(cls, html) { var d = document.createElement("div"); d.className = cls; d.innerHTML = html || ""; sc.appendChild(d); return d; }
    function linea(a, p) { return a.findIndex(function (i) { return i.rId === rId && solo(i.nombre) === lim(p.n) && esAntojo(i); }); }
    function pie() { no.textContent = leerCarrito().some(function (i) { return i.rId === rId && esAntojo(i); }) ? "Continuar ➔" : "No, gracias"; }

    function poner(p, q) {
      var a = leerCarrito(), i = linea(a, p); if (window.lvElegir && window.lvElegir(rId, p, q, i < 0 ? null : a[i], poner)) return;
      if (i < 0) {
        if (q < 1) return;
        descCarritoTemp = p.d;
        extraCarritoTemp = p.sel ? p.sel.extra : 0;
        marcarAntojo(rId, p.n);
        if (p.comp) localStorage.setItem("lv_comps", JSON.stringify(lista("lv_comps").concat(claveAntojo(rId, p.n))));
        agregarAlCarrito(rId, base.rNom, (p.sel ? p.sel.q : 1) + "x " + p.n, p.sel ? p.sel.total : p.p, p.sel ? p.sel.ops : "", p.img, base.lat, base.lon);
        toast("🛒 Agregado al carrito");
      } else {
        if (q < 1) a.splice(i, 1);
        else {
          var c = a[i].raw.split("||");
          c[2] = q + "x " + solo(a[i].nombre);
          c[3] = (p.p * q).toFixed(2);
          a[i].raw = c.join("||");
        }
        guardarCarrito(a);
      }
      dibujarCarrito();
    }

    function item(p, cls, padre) {
      var a = !p.comp && principales.length ? aum(base, p.p) : 0;
      var d = document.createElement("div");
      d.className = cls;
      var foto = p.img ? '<img class="ph" alt="">' : '<span class="ph"></span>';
      var texto = '<div class="n">' + esc(p.n) + "</div><small>" + esc(p.d) + "</small><b>L. " + p.p.toFixed(2) + "</b>" + (a > 0 ? "<s>L. " + (p.p + a).toFixed(2) + "</s>" : "");
      var insignia = a > 0 ? "<em>-" + Math.round(a * 100 / (p.p + a)) + "%</em>" : "<i></i>";
      d.innerHTML = cls === "k" ? foto + '<div class="i">' + texto + '</div><div class="pie">' + insignia + '<span class="ctl"></span></div>' : foto + '<div class="i">' + texto + '</div><span class="ctl"></span>';
      if (p.img) d.querySelector("img").src = p.img;
      var ctl = d.querySelector(".ctl");
      (function pinta() {
        var l = leerCarrito(), i = linea(l, p), q = i < 0 ? 0 : cant(l[i].nombre);
        ctl.innerHTML = q ? '<button class="q">−</button><b>' + q + '</b><button class="q">+</button>' : '<button class="m">+</button>';
        var b = ctl.querySelectorAll("button");
        b[0].onclick = function () { poner(p, q ? q - 1 : 1); pinta(); pie(); };
        if (q) b[1].onclick = function () { poner(p, q + 1); pinta(); pie(); };
      })();
      padre.appendChild(d);
    }

    if (principales.length && sug.length) caja("ban", "¡Por pedir " + esc(nombres[0]) + (nombres.length > 1 ? " y " + (nombres.length - 1) + " más" : "") + ", estas sugerencias tienen descuento especial! Aprovéchalas");
    if (sug.length) {
      caja("lb", "Agregar más<span>Desliza →</span>");
      var mitad = sug.length > 3 ? Math.ceil(sug.length / 2) : sug.length;
      [sug.slice(0, mitad), sug.slice(mitad)].forEach(function (f) {
        if (!f.length) return;
        var c = caja("c");
        f.forEach(function (p) { item(p, "k", c); });
      });
    }
      if (com.length) { caja("lb", "Completa tu pedido"); var cc = caja("c beb"); com.forEach(function (p) { item(p, "k", cc); }); }
    pie();
    fondo.querySelector(".x").onclick = function () { fondo.remove(); };
    no.onclick = function () { fondo.remove(); seguir(rId); };
    document.body.appendChild(fondo);
  };
})();

/* ===== Descuento por cantidad, como la app ===== */
(function () {
  var dibujar = dibujarCarrito;
  dibujarCarrito = function () {
    dibujar.apply(this, arguments);
    var g = {};
    leerCarrito().forEach(function (it) { (g[it.rId] = g[it.rId] || []).push(it); });
    var cards = document.querySelectorAll("#contCarrito .llc-card");
    [].concat.apply([], Object.values(g)).forEach(function (it, i) {
      var m = /^(\d+)x/.exec(it.nombre), q = m ? +m[1] : 1;
      if (!cards[i] || q < 2 || esAntojo(it)) return;
      var precio = cards[i].querySelector(".llc-line b");
      var zv = parseFloat(precio.textContent.replace("L. ", "")) / q;
      var zt = it.precio / q + calcularTarifa(kmHaciaSync(it.lat, it.lon), Math.round(it.precio / q), (it.ext || 0) / q).aumento;
      if (zt <= zv + 0.5) return;
      precio.innerHTML = "L. " + zv.toFixed(2) + '<br><small style="color:#94A3B8">por unidad</small>';
      precio.parentNode.insertAdjacentHTML("afterend", '<div class="llc-line"><s style="color:#94A3B8;font-size:13px">L. ' + zt.toFixed(2) + '</s><em style="background:#E11D48;color:#fff;border-radius:14px;padding:4px 10px;font-style:normal;font-weight:800;font-size:12px">-' + Math.round((zt - zv) * 100 / zt) + '%</em><b style="color:#DC2626;font-size:12px">descuento</b></div>');
    });
  };
})();

/* ===== Carrito: fotos y precio por unidad en extras ===== */
(function () {
  var dibujar = dibujarCarrito;
  dibujarCarrito = function () {
    dibujar.apply(this, arguments);
    var g = {};
    leerCarrito().forEach(function (it) { (g[it.rId] = g[it.rId] || []).push(it); });
    var cards = document.querySelectorAll("#contCarrito .llc-card");
    [].concat.apply([], Object.values(g)).forEach(function (it, i) {
      var c = cards[i];
      if (!c) return;
      var m = /^(\d+)x\s*(.*)$/.exec(it.nombre), q = m ? +m[1] : 1, nom = m ? m[2] : it.nombre;
      if (q > 1 && esAntojo(it)) {
        [c.querySelector(".llc-line b"), c.querySelector(".llc-line s")].forEach(function (e) {
          if (e) e.textContent = "L. " + (parseFloat(e.textContent.replace("L. ", "")) / q).toFixed(2);
        });
      }
      if (c.querySelector(".llc-img")) return;
      var ph = document.createElement("span");
      ph.className = "llc-img";
      ph.style.background = "rgba(127,127,127,.18)";
      c.insertBefore(ph, c.firstChild);
      window.llvProdsCache(it.rId).then(function (snap) {
        snap.forEach(function (doc) {
          var x = doc.data() || {};
          if (String(x.nombre).replace(/\|/g, "/").replace(/;/g, ",") !== nom) return;
          var url = formatearImagen(x.imagenUrl || x.imagenHD);
          if (!url || !ph.parentNode) return;
          var im = document.createElement("img");
          im.className = "llc-img";
          im.src = url;
          ph.replaceWith(im);
        });
      }).catch(function () {});
    });
  };
})();

/* ===== Carga profesional de sugerencias ===== */
(function () {
  var abrir = pedirDesdeCarrito;
  var st = document.createElement("style");
  st.textContent = "#llvSugLoad{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.7);display:flex;align-items:flex-end}#llvSugLoad .h{width:100%;height:87%;overflow:hidden;background:#fff;color:#111;border-radius:32px 32px 0 0;padding:18px;box-sizing:border-box}#llvSugLoad .t{display:flex;justify-content:space-between;align-items:center;font-size:21px;font-weight:800;margin-bottom:16px}#llvSugLoad button{width:46px;height:46px;border:0;border-radius:50%;background:rgba(127,127,127,.18);color:inherit;font-size:26px}#llvSugLoad .s{border-radius:18px;background:linear-gradient(90deg,rgba(127,127,127,.14) 25%,rgba(127,127,127,.3) 50%,rgba(127,127,127,.14) 75%);background-size:200% 100%;animation:llvBrillo 1.2s linear infinite}#llvSugLoad .c{display:flex;gap:12px;margin-bottom:22px}#llvSugLoad .c .s{flex:1;height:230px;border-radius:24px}#llvSugLoad .f{display:flex;gap:12px;align-items:center;margin-bottom:16px}#llvSugLoad .f i{flex:none;width:68px;height:68px}#llvSugLoad .f div{flex:1}#llvSugLoad .f div i{display:block;height:13px;margin:8px 0;width:70%}#llvSugLoad .f div i+i{width:40%}@keyframes llvBrillo{from{background-position:200% 0}to{background-position:-200% 0}}@media (prefers-color-scheme:dark){#llvSugLoad .h{background:#1C1C1E;color:#F5F5F7}}";
  document.head.appendChild(st);

  pedirDesdeCarrito = async function (rId) {
    if (document.getElementById("llvSugLoad")) return;
    if ((window.llvSugC || {})[rId]) return abrir(rId);
    var v = document.createElement("div"), cancelado = false;
    var fila = '<div class="f"><i class="s"></i><div><i class="s"></i><i class="s"></i></div></div>';
    v.id = "llvSugLoad";
    v.innerHTML = '<div class="h"><div class="t"><span>¿Una última sugerencia?</span><button>×</button></div><div class="c"><i class="s"></i><i class="s"></i></div>' + fila + fila + fila + "</div>";
    v.querySelector("button").onclick = function () { cancelado = true; v.remove(); };
    document.body.appendChild(v);
    try { await abrir(rId); }
    finally {
      v.remove();
      var h = document.getElementById("llvSug2");
      if (cancelado && h) h.remove();
    }
  };
})();

/* ===== Aviso de reemplazar y complementos con plato principal ===== */
(function () {
  var dibujar = dibujarCarrito;
  var st = document.createElement("style");
  st.textContent = "#llvReemp{position:fixed;inset:0;z-index:100000;background:rgba(5,5,15,.65);display:flex;align-items:center;justify-content:center;padding:26px}#llvReemp .h{width:100%;max-width:360px;background:#fff;color:#111827;border-radius:28px;padding:26px 22px 18px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.35)}#llvReemp .i{width:64px;height:64px;margin:0 auto 14px;border-radius:50%;background:rgba(0,40,255,.12);color:#3D5CFF;display:flex;align-items:center;justify-content:center;font-size:32px}#llvReemp h3{margin:0 0 8px;font-size:20px}#llvReemp p{margin:0 0 20px;font-size:15px;line-height:1.45;color:#6B7280}#llvReemp button{display:block;width:100%;height:52px;border:0;border-radius:18px;font-family:inherit;font-size:16px;font-weight:800;cursor:pointer}#llvReemp .si{background:#0028FF;color:#fff}#llvReemp .no{background:none;color:#6B7280;margin-top:6px}@media (prefers-color-scheme:dark){#llvReemp .h{background:#1F1F24;color:#F5F5F7}#llvReemp p{color:#A1A1AA}}";
  document.head.appendChild(st);

  function comps() { try { return JSON.parse(localStorage.getItem("lv_comps")) || []; } catch (e) { return []; } }
  function limpiar() {
    var a = leerCarrito(), c = comps(), principal = {};
    a.forEach(function (i) { if (!esAntojo(i)) principal[i.rId] = 1; });
    if (principal[window.llvReempId]) window.llvReempId = null; var q = a.filter(function (i) { return window.llvReempId === i.rId || principal[i.rId] || c.indexOf(claveAntojo(i.rId, i.nombre)) < 0; });
    if (q.length < a.length) { guardarCarrito(q); toast("Se quitaron los complementos: no hay plato principal"); }
    var claves = q.map(function (i) { return claveAntojo(i.rId, i.nombre); });
    localStorage.setItem("lv_antojos", JSON.stringify(listaAntojos().filter(function (k) { return claves.indexOf(k) >= 0; })));
  }

  function preguntar(it) {
    var nom = it.nombre.replace(/^\d+x\s*/, "");
    var m = document.createElement("div");
    m.id = "llvReemp";
    m.innerHTML = '<div class="h"><div class="i">↻</div><h3>Reemplazar platillo</h3><p>Se quitará <b>' + esc(nom) + "</b> del carrito y podrás elegir otro del menú de " + esc(it.rNom) + '.</p><button class="si">Reemplazar</button><button class="no">Cancelar</button></div>';
    m.querySelector(".no").onclick = function () { m.remove(); };
    m.querySelector(".si").onclick = function () {
      m.remove();
      window.llvReempId = it.rId; var a = leerCarrito(), i = a.findIndex(function (x) { return x.raw === it.raw; });
      if (i < 0) return;
      a.splice(i, 1);
      guardarCarrito(a);
      actualizarBadgeCarrito();
      mostrarTabInicioSinRecargar();
      abrirMenuRestaurante(it.rId, it.rNom, it.lat, it.lon, "");
    };
    document.body.appendChild(m);
  }

  dibujarCarrito = function () {
    limpiar();
    dibujar.apply(this, arguments);
    var g = {};
    leerCarrito().forEach(function (it) { (g[it.rId] = g[it.rId] || []).push(it); });
    var cards = document.querySelectorAll("#contCarrito .llc-card");
    [].concat.apply([], Object.values(g)).forEach(function (it, i) {
      var r = cards[i] && cards[i].querySelector(".r");
      if (r) r.onclick = function () { preguntar(it); };
    });
  };
})();

/* ===== Principal primero y fin del reemplazo ===== */
(function () {
  var leer = leerCarrito;
  leerCarrito = function () { return leer.apply(this, arguments).sort(function (a, b) { return esAntojo(a) - esAntojo(b); }); };
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".nav-item, #btnHeaderCarrito");
    if (t && (t.id === "btnHeaderCarrito" || t.querySelector("#lblNavCarrito"))) window.llvReempId = null;
  }, true);
})();

/* ===== Aviso al eliminar el plato principal ===== */
(function () {
  var dibujar = dibujarCarrito;
  var st = document.createElement("style");
  st.textContent = "#llvElim{position:fixed;inset:0;z-index:100000;background:rgba(5,5,15,.65);display:flex;align-items:center;justify-content:center;padding:24px}#llvElim .h{width:100%;max-width:370px;background:#fff;color:#1F2937;border-radius:28px;padding:26px 22px 22px}#llvElim h3{margin:0 0 12px;font-size:20px}#llvElim p{margin:0 0 24px;font-size:15px;line-height:1.5;color:#6B7280}#llvElim .b{display:flex;gap:12px}#llvElim button{flex:1;height:52px;border:0;border-radius:18px;font-family:inherit;font-size:16px;font-weight:800;cursor:pointer}#llvElim .no{background:#F1F5F9;color:#1F2937}#llvElim .si{background:#DC2626;color:#fff}@media (prefers-color-scheme:dark){#llvElim .h{background:#1F1F24;color:#F5F5F7}#llvElim p{color:#A1A1AA}#llvElim .no{background:#2E2E35;color:#F5F5F7}}";
  document.head.appendChild(st);

  function nom(i) { return "<b>" + esc(i.nombre.replace(/^\d+x\s*/, "")) + "</b>"; }
  function esComp(i) { try { return (JSON.parse(localStorage.getItem("lv_comps")) || []).indexOf(claveAntojo(i.rId, i.nombre)) >= 0; } catch (e) { return false; } }

  function preguntar(it) {
    var resto = leerCarrito().filter(function (x) { return x.rId === it.rId && x.raw !== it.raw; });
    var hayOtro = resto.some(function (x) { return !esAntojo(x); });
    var nuevo = hayOtro ? null : resto.filter(function (x) { return esAntojo(x) && !esComp(x); })[0];
    var extras = resto.filter(function (x) { return esAntojo(x) && esComp(x); }).map(nom).join(", ");
    var msg = "Se eliminará " + nom(it) + " del carrito.";
    if (nuevo) msg += " " + nom(nuevo) + " pasará a ser tu platillo principal y perderá su descuento." + (extras ? " " + extras + " se queda en tu carrito." : "");
    else if (!hayOtro && extras) msg += " También se eliminará " + extras + ".";
    var m = document.createElement("div");
    m.id = "llvElim";
    m.innerHTML = '<div class="h"><h3>¿Eliminar platillo principal?</h3><p>' + msg + '</p><div class="b"><button class="no">Cancelar</button><button class="si">Eliminar</button></div></div>';
    m.querySelector(".no").onclick = function () { m.remove(); };
    m.querySelector(".si").onclick = function () {
      m.remove();
      window.llvReempId = null;
      var a = leerCarrito(), i = a.findIndex(function (x) { return x.raw === it.raw; });
      if (i < 0) return;
      a.splice(i, 1);
      if (nuevo) {
        var k = claveAntojo(nuevo.rId, nuevo.nombre);
        localStorage.setItem("lv_antojos", JSON.stringify(listaAntojos().filter(function (x) { return x !== k; })));
      }
      guardarCarrito(a);
      dibujarCarrito();
    };
    document.body.appendChild(m);
  }

  dibujarCarrito = function () {
    dibujar.apply(this, arguments);
    var g = {};
    leerCarrito().forEach(function (it) { (g[it.rId] = g[it.rId] || []).push(it); });
    var cards = document.querySelectorAll("#contCarrito .llc-card");
    [].concat.apply([], Object.values(g)).forEach(function (it, i) {
      var b = cards[i] && cards[i].querySelector(".llc-del");
      if (b && !esAntojo(it)) b.onclick = function () { preguntar(it); };
    });
  };
})();

/* ===== Preguntar antes de comprar ===== */
(function () {
  var sugerencias = pedirDesdeCarrito;
  var st = document.createElement("style");
  st.textContent = "#llvPreg{position:fixed;inset:0;z-index:100000;background:rgba(5,5,15,.65);display:flex;align-items:flex-end}#llvPreg .h{width:100%;background:#fff;color:#111827;border-radius:32px 32px 0 0;padding:26px 22px 24px;text-align:center}#llvPreg h3{margin:0 0 6px;font-size:21px}#llvPreg p{margin:0 0 20px;color:#6B7280;font-size:15px}#llvPreg button{display:block;width:100%;height:56px;border-radius:20px;font-family:inherit;font-size:16px;font-weight:800;cursor:pointer;margin-top:10px}#llvPreg .si{background:#0028FF;border:0;color:#fff}#llvPreg .mas{background:none;border:2px solid #0028FF;color:#4F6BFF}@media (prefers-color-scheme:dark){#llvPreg .h{background:#1C1C1E;color:#F5F5F7}#llvPreg p{color:#A1A1AA}}";
  document.head.appendChild(st);

  pedirDesdeCarrito = function (rId) {
    if (document.getElementById("llvPreg")) return;
    var m = document.createElement("div");
    m.id = "llvPreg";
    m.innerHTML = '<div class="h"><h3>¿Deseas agregar algo más?</h3><p>Puedes completar tu pedido o ir directo a comprar.</p><button class="si">Ir a comprar</button><button class="mas">Agregar algo más</button></div>';
    m.onclick = function (e) { if (e.target === m) m.remove(); };
    m.querySelector(".si").onclick = function () { m.remove(); window.llvIrComprar(rId); };
    m.querySelector(".mas").onclick = function () { m.remove(); sugerencias(rId); };
    document.body.appendChild(m);
  };
})();
/* LLV-CARGA-INI */
function llvConCarga(fn) {
  return function () {
    var yo = this, args = arguments;
    if (document.getElementById("llvCarga")) return;
    var c = document.createElement("div");
    c.id = "llvCarga";
    c.innerHTML = '<style>#llvCarga{position:fixed;inset:0;z-index:100001;background:#fff;color:#111827;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px}#llvCarga i{width:58px;height:58px;border-radius:50%;border:5px solid #E2E8F0;border-top-color:#0028FF;animation:llvGira .8s linear infinite}#llvCarga b{margin-top:22px;font-size:19px}#llvCarga span{margin-top:6px;font-size:14px;color:#6B7280}@keyframes llvGira{to{transform:rotate(360deg)}}@media (prefers-color-scheme:dark){#llvCarga{background:#0F0F12;color:#F5F5F7}#llvCarga i{border-color:#2A2A32;border-top-color:#6C8BFF}#llvCarga span{color:#A1A1AA}}</style><i style="animation:llvGira .8s linear infinite!important"></i><b>Preparando tu pedido</b><span>Esto tomará solo un momento</span>';
    document.body.appendChild(c);
    var inicio = Date.now(), listo = false;
    var reloj = setInterval(function () {
      var e = document.getElementById("svSeg"), r = e && e.getBoundingClientRect();
      var visible = r && r.width > 0 && r.left < innerWidth && r.right > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== "hidden";
      var t = Date.now() - inicio;
      if (((visible || listo) && t > 500) || t > 15000) { clearInterval(reloj); c.remove(); }
    }, 100);
    return new Promise(function (ok, mal) {
      setTimeout(function () {
        try {
          var p = fn.apply(yo, args);
          if (p && p.then) p.then(function (v) { listo = true; ok(v); }, function (e) { listo = true; mal(e); });
          else ok(p);
        } catch (e) { listo = true; mal(e); }
      }, 60);
    });
  };
}
/* LLV-CARGA-FIN */
/* LLV-INICIO-INI */
(function () {
  var cont = document.getElementById("contRestaurantes"), guardado = null;
  if (!cont || !window.MutationObserver) return;
  function clave() { try { return miCiudad + "|" + pedidoActivoId; } catch (e) { return ""; } }
  function revisar(lista) {
    lista.forEach(function (m) {
      var nodos = Array.prototype.slice.call(m.removedNodes);
      if (nodos.some(function (n) { return n.classList && n.classList.contains("hero-slider-wrap"); })) guardado = { nodos: nodos, clave: clave(), hora: Date.now() };
    });
  }
  var ob = new MutationObserver(revisar);
  ob.observe(cont, { childList: true });
  window.llvRestaurarInicio = function (c) {
    revisar(ob.takeRecords());
    if (!guardado || c.querySelector(".hero-slider-wrap") || guardado.clave !== clave() || Date.now() - guardado.hora > 300000) return false;
    c.replaceChildren.apply(c, guardado.nodos);
    return true;
  };
})();
/* LLV-INICIO-FIN */
/* LLV-MASPED-INI */
(function () {
  function leer(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function limpio(s) { return String(s || "").replace(/^\d+x\s*/, "").toLowerCase().trim(); }
  function aprender() {
    try {
      var h = leer("llv_gustos", { loc: {}, pla: {} }), antes = leer("llv_vistos", []);
      var ahora = leerCarrito().map(function (it) { var k = it.rId + "|" + limpio(it.nombre); if (antes.indexOf(k) < 0) { h.loc[it.rId] = (h.loc[it.rId] || 0) + 1; h.pla[limpio(it.nombre)] = 1; } return k; });
      localStorage.setItem("llv_gustos", JSON.stringify(h));
      localStorage.setItem("llv_vistos", JSON.stringify(ahora));
    } catch (e) {}
  }
  document.addEventListener("click", function () { setTimeout(aprender, 800); }, true);
  window.llvElegir = function (todos) {
    aprender();
    var h = leer("llv_gustos", { loc: {}, pla: {} }), hora = new Date().getHours(), dia = new Date().getDate();
    var antojo = hora < 11 ? /desayun|baleada|caf[eé]|huevo|pancake|waffle|pan /i : hora < 16 ? /almuerzo|pollo|carne|arroz|plato|combo/i : /pizza|hamburg|alita|taco|burrito|cena|combo/i;
    var orden = todos.filter(function (p) { return !p.pComp && !p.rCerrado; }).map(function (p, i) {
      var n = limpio(p.pNom || p.pNombre || p.nombre);
      var pts = (h.pla[n] ? 100 : 0) + Math.min(h.loc[p.rId] || 0, 3) * 20 + (antojo.test(n) ? 30 : 0) + (p.pImg ? 15 : 0) + llvAzar(p);
      return { p: p, pts: pts };
    }).sort(function (a, b) { return b.pts - a.pts; });
    var porLocal = {};
    var primeros = orden.filter(function (x) { porLocal[x.p.rId] = (porLocal[x.p.rId] || 0) + 1; return porLocal[x.p.rId] <= 2; }); return primeros.concat(orden.filter(function (x) { return primeros.indexOf(x) < 0; })).slice(0, 10).map(function (x) { return x.p; });
  };
})();
/* LLV-MASPED-FIN */
/* LLV-POOL-INI */
(function () {
  var base = window.llvElegir, ciudad = null, hora = 0;
  window.llvPool = [];
  function cargar() {
    if (ciudad === miCiudad && Date.now() - hora < 300000) return;
    ciudad = miCiudad; hora = Date.now();
    var pool = window.llvPool = [];
    restaurantesRapido().then(function (s) {
      s.docs.forEach(function (d) {
        var r = d.data(), est = (window.LLV_ESTADO || {})[d.id];
        if (r.ciudad && r.ciudad.toLowerCase() !== miCiudad.toLowerCase()) return;
        if ((r.estado || "").toUpperCase() === "CERRADO" || (est && est.cerrado)) return;
        db.collection("restaurantes").doc(d.id).collection("productos").get().then(function (ps) {
          var n = 0;
          ps.docs.slice().sort(function () { return Math.random() - 0.5; }).forEach(function (pd) {
            var x = pd.data();
            if (n >= 3 || !x.nombre || !(x.precio > 0) || x.complemento === true) return;
            n++;
            pool.push({ rId: d.id, rNom: r.nombre, rLat: r.latitud || 0, rLon: r.longitud || 0, rLogo: formatearImagen(r.logoUrl), rCerrado: false, pComp: false, pNom: x.nombre, pDesc: x.descripcion || "", pPrec: x.precio, pImg: ((x.imagenHD || x.imagenUrl) ? formatearImagen(x.imagenHD || x.imagenUrl) : llvIcono(x.nombre)), pOps: x.opciones || "" });
          });
        }).catch(function (e) { console.error(e); });
      });
    }).catch(function (e) { console.error(e); });
  }
  window.llvElegir = function (todos) {
    cargar();
    var vistos = {};
    var juntos = todos.concat(window.llvPool).filter(function (p) { var k = p.rId + "|" + p.pNom; if (vistos[k]) return false; vistos[k] = 1; return true; });
    return base(juntos);
  };
})();
/* LLV-POOL-FIN */
/* LLV-SUGX-INI */
(function () {
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button,.x") : null;
    if (b && (b.classList.contains("x") || /^[×✕✖xX]$/.test(b.textContent.trim()))) window.llvCancel = (window.llvCancel || 0) + 1;
  }, true);
  function adelantar() {
    try {
      var ya = {};
      leerCarrito().forEach(function (it) {
        if (ya[it.rId] || !window.llvProdsCache) return;
        ya[it.rId] = 1;
        Promise.resolve(window.llvProdsCache(it.rId)).catch(function () {});
      });
    } catch (e) {}
  }
  var dibujar = dibujarCarrito;
  dibujarCarrito = function () { var r = dibujar.apply(this, arguments); adelantar(); return r; };
  setTimeout(adelantar, 2500);
})();
/* LLV-SUGX-FIN */

function llvAzar(p) { var m = window.llvMezcla || (window.llvMezcla = {}), k = p.rId + '|' + p.pNom; return k in m ? m[k] : (m[k] = Math.random() * 150); }

/* LLV-ESTADO-RAPIDO: abierto/cerrado en tarjetas, al instante */
(function () {
  var ES = {}, un = null, raf = 0;
  var norm = function (s) { return String(s || "").trim().toLowerCase(); };
  function pintar() {
    document.querySelectorAll(".rest-card-big, .rest-card-grid").forEach(function (card) {
      var h = card.querySelector("h4"), b = card.querySelector(".badge-status");
      if (!h || !b) return;
      var k = norm(h.textContent);
      if (!(k in ES)) return;
      var c = ES[k], cls = "badge-status " + (c ? "cerrado" : "abierto"), txt = c ? "🛑 CERRADO" : "🟢 ABIERTO";
      if (b.className !== cls) b.className = cls;
      if (b.textContent !== txt) b.textContent = txt;
      if (card.classList.contains("rest-card-big")) {
        var sub = card.querySelector(".rest-card-body .sub-muted"), fee = card.querySelector(".badge-fee");
        if (sub) {
          var t = c ? "No disponible" : (fee ? fee.textContent.trim().replace("L.", "L. ") : null);
          if (t && sub.textContent !== t) sub.textContent = t;
        }
      }
    });
  }
  function aplicar(snap) {
    var m = {}, n = {};
    window.LLV_ESTADO = window.LLV_ESTADO || {};
    snap.forEach(function (d) {
      var x = d.data() || {}, k = norm(x.nombre), c = String(x.estado || "").trim().toUpperCase() === "CERRADO";
      n[k] = (n[k] || 0) + 1; m[k] = c;
      window.LLV_ESTADO[d.id] = { cerrado: c, nombre: x.nombre || "", logo: x.logoUrl || "" };
    });
    ES = {};
    for (var k in m) if (n[k] === 1) ES[k] = m[k];
    pintar();
  }
  function revisar() {
    if (document.visibilityState !== "visible" || !document.querySelector(".rest-card-big, .rest-card-grid")) return;
    try { db.collection("restaurantes").limit(1000).get({ source: "server" }).then(aplicar).catch(function () {}); } catch (e) {}
  }
  function iniciar() {
    if (un) return;
    try { un = db.collection("restaurantes").onSnapshot(function (s) { if (!(s.empty && s.metadata.fromCache)) aplicar(s); }, function () {}); } catch (e) {}
    revisar();
  }
  try { auth.onAuthStateChanged(function (u) { if (u) iniciar(); }); } catch (e) {}
  setInterval(revisar, 20000);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") revisar(); });
  window.addEventListener("online", revisar);
  try { new MutationObserver(function () { if (!raf) raf = setTimeout(function () { raf = 0; pintar(); }, 600); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
})();
/* /LLV-ESTADO-RAPIDO */

/* LLV-PRODS-CACHE: productos del local en memoria (sugerencias rapidas) */
(function () {
  var M = {};
  window.llvProdsCache = function (rId) {
    var e = M[rId];
    var col = db.collection("restaurantes").doc(rId).collection("productos");
    var fresco = function () { return col.get().then(function (s) { M[rId] = { s: s, t: Date.now() }; return s; }); };
    if (e && Date.now() - e.t < 120000) return Promise.resolve(e.s);
    if (e) { fresco().catch(function () {}); return Promise.resolve(e.s); }
    return col.get({ source: "cache" }).then(function (c) {
      if (c && !c.empty) { fresco().catch(function () {}); return c; }
      return fresco();
    }).catch(function () { return fresco(); });
  };
})();
/* /LLV-PRODS-CACHE */

/* LLV-PRECARGA: calienta el cache de productos al abrir la pagina */
(function () {
  var hecho = false;
  function precargar() {
    if (hecho) return;
    try {
      if (typeof db === "undefined" || !window.llvProdsCache) return;
      hecho = true;
      db.collection("restaurantes").limit(12).get().then(function (s) {
        var i = 0;
        s.forEach(function (d) {
          setTimeout(function () { try { window.llvProdsCache(d.id).catch(function () {}); } catch (e) {} }, 300 * i++);
        });
      }).catch(function () { hecho = false; });
    } catch (e) { hecho = false; }
  }
  /* precarga desactivada: los productos se piden al abrir el local */
})();
/* /LLV-PRECARGA */

/* LLV-COMPLEMENTOS: bebidas y extras chicos solo como recomendacion */
(function () {
  var low = function (s) { return String(s || "").trim().toLowerCase(); };
  var SEL = {};
  window.llvSelGet = function () { return SEL; };
  var selTotal = function () { var t = 0; for (var k in SEL) t += Number(SEL[k]) || 0; return t; };
  try { var _ae = actualizarExtrasPlato; actualizarExtrasPlato = function () { var r = _ae.apply(this, arguments); try { currentDishExtra = (Number(currentDishExtra) || 0) + selTotal(); } catch (e) {} return r; }; } catch (e) {}
  try { var _oe = opcionesElegidasTexto; opcionesElegidasTexto = function () { var t = _oe.apply(this, arguments), n = Object.keys(window.llvSinBeb ? {} : SEL).map(function (k) { return (window.llvQ && window.llvQ[k] > 1 ? window.llvQ[k] + "x " : "") + k; }).join(", "); return n ? (t ? t + ", " + n : n) : t; }; } catch (e) {}
  var fijarPrecio = function () {
    try {
      var el = document.getElementById("modalDishPrice"), st = selTotal();
      if (!el || !st) return;
      var q = Number(currentDishQty) || 1, b = Number(currentDishBasePrice) || 0, e = (Number(currentDishExtra) || 0) - st, d = currentDishData;
      var sub = Math.round((b + e) * q), t = calcularTarifa(kmHaciaSync(d.rLat, d.rLon), sub, e * q);
      el.textContent = el.textContent.replace(/L\.\s*[\d.,]+/, "L. " + ((sub + t.aumento) / q).toFixed(2));
    } catch (x) {}
  };
  try { var _rc = recalcularModalPlato; recalcularModalPlato = function () { var r = _rc.apply(this, arguments); fijarPrecio(); return r; }; } catch (e) {}

  /* fuera de las listas generales (inicio, busqueda, banners) */
  setInterval(function () {
    try {
      if (!Array.isArray(todosLosProductosCache)) return;
      for (var i = 0; i < todosLosProductosCache.length; i++) {
        if (todosLosProductosCache[i] && todosLosProductosCache[i].pComp) {
          window.llvComps = window.llvComps || {}; var _g = {}; todosLosProductosCache.forEach(function (p) { if (p && p.pComp && p.rId) (_g[p.rId] = _g[p.rId] || []).push(p); }); for (var _k in _g) window.llvComps[_k] = _g[_k]; todosLosProductosCache = todosLosProductosCache.filter(function (p) { return !(p && p.pComp); });
          return;
        }
      }
    } catch (e) {}
  }, 700);

  function prods(rId) { try { return window.llvProdsCache(rId); } catch (e) { return Promise.reject(e); } }

  /* fuera del menu del local */
  var raf = 0;
  function ocultarMenu() {
    var list = document.getElementById("listMenuPlatos");
    if (!list || !restIdSeleccionadoTemp) return;
    prods(restIdSeleccionadoTemp).then(function (snap) {
      var m = {};
      snap.forEach(function (d) { var x = d.data() || {}; if (x.complemento === true) m[low(x.nombre)] = true; });
      list.querySelectorAll(".product-row-card").forEach(function (r) {
        var h = r.querySelector("h4");
        if (h && m[low(h.textContent)]) r.style.display = "none";
      });
    }).catch(function () {});
    if (!list.dataset.cr) { list.dataset.cr = "1"; setTimeout(ocultarMenu, 2500); }
  }
  try { new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; ocultarMenu(); }); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}

  /* seccion "Algo para tomar" dentro del platillo */
  function prodsRapido(rId) { var l = window.llvComps && window.llvComps[rId]; if (l && l.length) return Promise.resolve({ forEach: function (cb) { l.forEach(function (p) { cb({ data: function () { return { complemento: true, nombre: p.pNom, descripcion: p.pDesc || "", precio: p.pPrec, imagenUrl: p.pImg || "" }; } }); }); } }); return prods(rId); }
  function seccion() {
    var d = currentDishData, cont = document.getElementById("modalDishOptions"), md = document.getElementById("modalPlatoPro");
    if (!d || !d.rId || !cont || !md || md.classList.contains("hidden") || document.getElementById("dishComp")) return;
    prodsRapido(d.rId).then(function (snap) {
      var cd = currentDishData;
      if (!cd || cd.rId !== d.rId || cd.plato !== d.plato || document.getElementById("dishComp")) return;
      var items = [], propio = false;
      snap.forEach(function (doc) {
        var x = doc.data() || {};
        if (x.complemento !== true || !x.nombre) return;
        if (x.nombre === d.plato) { propio = true; return; }
        if (!(Number(x.precio) > 0)) return;
        items.push({ pNom: x.nombre, pDesc: x.descripcion || "", pPrec: Number(x.precio) || 0, pImg: ((x.imagenHD || x.imagenUrl) ? formatearImagen(x.imagenHD || x.imagenUrl) : llvIcono(x.nombre)) });
      });
      if (propio || !items.length) return;
      var wrap = document.createElement("div");
      wrap.id = "dishComp";
      var tt = document.createElement("div");
      tt.className = "sug-title";
      tt.textContent = "Complementa tu pedido 🍟";
      wrap.appendChild(tt); var rowsC = document.createElement("div"); rowsC.className = "comp-fila"; wrap.appendChild(rowsC);
      items.slice(0, 4).forEach(function (s) {
        var row = document.createElement("div"); row.className = "sug-row";
        var th = document.createElement("div"); th.className = "sug-thumb"; th.textContent = "🍟";
        if (s.pImg) { var im = document.createElement("img"); im.onerror = function () { im.remove(); }; im.src = s.pImg; th.appendChild(im); }
        var info = document.createElement("div"); info.className = "sug-info";
        var nb = document.createElement("b"); nb.textContent = s.pNom;
        var pv = document.createElement("span");
        pv.textContent = "L. " + (s.pPrec % 1 ? s.pPrec.toFixed(2) : s.pPrec.toFixed(0));
        pv.style.cssText = "display:block;margin-top:6px;font-size:16px;font-weight:800;color:var(--c-primary,#6D28D9)";
        info.appendChild(nb); info.appendChild(pv);
        var bt = document.createElement("button"); bt.className = "sug-plus"; bt.type = "button"; bt.textContent = "+";
        row.appendChild(th); row.appendChild(info); row.appendChild(bt);
        row.onclick = function (ev) {
          if (ev) ev.stopPropagation();
          if (SEL[s.pNom] != null) { delete SEL[s.pNom]; delete (window.llvQ || {})[s.pNom]; row.classList.remove("sel"); bt.textContent = "+"; bt.style.display = ""; var vm = row.querySelector(".sug-mini"); if (vm) vm.remove(); }
          else { SEL[s.pNom] = s.pPrec; window.llvQ = window.llvQ || {}; window.llvQ[s.pNom] = 1; row.classList.add("sel"); bt.style.display = "none"; var mini = document.createElement("div"); mini.className = "sug-mini"; var m1 = document.createElement("button"); m1.type = "button"; m1.textContent = "−"; var mn = document.createElement("span"); mn.textContent = "1"; var m2 = document.createElement("button"); m2.type = "button"; m2.textContent = "+";
          m1.onclick = function (e) { e.stopPropagation(); var q = window.llvQ[s.pNom]; if (q > 1) { q--; window.llvQ[s.pNom] = q; SEL[s.pNom] = s.pPrec * q; mn.textContent = q; } else { delete SEL[s.pNom]; delete window.llvQ[s.pNom]; row.classList.remove("sel"); bt.style.display = ""; mini.remove(); } try { actualizarExtrasPlato(); recalcularModalPlato(); } catch (x) {} };
          m2.onclick = function (e) { e.stopPropagation(); var q = window.llvQ[s.pNom] + 1; window.llvQ[s.pNom] = q; SEL[s.pNom] = s.pPrec * q; mn.textContent = q; try { actualizarExtrasPlato(); recalcularModalPlato(); } catch (x) {} };
          mini.onclick = function (e) { e.stopPropagation(); }; mini.appendChild(m1); mini.appendChild(mn); mini.appendChild(m2); row.appendChild(mini); }
          try { actualizarExtrasPlato(); recalcularModalPlato(); } catch (e) {}
        };
        rowsC.appendChild(row);
      });
      var sg = document.getElementById("dishSugs");
      if (sg && sg.parentNode === cont) cont.insertBefore(wrap, sg); else cont.appendChild(wrap);
    }).catch(function () {});
  }
  try {
    var _mp = mostrarPlatoPro;
    mostrarPlatoPro = function () {
      SEL = {}; window.llvQ = {}; try { var _rid = arguments[0]; if (_rid && typeof _rid === "object") _rid = _rid.rId; prods(_rid); } catch (e) {} var r = _mp.apply(this, arguments);
      [0, 80, 150, 300, 600, 1000, 1500, 3200, 4500, 6000, 8000, 11000, 14000].forEach(function (t) { setTimeout(seccion, t); });
      return r;
    };
  } catch (e) {}
})();
/* /LLV-COMPLEMENTOS */


/* LLV-SUG-FILA: agrupa las sugerencias en una sola fila que se desliza */
(function () {
  var raf = 0;
  function envolver() {
    var sg = document.getElementById("dishSugs");
    if (!sg) return;
    var rows = sg.querySelectorAll(".sug-row");
    if (!rows.length) return;
    var fila = sg.querySelector(".comp-fila.sug-unica");
    if (!fila) {
      fila = document.createElement("div");
      fila.className = "comp-fila sug-unica";
      var top = rows[0];
      while (top.parentNode && top.parentNode !== sg) top = top.parentNode;
      sg.insertBefore(fila, top);
    }
    for (var i = 0; i < rows.length; i++) { if (rows[i].parentNode !== fila) fila.appendChild(rows[i]); }
    var otras = sg.querySelectorAll(".comp-fila");
    for (var j = 0; j < otras.length; j++) { if (otras[j] !== fila && !otras[j].querySelector(".sug-row")) otras[j].remove(); }
  }
  try { new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; envolver(); }); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
})();
/* /LLV-SUG-FILA */

/* LLV-SUG-LIMPIA: quita cajas vacias de relieve que se quedan en las sugerencias */
(function () {
  var raf = 0;
  function limpiar() {
    var sg = document.getElementById("dishSugs"), cp = document.getElementById("dishComp");
    [sg, cp].forEach(function (c) {
      if (!c) return;
      var hijos = c.children;
      for (var i = hijos.length - 1; i >= 0; i--) {
        var h = hijos[i];
        if (h.classList.contains("sug-title") || h.classList.contains("comp-fila")) continue;
        if (!h.querySelector(".sug-thumb") && !h.textContent.trim()) h.remove();
      }
      var filas = c.querySelectorAll(".comp-fila");
      for (var j = 0; j < filas.length; j++) { if (!filas[j].querySelector(".sug-row")) filas[j].remove(); }
    });
  }
  try { new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; limpiar(); }); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
})();
/* /LLV-SUG-LIMPIA */

/* LLV-SUG-REINTENTO: reintenta "Otras personas lo combinaron con" si tarda en cargar */
(function () {
  try {
    var _cs = cargarSugerenciasPlato;
    cargarSugerenciasPlato = async function (token) {
      var r = await _cs.apply(this, arguments);
      [1500, 3500, 6000, 9000, 13000].forEach(function (t) {
        setTimeout(function () {
          try {
            var md = document.getElementById("modalPlatoPro");
            if (md && !md.classList.contains("hidden") && !document.getElementById("dishSugs") && token === dishToken) _cs(token);
          } catch (e) {}
        }, t);
      });
      return r;
    };
  } catch (e) {}
})();
/* /LLV-SUG-REINTENTO */

/* LLV-RECIENTES */
(function () {
  var K = "llvRecientes";
  function fotoDe(id) {
    return restaurantesRapido().then(function (s) {
      var d = s.docs.find(function (x) { return x.id === id; });
      var x = d ? d.data() : {};
      var ks = Object.keys(x).filter(function (k) {
        return /imagen|foto|portada|banner|img|logo/i.test(k) &&
          typeof x[k] === "string" && x[k].length > 10;
      });
      ks.sort(function (a, b) { return /logo/i.test(a) - /logo/i.test(b); });
      return ks.length ? formatearImagen(x[ks[0]]) : "";
    }).catch(function () { return ""; });
  }
  function leer() {
    try { return JSON.parse(localStorage.getItem(K)) || []; }
    catch (e) { return []; }
  }
  function el(tag, css, txt) {
    var x = document.createElement(tag);
    x.style.cssText = css;
    if (txt) x.textContent = txt;
    return x;
  }
  function pintar() {
    var cont = document.getElementById("contRestaurantes");
    var L = leer();
    if (true || !cont || !L.length) return;
    var viejo = document.getElementById(K);
    if (viejo) viejo.remove();
    var box = el("div", "padding:12px 16px 0");
    box.id = K;
    box.appendChild(el("b", "font-size:15px", "Vistos hace poco"));
    var fila = el("div", "display:flex;gap:12px;overflow-x:auto;padding:10px 0 4px");
    L.slice(0, 4).forEach(function (a) {
      var b = el("div", "flex:0 0 calc(25% - 9px);min-width:0;text-align:center;cursor:pointer");
      var aro = el("div", "width:68px;height:68px;margin:0 auto;padding:3px;box-sizing:border-box;border-radius:50%;background:linear-gradient(45deg,#F97316,#0028FF)");
      var foto = el("div", "width:100%;height:100%;border-radius:50%;border:2px solid #fff;box-sizing:border-box;overflow:hidden;background:#eee;display:flex;align-items:center;justify-content:center;font-size:24px", "🍽️");
      fotoDe(a[0]).then(function (src) { if (src) {
        var im = el("img", "width:100%;height:100%;object-fit:cover");
        im.onload = function () { foto.textContent = ""; foto.appendChild(im); };
        im.src = src;
      } });
      aro.appendChild(foto);
      b.appendChild(aro);
      b.appendChild(el("div", "font-size:11px;font-weight:700;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis", a[1]));
      b.onclick = function () { abrirMenuRestaurante.apply(null, a); };
      fila.appendChild(b);
    });
    box.appendChild(fila);
    cont.prepend(box);
  }
  var _menu = abrirMenuRestaurante;
  abrirMenuRestaurante = async function (id, nom, lat, lon, logo) {
    var antes = document.getElementById("listMenuPlatos");
    var r = await _menu.apply(this, arguments);
    var ahora = document.getElementById("listMenuPlatos");
    if (ahora && ahora !== antes) {
      var img = logo && logo.length < 150000 ? logo : "";
      var L = leer();
      if (!L.some(function (a) { return a[0] === id; })) L.unshift([id, nom, lat, lon, img]);
      try { localStorage.setItem(K, JSON.stringify(L.slice(0, 4))); } catch (e) {}
    }
    return r;
  };
  var _ini = cargarInicioPrincipal;
  cargarInicioPrincipal = async function () {
    var r = await _ini.apply(this, arguments);
    pintar();
    return r;
  };
})();


/* LLV-POS-V2 */
;(function () {
  var pos = {}, dedo = 0;
  function clave(x) {
    var c = document.getElementById("contRestaurantes");
    if (!c || !c.contains(x) || document.getElementById("listMenuPlatos")) return "";
    var iguales = Array.prototype.filter.call(c.getElementsByTagName(x.tagName), function (y) {
      return y.className === x.className;
    });
    return x.tagName + "." + x.className + "#" + iguales.indexOf(x);
  }
  document.addEventListener("touchstart", function () { dedo = Date.now(); }, true);
  document.addEventListener("scroll", function (e) {
    var x = e.target;
    if (!x.tagName || Date.now() - dedo > 1500 || x.scrollWidth <= x.clientWidth + 20) return;
    var k = clave(x);
    if (!k || x.scrollWidth <= x.clientWidth + 20) return;
    dedo = Date.now();
    pos[k] = x.scrollLeft;
  }, true);
  setInterval(function () {
    var c = document.getElementById("contRestaurantes");
    if (!c || Date.now() > (window.llvReponer || 0) || Date.now() - dedo < 600) return;
    c.querySelectorAll(".horizontal-scroller,.llv-mp-row,.comp-fila,.llv-grid-rest").forEach(function (x) {
      if (x.classList.contains("llv-fila-logos") || x.scrollLeft > 5 || x.scrollWidth <= x.clientWidth + 20) return;
      var v = pos[clave(x)];
      if (v > 5) {
        x.style.scrollBehavior = "auto";
        x.scrollLeft = v;
      }
    });
  }, 250);
})();

/* LLV-OPTI */
;["click", "popstate"].forEach(function (ev) {
  window.addEventListener(ev, function () {
    window.llvReponer = Date.now() + 5000;
  }, true);
});
/* LLV-REPETIR */
;(function () {
  var lista = document.getElementById("listContHistorial");
  if (!lista) return;
  var b = document.createElement("button");
  b.type = "button";
  b.className = "btn btn-primary";
  b.textContent = "🔁 Repetir mi último pedido";
  b.style.cssText = "display:block;width:100%;margin:0 0 12px";
  lista.parentNode.insertBefore(b, lista);

  function low(s) { return String(s || "").trim().toLowerCase(); }
  function hora(p) { return p.timestamp ? p.timestamp.toMillis() : 0; }

  var cache = null, t = 0;
  async function traer() {
    var s = await db.collection("clientes").doc(miTelefono)
      .collection("mis_pedidos").orderBy("timestamp", "desc").limit(1).get();
    if (s.empty) return {};
    var p = s.docs[0].data();
    var res = await Promise.all([
      db.collection("restaurantes").doc(p.rId).get(),
      db.collection("restaurantes").doc(p.rId).collection("productos").get()
    ]);
    return { p: p, rd: res[0].data() || {}, snap: res[1] };
  }
  function preparar() {
    if (cache && Date.now() - t < 60000) return cache;
    t = Date.now();
    cache = traer();
    cache.catch(function () { cache = null; });
    return cache;
  }
  new IntersectionObserver(function (e) {
    if (e[e.length - 1].isIntersecting) preparar().catch(function () {});
    else cache = null;
  }).observe(b);

  window.llvRepetir = function () { return repetir().catch(function (e) { cache = null; alert("No se pudo repetir: " + e.message); }); };
  async function repetir() {
    var D = await preparar();
    var p = D.p, rd = D.rd;
    if (!p) return alert("Aún no tienes pedidos.");
    if (String(rd.estado || "").toUpperCase() === "CERRADO")
      return alert(p.restaurante_nombre + " está cerrado ahora.");
    var prods = {};
    D.snap.forEach(function (d) {
      var x = d.data();
      prods[low(x.nombre)] = x;
    });
    var lineas = [], descs = [], total = 0, extras = 0, img = "", conOps = false;
    var viejas = String(p.nombre_plato || "").split("\n");
    for (var i = 0; i < viejas.length; i++) {
      var m = viejas[i].trim().match(/^(\d+)x (.+)$/);
      var k = m && Object.keys(prods).filter(function (n) { return low(m[2]) === n || low(m[2]).indexOf(n + " (") === 0; }).sort(function (y, z) { return z.length - y.length; })[0];
      var x = k && prods[k];
      if (x && k !== low(m[2])) conOps = true;
      if (!x || x.disponible === false || !(Number(x.precio) > 0))
        return alert("Ese pedido tiene opciones o productos que cambiaron. Ármalo desde el menú de " + p.restaurante_nombre + ".");
      var v = Number(x.precio) * Number(m[1]);
      total += v;
      if (i) extras += v;
      else img = formatearImagen(x.imagenUrl);
      lineas.push(viejas[i].trim());
      descs.push(String(x.descripcion || "").replace(/\n/g, " "));
    }
    if (conOps) {
      if (!(Number(p.subtotal) >= total)) return alert("Los precios cambiaron. Arma el pedido desde el menú.");
      total = Number(p.subtotal);
    }
    llvRepetirAlCarrito(p, lineas, prods, total);
  }

  b.onclick = function () {
    b.disabled = true; b.textContent = "⏳ Preparando tu pedido...";
    repetir().catch(function () {
      alert("No se pudo repetir el pedido. Intenta de nuevo.");
    }).then(function () { b.disabled = false; b.textContent = "🔁 Repetir mi último pedido"; });
  };
})();
/* LLV-NOTA */
;(function () {
  var card = document.querySelector("#layoutTipoServicio .item-preview-card");
  if (!card) return;
  var t = document.createElement("textarea");
  t.id = "llvNota";
  t.maxLength = 150;
  t.rows = 2;
  t.placeholder = "📝 Nota (opcional): sin cebolla, tocar el portón...";
  t.style.cssText = "display:block;box-sizing:border-box;width:calc(100% - 32px);margin:12px auto;padding:12px;border-radius:14px;border:1px solid #CBD5E1;background:#fff;color:#111;font:500 16px system-ui,sans-serif;resize:none";
  card.parentNode.insertBefore(t, card.nextSibling);

  var rest = "";
  var _abrir = abrirPantallaTipoServicio;
  abrirPantallaTipoServicio = function () {
    if (rest !== restIdSeleccionadoTemp) t.value = "";
    rest = restIdSeleccionadoTemp;
    return _abrir.apply(this, arguments);
  };

  var _crear = crearPedidoConId;
  crearPedidoConId = async function (rId, m) {
    var n = t.value.trim().replace(/\s+/g, " ");
    if (n) {
      m.nota_cliente = n;
      m.cliente_direccion_desc = (m.cliente_direccion_desc || "") + " | NOTA: " + n;
    }
    var r = await _crear.apply(this, arguments);
    t.value = "";
    return r;
  };
})();

/* LLV-NOTA-V3 */
;(function () {
  var t = document.getElementById("llvNota");
  if (!t) return;
  function css(el, s) {
    s.split(";").forEach(function (r) {
      var i = r.indexOf(":");
      if (i > 0) el.style.setProperty(r.slice(0, i), r.slice(i + 1), "important");
    });
  }
  function nuevo(tag, s, txt) {
    var x = document.createElement(tag);
    css(x, s);
    if (txt) x.textContent = txt;
    return x;
  }
  var caja = nuevo("div", "margin:14px 16px;padding:16px;border-radius:14px;background:#fff;border:1px solid #E3E5EC;box-shadow:none");
  t.parentNode.insertBefore(caja, t);
  caja.appendChild(nuevo("div", "font-size:17px;font-weight:800;color:#14102E", "Nota para tu pedido"));
  caja.appendChild(nuevo("div", "font-size:13px;color:#6B6890;margin:2px 0 10px", "Opcional. Toca una o escribe la tuya."));
  var fila = nuevo("div", "display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px");
  ["Sin cebolla", "Sin chile", "Llamar al llegar", "Tocar el portón"].forEach(function (op) {
    var b = nuevo("button", "border:1px solid #D5D8E2;border-radius:8px;padding:8px 13px;background:transparent;color:#3A3F50;font-size:13px;font-weight:500", op);
    b.type = "button";
    b.onclick = function () {
      if (t.value.indexOf(op) < 0) t.value = (t.value ? t.value + ", " : "") + op;
    };
    fila.appendChild(b);
  });
  caja.appendChild(fila);
  caja.appendChild(t);
  t.placeholder = "Ej.: casa azul, frente a la pulpería";
  css(t, "width:100%;margin:0;border:1px solid #D5D8E2;border-radius:12px;background:#fff;color:#14102E;box-shadow:none");
})();

/* LLV-NOTA-OSCURO */
;(function () {
  if (!matchMedia("(prefers-color-scheme: dark)").matches) return;
  var t = document.getElementById("llvNota");
  if (!t || !t.parentNode) return;
  function f(el, s) {
    for (var k in s) el.style.setProperty(k, s[k], "important");
  }
  var caja = t.parentNode;
  f(caja, { "background": "#16161A", "color": "#F5F3FF", "border": "1px solid #2A2A32", "box-shadow": "none" });
  if (caja.children[0]) f(caja.children[0], { "color": "#F5F3FF" });
  if (caja.children[1]) f(caja.children[1], { "color": "#8E93A3" });
  caja.querySelectorAll("button").forEach(function (b) {
    f(b, { "background": "transparent", "color": "#B5B9C6", "border": "1px solid #2A2A32", "border-radius": "8px" });
  });
  f(t, { "background": "#0F0F13", "color": "#F5F3FF", "border-color": "#2A2A32", "border-radius": "12px" });
  var st = document.createElement("style");
  st.textContent = "#llvNota::placeholder{color:#8E93A3!important;opacity:1}";
  document.head.appendChild(st);
})();
/* LLV-LOADER-PLATO: aviso de carga mientras salen bebidas y sugerencias */
(function () {
  try {
    var st = document.createElement("style");
    st.textContent = "@keyframes llvSpin{to{transform:rotate(360deg)}}#dishCargando{display:flex;align-items:center;gap:12px;margin:18px 4px;padding:14px 16px;border-radius:18px;font-weight:700;font-size:15px;color:var(--c-primary,#6D28D9);background:rgba(0,40,255,.08)}#dishCargando i{width:22px;height:22px;flex:none;border-radius:50%;border:3px solid rgba(0,40,255,.25);border-top-color:#0028FF;animation:llvSpin .8s linear infinite}";
    document.head.appendChild(st);
    var o = mostrarPlatoPro;
    mostrarPlatoPro = function () {
      var r = o.apply(this, arguments);
      try {
        var old = document.getElementById("dishCargando");
        if (old) old.remove();
        var cont = document.getElementById("modalDishOptions");
        if (!cont) return r;
        var box = document.createElement("div");
        box.id = "dishCargando";
        var sp = document.createElement("i");
        var tx = document.createElement("span");
        tx.textContent = "Cargando complementos y sugerencias…";
        box.appendChild(sp); box.appendChild(tx);
        cont.appendChild(box);
        var t0 = Date.now(), visto = 0;
        var iv = setInterval(function () {
          var md = document.getElementById("modalPlatoPro");
          var ya = document.getElementById("dishSugs") && document.getElementById("dishComp");
          var alguna = document.getElementById("dishSugs") || document.getElementById("dishComp");
          if (alguna && !visto) visto = Date.now();
          var fin = ya || (visto && Date.now() - visto > 1500) || Date.now() - t0 > 12000 || !md || md.classList.contains("hidden");
          if (fin) { clearInterval(iv); var b = document.getElementById("dishCargando"); if (b) b.remove(); }
        }, 150);
      } catch (e) {}
      return r;
    };
  } catch (e) {}
})();
/* /LLV-LOADER-PLATO */
/* LLV-VISTA-PREVIA: boton en las imagenes + zoom + boton atras */
(function () {
  var histOn = false, ov = null, im = null;
  window.llvAbrirVista = function (s) { abrir(s); };
  window.llvCerrarVista = function () { limpiar(); };
  var S = 1, TX = 0, TY = 0, mode = "", d0 = 0, s0 = 1, px = 0, py = 0, mov = 0, lastTap = 0, tapT = 0;
  function aplicar() { if (im) im.style.transform = "translate(" + TX + "px," + TY + "px) scale(" + S + ")"; }
  function reset() { S = 1; TX = 0; TY = 0; aplicar(); }
  function limpiar() { clearTimeout(tapT); if (ov) { ov.remove(); ov = null; im = null; } }
  function cerrar() { if (!ov) return; limpiar(); if (histOn) { histOn = false; try { history.back(); } catch (e) {} } }
  function dist(a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
  function abrir(src) {
    if (ov && !ov.isConnected) { limpiar(); histOn = false; } if (!src || ov) return;
    S = 1; TX = 0; TY = 0; mode = ""; lastTap = 0;
    ov = document.createElement("div");
    ov.id = "llvVista";
    ov.style.cssText = "position:fixed;top:0;left:0;right:0;bottom:0;z-index:100003;background:rgba(10,5,25,.92);display:flex;align-items:center;justify-content:center;padding:16px;overflow:hidden;touch-action:none;-webkit-touch-callout:none;user-select:none";
    im = document.createElement("img");
    im.src = src; im.draggable = false;
    im.style.cssText = "max-width:100%;max-height:86vh;object-fit:contain;border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.5);transform-origin:center center;will-change:transform";
    var x = document.createElement("div");
    x.textContent = "\u2715";
    x.style.cssText = "position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);right:16px;width:42px;height:42px;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font:700 20px system-ui,sans-serif;display:flex;align-items:center;justify-content:center;z-index:2";
    x.onclick = function (e) { e.stopPropagation(); cerrar(); };
    ov.addEventListener("touchstart", function (e) {
      if (e.target === x) return;
      e.preventDefault();
      if (e.touches.length === 2) { mode = "pinch"; d0 = dist(e.touches[0], e.touches[1]); s0 = S; mov = 99; }
      else if (e.touches.length === 1) { mode = "pan"; px = e.touches[0].clientX; py = e.touches[0].clientY; mov = 0; }
    }, { passive: false });
    ov.addEventListener("touchmove", function (e) {
      e.preventDefault();
      if (mode === "pinch" && e.touches.length === 2) {
        S = Math.max(1, Math.min(5, s0 * dist(e.touches[0], e.touches[1]) / d0));
        if (S === 1) { TX = 0; TY = 0; }
        aplicar();
      } else if (mode === "pan" && e.touches.length === 1) {
        var cx = e.touches[0].clientX, cy = e.touches[0].clientY;
        mov += Math.abs(cx - px) + Math.abs(cy - py);
        if (S > 1) { TX += cx - px; TY += cy - py; aplicar(); }
        px = cx; py = cy;
      }
    }, { passive: false });
    ov.addEventListener("touchend", function (e) {
      if (e.touches.length > 0) { if (e.touches.length === 1) { mode = "pan"; px = e.touches[0].clientX; py = e.touches[0].clientY; mov = 99; } return; }
      var fue = mode; mode = "";
      if (fue === "pinch" && S < 1.05) reset();
      if (fue !== "pan" || mov > 12) return;
      var ahora = Date.now(), c = e.changedTouches[0];
      if (ahora - lastTap < 300) {
        clearTimeout(tapT); lastTap = 0;
        if (S > 1) reset();
        else { S = 2.5; TX = -(c.clientX - window.innerWidth / 2) * (S - 1); TY = -(c.clientY - window.innerHeight / 2) * (S - 1); aplicar(); }
      } else {
        lastTap = ahora;
        clearTimeout(tapT);
        tapT = setTimeout(function () { if (S <= 1.05) cerrar(); }, 300);
      }
    }, { passive: false });
    ov.appendChild(im); ov.appendChild(x);
    document.body.appendChild(ov);
  }

  /* ---- boton en las imagenes ---- */
  var lista = [], raf = 0;
  var ICONO = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  function grande(i) { return i.src && !i.classList.contains("hidden") && i.offsetWidth >= 70 && i.offsetHeight >= 70; }
  function sincronizar() {
    lista = lista.filter(function (p) {
      if (!p.i.isConnected) { p.b.remove(); return false; }
      p.b.style.display = grande(p.i) ? "flex" : "none";
      return true;
    });
  }
  function agregar(i) {
    /* LLV-SIN-VISTA */
    if (i.closest('#layoutAnimacion, [id*="oader"], [class*="loader"], [id*="plash"], [class*="splash"]')) return;
    var s = i.getAttribute("src") || "";
    if (!/^(https?|data):/.test(s) && /logo/i.test(s)) return;
    if (i.dataset.llvv || i.closest("#llvVista") || i.closest(".hero-slider-wrap")) return;
    var padre = i.closest(".sug-row") || i.closest(".product-row-card") || i.parentElement; if (!padre) return;
    i.dataset.llvv = "1";
    if (getComputedStyle(padre).position === "static") padre.style.position = "relative";
    var b = document.createElement("button");
    b.type = "button"; b.className = "llvv-btn"; b._i = i; b.setAttribute("aria-label", "Ver imagen"); b.innerHTML = ICONO;
    b.style.cssText = "position:absolute;top:8px;right:8px;width:34px;height:34px;border-radius:12px;border:1px solid rgba(255,255,255,.35);padding:0;background:rgba(20,12,40,.45);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:0 2px 8px rgba(0,0,0,.3);display:none;align-items:center;justify-content:center;z-index:5;cursor:pointer;-webkit-tap-highlight-color:transparent";
    if (padre.classList.contains("sug-row")) { b.style.top = "6px"; b.style.left = "6px"; b.style.right = "auto"; }
    if (padre.classList.contains("product-row-card")) { b.style.top = "4px"; b.style.right = "6px"; b.style.width = "28px"; b.style.height = "28px"; b.style.borderRadius = "10px"; }
    ["click", "touchstart", "touchend", "pointerdown", "pointerup", "mousedown", "mouseup"].forEach(function (ev) {
      b.addEventListener(ev, function (e) { e.stopPropagation(); if (ev === "click") { e.preventDefault(); abrir(i.currentSrc || i.src); } }, ev === "touchstart" ? { passive: true } : false);
    });
    padre.appendChild(b);
    lista.push({ i: i, b: b });
    i.addEventListener("load", sincronizar);
  }
  function revisar() {
    raf = 0;
    document.querySelectorAll("img").forEach(function (i) { if (!i.dataset.llvv && !i.closest("#llvVista") && (i.offsetWidth >= 70 || !i.complete)) agregar(i); });
    sincronizar();
  }
  function pedir() {}
  /* LLV-TOQUE: vista previa al mantener presionada la foto */
  (function () {
    var reloj = 0, x = 0, y = 0, abierta = false, largo = false, hasta = 0;
    var css = document.createElement("style");
    css.textContent = "img{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}";
    document.head.appendChild(css);
    function foto(e) {
      var i = e.target;
      return i && i.tagName === "IMG" && i.offsetWidth >= 70 && !i.closest("#llvVista,.hero-slider-wrap,.leaflet-container,.maplibregl-map") ? i : null;
    }
    function soltar() { clearTimeout(reloj); if (largo) { largo = false; hasta = Date.now() + 500; } }
    document.addEventListener("pointerdown", function (e) {
      var i = foto(e); hasta = 0; clearTimeout(reloj);
      if (!i) return;
      x = e.clientX; y = e.clientY;
      reloj = setTimeout(function () {
        largo = true; abierta = true;
        abrir(i.currentSrc || i.src);
      }, 500);
    }, { capture: true, passive: true });
    document.addEventListener("pointermove", function (e) { if (Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 12) clearTimeout(reloj); }, { capture: true, passive: true });
    document.addEventListener("pointerup", soltar, true);
    document.addEventListener("pointercancel", soltar, true);
    document.addEventListener("contextmenu", function (e) { if (foto(e) || largo) e.preventDefault(); }, true);
    function atras(e) { if (!abierta) return; abierta = false; e.stopImmediatePropagation(); cerrar(); }
    function revisarCierre() {
      var v = document.getElementById("llvVista");
      var s = v && getComputedStyle(v);
      if (abierta && (!v || s.display === "none" || s.visibility === "hidden" || s.opacity === "0")) history.back();
    }
    document.addEventListener("click", function (e) {
      if (largo || Date.now() < hasta) { e.stopPropagation(); e.preventDefault(); return; }
    }, true);
  })();
  try { new MutationObserver(pedir).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "src"] }); } catch (e) {}
  window.addEventListener("load", pedir);
  setTimeout(pedir, 600);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrar(); });
})();
/* /LLV-VISTA-PREVIA */

/* LLV-VISTA-BOTON-PRIORIDAD: el boton gana el toque en tarjetas de locales */
(function () {
  function btnDe(e) { return e.target && e.target.closest ? e.target.closest(".llvv-btn") : null; }
  ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"].forEach(function (ev) {
    window.addEventListener(ev, function (e) { if (btnDe(e)) e.stopImmediatePropagation(); }, { capture: true, passive: true });
  });
  window.addEventListener("click", function (e) {
    var b = btnDe(e); if (!b || !b._i) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (window.llvAbrirVista) window.llvAbrirVista(b._i.currentSrc || b._i.src);
  }, true);
})();
/* /LLV-VISTA-BOTON-PRIORIDAD */
/* LLV-SALUDO: frase inteligente y rotativa en el encabezado */
(function () {
  var nombre = "", hist = [], lock = false, actual = "";
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : ""; }
  function frases() {
    var n = nombre, x = n ? ", " + n : "";
    var d = new Date(), h = d.getHours(), dia = d.getDay(), f = d.getDate(), mes = d.getMonth() + 1, p = [], fuertes = [];
    if (h >= 5 && h < 11) p.push("\u00A1Buenos d\u00EDas" + x + "!", "Arranca el d\u00EDa con sabor", "\u00BFDesayunamos" + x + "?", "Un desayuno rico te espera");
    else if (h >= 11 && h < 14) p.push("\u00A1Buen mediod\u00EDa" + x + "!", "Hora del almuerzo", "\u00BFAlmorzamos" + x + "?", "El almuerzo est\u00E1 a un toque");
    else if (h >= 14 && h < 18) p.push("\u00A1Buenas tardes" + x + "!", "\u00BFUn antojito" + x + "?", "Hora de la merienda", "Un helado cae perfecto");
    else if (h >= 18 && h < 22) p.push("\u00A1Buenas noches" + x + "!", "\u00BFCenamos" + x + "?", "Cena sin cocinar", "Noche de antojos");
    else p.push("\u00BFDesvelo" + x + "? Hay antojo", "Los desvelados tambi\u00E9n comen", "Antojo de madrugada");
    p.push("\u00A1Qu\u00E9 gusto verte" + x + "!", "\u00BFQu\u00E9 se te antoja" + x + "?", "Hoy mereces un gustito", "R\u00E1pido hasta tu puerta", "Prueba algo nuevo hoy", "Locales cerca de ti");
    if (dia === 1) p.push("\u00A1\u00C1nimo, es lunes!");
    if (dia === 2) p.push("\u00A1Martes de antojos!");
    if (dia === 3) p.push("Mitad de semana, \u00A1t\u00FA puedes!");
    if (dia === 4) p.push("Ya casi es viernes");
    if (dia === 5) p.push("\u00A1Por fin viernes!", "Viernes de antojos");
    if (dia === 6) p.push("\u00A1Feliz s\u00E1bado!", "S\u00E1bado de peli y antojo");
    if (dia === 0) p.push("\u00A1Feliz domingo!", "Domingo en casa, antojo seguro");
    if (f === 15 || f === 30) p.push("\u00A1D\u00EDa de pago!", "\u00A1D\u00EDa de pago! Date un gusto");
    if (mes === 12 && f >= 24 && f <= 25) fuertes.push("\u00A1Feliz Navidad" + x + "!");
    else if (mes === 12 && f < 24) p.push("\u00A1Ya huele a Navidad!");
    if ((mes === 12 && f === 31) || (mes === 1 && f === 1)) fuertes.push("\u00A1Feliz A\u00F1o Nuevo" + x + "!");
    if (mes === 9 && f === 15) fuertes.push("\u00A1Viva Honduras!"); else if (mes === 9) p.push("Mes patrio");
    if (mes === 2 && f === 14) fuertes.push("\u00A1Feliz San Valent\u00EDn!");
    if (mes === 10 && f === 31) fuertes.push("\u00A1Feliz Halloween!");
    return fuertes.concat(fuertes, fuertes, p);
  }
  function elegir() {
    var l = frases(), c = l.filter(function (s) { return hist.indexOf(s) < 0; });
    if (!c.length) c = l.filter(function (s) { return s !== actual; });
    if (!c.length) c = l;
    var e = c[Math.floor(Math.random() * c.length)];
    hist.push(e); if (hist.length > 8) hist.shift();
    return e;
  }
  function escribir(el, t) { lock = true; el.textContent = t; actual = t; lock = false; }
  function poner() {
    var el = document.getElementById("tvSaludo");
    if (!el || lock) return;
    var t = el.textContent || "", m = t.match(/^Hola,\s*(\S+)/);
    if (m) nombre = cap(m[1]);
    if (!m && t !== "Entregar en") return;
    escribir(el, elegir());
  }
  function rotar() {
    var el = document.getElementById("tvSaludo");
    if (!el || document.hidden) return;
    el.style.opacity = "0";
    setTimeout(function () { escribir(el, elegir()); el.style.opacity = "1"; }, 250);
  }
  function iniciar() {
    var el = document.getElementById("tvSaludo");
    if (!el) { setTimeout(iniciar, 500); return; }
    try { new MutationObserver(poner).observe(el, { childList: true, characterData: true, subtree: true }); } catch (e) {}
    poner();
    setInterval(rotar, 4500);
  }
  iniciar();
})();
/* /LLV-SALUDO */

/* LLV-UBI-ANIM: la ubicacion larga se desplaza para poder leerla */
(function () {
  function el() { return document.getElementById("tvUbicacion"); }
  function medir() {
    var e = el(); if (e == null) return;
    var w = e.firstElementChild; if (w == null) return;
    var r = w.firstElementChild; if (r == null) return;
    var d = w.clientWidth - r.offsetWidth;
    if (w.clientWidth > 0 && d < -2) {
      e.style.setProperty("--ubi-d", d + "px");
      e.style.setProperty("--ubi-t", Math.max(4, -d / 24).toFixed(1) + "s");
      e.classList.add("ubi-corre");
    } else e.classList.remove("ubi-corre");
  }
  function envolver() {
    var e = el(); if (e == null) return;
    var w = e.firstElementChild;
    if (w == null || w.className != "ubi-win") {
      var t = e.textContent;
      e.textContent = "";
      w = document.createElement("span"); w.className = "ubi-win";
      var r = document.createElement("span"); r.className = "ubi-run"; r.textContent = t;
      w.appendChild(r); e.appendChild(w);
    }
    medir();
  }
  var e0 = el();
  if (e0 == null) return;
  try { new MutationObserver(envolver).observe(e0, { childList: true }); } catch (x) {}
  try { new ResizeObserver(medir).observe(e0); } catch (x) {}
  window.addEventListener("resize", medir);
  envolver();
})();
/* /LLV-UBI-ANIM */

/* LLV-DESLIZA v4: flecha al borde de la fila; al tocarla, la fila se desliza */
(function () {
  function flecha(fila) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "llv-flecha";
    b.setAttribute("aria-label", "Ver más");
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
    ["touchstart", "pointerdown", "mousedown"].forEach(function (ev) {
      b.addEventListener(ev, function (e) { e.stopPropagation(); }, ev === "touchstart" ? { passive: true } : false);
    });
    b.addEventListener("click", function (e) {
      e.stopPropagation(); e.preventDefault();
      var paso = Math.round(fila.clientWidth * 0.75);
      try { fila.scrollBy({ left: paso, behavior: "smooth" }); } catch (x) { fila.scrollLeft += paso; }
    });
    b._f = fila;
    document.body.appendChild(b);
    return b;
  }
  function una(fila) {
    var r = fila.getBoundingClientRect();
    var hay = fila.clientWidth > 0 && fila.scrollWidth - fila.clientWidth - fila.scrollLeft > 12;
    var c = r.top + r.height / 2;
    var ver = r.height > 0 && c > 120 && c < window.innerHeight - 230;
    var e = fila._llvF;
    if (hay === false || ver === false) { if (e) e.style.display = "none"; return; }
    if (e == null || e.isConnected === false) { e = flecha(fila); fila._llvF = e; }
    e.style.display = "flex";
    e.style.top = Math.max(120, Math.round(r.top - 15)) + "px";
  }
  function revisar() {
    document.querySelectorAll(".llv-flecha, .llv-desliza").forEach(function (e) {
      if (e.className.indexOf("llv-desliza") >= 0 || e._f == null || e._f.isConnected === false) e.remove();
    });
    document.querySelectorAll(".comp-fila").forEach(una);
  }
  setInterval(revisar, 400);
  document.addEventListener("scroll", revisar, true);
  window.addEventListener("resize", revisar);
  setTimeout(revisar, 600);
})();
/* /LLV-DESLIZA */

/* LLV-RESUMEN-EXTRA: agrega al resumen lo elegido en "Algo para tomar" */
(function () {
  var raf = 0;
  function num(t) { return parseFloat(String(t).replace(/[^0-9.]/g, "")) || 0; }
  function money(x) { return "L. " + Number(x).toFixed(2); }
  function pintar() {
    raf = 0;
    var box = document.getElementById("dishResumen");
    if (box == null) return;
    var lista = box.querySelector(".res-lista");
    if (lista == null || lista.querySelector(".res-extra")) return;
    var sel = {};
    try { sel = window.llvSelGet ? window.llvSelGet() : {}; } catch (e) {}
    var nombres = Object.keys(sel);
    if (nombres.length === 0) return;
    var filas = lista.querySelectorAll(".res-fila");
    var prod = 0;
    box.querySelectorAll(".res-tot").forEach(function (t) {
      if (/Productos/.test(t.textContent) && t.lastElementChild) prod = num(t.lastElementChild.textContent);
    });
    var suma = 0;
    filas.forEach(function (f) { var p = f.querySelector(".res-precio"); if (p) suma += num(p.textContent); });
    var extras = 0;
    nombres.forEach(function (n) { extras += Number(sel[n]) || 0; });
    if (filas.length && Math.abs(suma - prod) < 0.01) {
      var p0 = filas[0].querySelector(".res-precio");
      var nuevo = num(p0.textContent) - extras;
      if (p0 && nuevo >= 0) p0.textContent = money(nuevo);
    }
    nombres.forEach(function (n) {
      var q = (window.llvQ && window.llvQ[n]) || 1;
      var f = document.createElement("div"); f.className = "res-fila res-extra";
      var a = document.createElement("span"); a.className = "res-q"; a.textContent = q + "x";
      var i = document.createElement("div"); i.className = "res-info";
      var b = document.createElement("b"); b.textContent = n;
      var s = document.createElement("small"); s.textContent = "🥤 Algo para tomar";
      i.appendChild(b); i.appendChild(s);
      var p = document.createElement("span"); p.className = "res-precio"; p.textContent = money(sel[n]);
      f.appendChild(a); f.appendChild(i); f.appendChild(p);
      lista.appendChild(f);
    });
  }
  function pedir() { if (raf === 0) raf = requestAnimationFrame(pintar); }
  try { new MutationObserver(pedir).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
})();
/* /LLV-RESUMEN-EXTRA */
/* LLV-CALIFICAR */
;(function () {
  var K = "llvPorCalificar";
  var _crear = crearPedidoConId;
  crearPedidoConId = async function (rId, m) {
    var ref = await _crear.apply(this, arguments);
    localStorage.setItem(K, JSON.stringify({ r: rId, p: ref.id }));
    return ref;
  };
  window.llvCerrarCalif = function () {
    var v = document.getElementById("llvCalif");
    if (v) v.remove();
    localStorage.removeItem(K);
  };
  function nuevo(tag, css, txt) {
    var x = document.createElement(tag);
    x.style.cssText = css;
    if (txt) x.textContent = txt;
    return x;
  }
  function estrellas(caja, titulo) {
    var v = { n: 0 }, L = [];
    caja.appendChild(nuevo("div", "font-weight:800;margin-top:14px", titulo));
    var f = nuevo("div", "display:flex;justify-content:center;gap:6px");
    [1, 2, 3, 4, 5].forEach(function (i) {
      var s = nuevo("span", "font-size:38px;color:#CBD5E1;cursor:pointer", "★");
      s.onclick = function () {
        v.n = i;
        L.forEach(function (e, j) { e.style.color = j < i ? "#F59E0B" : "#CBD5E1"; });
      };
      L.push(s);
      f.appendChild(s);
    });
    caja.appendChild(f);
    return v;
  }
  function mostrar(ref, p) {
    var fondo = nuevo("div", "position:fixed;top:0;left:0;right:0;bottom:0;z-index:100001;background:rgba(15,23,42,.75);display:flex;align-items:center;justify-content:center;padding:18px");
    fondo.id = "llvCalif";
    var c = nuevo("div", (matchMedia("(prefers-color-scheme: dark)").matches ? "background:#1F1A30;color:#F5F3FF;" : "background:#fff;color:#14102E;") + "border-radius:22px;padding:20px;width:100%;max-width:340px;text-align:center;font-family:system-ui,sans-serif");
    c.appendChild(nuevo("div", "font-size:20px;font-weight:800", "¡Pedido entregado! 🎉"));
    var loc = estrellas(c, p.restaurante_nombre || "El restaurante");
    var rep = null;
    var t = nuevo("textarea", "width:100%;box-sizing:border-box;margin:14px 0;padding:10px;border-radius:12px;border:1px solid #CBD5E1;" + (matchMedia("(prefers-color-scheme: dark)").matches ? "background:#2D2646;color:#F5F3FF;" : "background:#fff;color:#111;") + "font-size:16px");
    t.maxLength = 200;
    t.placeholder = "Comentario (opcional)";
    var ok = nuevo("button", "width:100%;border:0;border-radius:14px;padding:13px;background:#001FC4;color:#fff;font-weight:800;font-size:16px", "Enviar calificación");
    var no = nuevo("button", "border:0;background:none;color:inherit;opacity:.65;margin-top:10px;font-size:14px", "Ahora no");
    ok.onclick = function () {
      if (!loc.n || (rep && !rep.n)) return alert("Toca las estrellas para calificar.");
      ok.disabled = true;
      var d = { calif_local: loc.n, calif_comentario: t.value.trim() };
      if (rep) d.calif_repartidor = rep.n;
      window.llvGuardarCalif(ref, d).then(window.llvCerrarCalif).catch(function () {
        ok.disabled = false;
        alert("No se pudo enviar. Intenta de nuevo.");
      });
    };
    no.onclick = window.llvCerrarCalif;
    c.appendChild(t);
    c.appendChild(ok);
    fondo.appendChild(c);
    document.body.appendChild(fondo);
  }
  var oyendo = "", parar = null;
  function escuchar() {
    var x = JSON.parse(localStorage.getItem(K) || "null");
    var id = x ? x.p : "";
    if (id === oyendo) return;
    if (parar) parar();
    parar = null;
    oyendo = id;
    if (!x) return;
    var ref = db.collection("restaurantes").doc(x.r).collection("pedidos").doc(x.p);
    parar = ref.onSnapshot(function (doc) {
      var p = doc.data();
      if (!p) return;
      var es = String(p.estado || "").toUpperCase();
      if (/CANCEL|RECHAZ/.test(es) || p.calif_local) {
        if (!document.getElementById("llvCalif")) localStorage.removeItem(K);
      } else if (/ENTREGAD|FINALIZAD|COMPLETAD/.test(es) && !document.getElementById("llvCalif")) {
        mostrar(ref, p);
      }
    }, function () {
      setTimeout(function () { oyendo = ""; }, 15000);
    });
  }
  setInterval(escuchar, 1000);
})();

/* LLV-ESTRELLAS */
;(function () {
  window.llvGuardarCalif = function (ref, d) {
    var inc = firebase.firestore.FieldValue.increment;
    var b = db.batch();
    b.update(ref, d);
    b.update(ref.parent.parent, { calif_suma: inc(d.calif_local), calif_total: inc(1) });
    return b.commit();
  };
  var t = 0;
  async function pintar() {
    t = 0;
    var c = document.getElementById("contRestaurantes");
    if (!c || document.getElementById("listMenuPlatos")) return;
    var s = await restaurantesRapido(), notas = {};
    s.docs.forEach(function (doc) {
      var x = doc.data();
      if (x.calif_total > 0 && x.nombre)
        notas[x.nombre.trim()] = "★ " + (x.calif_suma / x.calif_total).toFixed(1) + " (" + x.calif_total + ")";
    });
    c.querySelectorAll("h2,h3,h4,h5,b,strong,div,span,p").forEach(function (e) {
      if (e.children.length || e.dataset.llvc || e.closest("#llvRecientes, .hero-slider-wrap")) return;
      var n = notas[e.textContent.trim()];
      if (!n) return;
      e.dataset.llvc = "1";
      var v = document.createElement("div");
      v.textContent = n;
      window.llvBadge(e, v);
    });
  }
  new MutationObserver(function () {
    if (!t) t = setTimeout(function () { pintar().catch(function () {}); }, 900);
  }).observe(document.body, { childList: true, subtree: true });
})();

/* LLV-BADGE */
window.llvBadge = function (e, v) {
  v.style.cssText = "display:inline-block;width:max-content;padding:6px 13px;border-radius:20px;border:2px solid #fff;background:linear-gradient(135deg,#FDE047,#F59E0B);color:#422006;font-size:15px;font-weight:900;line-height:1.2;box-shadow:0 4px 12px rgba(180,83,9,.45);white-space:nowrap";
  var info = e.parentElement;
  var foto = info.previousElementSibling;
  if (foto && foto.offsetHeight >= 90) {
    if (getComputedStyle(foto).position === "static") foto.style.position = "relative";
    v.style.position = "absolute";
    v.style.left = "12px";
    v.style.bottom = "10px"; v.style.padding = "4px 11px"; v.style.fontSize = "14px";
    v.style.zIndex = "4";
    foto.appendChild(v);
  } else {
    v.style.margin = "4px 0";
    e.after(v);
  }
};

/* LLV-BADGE2: estrellas debajo del nombre, sin tapar nada */
window.llvBadge = function (e, v) {
  var centro = getComputedStyle(e).textAlign === "center";
  v.style.cssText = "display:table;width:max-content;margin:4px " + (centro ? "auto" : "0") + " 2px;padding:3px 11px;border-radius:12px;background:linear-gradient(135deg,#FDE047,#F59E0B);color:#422006;font-size:13px;font-weight:900;line-height:1.3;box-shadow:0 2px 6px rgba(180,83,9,.35);white-space:nowrap";
  e.after(v);
};
/* LLV-BUSQUEDAS-RECIENTES */
;(function () {
  var K = "llvBusquedas";
  var et = document.getElementById("etBuscador");
  if (!et) return;
  var caja = null;

  function leer() {
    try { return JSON.parse(localStorage.getItem(K)) || []; } catch (e) { return []; }
  }
  function guardar(L) {
    try { localStorage.setItem(K, JSON.stringify(L.slice(0, 6))); } catch (e) {}
  }
  function agregar(t) {
    t = String(t || "").trim().replace(/\s+/g, " ");
    if (t.length < 2 || document.getElementById("listMenuPlatos")) return;
    var low = t.toLowerCase();
    guardar([t].concat(leer().filter(function (x) { return x.toLowerCase() !== low; })));
  }
  function quitar() {
    if (caja) { caja.remove(); caja = null; }
  }
  function el(tag, css, txt) {
    var x = document.createElement(tag);
    x.style.cssText = css;
    if (txt) x.textContent = txt;
    return x;
  }
  function buscar(t) {
    et.value = t;
    quitar();
    et.dispatchEvent(new Event("input", { bubbles: true }));
    agregar(t);
    et.blur();
  }

  function mostrar() {
    quitar();
    var L = leer();
    if (!L.length || et.value.trim() || document.getElementById("listMenuPlatos")) return;
    var osc = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
    var tinta = osc ? "#F5F3FF" : "#14102E";
    var suave = osc ? "#2D2646" : "#F3F0FF";
    var r = et.getBoundingClientRect();
    caja = el("div", "position:fixed;z-index:99990;left:14px;right:14px;top:" + (r.bottom + 10) + "px;box-sizing:border-box;padding:12px 10px 8px;border-radius:24px;max-height:62vh;overflow-y:auto;opacity:0;transform:translateY(-8px);transition:opacity .16s ease,transform .16s ease;box-shadow:0 14px 36px rgba(76,29,149,.28);border:1px solid " + (osc ? "#3B3358" : "#E6EAFF") + ";background:" + (osc ? "#1F1A30" : "#fff") + ";color:" + tinta);

    var enc = el("div", "display:flex;justify-content:space-between;align-items:center;padding:2px 8px 8px");
    enc.appendChild(el("b", "font-size:15px;font-weight:800", "Búsquedas recientes"));
    var tod = el("span", "font-size:13px;font-weight:800;color:#0028FF;padding:6px 10px;border-radius:12px;background:" + suave, "Borrar todo");
    tod.onpointerdown = function (e) { e.preventDefault(); guardar([]); quitar(); };
    enc.appendChild(tod);
    caja.appendChild(enc);

    L.forEach(function (t, i) {
      var f = el("div", "display:flex;align-items:center;gap:12px;padding:10px 8px;border-radius:16px" + (i ? ";border-top:1px solid " + (osc ? "#2D2646" : "#F3F0FF") : ""));
      f.appendChild(el("div", "flex:0 0 36px;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;background:" + suave, "🕘"));
      f.appendChild(el("span", "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px;font-weight:700", t));
      var x = el("div", "flex:0 0 32px;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;opacity:.55;background:" + suave, "✕");
      x.onpointerdown = function (e) {
        e.preventDefault();
        e.stopPropagation();
        guardar(leer().filter(function (y) { return y !== t; }));
        mostrar();
      };
      f.appendChild(x);
      f.onpointerdown = function (e) { e.preventDefault(); buscar(t); };
      caja.appendChild(f);
    });
    document.body.appendChild(caja);
    requestAnimationFrame(function () {
      if (caja) { caja.style.opacity = "1"; caja.style.transform = "none"; }
    });
  }

  document.addEventListener("pointerdown", function (e) {
    if (!caja || caja.contains(e.target) || e.target === et) return;
    quitar();
    et.blur();
  }, true);
  document.addEventListener("scroll", function () { if (caja) quitar(); }, true);

  et.addEventListener("focus", mostrar);
  et.addEventListener("input", function () { if (et.value.trim()) quitar(); else mostrar(); });
  et.addEventListener("blur", function () { agregar(et.value); setTimeout(quitar, 120); });
  et.addEventListener("keydown", function (e) { if (e.key === "Enter") agregar(et.value); });
})();
/* LLV-CONFIRMAR */
;(function () {
  var nativo = window.confirm.bind(window);
  var ultimo = null, tUlt = 0, ok = null;

  document.addEventListener("click", function (e) {
    if (e.isTrusted && !(e.target.closest && e.target.closest("#llvConfirm"))) {
      ultimo = e.target;
      tUlt = Date.now();
    }
  }, true);

  window.llvCerrarConfirm = function () {
    var v = document.getElementById("llvConfirm");
    if (v) v.remove();
  };

  function el(tag, css, txt) {
    var x = document.createElement(tag);
    x.style.cssText = css;
    if (txt) x.textContent = txt;
    return x;
  }

  function perfil(m) {
    var t = m.toLowerCase();
    if (/cancelar tu pedido/.test(t)) return { i: "⚠️", t: "Cancelar pedido", no: "Volver", si: "Sí, cancelar", rojo: true };
    if (/cerrar sesi/.test(t)) return { i: "👋", t: "Cerrar sesión", no: "Cancelar", si: "Sí, salir", rojo: false };
    if (/elimin|borrar/.test(t)) return { i: "🗑️", t: "Confirmar", no: "Cancelar", si: "Sí, borrar", rojo: true };
    return { i: "❓", t: "Confirmar", no: "Cancelar", si: "Aceptar", rojo: false };
  }

  function mostrar(msg, destino) {
    window.llvCerrarConfirm();
    var p = perfil(msg);
    var osc = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
    var fondo = el("div", "position:fixed;top:0;left:0;right:0;bottom:0;z-index:100002;background:rgba(15,23,42,.62);display:flex;align-items:center;justify-content:center;padding:20px");
    fondo.id = "llvConfirm";
    var c = el("div", "width:100%;max-width:340px;box-sizing:border-box;padding:26px 20px 18px;border-radius:26px;text-align:center;font-family:system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.35);background:" + (osc ? "#1F1A30;color:#F5F3FF" : "#fff;color:#14102E"));
    c.appendChild(el("div", "width:68px;height:68px;margin:0 auto 14px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:32px;background:" + (p.rojo ? "linear-gradient(135deg,#FEE2E2,#FECACA)" : "linear-gradient(135deg,#E6EAFF,#DDD6FE)"), p.i));
    c.appendChild(el("div", "font-size:20px;font-weight:800;margin-bottom:8px", p.t));
    c.appendChild(el("div", "font-size:15px;line-height:1.45;opacity:.75;margin-bottom:22px", msg));
    var fila = el("div", "display:flex;gap:10px");
    var no = el("button", "flex:1;border:0;border-radius:15px;padding:14px 8px;font-size:15px;font-weight:800;outline:none;-webkit-tap-highlight-color:transparent;background:" + (osc ? "#2D2646;color:#99AAFF" : "#E6EAFF;color:#001FC4"), p.no);
    var si = el("button", "flex:1;border:0;border-radius:15px;padding:14px 8px;font-size:15px;font-weight:800;color:#fff;outline:none;-webkit-tap-highlight-color:transparent;background:" + (p.rojo ? "linear-gradient(135deg,#EF4444,#B91C1C)" : "linear-gradient(135deg,#0028FF,#001FC4)"), p.si);
    no.type = si.type = "button";
    no.onclick = window.llvCerrarConfirm;
    si.onclick = function () {
      window.llvCerrarConfirm();
      ok = msg;
      try { if (destino && destino.isConnected) destino.click(); } finally { ok = null; }
    };
    fondo.onclick = function (e) { if (e.target === fondo) window.llvCerrarConfirm(); };
    fila.appendChild(no);
    fila.appendChild(si);
    c.appendChild(fila);
    fondo.appendChild(c);
    document.body.appendChild(fondo);
  }

  window.confirm = function (msg) {
    msg = String(msg == null ? "" : msg);
    if (ok === msg) { ok = null; return true; }
    if (!ultimo || !ultimo.isConnected || Date.now() - tUlt > 1500) return nativo(msg);
    mostrar(msg, ultimo);
    return false;
  };
})();
/* LLV-VERSION-NUEVA */
;(function () {
  var s = document.querySelector('script[src*="app.js"]');
  var m = s && s.src.match(/app\.js\?v=(\d+)/);
  if (!m) return;
  var actual = m[1], avisado = "", verificando = false;

  function el(tag, css, txt) {
    var x = document.createElement(tag);
    x.style.cssText = css;
    if (txt) x.textContent = txt;
    return x;
  }

  window.llvCerrarVersion = function () {};

  function aviso(nueva) {
    if (document.getElementById("llvVersion")) return;
    avisado = nueva;
    var osc = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
    var fondo = el("div", "position:fixed;top:0;left:0;right:0;bottom:0;z-index:100001;background:rgba(15,23,42,.68);display:flex;align-items:center;justify-content:center;padding:22px;opacity:0;transition:opacity .2s ease");
    fondo.id = "llvVersion";
    var c = el("div", "width:100%;max-width:340px;box-sizing:border-box;padding:28px 22px 20px;border-radius:28px;text-align:center;font-family:system-ui,sans-serif;transform:scale(.92);transition:transform .25s cubic-bezier(.2,1.2,.4,1);box-shadow:0 22px 56px rgba(0,0,0,.4);background:" + (osc ? "#1F1A30;color:#F5F3FF" : "#fff;color:#14102E"));
    c.appendChild(el("div", "width:76px;height:76px;margin:0 auto 16px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:38px;background:linear-gradient(135deg,#0028FF,#001FC4);box-shadow:0 10px 24px rgba(91,33,182,.45)", ""));
    c.lastChild.innerHTML = '<svg viewBox="0 0 64 48" width="52" height="39" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 14h9M4 22h7M2 30h6"/><rect x="14" y="10" width="17" height="16" rx="3" fill="#fff"/><circle cx="21" cy="37" r="6"/><circle cx="52" cy="37" r="6"/><path d="M27 37h19c0-7 3-10 7-11M14 31h22l5 6M53 26l-7-17h-7"/></svg>';
    c.appendChild(el("div", "font-size:22px;font-weight:800;margin-bottom:8px", "¡Nueva versión disponible!"));
    c.appendChild(el("div", "font-size:15px;line-height:1.45;opacity:.75;margin-bottom:22px", "Actualiza ahora para tener las últimas mejoras de Llevari."));
    var ok = el("button", "display:block;width:100%;border:0;border-radius:16px;padding:15px;font-size:16px;font-weight:800;color:#fff;outline:none;-webkit-tap-highlight-color:transparent;background:linear-gradient(135deg,#0028FF,#001FC4);box-shadow:0 8px 20px rgba(91,33,182,.4)", "Actualizar ahora");
    ok.type = "button";
    ok.onclick = function () { ok.textContent = "Actualizando…"; location.reload(); };
    c.appendChild(ok);
    fondo.appendChild(c);
    document.body.appendChild(fondo);
    requestAnimationFrame(function () {
      fondo.style.opacity = "1";
      c.style.transform = "none";
    });
  }

  function revisar() {
    if (verificando || document.hidden || navigator.onLine === false) return;
    verificando = true;
    fetch(location.origin + location.pathname + "?llv=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (h) {
        var n = h.match(/app\.js\?v=(\d+)/);
        if (n && n[1] !== actual && n[1] !== avisado) aviso(n[1]);
      })
      .catch(function () {})
      .then(function () { verificando = false; });
  }

  setTimeout(revisar, 20000);
  setInterval(revisar, 300000);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) setTimeout(revisar, 800);
  });
})();

/* LLV-ACTUALIZAR-REAL */
(function(){
  async function actualizarReal(btn){
    try{ if(btn){ btn.textContent="Actualizando…"; btn.style.opacity=".7"; btn.style.pointerEvents="none"; } }catch(e){}
    try{
      if(navigator.serviceWorker && navigator.serviceWorker.getRegistrations){
        var regs = await navigator.serviceWorker.getRegistrations();
        for(var i=0;i<regs.length;i++){ try{ await regs[i].unregister(); }catch(e){} }
      }
    }catch(e){}
    try{
      if(window.caches && caches.keys){
        var ks = await caches.keys();
        for(var j=0;j<ks.length;j++){ try{ await caches.delete(ks[j]); }catch(e){} }
      }
    }catch(e){}
    try{
      var base = location.href.split("#")[0].split("?")[0];
      var r = await fetch(base, {cache:"reload"});
      var html = await r.text();
      var urls = [];
      var re = /(?:src|href)=["']([^"']*(?:app\.js|styles\.css)[^"']*)["']/g, m;
      while((m = re.exec(html))){ urls.push(new URL(m[1], base).href); }
      for(var k=0;k<urls.length;k++){ try{ await fetch(urls[k], {cache:"reload"}); }catch(e){} }
    }catch(e){}
    location.reload();
  }
  document.addEventListener("click", function(ev){
    var t = ev.target && ev.target.closest ? ev.target.closest("button,a,div,span") : null;
    if(!t) return;
    var txt = (t.textContent||"").trim();
    if(txt === "Actualizar ahora"){
      ev.stopImmediatePropagation();
      ev.preventDefault();
      actualizarReal(t);
    }
  }, true);
})();
/* LLV-AYUDA-V2 : Centro de soporte (igual que la app) */
(function(){
  function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function osc(){ try{ return matchMedia("(prefers-color-scheme: dark)").matches; }catch(e){ return false; } }
  function msg(t){
    var d=document.createElement("div");
    d.textContent=t;
    d.style.cssText="position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:rgba(20,20,30,.92);color:#fff;padding:10px 16px;border-radius:14px;font-size:14px;z-index:10050;max-width:80%;text-align:center";
    document.body.appendChild(d);
    setTimeout(function(){ d.remove(); },2200);
  }
  var old=document.getElementById("llvAyudaCss"); if(old) old.remove();
  var css=document.createElement("style"); css.id="llvAyudaCss";
  css.textContent=
    "#llvAyudaBtn{position:fixed;left:4px;bottom:96px;width:36px;height:36px;border-radius:50%;border:none;background:linear-gradient(135deg,#8B2BFF,#5A12D6);color:#fff;font-size:22px;font-weight:800;box-shadow:0 4px 14px rgba(91,33,182,.45);z-index:900;display:flex;align-items:center;justify-content:center;cursor:pointer}"+
    "#llvAyuda{position:fixed;inset:0;background:rgba(10,12,30,.55);z-index:10000;display:flex;align-items:flex-end;justify-content:center}"+
    "#llvAyuda .ay-card{width:100%;max-width:520px;max-height:85vh;overflow:auto;background:#fff;color:#1f2433;border-radius:22px 22px 0 0;padding:14px 14px 20px;box-shadow:0 -8px 30px rgba(0,0,0,.25);display:flex;flex-direction:column}"+
    "#llvAyuda .ay-card{position:relative}"+
    "#llvAyuda .ay-card.alto{height:85vh}"+
    "#llvAyuda .ay-conf{position:absolute;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;border-radius:22px 22px 0 0;z-index:5}"+
    "#llvAyuda .ay-conf-c{background:#fff;color:#1f2433;border-radius:18px;padding:18px;width:84%;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.3)}"+
    "#llvAyuda .ay-conf-c p{margin:0 0 14px;font-size:15px;line-height:1.4}"+
    "#llvAyuda .ay-conf-c button{border:none;border-radius:12px;padding:11px 16px;margin:0 5px;font-size:15px;font-weight:700;background:rgba(120,120,140,.2);color:inherit}"+
    "#llvAyuda .ay-conf-c button.si{background:#E11D48;color:#fff}"+
    "#llvAyuda.oscuro .ay-conf-c{background:#2d3140;color:#eef0ff}"+
    "#llvAyuda .ay-top{display:flex;align-items:center;gap:8px;margin-bottom:8px}"+
    "#llvAyuda .ay-top b{flex:1;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"+
    "#llvAyuda .ay-x,#llvAyuda .ay-back{border:none;background:rgba(120,120,140,.18);color:inherit;width:36px;height:36px;border-radius:50%;font-size:17px;flex:none}"+
    "#llvAyuda .ay-body{flex:1;min-height:0;display:flex;flex-direction:column;overflow:auto}"+
    "#llvAyuda .ay-sub{opacity:.7;font-size:14px;padding:4px 6px 8px}"+
    "#llvAyuda .ay-op{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:none;background:rgba(120,100,200,.09);color:inherit;border-radius:16px;padding:12px;margin:4px 0;font-size:15px;min-height:54px;white-space:pre-line}"+
    "#llvAyuda .ay-ic{width:36px;height:36px;border-radius:11px;background:#E8DDFF;display:flex;align-items:center;justify-content:center;font-size:18px;flex:none}"+
    "#llvAyuda .ay-t{flex:1}"+
    "#llvAyuda .ay-ar{color:#8B2BFF;font-size:22px;flex:none}"+
    "#llvAyuda .ay-resp{font-size:14px;line-height:1.45;opacity:.85;padding:2px 10px 8px}"+
    "#llvAyuda .ay-lista{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;padding:4px 2px}"+
    "#llvAyuda .ay-dia{text-align:center;font-size:12px;opacity:.6;margin:8px 0 2px}"+
    "#llvAyuda .ay-b{max-width:80%;padding:9px 12px;border-radius:18px;margin:4px 6px;font-size:15px;word-wrap:break-word;white-space:pre-wrap}"+
    "#llvAyuda .ay-b.yo{align-self:flex-end;background:linear-gradient(135deg,#8B2BFF,#5A12D6);color:#fff}"+
    "#llvAyuda .ay-b.el{align-self:flex-start;background:rgba(120,100,200,.14)}"+
    "#llvAyuda .ay-b img{max-width:100%;max-height:260px;border-radius:12px;display:block}"+
    "#llvAyuda .ay-b small{display:block;font-size:11px;opacity:.7;margin-top:3px;text-align:right}"+
    "#llvAyuda .ay-envio{display:flex;align-items:flex-end;gap:6px;padding-top:8px}"+
    "#llvAyuda .ay-envio textarea{flex:1;font-size:16px;border:none;border-radius:20px;padding:11px 14px;background:rgba(120,100,200,.12);color:inherit;resize:none;max-height:100px;font-family:inherit}"+
    "#llvAyuda .ay-envio button{border:none;background:rgba(120,100,200,.18);color:inherit;width:42px;height:42px;border-radius:50%;font-size:17px;flex:none}"+
    "#llvAyuda.oscuro .ay-card{background:#222531;color:#eef0ff}"+
    "#llvAyuda.oscuro .ay-op{background:rgba(255,255,255,.07)}"+
    "#llvAyuda.oscuro .ay-ic{background:#403658}"+
    "#llvAyuda.oscuro .ay-b.el{background:rgba(255,255,255,.09)}"+
    "#llvAyuda.oscuro .ay-envio textarea{background:rgba(255,255,255,.09)}";
  document.head.appendChild(css);

  var modal=null, card=null, unsub=null;
  function limpiar(){ if(unsub){ try{unsub();}catch(e){} unsub=null; } }
  window.llvCerrarAyuda=function(){
    limpiar();
    var m=document.getElementById("llvAyuda"); if(m) m.remove();
    modal=null; card=null;
    var b=document.getElementById("llvAyudaBtn"); if(b) b.style.display="flex";
  };
  function vista(titulo,atras,alto){
    limpiar();
    card.className="ay-card"+(alto?" alto":"");
    card.innerHTML='<div class="ay-top">'+(atras?'<button type="button" class="ay-back">‹</button>':'')+'<b>'+esc(titulo)+'</b><button type="button" class="ay-x">✕</button></div><div class="ay-body"></div>';
    card.querySelector(".ay-x").onclick=window.llvCerrarAyuda;
    if(atras) card.querySelector(".ay-back").onclick=atras;
    return card.querySelector(".ay-body");
  }
  function op(body,ic,txt,fn){
    var b=document.createElement("button"); b.type="button"; b.className="ay-op";
    b.innerHTML=(ic?'<span class="ay-ic">'+ic+'</span>':'')+'<span class="ay-t">'+esc(txt)+'</span><span class="ay-ar">›</span>';
    b.onclick=fn; body.appendChild(b); return b;
  }
  function sub(body,t){ var d=document.createElement("div"); d.className="ay-sub"; d.textContent=t; body.appendChild(d); return d; }
  function sinServidor(){
    if(typeof db!=="undefined" && typeof miTelefono!=="undefined" && miTelefono) return false;
    msg("Inicia sesión para usar el soporte"); return true;
  }

  function listo(){
    return new Promise(function(ok){
      try{
        if(typeof auth==="undefined" || auth.currentUser) return ok();
        var u=null, t=setTimeout(function(){ try{ if(u) u(); }catch(e){} ok(); },8000);
        u=auth.onAuthStateChanged(function(user){ if(user){ clearTimeout(t); try{ u(); }catch(e){} ok(); } });
      }catch(e){ ok(); }
    });
  }
  function leer(fn){
    return listo().then(fn).catch(function(){
      return new Promise(function(r){ setTimeout(r,1500); }).then(listo).then(fn);
    });
  }
  function inicio(){
    var b=vista("Centro de soporte",null);
    sub(b,"¿En qué podemos ayudarte?");
    op(b,"💡","Ayuda",ayuda);
    op(b,"🚩","Reportar",reportar);
  }
  function ayuda(){
    var b=vista("Ayuda",inicio);
    op(b,"💬","Chat con el administrador",chatAdmin);
    op(b,"❔","Preguntas frecuentes",preguntas);
  }
  function preguntas(){
    var b=vista("Preguntas frecuentes",ayuda);
    var p=[
      ["¿Cómo hago un pedido?","Elige un local, agrega productos y confirma desde el Carrito."],
      ["¿Cómo veo mi pedido?","Entra en Pedidos y toca el pedido en proceso."],
      ["¿Cómo cancelo?","En el seguimiento usa Cancelar pedido, cuando esté disponible."],
      ["¿Cómo pago?","El pago es en efectivo."],
      ["¿Cuánto cuesta el envío?","Depende de la distancia. Se muestra antes de confirmar."],
      ["¿Puedo retirar en el local?","Sí, elige Retirar en local (Pickup)."],
      ["¿Cómo cambio mi dirección?","Toca la ubicación arriba en el inicio."]
    ];
    p.forEach(function(q){
      var r=document.createElement("div"); r.className="ay-resp"; r.style.display="none"; r.textContent=q[1];
      op(b,"",q[0],function(){ r.style.display = r.style.display==="none" ? "block" : "none"; });
      b.appendChild(r);
    });
  }
  function reportar(){
    var b=vista("Reportar",inicio);
    op(b,"🐞","Fallo en la app",function(){ nuevoReporte("Fallo en la app",null,reportar); });
    op(b,"💡","Sugerencia",function(){ nuevoReporte("Sugerencia",null,reportar); });
    op(b,"🧾","Problema con un pedido reciente",recientes);
    op(b,"📋","Mis reportes",misReportes);
  }
  function ord(d){
    var m=d.data(), c=["ts","fecha","timestamp","creado","hora"];
    for(var i=0;i<c.length;i++){
      var v=m[c[i]];
      if(typeof v==="number") return v;
      if(v && v.toMillis) return v.toMillis();
    }
    return 0;
  }
  function recientes(){
    var b=vista("Pedidos recientes",reportar);
    var info=sub(b,"Buscando...");
    if(sinServidor()) return;
    leer(function(){ return db.collection("clientes").doc(miTelefono).collection("mis_pedidos").get(); }).then(function(snap){
      var ds=snap.docs.slice().sort(function(x,y){ return ord(y)-ord(x); }).slice(0,5);
      info.textContent = ds.length ? "Elige el pedido:" : "Aún no tienes pedidos.";
      ds.forEach(function(d){
        var m=d.data();
        var t=(m.restaurante_nombre||"Pedido")+"\n"+(m.nombre_plato||"")+"\nL. "+(m.total!=null?m.total:"");
        op(b,"🧾",t,function(){ motivos(d); });
      });
    }).catch(function(e){ info.textContent="No se pudieron cargar tus pedidos ("+((e&&e.code)||"error")+")"; });
  }
  function motivos(pedido){
    var b=vista("¿Qué pasó?",recientes);
    ["Quiero cancelar o cambiar algo","Dirección equivocada","El pedido no avanza","Cobro incorrecto","Productos equivocados","Problema con el repartidor","Otro problema"].forEach(function(m){
      op(b,"",m,function(){ nuevoReporte(m,pedido,function(){ motivos(pedido); }); });
    });
  }
  function misReportes(){
    var b=vista("Mis reportes",reportar);
    var info=sub(b,"Cargando...");
    if(sinServidor()) return;
    leer(function(){ return db.collection("reportes").where("cliente_telefono","==",miTelefono).get(); }).then(function(snap){
      info.textContent = snap.empty ? "Aún no has enviado reportes." : "Toca un reporte para abrir el chat:";
      snap.docs.forEach(function(d){
        var m=d.data(), tipo=m.tipo||"Reporte", ult=m.ultimo_mensaje||m.mensaje||"";
        op(b,"📋",tipo+"  •  "+(m.estado||"")+"\n"+ult,function(){
          chat(tipo,{ref:d.ref,datos:{},nuevo:false,previo:m.mensaje||null},misReportes);
        });
      });
    }).catch(function(e){ info.textContent="No se pudieron cargar tus reportes ("+((e&&e.code)||"error")+")"; });
  }
  function chatAdmin(){
    if(sinServidor()) return;
    chat("Administrador",{ref:db.collection("soporte_chats").doc(miTelefono),datos:{cliente_nombre:miNombre||"",cliente_telefono:miTelefono},nuevo:true,previo:null},ayuda);
  }
  function nuevoReporte(tipo,pedido,atras){
    if(sinServidor()) return;
    var pm=pedido?pedido.data():null, pid=pm?(pm.pId||pedido.id):null;
    msg("Abriendo chat...");
    leer(function(){ return db.collection("reportes").where("cliente_telefono","==",miTelefono).get(); }).then(function(snap){
      if(!card) return;
      var abierto=null, mejor=-1;
      snap.docs.forEach(function(d){
        var m=d.data();
        if(m.tipo!==tipo) return;
        if(pid && pid!==m.pedido_id) return;
        var ts=Number(m.ts)||0;
        if(ts>mejor){ mejor=ts; abierto=d; }
      });
      var h;
      if(abierto){ h={ref:abierto.ref,datos:{},nuevo:false,previo:abierto.data().mensaje||null}; }
      else{
        h={ref:db.collection("reportes").doc(),nuevo:true,previo:null,datos:{
          tipo:tipo,cliente_nombre:miNombre||"",cliente_telefono:miTelefono,estado:"NUEVO",
          fecha:firebase.firestore.FieldValue.serverTimestamp(),
          dispositivo:(navigator.userAgent||"").slice(0,120)+" / web"
        }};
        if(pm){ h.datos.pedido_id=pid; h.datos.rest_id=pm.rId||""; h.datos.restaurante_nombre=pm.restaurante_nombre||""; }
      }
      chat(tipo,h,atras);
    }).catch(function(e){ msg("No se pudo abrir el chat ("+((e&&e.code)||"error")+")"); atras(); });
  }
  function enviar(h,texto,imagen){
    var t=Date.now(), eraNuevo=h.nuevo;
    var m={remitente:"cliente",ts:t,texto:texto||""};
    if(imagen) m.imagen=imagen;
    var padre={};
    if(eraNuevo) for(var k in h.datos) padre[k]=h.datos[k];
    padre.ultimo_mensaje=imagen?"📷 Foto":texto; padre.ts=t;
    var lote=db.batch();
    lote.set(h.ref,padre,{merge:true});
    lote.set(h.ref.collection("mensajes").doc(),m);
    h.nuevo=false;
    lote.commit().catch(function(e){ h.nuevo=eraNuevo; msg("No se pudo enviar ("+((e&&e.code)||"error")+")"); });
  }
  function comprimir(file,cb){
    var fr=new FileReader();
    fr.onerror=function(){ cb(null); };
    fr.onload=function(){
      var im=new Image();
      im.onerror=function(){ cb(null); };
      im.onload=function(){
        var k=Math.min(1,900/Math.max(im.width,im.height));
        var c=document.createElement("canvas"); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k);
        c.getContext("2d").drawImage(im,0,0,c.width,c.height);
        var q=0.7, s="";
        for(;q>=0.3;q-=0.2){ s=c.toDataURL("image/jpeg",q).split(",")[1]; if(s.length<600000){ cb(s); return; } }
        cb(null);
      };
      im.src=fr.result;
    };
    fr.readAsDataURL(file);
  }
  function chat(titulo,h,atras){
    var b=vista(titulo,atras,true);
    b.innerHTML='<div class="ay-lista"></div><div class="ay-envio"><button type="button" class="ay-foto">📷</button><input type="file" accept="image/*" hidden><textarea rows="1" placeholder="Escribe un mensaje"></textarea><button type="button" class="ay-send">➤</button></div>';
    var lista=b.querySelector(".ay-lista"), ta=b.querySelector("textarea"), fi=b.querySelector("input[type=file]");
    var corte=0, docs=[];
    function burbuja(texto,img,mio,pie){
      var d=document.createElement("div"); d.className="ay-b "+(mio?"yo":"el");
      if(img){ var i=document.createElement("img"); i.src="data:image/jpeg;base64,"+img; d.appendChild(i); }
      if(texto){ var s=document.createElement("span"); s.textContent=texto; d.appendChild(s); }
      if(pie){ var p=document.createElement("small"); p.textContent=pie; d.appendChild(p); }
      lista.appendChild(d);
    }
    function pintar(){
      lista.innerHTML="";
      if(h.previo && !corte) burbuja(h.previo,null,true,"");
      var dia="", hubo=!!(h.previo && !corte);
      docs.forEach(function(d){
        var m=d.data(), hora=Number(m.ts)||0;
        if(hora<=corte || m.oculto_cliente===true) return;
        var f=new Date(hora), p2=function(n){ return (n<10?"0":"")+n; };
        var hoy=p2(f.getDate())+"/"+p2(f.getMonth()+1)+"/"+f.getFullYear();
        if(hoy!==dia){ dia=hoy; var e=document.createElement("div"); e.className="ay-dia"; e.textContent=hoy; lista.appendChild(e); }
        var mio=m.remitente==="cliente";
        var pie=p2(f.getHours())+":"+p2(f.getMinutes())+(mio?(d.metadata.hasPendingWrites?"  🕓":"  ✓"):"");
        burbuja(m.texto,m.imagen,mio,pie); hubo=true;
      });
      if(!hubo){ var e2=document.createElement("div"); e2.className="ay-dia"; e2.textContent="👋 Escribe tu mensaje o envía una foto."; lista.appendChild(e2); }
    }
    var u1=h.ref.onSnapshot(function(p){
      var v=p.exists?p.data().vaciado_cliente_ts:0; corte=Number(v)||0; pintar();
    },function(){});
    var u2=h.ref.collection("mensajes").orderBy("ts").onSnapshot({includeMetadataChanges:true},function(s){
      h.reint=0; docs=s.docs; pintar(); lista.scrollTop=lista.scrollHeight;
    },function(e){
      if(unsub!==mia) return;
      if(!h.reint){
        h.reint=1; lista.textContent="Reconectando...";
        listo().then(function(){ setTimeout(function(){ if(unsub===mia && card) chat(titulo,h,atras); },1200); });
        return;
      }
      lista.textContent="No se pudo cargar el chat ("+((e&&e.code)||"error")+")";
    });
    unsub=function(){ u1(); u2(); }; var mia=unsub;
    var topb=card.querySelector(".ay-top"), tr=document.createElement("button");
    tr.type="button"; tr.className="ay-back"; tr.textContent="🗑"; tr.setAttribute("aria-label","Vaciar chat");
    topb.insertBefore(tr, card.querySelector(".ay-x"));
    tr.onclick=function(){
      var ult=0;
      docs.forEach(function(d){ var m=d.data(), t=Number(m.ts)||0; if(t>corte && m.oculto_cliente!==true && t>ult) ult=t; });
      if(!ult){ msg("No hay mensajes para borrar"); return; }
      if(card.querySelector(".ay-conf")) return;
      var c=document.createElement("div"); c.className="ay-conf";
      c.innerHTML='<div class="ay-conf-c"><p>¿Vaciar este chat? Los mensajes se quitarán de tu vista.</p><div><button type="button" class="no">Cancelar</button><button type="button" class="si">Sí, vaciar</button></div></div>';
      card.appendChild(c);
      c.querySelector(".no").onclick=function(){ c.remove(); };
      c.querySelector(".si").onclick=function(){ c.remove(); h.ref.set({vaciado_cliente_ts:ult},{merge:true}).catch(function(e){ msg("No se pudo vaciar ("+((e&&e.code)||"error")+")"); }); };
    };
    function mandar(){
      var t=ta.value.trim(); if(!t) return;
      ta.value=""; enviar(h,t,null);
    }
    b.querySelector(".ay-send").onclick=mandar;
    b.querySelector(".ay-foto").onclick=function(){ fi.click(); };
    fi.onchange=function(){
      var f=fi.files&&fi.files[0]; fi.value="";
      if(!f) return;
      msg("Enviando foto...");
      comprimir(f,function(s){ if(s) enviar(h,"",s); else msg("No se pudo leer la imagen"); });
    };
  }

  function abrir(){
    if(document.getElementById("llvAyuda")) return;
    modal=document.createElement("div"); modal.id="llvAyuda";
    if(osc()) modal.className="oscuro";
    card=document.createElement("div"); card.className="ay-card";
    modal.appendChild(card);
    modal.addEventListener("click",function(e){ if(e.target===modal) window.llvCerrarAyuda(); });
    document.body.appendChild(modal);
    var bt=document.getElementById("llvAyudaBtn"); if(bt) bt.style.display="none";
    try{ history.pushState({llvAyuda:1},"",location.href); }catch(e){}
    inicio();
  }
  var SVG='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13v-1a9 9 0 0 1 18 0v1"/><path d="M21 15a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2z"/><path d="M3 15a2 2 0 0 0 2 2h1v-5H5a2 2 0 0 0-2 2z"/><path d="M21 17v1a3 3 0 0 1-3 3h-4"/></svg>';
  function ajustar(){
    var b=document.getElementById("llvAyudaBtn"); if(!b) return;
    if(document.getElementById("llvAyuda")) return;
    var tab=document.getElementById("tabInicio"), nav=document.getElementById("navBar"), ok=false;
    if(tab && nav && tab.classList.contains("active")){
      var r=nav.getBoundingClientRect();
      if(r.height>0){
        var el=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
        if(el && nav.contains(el)){ ok=true; b.style.bottom=Math.round(window.innerHeight-r.top+12)+"px"; }
      }
    }
    b.style.display = ok ? "flex" : "none";
  }
  function montar(){
    if(document.getElementById("llvAyudaBtn")) return;
    var b=document.createElement("button");
    b.id="llvAyudaBtn"; b.type="button"; b.setAttribute("aria-label","Ayuda"); b.innerHTML=SVG;
    b.addEventListener("click",abrir); b.style.display="none"; setInterval(ajustar,500);
    document.body.appendChild(b);
  }
  if(document.body) montar(); else document.addEventListener("DOMContentLoaded",montar);
})();
/* LLV-BANNER-MEMORIA-V2 : el banner de app-7 recuerda donde iba al volver */
(function () {
  var S = null;
  try { S = window._cbDbg && window._cbDbg.S; } catch (e) {}
  if (!S || typeof iniciarSliderPublicitario !== "function") return;
  var iniciarOrig = iniciarSliderPublicitario, snap = null;

  function deslizar(wrap) {
    var r = wrap.getBoundingClientRect();
    var x = (r.left + r.width / 2) || 200, y = (r.top + r.height / 2) || 200;
    function ev(t, dx) {
      return new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x + dx, clientY: y, pointerId: 1, pointerType: "touch", isPrimary: true });
    }
    wrap.dispatchEvent(ev("pointerdown", 0));
    wrap.dispatchEvent(ev("pointermove", -60));
    wrap.dispatchEvent(ev("pointermove", -140));
    wrap.dispatchEvent(ev("pointerup", -140));
  }

  iniciarSliderPublicitario = function () {
    try {
      if (S.hist && S.hist.length && S.idx >= 0) snap = { hist: S.hist.slice(), idx: S.idx, t: Date.now() };
    } catch (e) {}
    var r = iniciarOrig.apply(this, arguments);
    try {
      var wrap = document.querySelector(".hero-slider-wrap");
      if (wrap && snap && Date.now() - snap.t < 600000 && snap.hist.length) {
        S.hist = snap.hist.slice();
        S.idx = snap.idx - 1;
        deslizar(wrap);
      }
    } catch (e) {}
    return r;
  };
})();
/* LLV-TEMPORADA-V2: decoración de temporada con animaciones CSS */
(function () {
  if (window.__llvTemporada) return;
  window.__llvTemporada = true;
  var LS = "llv_temporada_cfg", cont = null, actual = null;
  function hoyMD() {
    var f = new Date(), m = f.getMonth() + 1, d = f.getDate();
    return (m < 10 ? "0" : "") + m + "-" + (d < 10 ? "0" : "") + d;
  }
  function elegir(cfg) {
    var modo = cfg.modo || "auto";
    return null;
    var hoy = hoyMD();
    for (var i = 0; i < cfg.temporadas.length; i++) {
      var t = cfg.temporadas[i];
      if (modo !== "auto") { if (t.id === modo) return t; continue; }
      var d = t.desde, h = t.hasta;
      var en = d <= h ? (hoy >= d && hoy <= h) : (hoy >= d || hoy <= h);
      if (en) return t;
    }
    return null;
  }
  function estilo() {
    if (document.getElementById("llvTempCss")) return;
    var s = document.createElement("style");
    s.id = "llvTempCss";
    s.textContent =
      "#llvTemporada{position:fixed;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:9990;contain:strict}" +
      "#llvTemporada .p{position:absolute;top:0;will-change:transform;animation-timing-function:linear;animation-iteration-count:infinite}" +
      "#llvTemporada .s{display:block;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}" +
      "@keyframes llvCae{from{transform:translate3d(0,-12vh,0)}to{transform:translate3d(0,112vh,0)}}" +
      "@keyframes llvSube{from{transform:translate3d(0,112vh,0)}to{transform:translate3d(0,-12vh,0)}}" +
      "@keyframes llvSway{from{transform:translate3d(-18px,0,0)}to{transform:translate3d(18px,0,0)}}";
    document.head.appendChild(s);
  }
  function parar() {
    if (cont && cont.parentNode) cont.parentNode.removeChild(cont);
    cont = null;
  }
  function iniciar(t) {
    parar();
    if (!t || !t.emojis || !t.emojis.length) return;
    estilo();
    actual = t;
    var sube = t.efecto === "flotar", n = Math.min(t.cantidad || 24, 40), h = innerHeight;
    cont = document.createElement("div");
    cont.id = "llvTemporada";
    for (var i = 0; i < n; i++) {
      var v = 30 + Math.random() * 50, dur = (h * 1.24) / v;
      var p = document.createElement("div");
      p.className = "p";
      p.style.left = (Math.random() * 96) + "%";
      p.style.animationName = sube ? "llvSube" : "llvCae";
      p.style.animationDuration = dur + "s";
      p.style.animationDelay = "-" + (Math.random() * dur) + "s";
      p.style.opacity = String(0.55 + Math.random() * 0.4);
      var s = document.createElement("span");
      s.className = "s";
      s.textContent = t.emojis[Math.floor(Math.random() * t.emojis.length)];
      s.style.fontSize = (12 + Math.random() * 14) + "px";
      s.style.animationName = "llvSway";
      s.style.animationDuration = (2.2 + Math.random() * 2.5) + "s";
      p.appendChild(s);
      cont.appendChild(p);
    }
    document.body.appendChild(cont);
  }
  function aplicar(txt) {
    try {
      var t = elegir(JSON.parse(txt));
      if (!t) { actual = null; parar(); return; }
      if (actual && actual.id === t.id && cont && cont.parentNode) return;
      iniciar(t);
    } catch (e) {}
  }
  function cargar() {
    try { aplicar(localStorage.getItem(LS) || ""); } catch (e) {}
    fetch("temporada.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : Promise.reject(); })
      .then(function (txt) {
        JSON.parse(txt);
        try {
          if (localStorage.getItem(LS) !== txt) localStorage.setItem(LS, txt);
        } catch (e) {}
        aplicar(txt);
      })
      .catch(function () {});
  }
  function arrancar() {
    cargar();
    setInterval(function () { try { aplicar(localStorage.getItem(LS) || ""); } catch (e) {} }, 600000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) cargar(); });
  }
  if (document.body) arrancar(); else document.addEventListener("DOMContentLoaded", arrancar);
})();
/* LLV-FLUJO: menú de restaurante con portada */
;(function () {
  var ARR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  var _o = abrirMenuRestaurante;
  abrirMenuRestaurante = async function (rId, rNom, rLat, rLon, logoUrl) {
    await _o.apply(this, arguments);
    try {
      var cont = document.getElementById("contRestaurantes");
      var hd = cont && cont.querySelector(".section-header");
      var lista = document.getElementById("listMenuPlatos");
      if (!hd || !lista || cont.querySelector(".llv-portada")) return;
      var back = hd.querySelector(".back-btn");
      if (back) back.innerHTML = ARR;
      var por = document.createElement("div"); por.className = "llv-portada";
      var src = formatearImagen(logoUrl);
      if (src) { var im = document.createElement("img"); im.src = src; im.alt = ""; por.appendChild(im); }
      if (back) por.appendChild(back);
      cont.insertBefore(por, hd);
      var s = hd.querySelector(".sub-muted");
      if (s) s.textContent = lista.querySelectorAll(".product-row-card").length + " productos • " + s.textContent;
    } catch (e) {}
  };
})();
/* LLV-REPETIR-INICIO: mantiene la tarjeta "Pedir de nuevo" en el inicio */
;(function () {
  var datos = null, t = 0, cargando = false;
  function traer() {
    try {
      if (cargando || (datos && Date.now() - t < 60000)) return;
      if (typeof db === "undefined" || !miTelefono) return;
      cargando = true;
      db.collection("clientes").doc(miTelefono).collection("mis_pedidos").orderBy("timestamp", "desc").limit(1).get()
        .then(function (s) { if (!s.empty) { var d = s.docs[0].data(); if (datos && (datos.nombre_plato !== d.nombre_plato || datos.restaurante_nombre !== d.restaurante_nombre)) document.querySelectorAll(".llv-repetir").forEach(function (x) { x.remove(); }); datos = d; t = Date.now(); try { localStorage.setItem("llvUlt", JSON.stringify({ tel: miTelefono, d: d })); } catch (e) {} } })
        .catch(function () {})
        .then(function () { cargando = false; });
    } catch (e) { cargando = false; }
  }
  function pintar() {
    try {
      var cont = document.getElementById("contRestaurantes");
      if (!cont) return;
      var hero = cont.querySelector(".hero-slider-wrap");
      if (!hero) return;
      if (!datos) { try { var g = JSON.parse(localStorage.getItem("llvUlt")); if (g && g.tel === miTelefono) datos = g.d; } catch (e) {} } traer(); if (!datos) return;
      var ya = cont.querySelectorAll(".llv-repetir"); if (ya.length) { for (var k = 1; k < ya.length; k++) ya[k].remove(); return; }
      var c = document.createElement("div");
      c.className = "llv-repetir";
      c.innerHTML = '<div class="llv-rep-ico"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg></div><div class="llv-rep-txt"><small>PEDIR DE NUEVO</small><b>' + esc(datos.restaurante_nombre || "") + '</b><span>' + esc(String(datos.nombre_plato || "").split("\n")[0]) + '</span></div><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
      c.onclick = function () { if (window.llvRepetir) window.llvRepetir(); };
      hero.insertAdjacentElement("afterend", c);
    } catch (e) {}
  }
  setInterval(pintar, 200);
})();
;(function () {
  const antes = seleccionarUbicacion;
  seleccionarUbicacion = function (lat, lon) {
    const cambia = Math.abs(lat - miLat) > 0.0001 || Math.abs(lon - miLon) > 0.0001;
    const r = antes.apply(this, arguments);
    if (cambia) {
      let color = getComputedStyle(document.body).backgroundColor;
      if (color === "rgba(0, 0, 0, 0)") color = matchMedia("(prefers-color-scheme: dark)").matches ? "#111014" : "#ffffff";
      try { sessionStorage.setItem("lvMismaVisita", "1"); sessionStorage.setItem("lvZona", color); } catch (e) {}
      if (window.lvVelo) window.lvVelo(color, true);
      setTimeout(function () { location.reload(); }, 1500);
    }
    return r;
  };
})();
;(function () {
  const cont = document.getElementById("modalDishOptions");
  if (!cont) return;
  function css(e, reglas) {
    Object.keys(reglas).forEach(function (k) { e.style.setProperty(k, reglas[k], "important"); });
  }
  function forzar() {
    cont.querySelectorAll(".option-group-card").forEach(function (g) {
      const h = g.querySelector("[data-lvhd]");
      if (!h) return;
      Array.from(g.children).forEach(function (hijo) {
        if (hijo !== h && !hijo.classList.contains("option-row")) css(hijo, { display: "none" });
      });
      css(h, { display: "block", width: "100%" });
      css(h.querySelector("div"), { display: "flex", "justify-content": "space-between", "align-items": "center", width: "100%" });
      css(h.querySelector("small"), { display: "block", "margin-top": "8px", opacity: ".6" });
      g.querySelectorAll(".option-row").forEach(function (r) {
        const varias = !!r.querySelector("[data-lvp]");
        Array.from(r.children).forEach(function (x) {
          if (x.matches(".opt-name, .opt-price, [data-lvp]")) return;
          if (varias) css(x, { display: "none" }); else x.style.removeProperty("display");
        });
      });
    });
  }
  new MutationObserver(forzar).observe(cont, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  forzar();
})();
/* LLV-FPS (temporal) */
;(function () {
  if (location.search.indexOf("fps") < 0) return;
  var d = document.createElement("div");
  d.style.cssText = "position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:200000;padding:5px 12px;border-radius:12px;background:#000;color:#0f0;font:700 14px monospace;pointer-events:none;white-space:nowrap";
  document.body.appendChild(d);
  var n = 0, ini = performance.now(), antes = ini, peor = 0;
  function paso(t) {
    n++;
    peor = Math.max(peor, t - antes);
    antes = t;
    if (t - ini >= 1000) {
      var f = Math.round(n * 1000 / (t - ini));
      d.textContent = f + " fps | pausa " + Math.round(peor) + " ms";
      d.style.color = f >= 50 ? "#0f0" : f >= 30 ? "#ff0" : "#f55";
      n = 0;
      ini = t;
      peor = 0;
    }
    requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
})();
;(function () {
  const grupos = function () { return Array.from(document.querySelectorAll("#modalDishOptions .option-group-card")); };
  const filas = function (g) { return Array.from(g.querySelectorAll(".option-row")); };
  const num = function (r) { return Number(r.dataset.n || 0); };
  const suma = function (g) { return filas(g).reduce(function (a, r) { return a + num(r); }, 0); };
  const precio = function (r) { const p = r.querySelector(".opt-price"); return p ? parseFloat(p.textContent.replace("+ L.", "")) || 0 : 0; };
  const bebidas = function () { return Object.values(window.llvSelGet ? window.llvSelGet() : {}).reduce(function (a, v) { return a + Number(v); }, 0); };
  const marcar = function (g, fila) { filas(g).forEach(function (r) { r.classList.toggle("sel", r === fila); }); };
  const poner = function (e, t) { if (e.textContent !== t) e.textContent = t; };
  const marcada = function (g) { return filas(g).find(function (r) { return num(r) > 0; }); };

  const s = document.createElement("style");
  const c = "#modalDishOptions .option-group-card.lv-card";
  s.textContent = c + "{background:rgba(127,127,127,.12)!important;border:0!important;border-radius:22px!important;padding:18px 16px 8px!important;margin:12px 0!important}"
    + c + ">:not(.option-row):not([data-lvhd]){display:none!important}"
    + c + " [data-lvhd] div{display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:700;text-transform:uppercase}"
    + c + " [data-lvhd] em{font-style:normal;font-size:12px;text-transform:none;color:#fff;border-radius:20px;padding:5px 12px}"
    + c + " [data-lvhd] small{display:block;font-size:12px;opacity:.6;margin-top:10px}"
    + c + " .option-row{display:flex!important;align-items:center!important;gap:12px!important;min-height:60px!important;margin:0!important;padding:6px 0!important;background:transparent!important;border:0!important;box-shadow:none!important}"
    + c + " .opt-name{order:1;flex:1!important;text-align:left!important;margin:0!important}"
    + c + " .opt-price{order:2;margin:0!important;white-space:nowrap;font-weight:700;color:#4d6bff!important}"
    + c + " .opt-radio{order:3;box-sizing:border-box!important;width:28px!important;height:28px!important;min-width:28px;margin:0!important;border-radius:50%!important;border:2px solid #475569!important;background:transparent!important;box-shadow:none!important}"
    + c + " .option-row.sel .opt-radio{background:#0028ff!important;border-color:#0028ff!important}"
    + c + " .opt-radio::before," + c + " .opt-radio::after{display:none!important}"
    + c + " [data-lvp]{order:4;display:flex;align-items:center}"
    + c + " [data-lvp] button{width:36px;height:40px;border:0;background:transparent;color:inherit;font-size:22px;font-weight:700;padding:0}"
    + c + " [data-lvp] b{min-width:30px;text-align:center}"
    + c + ".lv-multi .opt-radio{display:none!important}";
  document.head.appendChild(s);

  function cabecera() {
    grupos().forEach(function (g) {
      let h = g.querySelector("[data-lvhd]");
      if (!h) {
        h = document.createElement("span");
        h.dataset.lvhd = "1";
        h.style.display = "block";
        h.innerHTML = "<div><span></span><em></em></div><small>Elige 1 opción</small>";
        h.querySelector("span").textContent = g.getAttribute("data-grupo");
        g.prepend(h);
        g.classList.add("lv-card");
      }
      const n = currentDishQty, multi = !!g.dataset.lvini;
      const ok = multi ? suma(g) === n : !!g.querySelector(".option-row.sel");
      const e = h.querySelector("em");
      poner(e, ok ? "Completado" : (multi ? suma(g) + " de " + n : "Requerido"));
      const color = ok ? "#16a34a" : "#0f172a";
      if (e.dataset.c !== color) { e.dataset.c = color; e.style.background = color; }
    });
  }
  function ajustar() {
    if (currentDishQty < 2 || !grupos().some(function (g) { return g.dataset.lvini; })) return;
    let total = 0;
    grupos().forEach(function (g) { filas(g).forEach(function (r) { total += num(r) * precio(r); }); });
    var nv = bebidas() + total / currentDishQty; if (Math.abs(currentDishExtra - nv) > 0.001) { currentDishExtra = nv; setTimeout(function () { recalcularModalPlato(); }, 0); } /* LLV-PRECIO */
  }
  function preparar(g) {
    if (g.dataset.lvini) return;
    g.dataset.lvini = "1";
    g.classList.add("lv-multi");
    filas(g).forEach(function (r) {
      r.dataset.n = r.classList.contains("sel") ? "1" : "0";
      const paso = document.createElement("span");
      paso.dataset.lvp = "1";
      paso.innerHTML = '<button type="button" data-d="-1">−</button><b></b><button type="button" data-d="1">+</button>';
      r.appendChild(paso);
    });
  }
  function sync() {
    const n = currentDishQty;
    let volvio = false;
    grupos().forEach(function (g) {
      if (n > 1) {
        preparar(g);
        filas(g).slice().reverse().forEach(function (r) { while (suma(g) > n && num(r) > 0) r.dataset.n = num(r) - 1; });
        filas(g).forEach(function (r) { poner(r.querySelector("[data-lvp] b"), String(num(r))); });
        marcar(g, marcada(g));
      } else if (g.dataset.lvini) {
        marcar(g, marcada(g));
        g.querySelectorAll("[data-lvp]").forEach(function (e) { e.remove(); });
        g.classList.remove("lv-multi");
        delete g.dataset.lvini;
        volvio = true;
      }
    });
    if (volvio) actualizarExtrasPlato();
    if (volvio || n > 1) recalcularModalPlato();
    cabecera();
  }

  const antesRecalc = recalcularModalPlato;
  recalcularModalPlato = function () { ajustar(); return antesRecalc.apply(this, arguments); };

  const antesTexto = opcionesElegidasTexto;
  opcionesElegidasTexto = function () {
    const n = currentDishQty;
    if (n < 2 || !grupos().some(function (g) { return g.dataset.lvini; })) return antesTexto.apply(this, arguments);
    const previo = window.llvSinBeb, todo = antesTexto();
    window.llvSinBeb = 1;
    const sinBebidas = antesTexto(), juntos = {};
    for (let u = 0; u < n; u++) {
      grupos().forEach(function (g) {
        let resto = u;
        marcar(g, filas(g).find(function (r) {
          if (resto < num(r)) return true;
          resto -= num(r);
          return false;
        }));
      });
      const t = antesTexto() || "Sin extras";
      juntos[t] = (juntos[t] || 0) + 1;
    }
    window.llvSinBeb = previo;
    grupos().forEach(function (g) { marcar(g, marcada(g)); });
    return Object.keys(juntos).map(function (t) { return juntos[t] + "× " + t; }).join(" + ") + todo.slice(sinBebidas.length);
  };

  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    const fila = e.target.closest("#modalDishOptions .option-row");
    if (fila && currentDishQty > 1) {
      e.stopPropagation();
      e.preventDefault();
      const b = e.target.closest("button[data-d]");
      if (!b) return;
      const g = fila.closest(".option-group-card"), d = Number(b.dataset.d);
      if (d > 0 ? suma(g) < currentDishQty : num(fila) > 0) fila.dataset.n = num(fila) + d;
      sync();
      return;
    }
    const boton = e.target.closest("#modalPlatoPro button");
    if (boton && currentDishQty > 1 && /Agregar|Pedir|Ordenar/i.test(boton.textContent)) {
      const falta = grupos().find(function (g) { return g.dataset.lvini && suma(g) !== currentDishQty; });
      if (falta) {
        e.stopPropagation();
        e.preventDefault();
        alert("Completa las opciones de: " + falta.getAttribute("data-grupo"));
        return;
      }
    }
    setTimeout(sync, 0);
  }, true);

  const cont = document.getElementById("modalDishOptions");
  if (cont) new MutationObserver(cabecera).observe(cont, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
})();
;(function () {
  let minimo = 1;
  function calcular() {
    const d = currentDishData, unit = currentDishBasePrice;
    const km = kmHaciaSync(d.rLat, d.rLon);
    const kmMin = typeof cfgKmMinimo === "undefined" ? 5 : cfgKmMinimo;
    if (!(unit > 0) || unit >= 80 || !(Math.ceil(km) >= kmMin)) return 1;
    const otros = leerCarrito().filter(function (i) { return i.rId === d.rId; })
      .reduce(function (a, i) { return a + i.precio - (parseFloat(i.raw.split("||")[9]) || 0); }, 0);
    let n = 1;
    while (n < 5 && calcularTarifa(km, Math.round(otros + unit * n), 0).aumento > 0.8 * (otros + unit * n)) n++;
    return n;
  }
  function boton() {
    const b = document.getElementById("btnDishMinus"); window.llvMin = minimo;
    if (b) b.style.visibility = minimo > 1 && currentDishQty <= minimo ? "hidden" : "";
  }
  const antes = mostrarPlatoPro;
  mostrarPlatoPro = function () {
    minimo = window.llvMin = 1;
    const r = antes.apply(this, arguments);
    setTimeout(function () {
      try { minimo = calcular(); } catch (e) { console.warn("minimo", e); }
      if (currentDishQty < minimo) {
        currentDishQty = minimo;
        refrescarCantidadPlato();
        document.getElementById("txtDishQty").click();
        toast("Pedido mínimo: " + minimo + " unidades por la distancia");
      }
      boton();
    }, 150);
    return r;
  };
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    if (e.target.closest("#btnDishMinus") && currentDishQty <= minimo) {
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    setTimeout(boton, 0);
  }, true);
})();
;(function () {
  const cont = document.getElementById("contCarrito");
  if (!cont) return;
  function extraLibre(rId, nombre) {
    let comps = [];
    try { comps = JSON.parse(localStorage.getItem("lv_comps")) || []; } catch (e) {}
    return esAntojo({ rId: rId, nombre: nombre }) || comps.indexOf(claveAntojo(rId, nombre)) >= 0;
  }
  function aplicar() {
    const items = leerCarrito();
    const kmMin = typeof cfgKmMinimo === "undefined" ? 5 : cfgKmMinimo;
    let cambio = false;
    items.forEach(function (it, i) {
      const p = it.raw.split("||");
      const qty = parseInt(p[2], 10) || 1, ex = parseFloat(p[9]) || 0;
      const unit = (parseFloat(p[3]) - ex) / qty;
      const km = kmHaciaSync(it.lat, it.lon);
      if (!(unit > 0) || unit >= 80 || !(Math.ceil(km) >= kmMin)) return;
      let otros = 0, hay = false;
      items.forEach(function (o, j) {
        if (j === i || o.rId !== it.rId || extraLibre(o.rId, o.nombre)) return;
        otros += o.precio - (parseFloat(o.raw.split("||")[9]) || 0);
        hay = true;
      });
      if (hay && extraLibre(it.rId, it.nombre)) return;
      let n = 1;
      while (n < 5 && calcularTarifa(km, Math.round(otros + unit * n), 0).aumento > 0.8 * (otros + unit * n)) n++;
      if (qty >= n) return;
      p[2] = n + "x " + p[2].replace(/^\d+x\s*/, "");
      p[3] = (unit * n + ex * n / qty).toFixed(2);
      if (ex) p[9] = (ex * n / qty).toFixed(2);
      p[4] = llvAjustaOps(p[4], n);
      it.raw = p.join("||");
      cambio = true;
      toast("Pedido mínimo: " + n + " unidades por la distancia");
    });
    if (cambio) { guardarCarrito(items); dibujarCarrito(); }
  }
  let espera;
  new MutationObserver(function () {
    clearTimeout(espera);
    espera = setTimeout(aplicar, 150);
  }).observe(cont, { childList: true, subtree: true });
})();
;(function () {
  const cont = document.getElementById("modalDishOptions");
  if (!cont) return;
  function limpiar() {
    cont.querySelectorAll(".option-group-card").forEach(function (g) {
      const filas = Array.from(g.querySelectorAll(".option-row"));
      const no = filas.find(function (r) { return (r.getAttribute("data-nom") || "").toLowerCase() === "no gracias"; });
      const gratis = filas.find(function (r) { return r !== no && !r.querySelector(".opt-price"); });
      if (!no || !gratis) return;
      no.remove();
      if (!g.querySelector(".option-row.sel")) gratis.click();
    });
  }
  new MutationObserver(limpiar).observe(cont, { childList: true, subtree: true });
})();
;(function () {
  const s = document.createElement("style");
  s.textContent = `
.lv-nota{background:#fff!important;border:2px solid #0028ff!important;border-radius:20px!important;box-shadow:0 8px 24px rgba(0,40,255,.12)!important;padding:18px 16px!important}
.lv-nota .lv-titulo{display:flex;align-items:center;gap:10px;font-size:18px!important;color:#111827!important}
.lv-nota .lv-titulo::before{content:"✎";display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:#0028ff;color:#fff;font-size:18px}
.lv-nota .lv-titulo+*{color:#4b5563!important;font-size:14px!important;margin-top:6px!important}
.lv-nota button[data-lvn]{background:#eef1ff!important;border:1.5px solid #b9c4ff!important;color:#0a1f8f!important;border-radius:12px!important;padding:11px 15px!important;font-size:14px!important;font-weight:700!important}
.lv-nota button[data-on="1"]{background:#0028ff!important;border-color:#0028ff!important;color:#fff!important}
.lv-nota textarea{background:#f8fafc!important;border:1.5px solid #94a3b8!important;border-radius:14px!important;color:#111827!important;font-size:15px!important}
.lv-nota textarea::placeholder{color:#64748b!important}
.lv-nota textarea:focus{border-color:#0028ff!important;background:#fff!important;outline:3px solid rgba(0,40,255,.18)}`;
  document.head.appendChild(s);
  function vestir() {
    const fila = document.querySelector("[data-lvfila]");
    let caja = fila;
    while (caja && !(caja.querySelector("textarea") && caja.textContent.indexOf("Nota para tu pedido") >= 0)) caja = caja.parentElement;
    if (!caja || caja.classList.contains("lv-nota")) return;
    caja.classList.add("lv-nota");
    const titulo = Array.from(caja.querySelectorAll("div")).find(function (d) { return d.textContent === "Nota para tu pedido"; });
    if (titulo) titulo.classList.add("lv-titulo");
  }
  new MutationObserver(vestir).observe(document.body, { childList: true, subtree: true });
})();
;(function () {
  const entrega = ["Llamar al llegar", "Tocar el portón"];
  const reglas = [["cebolla", "Sin cebolla"], ["chile", "Sin chile"], ["salsa", "Salsa aparte"], ["mayonesa", "Sin mayonesa"],
    ["tomate", "Sin tomate"], ["lechuga", "Sin lechuga"], ["crema", "Sin crema"], ["queso", "Sin queso"], ["hielo", "Sin hielo"]];
  function opciones() {
    const texto = leerCarrito().map(function (i) { return i.nombre + " " + i.ops; }).join(" ").toLowerCase();
    const p = " " + texto.replace(/[^a-z0-9áéíóúñ]+/g, " ") + " ";
    const lista = reglas.filter(function (r) { return p.indexOf(" " + r[0]) >= 0; }).map(function (r) { return r[1]; });
    if (/ (café|cafe|capuchino|latte|mocha|té|tea|licuado) /.test(p)) lista.push("Sin azúcar");
    return lista.concat(entrega);
  }
  function partes(t) { return t.value.split(",").map(function (s) { return s.trim(); }).filter(Boolean); }
  function revisar() {
    const viejo = Array.from(document.querySelectorAll("button")).find(function (b) {
      return !b.dataset.lvn && b.textContent.replace("✓ ", "") === "Llamar al llegar";
    });
    let fila = document.querySelector("[data-lvfila]");
    if (viejo) {
      const original = viejo.parentNode;
      let caja = original;
      while (caja && !caja.querySelector("textarea")) caja = caja.parentNode;
      if (caja && !original.dataset.lvoculto) {
        original.dataset.lvoculto = "1";
        fila = document.createElement("div");
        fila.dataset.lvfila = "1";
        fila.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin:10px 0";
        original.before(fila);
        original.style.display = "none";
        const t = caja.querySelector("textarea");
        t.addEventListener("input", revisar);
        fila.lvCampo = t;
      }
    }
    if (!fila || !fila.lvCampo) return;
    const t = fila.lvCampo, puestas = partes(t), ops = opciones();
    const firma = ops.join() + "|" + puestas.join();
    if (fila.lvFirma === firma) return;
    fila.lvFirma = firma;
    fila.innerHTML = "";
    ops.forEach(function (op) {
      const on = puestas.indexOf(op) >= 0;
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.lvn = "1"; b.dataset.on = on ? "1" : "0";
      b.textContent = (on ? "✓ " : "") + op;
      b.style.cssText = "border-radius:8px;padding:8px 13px;font-size:13px;font-weight:600;font-family:inherit;border:1px solid "
        + (on ? "#0028ff;background:#0028ff;color:#fff" : "#D5D8E2;background:transparent;color:#3A3F50");
      b.onclick = function () {
        const actuales = partes(t), k = actuales.indexOf(op);
        if (k >= 0) actuales.splice(k, 1); else actuales.push(op);
        t.value = actuales.join(", ");
        revisar();
      };
      fila.appendChild(b);
    });
  }
  let espera;
  new MutationObserver(function () {
    clearTimeout(espera);
    espera = setTimeout(revisar, 80);
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });
})();
window.lvElegir = function (rId, p, q, linea, poner) {
  if (p.sel || q < 1 || String(p.o || "").indexOf(":") < 0) return false;
  const grupos = String(p.o).split("/").map(function (g) {
    const pt = g.split(":");
    const ops = (pt[1] || "").split(",").map(function (o) {
      const se = o.split("+");
      return { n: se[0].trim(), x: parseFloat((se[1] || "").replace(/[^0-9.]/g, "")) || 0 };
    }).filter(function (o) { return o.n; });
    const opcional = ops.some(function (o) { return o.x > 0; });
    return { g: pt[0].trim(), ops: ops, opc: opcional };
  }).filter(function (g) { return g.ops.length; });
  if (grupos.length === 0) return false;
  let n = q;
  const previo = linea ? linea.raw.split("||")[4] : "";
  grupos.forEach(function (g) {
    g.c = g.ops.map(function () { return 0; });
    previo.split(" + ").forEach(function (parte) {
      const m = parte.match(/^(\d+)×\s*(.*)$/);
      const veces = m ? +m[1] : 1, texto = (m ? m[2] : parte).split(" / ");
      g.ops.forEach(function (o, k) { if (texto.indexOf(g.g + ": " + o.n) >= 0) g.c[k] += veces; });
    });
  });
  const suma = function (g) { return g.c.reduce(function (a, b) { return a + b; }, 0); };
  const f = document.createElement("div");
  f.style.cssText = "position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center";
  document.body.appendChild(f);
  const redondo = "width:38px;height:38px;border:0;border-radius:50%;background:#fff;font-size:20px;color:#1f2937";
  const paso = function (d, v) {
    return '<span style="display:flex;align-items:center;gap:6px"><button data-d="' + d + '|-1" style="' + redondo + '">−</button><b style="min-width:20px;text-align:center">' + v + '</b><button data-d="' + d + '|1" style="' + redondo + '">+</button></span>';
  };
  const extra = function () {
    return grupos.reduce(function (t, g) { return t + g.ops.reduce(function (a, o, k) { return a + o.x * g.c[k]; }, 0); }, 0);
  };
  const listo = function () { return grupos.every(function (g) { return g.opc ? suma(g) <= n : suma(g) === n; }); };
  function pintar() {
    let h = '<div style="width:100%;max-width:480px;max-height:85vh;display:flex;flex-direction:column;background:#fff;color:#1f2937;border-radius:28px 28px 0 0;padding:20px">'
      + '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:20px">' + p.n + '</b><button data-c="1" style="' + redondo + ';background:#f1f5f9">×</button></div><div style="overflow:auto">';
    grupos.forEach(function (g, i) {
      h += '<div style="background:#f1f5f9;border-radius:20px;padding:12px 14px;margin-top:14px"><div style="display:flex;justify-content:space-between"><b>' + g.g + '</b><small>' + suma(g) + " de " + n + (g.opc ? " (opcional)" : "") + "</small></div>";
      g.ops.forEach(function (o, k) {
        h += '<div style="display:flex;justify-content:space-between;align-items:center;min-height:50px"><span>' + o.n + (o.x ? " <small>+ L. " + o.x.toFixed(2) + "</small>" : "") + "</span>";
        if (n === 1) h += '<button data-r="' + i + "|" + k + '" style="width:26px;height:26px;border-radius:50%;border:2px solid ' + (g.c[k] ? "#0028ff;background:#0028ff" : "#334155;background:#fff") + '"></button>';
        else h += paso(i + "|" + k, g.c[k]);
        h += "</div>";
      });
      h += "</div>";
    });
    h += '</div><div style="display:flex;gap:12px;align-items:center;margin-top:14px"><span style="background:#f1f5f9;border-radius:27px;padding:8px">' + paso("q", n) + "</span>"
      + '<button data-ok="1" style="flex:1;height:54px;border:0;border-radius:27px;background:#0028ff;color:#fff;font-weight:700;font-size:16px;opacity:' + (listo() ? 1 : .5) + '">Agregar  L. ' + (p.p * n + extra()).toFixed(2) + "</button></div></div>";
    f.innerHTML = h;
  }
  f.onclick = function (e) {
    const b = e.target.closest("button");
    if (e.target === f || (b && b.dataset.c)) { f.remove(); return; }
    if (b === null) return;
    if (b.dataset.r) {
      const r = b.dataset.r.split("|"), g = grupos[r[0]], estaba = g.c[r[1]];
      g.c = g.c.map(function () { return 0; });
      g.c[r[1]] = g.opc && estaba ? 0 : 1;
    } else if (b.dataset.d) {
      const d = b.dataset.d.split("|");
      if (d[0] === "q") {
        n = Math.max(1, n + Number(d[1]));
        grupos.forEach(function (g) {
          for (let k = g.c.length - 1; k >= 0; k--) while (suma(g) > n && g.c[k] > 0) g.c[k]--;
        });
      } else {
        const g = grupos[d[0]], paso1 = Number(d[2] || d[1 + 1]);
        const k = Number(d[1]), cambio = paso1;
        if (cambio > 0 ? suma(g) < n : g.c[k] > 0) g.c[k] += cambio;
      }
    } else if (b.dataset.ok) {
      if (listo() === false) return;
      const juntos = {};
      for (let u = 0; u < n; u++) {
        const txt = grupos.map(function (g) {
          let resto = u;
          for (let k = 0; k < g.c.length; k++) { if (resto < g.c[k]) return g.g + ": " + g.ops[k].n; resto -= g.c[k]; }
          return "";
        }).filter(Boolean).join(" / ") || "Sin extras";
        juntos[txt] = (juntos[txt] || 0) + 1;
      }
      let ops = Object.keys(juntos).map(function (t) { return (n > 1 ? juntos[t] + "× " : "") + t; }).join(" + ");
      if (ops === "Sin extras") ops = "";
      f.remove();
      if (linea) guardarCarrito(leerCarrito().filter(function (i) { return i.raw !== linea.raw; }));
      p.sel = { q: n, ops: ops, extra: extra(), total: p.p * n + extra() };
      poner(p, n);
      p.sel = null;
      return;
    }
    pintar();
  };
  pintar();
  return true;
};
;(function () {
  document.addEventListener("click", function (e) {
    const b = e.target.closest && e.target.closest("button.no, button.x");
    if (!b) return;
    const caja = b.closest(".h");
    const titulo = caja && caja.querySelector(".t span");
    if (!titulo || titulo.textContent.indexOf("ltima sugerencia") < 0) return;
    e.stopPropagation();
    e.preventDefault();
    caja.parentNode.remove();
    cambiarTab(1);
    dibujarCarrito();
  }, true);
})();
;(function () {
  function crear(tag, estilo, texto) {
    const e = document.createElement(tag);
    e.style.cssText = estilo;
    e.textContent = texto;
    return e;
  }
  function ordenar(el) {
    const clave = el.textContent;
    if (el.lvClave === clave) return;
    el.style.display = "";
    const lineas = el.innerText.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    if (el.lvCopia) el.lvCopia.remove();
    el.lvClave = clave;
    const caja = crear("div", "line-height:1.45", "");
    caja.dataset.lv = "1";
    lineas.forEach(function (l) {
      const m = l.match(/^(\d+)x (.+)$/);
      if (m === null) { caja.appendChild(crear("div", "margin-top:8px;font-weight:700", l)); return; }
      const p = m[2].indexOf(" (");
      const nombre = p < 0 ? m[2] : m[2].slice(0, p);
      caja.appendChild(crear("div", "font-weight:700;margin-top:10px", m[1] + "×  " + nombre));
      if (p < 0) return;
      m[2].slice(p + 2).replace(/\)$/, "").split(" + ").forEach(function (parte) {
        const u = parte.match(/^(\d+)×\s*(.*)$/);
        const texto = (u ? u[1] + "  ·  " + u[2] : parte).split(" / ").join(", ");
        caja.appendChild(crear("div", "font-weight:400;font-size:.88em;color:#6b7280;margin-top:2px", texto));
      });
    });
    el.after(caja);
    el.lvCopia = caja;
    el.style.display = "none";
  }
  function revisar() {
    document.querySelectorAll("div, p, span, b, strong, h3, h4").forEach(function (el) {
      if (el.closest("[data-lv]")) return;
      if (Array.from(el.children).some(function (c) { return c.tagName !== "BR"; })) return;
      if (/^\s*\d+x .+\(/.test(el.textContent)) ordenar(el);
    });
  }
  let espera;
  new MutationObserver(function () {
    clearTimeout(espera);
    espera = setTimeout(revisar, 60);
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
;(function () {
  const antes = cambiarTab;
window.llvAvisoCarrito = function () { aviso(function () { guardarCarrito([]); actualizarBadgeCarrito(); antes(0); }); };
  let atrasT = 0; window.addEventListener("popstate", function () { atrasT = Date.now(); }, true);
  function aviso(salir) {
    if (document.getElementById("lvSalir")) return;
    const f = document.createElement("div");
    f.id = "lvSalir";
    f.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center";
    const boton = "display:block;width:100%;border:0;cursor:pointer;font-family:inherit;font-weight:700;";
    f.innerHTML = '<div role="dialog" aria-modal="true" style="width:100%;max-width:480px;background:#fff;border-radius:28px 28px 0 0;padding:12px 24px calc(16px + env(safe-area-inset-bottom));text-align:center">'
      + '<div style="width:40px;height:4px;border-radius:2px;background:#d1d5db;margin:0 auto 24px"></div>'
      + '<div style="width:64px;height:64px;border-radius:50%;background:#0028ff1a;margin:0 auto;display:flex;align-items:center;justify-content:center">'
      + '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0028ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11h10.2l2.4-8H6M9 19.5h.01M17 19.5h.01"/></svg></div>'
      + '<div style="font-size:20px;font-weight:700;color:#1f2937;margin-top:16px">¿Salir del carrito?</div>'
      + '<div style="font-size:14px;color:#6b7280;margin-top:8px">Se eliminarán los productos que agregaste.</div>'
      + '<button data-a="seguir" style="' + boton + 'margin-top:28px;height:54px;border-radius:16px;background:#0028ff;color:#fff;font-size:16px">Seguir en mi carrito</button>'
      + '<button data-a="salir" style="' + boton + 'margin-top:4px;height:48px;background:none;color:#dc2626;font-size:14px">Salir y vaciar carrito</button></div>';
    f.onclick = function (ev) {
      const a = ev.target.getAttribute("data-a");
      if (a === null && ev.target !== f) return;
      f.remove();
      if (a === "salir") salir();
    };
    document.body.appendChild(f);
  }
  cambiarTab = function (idx) {
    const ev = window.event;
    const toco = ev && ev.target && ev.target.closest && ev.target.closest(".nav-item[data-tab]");
    if ((toco || Date.now() - atrasT < 500) && tabActualIndex === 1 && idx !== 1 && leerCarrito().length) {
      aviso(function () { guardarCarrito([]); actualizarBadgeCarrito(); antes(idx); });
      return;
    }
    return antes.apply(this, arguments);
  };
  /* LLV-ATRAS-CARRITO */
  let saltar = false;
  function enCarrito() {
    const c = document.getElementById("contCarrito");
    return tabActualIndex === 1 && c && c.getClientRects().length > 0 && leerCarrito().length > 0;
  }
  function preguntar() {
    aviso(function () { guardarCarrito([]); actualizarBadgeCarrito(); antes(0); });
  }
  window.addEventListener("popstate", function (e) {
    if (saltar) { saltar = false; e.stopImmediatePropagation(); return; }
    if (!enCarrito()) return;
    e.stopImmediatePropagation(); saltar = true; history.forward();
    const v = document.getElementById("lvSalir");
    if (v) v.remove(); else preguntar();
  }, true);
  window.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest(".back-btn, .llc-top button") || !enCarrito()) return;
    e.preventDefault(); e.stopImmediatePropagation(); preguntar();
  }, true);
})();
;(function () {
  const cont = document.getElementById("modalDishOptions");
  if (!cont) return;
  function css(e, reglas) {
    Object.keys(reglas).forEach(function (k) { e.style.setProperty(k, reglas[k], "important"); });
  }
  function vestir() {
    cont.querySelectorAll(".option-group-card").forEach(function (g) {
      const h = g.querySelector("[data-lvhd]");
      if (!h) return;
      css(g, { background: "rgba(127,127,127,.09)", border: "0", "border-radius": "16px", padding: "14px 14px 4px", margin: "12px 16px" });
      css(h, { background: "transparent", color: "inherit", padding: "0 0 8px", "border-left": "0" });
      css(h.querySelector("div"), { "font-size": "14px", "font-weight": "700", color: "inherit" });
      css(h.querySelector("div span"), { "border-left": "3px solid #0028ff", "padding-left": "8px", "letter-spacing": ".3px" });
      css(h.querySelector("small"), { color: "inherit", opacity: ".55", "font-size": "12px", "padding-left": "11px", "margin-top": "2px" });
      const e = h.querySelector("em"), listo = e.textContent === "Completado";
      css(e, { background: listo ? "rgba(22,163,74,.16)" : "rgba(127,127,127,.2)", color: listo ? "#22c55e" : "inherit", "font-size": "11px", padding: "4px 10px" });
      g.querySelectorAll(".option-row").forEach(function (r) {
        css(r, { "min-height": "48px", height: "auto", margin: "0", padding: "4px 0", "font-size": "14px", "border-top": "1px solid rgba(127,127,127,.18)", "border-radius": "0" });
        const c = r.querySelector(".opt-radio");
        if (c) {
          const si = r.classList.contains("sel");
          css(c, { width: "22px", height: "22px", "min-width": "22px", border: "2px solid " + (si ? "#0028ff" : "#64748b"), background: si ? "#0028ff" : "transparent" });
        }
      });
    });
  }
  new MutationObserver(vestir).observe(cont, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
  vestir();
})();
;(function () {
  try {
    if (sessionStorage.getItem("lvMismaVisita")) { sessionStorage.removeItem("lvMismaVisita"); return; }
    ["carrito", "lv_antojos", "lv_comps"].forEach(function (k) { localStorage.removeItem(k); });
    actualizarBadgeCarrito();
    if (tabActualIndex === 1) dibujarCarrito();
  } catch (e) {}
})();
;(function () {
  const cont = document.getElementById("contCarrito");
  if (!cont) return;
  function vestir() {
    if (cont.querySelector("[data-lvvacio]") || leerCarrito().length) return;
    if (cont.textContent.indexOf("carrito está vacío") < 0) return;
    cont.innerHTML = '<div data-lvvacio="1" style="width:100%;box-sizing:border-box;padding:64px 32px;text-align:center">'
      + '<div style="width:104px;height:104px;border-radius:50%;background:#0028ff1a;margin:0 auto;display:flex;align-items:center;justify-content:center">'
      + '<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#0028ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11h10.2l2.4-8H6M9 19.5h.01M17 19.5h.01"/></svg></div>'
      + '<div style="font-size:20px;font-weight:700;color:#111827;margin-top:24px">Tu carrito está vacío</div>'
      + '<div style="font-size:14px;color:#6b7280;margin-top:8px">Agrega platillos de tus locales favoritos.</div>'
      + '<button type="button" style="margin-top:28px;width:220px;height:52px;border:0;border-radius:16px;background:#0028ff;color:#fff;font-family:inherit;font-size:15px;font-weight:700">Ver restaurantes</button></div>';
    cont.querySelector("button").onclick = function () { cambiarTab(0); };
  }
  new MutationObserver(vestir).observe(cont, { childList: true, subtree: true });
  vestir();
})();
;(function () {
  function rgb(c) { return (c.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number); }
  function luz(c) { const v = rgb(c); return (0.299 * v[0] + 0.587 * v[1] + 0.114 * v[2]) / 255; }
  function visible(c) { const v = rgb(c); return v.length < 4 || v[3] > 0.5; }
  function azul(c) { const v = rgb(c); return visible(c) && v[2] > 150 && v[0] < 140 && v[1] < 100; }
  function oscuro() {
    const b = getComputedStyle(document.body);
    return visible(b.backgroundColor) ? luz(b.backgroundColor) < 0.4 : luz(b.color) > 0.6;
  }
  function poner(e, k, v) { e.style.setProperty(k, v, "important"); }
  function pintar(raiz, conFondo) {
    const t = oscuro()
      ? { panel: "#1d1c24", caja: "#2a2a31", boton: "#3a3a44", texto: "#f3f4f6", suave: "#9ca3af" }
      : { panel: "#ffffff", caja: "#f1f5f9", boton: "#e2e8f0", texto: "#111827", suave: "#64748b" };
    if (conFondo) poner(raiz, "background", t.panel);
    [raiz].concat(Array.from(raiz.querySelectorAll("*"))).forEach(function (e) {
      if (e.closest("svg")) return;
      const s = getComputedStyle(e);
      if (e.dataset.r) {
        const marcado = azul(s.backgroundColor);
        poner(e, "background", marcado ? "#0028ff" : "transparent");
        poner(e, "border", "2px solid " + (marcado ? "#0028ff" : "#64748b"));
        return;
      }
      if (azul(s.backgroundColor)) { poner(e, "color", "#fff"); return; }
      if (e !== raiz && visible(s.backgroundColor) && s.backgroundColor !== "rgba(0, 0, 0, 0)") {
        if (e.tagName === "BUTTON") poner(e, "background", t.boton);
        else if (e.tagName === "TEXTAREA" || e.querySelector("*")) poner(e, "background", t.caja);
      }
      const v = rgb(s.color);
      if (v[0] > 180 && v[1] < 80) return;
      poner(e, "color", e.tagName === "SMALL" ? t.suave : t.texto);
    });
  }
  function revisar() {
    const ok = document.querySelector("button[data-ok]");
    if (ok) pintar(ok.parentNode.parentNode, true);
    const salir = document.querySelector("#lvSalir > div");
    if (salir) pintar(salir, true);
    const nota = document.querySelector(".lv-nota");
    if (nota) pintar(nota, true);
    document.querySelectorAll("[data-lvvacio], [data-lv]").forEach(function (e) { pintar(e, false); });
  }
  new MutationObserver(revisar).observe(document.body, { childList: true, subtree: true });
})();
;(function () {
  function css(e, reglas) {
    Object.keys(reglas).forEach(function (k) { e.style.setProperty(k, reglas[k], "important"); });
  }
  function dibujar() {
    document.querySelectorAll("#modalDishOptions .option-row").forEach(function (r) {
      r.querySelectorAll(".opt-radio").forEach(function (viejo) { viejo.remove(); });
      let p = r.querySelector("[data-lvradio]");
      if (!p) {
        p = document.createElement("span");
        p.dataset.lvradio = "1";
        p.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10"/></svg>';
        r.appendChild(p);
      }
      const si = r.classList.contains("sel");
      css(p, { order: "3", flex: "0 0 24px", width: "24px", height: "24px", "margin-left": "auto", "line-height": "0" });
      if (r.querySelector("[data-lvp]")) css(p, { display: "none" }); else css(p, { display: "block" });
      css(p.querySelector("circle"), { fill: si ? "#0028ff" : "none", stroke: si ? "#0028ff" : "#8b95a7", "stroke-width": "2px" });
    });
  }
  new MutationObserver(dibujar).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  dibujar();
})();
/* LLV-ABIERTOS: abiertos primero, cerrados marcados */
;(function () {
  const st = document.createElement("style");
  st.textContent =
    "html body .llv-cer .rest-card-cover{position:relative!important}" +
    "html body .llv-cer .rest-card-cover>img,html body .llv-cer .rest-card-cover svg[viewBox='0 0 48 48']{filter:grayscale(1)!important;opacity:.55!important}" +
    "html body .llv-cer .rest-card-cover::after{content:'Cerrado por ahora';position:absolute;left:0;right:0;bottom:0;padding:7px;background:rgba(15,23,42,.78);color:#fff;font-size:12px;font-weight:700;text-align:center}" +
    "html body .rest-card-cover svg[viewBox='0 0 48 48']{width:64px!important;height:64px!important;margin-top:20px!important}" +
    ".llv-sep{grid-column:1/-1;width:100%;font-size:15px;font-weight:800;color:#64748b;padding:10px 4px 0;border-top:1px dashed #cbd5e1}";
  document.head.appendChild(st);
  setInterval(function () {
    const grupos = new Map();
    document.querySelectorAll(".rest-card-cover").forEach(cover => {
      const c = cover.parentElement, p = c.parentElement;
      const cerrado = Array.from(c.querySelectorAll("span,div")).some(e => !e.children.length && /^\W*cerrado\W*$/i.test(e.textContent));
      c.classList.toggle("llv-cer", cerrado);
      const orden = cerrado ? "3" : "1";
      if (c.style.order !== orden) c.style.order = orden;
      const g = grupos.get(p) || { a: 0, c: 0 };
      cerrado ? g.c++ : g.a++;
      grupos.set(p, g);
    });
    grupos.forEach((g, p) => {
      let sep = p.querySelector(":scope > .llv-sep");
      const poner = g.a && g.c && getComputedStyle(p).display === "grid";
      if (poner && !sep) {
        sep = document.createElement("div");
        sep.className = "llv-sep";
        sep.style.order = "2";
        sep.textContent = "Cerrados por ahora"; sep.classList.add("lv-sep-cerr");
        p.appendChild(sep);
      } else if (!poner && sep) sep.remove();
    });
  }, 300);
})();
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
/* LLV-CARGANDO: aviso mientras se repite el pedido */
;(function () {
  var st = document.createElement("style");
  st.textContent = ".llv-repetir{position:relative}.llv-repetir.llv-cargando{pointer-events:none}.llv-cargando::after{content:'Preparando tu pedido…';position:absolute;inset:0;border-radius:inherit;background:rgba(0,30,190,.94);color:#fff;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;padding-left:34px}.llv-cargando::before{content:'';position:absolute;z-index:1;top:50%;left:calc(50% - 100px);width:20px;height:20px;margin-top:-12px;border:3px solid rgba(255,255,255,.3);border-top-color:#fff;border-radius:50%;animation:llvGira .7s linear infinite}@keyframes llvGira{to{transform:rotate(360deg)}}";
  document.head.appendChild(st);
  var original = window.llvRepetir;
  if (!original) return;
  window.llvRepetir = function () {
    var c = document.querySelector(".llv-repetir");
    if (c) c.classList.add("llv-cargando");
    return Promise.resolve(original()).finally(function () { if (c) c.classList.remove("llv-cargando"); });
  };
})();
/* LLV-SOLO-CARRITO: en el carrito se oculta el encabezado */
;(function () {
  var st = document.createElement("style");
  st.textContent = ".llv-oculto-carrito{display:none!important}";
  document.head.appendChild(st);
  function revisar() {
    var c = document.getElementById("contCarrito");
    var visible = !!c && c.getClientRects().length > 0 && c.textContent.trim() !== "";
    if (!visible) {
      document.querySelectorAll(".llv-oculto-carrito").forEach(function (x) { x.classList.remove("llv-oculto-carrito"); });
      return;
    }
    for (var el = c; el && el !== document.body; el = el.parentElement) {
      for (var s = el.previousElementSibling; s; s = s.previousElementSibling) {
        if (/^(SCRIPT|STYLE)$/.test(s.tagName) || s.classList.contains("llv-oculto-carrito")) continue;
        var pos = getComputedStyle(s).position, r = s.getBoundingClientRect();
        if (pos === "fixed" && !(r.height > 0 && r.height < 300 && r.top < 100)) continue;
        s.classList.add("llv-oculto-carrito");
      }
    }
  }
  setInterval(revisar, 200);
})();
/* LLV-DIAG: solo con ?diag=1 */
;(function () {
  if (!/[?&]diag=1/.test(location.search)) return;
  const b = document.createElement("div");
  b.style.cssText = "position:fixed;top:0;left:0;right:0;max-height:35vh;overflow:hidden;background:rgba(0,0,0,.85);color:#0f0;font:11px monospace;white-space:pre-wrap;z-index:2147483647;pointer-events:none;padding:6px";
  document.body.appendChild(b);
  const log = t => { b.textContent = (new Date().toTimeString().slice(0, 8) + " " + t + "\n" + b.textContent).slice(0, 900); };
  addEventListener("error", e => log("ERROR " + e.message));
  addEventListener("unhandledrejection", e => log("PROMESA " + (e.reason && e.reason.message || e.reason)));
  const w = console.warn;
  console.warn = function () { log("AVISO " + Array.from(arguments).join(" ").slice(0, 150)); w.apply(console, arguments); };
  addEventListener("click", e => {
    const k = e.target.closest && e.target.closest(".llv-mp-card");
    log("toque " + e.target.tagName + "." + String(e.target.className).slice(0, 30));
    if (!k) return;
    log("tarjeta " + (k.querySelector("b") || {}).textContent);
    setTimeout(() => { const m = document.getElementById("modalPlatoPro"); log(m && !m.classList.contains("hidden") ? "ABRIO" : "NO ABRIO"); }, 4000);
  }, true);
  log("diagnostico activo");
})();
/* LLV-ENVIO2: envio en inicio igual que en la lista */
;(function () {
  const st = document.createElement("style");
  st.textContent = "html body .llv-env2::before,html body .llv-env2::after{content:none!important}" +
    "html body .llv-env2{display:flex!important;align-items:center!important;justify-content:center!important;gap:6px!important;background:none!important;border:0!important;padding:0!important;margin-top:8px!important;font-size:13px!important;font-weight:600!important}";
  document.head.appendChild(st);
  const moto = '<svg viewBox="0 0 28 18" width="24" height="16" style="flex:none"><g fill="#0028ff"><path d="M0 2h6v2H0zM1 7h5v2H1zM2 12h3v2H2zM8 1h8v8H8z"/></g><g fill="none" stroke="#0028ff" stroke-width="2.2"><circle cx="11" cy="14" r="2.5"/><circle cx="23" cy="14" r="2.5"/><path d="M13 12h7l1-10h-3M21 5l3 7"/></g></svg>';
  function env2() {
    document.querySelectorAll(".llv-grid-rest .rest-card-big").forEach(function (c) {
      const s = c.querySelector(".rest-card-body .sub-muted");
      const f = c.querySelector(".badge-fee");
      if (!s || !f || s.querySelector("svg")) return;
      const m = f.textContent.match(/L\.?\s*(\d+(\.\d+)?)/);
      if (!m) return;
      s.classList.add("llv-env2");
      s.innerHTML = moto + "<span>Envío L. " + m[1] + "</span>";
    });
  }
  new MutationObserver(env2).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
  env2();
})();
/* LLV-ESQUELETO: carga de "Lo mas pedido" */
;(function () {
  const S = ".llv-masped:not(.llv-lista) ";
  const gris = "linear-gradient(#e8ecf5,#e8ecf5)";
  const brillo = "linear-gradient(100deg,transparent 30%,rgba(255,255,255,.8) 50%,transparent 70%)";
  const st = document.createElement("style");
  st.textContent =
    S + ".llv-mp-card{position:relative;pointer-events:none}" +
    S + ".llv-mp-card::after{content:'';position:absolute;inset:0;z-index:20;border-radius:inherit;" +
    "background:" + brillo + " 0 0/200% 100%," +
    gris + " 10px 10px/calc(100% - 20px) 150px no-repeat," +
    gris + " 10px 176px/70% 14px no-repeat," +
    gris + " 10px 200px/48% 11px no-repeat," +
    gris + " 10px calc(100% - 22px)/34% 18px no-repeat,#fff;animation:llvBrillo 1.2s linear infinite}" +
    S + ".llv-mp-row:empty::before," + S + ".llv-mp-row:empty::after{content:'';flex:0 0 62%;max-width:240px;height:270px;border-radius:16px;background:" + brillo + " 0 0/200% 100%,#fff;animation:llvBrillo 1.2s linear infinite}" +
    "@keyframes llvBrillo{from{background-position-x:150%}to{background-position-x:-50%}}";
  document.head.appendChild(st);
  setInterval(function () {
    document.querySelectorAll(".llv-masped:not(.llv-lista)").forEach(function (s) {
      const fila = s.querySelector(".llv-mp-row"), ahora = Date.now();
      if (!fila || !fila.children.length) return;
      s.llvIni = s.llvIni || ahora;
      if (s.llvTexto !== fila.textContent) { s.llvTexto = fila.textContent; s.llvCambio = ahora; }
      if (ahora - s.llvCambio > 1800 || ahora - s.llvIni > 9000) s.classList.add("llv-lista");
    });
  }, 200);
})();
/* LLV-FECHA: pedidos del mas reciente al mas viejo */
;(function () {
  const C = firebase.firestore.CollectionReference.prototype;
  const original = C.get;
  const meses = { ene: 0, jan: 0, feb: 1, mar: 2, abr: 3, apr: 3, may: 4, jun: 5, jul: 6, ago: 7, aug: 7, sep: 8, oct: 9, nov: 10, dic: 11, dec: 11 };
  function hora(doc) {
    const d = doc.data(), t = d.timestamp;
    if (t && t.toMillis) return t.toMillis();
    if (typeof t === "number") return t;
    const m = String(d.fecha || "").match(/(\d{1,2})\/([A-Za-z]{3}|\d{1,2})\S*(?:\s+(\d{1,2}):(\d{2}))?/);
    if (!m) return 0;
    const hoy = new Date();
    const mes = isNaN(m[2]) ? meses[m[2].toLowerCase()] : m[2] - 1;
    const f = new Date(hoy.getFullYear(), mes || 0, +m[1], +(m[3] || 0), +(m[4] || 0));
    if (f > hoy) f.setFullYear(f.getFullYear() - 1);
    return f.getTime();
  }
  C.get = function () {
    const p = original.apply(this, arguments);
    if (this.id !== "mis_pedidos") return p;
    return p.then(function (snap) {
      const docs = snap.docs.slice().sort((a, b) => hora(b) - hora(a));
      const copia = Object.create(snap);
      Object.defineProperty(copia, "docs", { value: docs });
      Object.defineProperty(copia, "forEach", { value: (fn, yo) => docs.forEach(fn, yo) });
      return copia;
    });
  };
})();
/* LLV-ICONO: dibujo para productos sin foto */
function llvIcono(nombre) {
  const n = String(nombre || "").toLowerCase();
  const tipos = [
    [/hamburg|burger/, '<path d="M4 10a8 6 0 0 1 16 0zM3 13.500h18M4 17h16a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/>'],
    [/pizza/, '<path d="M12 21L3 6q9-5 18 0zM5 9q7-3 14 0"/><circle cx="10" cy="11" r="1"/><circle cx="13" cy="15" r="1"/>'],
    [/taco|burrito|pupusa|torta|quesadilla|baleada/, '<path d="M3 18a9 10 0 0 1 18 0zM6 11l2-2 2 1 2-2 2 2 2-1 2 2"/>'],
    [/pollo|alita|chicken/, '<path d="M14 4a5.500 5.500 0 0 1 2 10c-3 1-4 0-6 1l-3-3c1-2 0-3 1-5a5.500 5.500 0 0 1 6-3zM8.500 13.500L5 17m0 0a2 2 0 1 0-1 2a2 2 0 1 0 2 1a2 2 0 0 0-1-3"/>'],
    [/refresco|bebida|jugo|soda|coca|pepsi|agua|caf[eé]|licuado|horchata/, '<path d="M6 8h12l-1.500 13h-9zM5 8h14M12 8l2-6h3"/>'],
    [/pastel|postre|helado|dona|cake/, '<path d="M7 11a5 5 0 0 1 10 0zM7 11l5 11 5-11"/>']
  ];
  const t = tipos.find(x => x[0].test(n));
  const d = t ? t[1] : '<path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 10V8M10.500 7h3M5 20h14"/>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="400" height="400"><rect width="48" height="48" fill="#E9EDFF"/><g transform="translate(12 12)" fill="none" stroke="#3D5AFE" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' + d + '</g></svg>';
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
/* LLV-LOCAL: icono para restaurantes sin imagen */
;(function () {
  const icono = t => '<svg class="llv-local" viewBox="0 0 48 48" width="' + t + '" height="' + t + '" fill="none" stroke="#3d5afe" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex:none">' +
    '<path d="M9 8h30l4 10H5z" fill="rgba(61,90,254,.16)"/><path d="M5 18a4.75 4.75 0 0 0 9.500 0a4.75 4.75 0 0 0 9.500 0a4.75 4.75 0 0 0 9.500 0a4.75 4.75 0 0 0 9.500 0M9 24v17h30V24M4 41h40M20 41V30h8v11"/></svg>';
  setInterval(function () {
    document.querySelectorAll('[class*="rest-card"] svg.ph-svg').forEach(s => { s.outerHTML = icono(72); });
    document.querySelectorAll(".llv-logo-box").forEach(b => {
      if (!b.querySelector("img, svg.llv-local")) b.innerHTML = icono("62%");
    });
    document.querySelectorAll('#contRestaurantes *, [class*="rest-card"] *').forEach(e => {
      if (e.isConnected && !e.children.length && /^🍽\uFE0F?$/.test(e.textContent.trim())) e.innerHTML = icono(72);
    });
    const p = document.querySelector(".llv-portada");
    if (p && !p.querySelector("img, svg.llv-local")) {
      p.style.display = "flex";
      p.style.alignItems = "center";
      p.style.justifyContent = "center";
      p.insertAdjacentHTML("beforeend", icono(96));
    }
  }, 250);
})();
/* LLV-MINIMO-MP: minimos en "Lo mas pedido" */
;(function () {
  const menus = {};
  function menu(rId) {
    if (!menus[rId]) {
      menus[rId] = db.collection("restaurantes").doc(rId).collection("productos").get();
      menus[rId].catch(function () { delete menus[rId]; });
    }
    return menus[rId];
  }
  function minimo(p, unit) {
    const km = kmHaciaSync(p.rLat, p.rLon);
    const kmMin = typeof cfgKmMinimo === "undefined" ? 5 : cfgKmMinimo;
    if (!(unit > 0) || unit >= 80 || !(Math.ceil(km) >= kmMin)) return 1;
    const otros = leerCarrito().filter(i => i.rId === p.rId)
      .reduce((a, i) => a + i.precio - (parseFloat(i.raw.split("||")[9]) || 0), 0);
    let n = 1;
    while (n < 5 && calcularTarifa(km, Math.round(otros + unit * n), 0).aumento > 0.8 * (otros + unit * n)) n++;
    return n;
  }
  function revisar() {
    document.querySelectorAll(".llv-mp-card").forEach(async function (k) {
      const p = k.llvP;
      if (!p) return;
      try {
        const hojas = Array.from(k.querySelectorAll("*")).filter(x => !x.children.length);
        const precio = k.llvPrecio || hojas.find(x => /^L\.\s*\d/.test(x.textContent.trim()));
        if (!precio) return;
        if (!k.llvPrecio) { k.llvPrecio = precio; k.llvOriginal = precio.textContent; }
        const textos = hojas.map(x => x.textContent.trim());
        let d = null;
        (await llvMenu(p.rId)).forEach(doc => { const x = doc.data(); if (!d && textos.includes(String(x.nombre || "").trim())) d = x; });
        if (!d) return;
        const unit = Number(d.precio), n = minimo(p, unit);
        const nuevo = n > 1 ? n + " " + llvPalabra(d.nombre) + " · L. " + Math.round(precioVisible(unit * n, p.rLat, p.rLon)) : k.llvOriginal;
        if (precio.textContent !== nuevo) precio.textContent = nuevo;
      } catch (e) { console.warn("minimo mp", e); } finally { k.llvListo = true; }
    });
  }
  setInterval(revisar, 1000);
})();
/* LLV-PALABRA: nombre de la cantidad segun el producto */
function llvPalabra(nombre) {
  const n = String(nombre || "").toLowerCase();
  if (/\bcombos?\b/.test(n)) return "combos";
  if (/\b(pack|paquete)s?\b/.test(n)) return "packs";
  if (/\b(bebidas?|refrescos?|jugos?|sodas?|coca|pepsi|agua|caf[eé]|licuados?|horchata|chai|smoothie|frapp?[eé])(\s|$)/.test(n)) return "bebidas";
  return "unid.";
}
/* LLV-SUBMENU: entregados y cancelados separados */
;(function () {
  let ver = "e";
  setInterval(function () {
    const lista = document.getElementById("listContHistorial");
    if (!lista) return;
    const cards = Array.from(lista.children).filter(c => c.querySelector(":scope > .llv-h"));
    let m = lista.querySelector(":scope > .llv-sub");
    let v = lista.querySelector(":scope > .llv-vacio");
    if (!cards.length) { if (m) m.remove(); if (v) v.remove(); return; }
    if (!m) {
      m = document.createElement("div");
      m.className = "llv-sub";
      m.style.cssText = "display:flex;gap:10px;margin:0 16px 14px";
      ["e", "c"].forEach(k => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.k = k;
        b.onclick = e => { e.stopPropagation(); ver = k; };
        m.appendChild(b);
      });
      lista.prepend(m);
      v = document.createElement("div");
      v.className = "llv-vacio";
      v.style.cssText = "text-align:center;opacity:.65;padding:30px 16px";
      lista.appendChild(v);
    }
    const total = { e: 0, c: 0 };
    cards.forEach(c => {
      const k = /Cancelado/.test(c.querySelector(":scope > .llv-h").textContent) ? "c" : "e";
      total[k]++;
      if (k !== ver) c.style.setProperty("display", "none", "important");
      else if (c.style.display === "none") c.style.removeProperty("display");
    });
    Array.from(m.children).forEach(b => {
      const k = b.dataset.k;
      const color = k === "e" ? "#16a34a" : "#dc2626";
      const t = (k === "e" ? "Entregados" : "Cancelados") + " (" + total[k] + ")";
      if (b.textContent !== t) b.textContent = t;
      b.style.cssText = "flex:1;height:40px;border-radius:999px;font-weight:700;font-size:13px;border:1.5px solid " +
        (k === ver ? color + ";background:" + color + ";color:#fff" : "rgba(128,128,128,.4);background:transparent;color:inherit;opacity:.75");
    });
    if (v) {
      v.style.display = total[ver] ? "none" : "block";
      v.textContent = ver === "e" ? "Aún no tienes pedidos entregados." : "No tienes pedidos cancelados.";
    }
  }, 200);
})();
/* LLV-OSCURO: envio bonito en modo oscuro */
;(function () {
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const poner = (e, p, v) => {
    if (e.style.getPropertyValue(p) !== v || !e.style.getPropertyPriority(p)) e.style.setProperty(p, v, "important");
  };
  setInterval(function () {
    document.querySelectorAll('[class*="rest-card"] .llv-pil').forEach(function (s) {
      const pil = s.firstElementChild;
      if (!pil) return;
      for (let e = s; e && !/rest-card/.test(e.className); e = e.parentElement) {
        poner(e, "background", "transparent");
        poner(e, "border", "0");
        poner(e, "box-shadow", "none");
      }
      const oscuro = mq.matches;
      poner(pil, "background", oscuro ? "rgba(108,139,255,.16)" : "rgba(0,40,255,.08)");
      const t = pil.querySelectorAll("em, strong, span");
      if (t.length < 2) return;
      const gris = oscuro ? "#aab4c8" : "#64748b";
      const azul = oscuro ? "#9db0ff" : "#2f55ff";
      [[t[0], gris], [t[t.length - 1], azul]].forEach(function (x) {
        poner(x[0], "color", x[1]);
        poner(x[0], "-webkit-text-fill-color", x[1]);
        poner(x[0], "background", "transparent");
      });
    });
  }, 250);
})();
/* LLV-PESTANAS: En Proceso e Historial */
;(function () {
  const ico = d => 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>') + '") center/contain no-repeat';
  const reloj = ico('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>');
  const recibo = ico('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>');
  const st = document.createElement("style");
  st.textContent = ".llv-tab::before{content:'';width:18px;height:18px;background:currentColor;flex:none}" +
    ".llv-tab0::before{-webkit-mask:" + reloj + ";mask:" + reloj + "}.llv-tab1::before{-webkit-mask:" + recibo + ";mask:" + recibo + "}" +
    ".llv-tab::after{content:'';position:absolute;left:22%;right:22%;bottom:-1px;height:3px;border-radius:3px;background:#3d5afe;transform:scaleX(0);transition:transform .25s}" +
    "";
  document.head.appendChild(st);
  const poner = (e, lista) => Object.entries(lista).forEach(([p, v]) => e.style.setProperty(p, v, "important"));
  const hoja = t => Array.from(document.querySelectorAll("body button, body div, body span, body a")).find(e => !e.children.length && e.textContent.trim() === t && e.getClientRects().length);
  setInterval(function () {
    const a = hoja("En Proceso"), b = hoja("Historial");
    if (!a || !b) return;
    let barra = a.parentElement;
    while (barra && !barra.contains(b)) barra = barra.parentElement;
    if (!barra || barra === document.body) return;
    const tabs = [a, b].map(x => { while (x.parentElement !== barra) x = x.parentElement; return x; });
    const lista = document.getElementById("listContHistorial");
    const tx = lista ? lista.textContent : ""; const hist = /en curso/i.test(tx) ? false : /Cancelado|Entregado/.test(tx) ? true : window.llvTab === 1;
    const oscuro = matchMedia("(prefers-color-scheme: dark)").matches;
    poner(barra, { display: "flex", background: "rgba(128,128,128,.14)", "border-radius": "18px", border: "0", "box-shadow": "none", padding: "5px" });
    Array.from(barra.children).forEach(c => { if (!tabs.includes(c)) poner(c, { display: "none" }); });
    tabs.forEach(function (t, i) {
      const activo = (i === 1) === hist;
      const color = activo ? "#fff" : (oscuro ? "#8b93a7" : "#64748b");
      t.classList.add("llv-tab", "llv-tab" + i);
      t.classList.toggle("llv-on", activo);
      poner(t, { flex: "1", position: "relative", display: "flex", "align-items": "center", "justify-content": "center", gap: "8px", height: "48px", background: activo ? "#0028ff" : "transparent", border: "0", "border-radius": "14px", "box-shadow": "none", "font-weight": activo ? "800" : "600", color: color, "-webkit-text-fill-color": color });
      t.querySelectorAll("*").forEach(x => poner(x, { color: color, "-webkit-text-fill-color": color, background: "transparent" }));
    });
  }, 200);
})();
/* LLV-TAB: recordar la pestana tocada */
addEventListener("click", function (e) {
  const t = e.target.closest && e.target.closest(".llv-tab");
  if (t) window.llvTab = t.classList.contains("llv-tab1") ? 1 : 0;
}, true);
/* LLV-PLATO2: cambiar el plato por icono de local en todo */
;(function () {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="72" height="72" fill="none" stroke="#3d5afe" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 8h30l4 10H5z" fill="#d9dfff"/><path d="M5 18a4.750 4.750 0 0 0 9.500 0a4.750 4.750 0 0 0 9.500 0a4.750 4.750 0 0 0 9.500 0a4.750 4.750 0 0 0 9.500 0M9 24v17h30V24M4 41h40M20 41V30h8v11"/></svg>';
  setInterval(function () {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const lista = [];
    while (w.nextNode()) {
      if (/^\s*\u{1F37D}\uFE0F?\s*$/u.test(w.currentNode.nodeValue)) lista.push(w.currentNode);
    }
    lista.forEach(n => {
      const s = document.createElement("span");
      s.style.cssText = "display:inline-flex;opacity:1;filter:none";
      s.innerHTML = svg;
      n.replaceWith(s);
    });
    document.querySelectorAll('img[src*="%F0%9F%8D%BD"], img[src*="\u{1F37D}"]').forEach(i => {
      i.src = "data:image/svg+xml," + encodeURIComponent(svg);
      i.style.objectFit = "contain";
    });
  }, 250);
})();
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
/* LLV-RECIBO: historial y detalle ordenados */
;(function () {
  const el = (css, t) => { const e = document.createElement("div"); e.style.cssText = css; if (t) e.textContent = t; return e; };
  const fila = (a, b, css) => { const f = el("display:flex;justify-content:space-between;align-items:flex-start;gap:12px;" + (css || "")); f.append(el("min-width:0", a), el("white-space:nowrap", b)); return f; };
  const color = s => /cancel/i.test(s) ? "#ef4444" : /entreg/i.test(s) ? "#22c55e" : "#f59e0b";
  const chip = s => el("display:inline-block;padding:4px 11px;border-radius:999px;font-size:12px;font-weight:700;border:1px solid " + color(s) + ";color:" + color(s), s.charAt(0).toUpperCase() + s.slice(1).toLowerCase());
  const linea = "border-top:1px solid rgba(128,128,128,.3);margin-top:12px;padding-top:12px;";
  window.llvRecibo = function (e) {
    const m = e.textContent.match(/Restaurante:\s*([\s\S]*?)\s*Fecha:\s*([\s\S]*?)\s*Estado:\s*([^\d]*?)\s*(\d+\s*[x×][\s\S]*?)\s*(Productos:[\s\S]*)/);
    if (!m) return;
    const r = el("text-align:left;font-size:14px;line-height:1.45;white-space:normal");
    r.append(el("font-size:16px;font-weight:800;text-align:center", m[1]),
      el("opacity:.65;font-size:12px;text-align:center;margin:2px 0 8px", m[2].replace("Dec", "dic")));
    const c = el("text-align:center"); c.append(chip(m[3].trim())); r.append(c);
    const p = el(linea);
    m[4].split(/\n|(?=\b\d+x )/).filter(x => x.trim()).forEach(x => p.append(el("font-weight:600", x.trim())));
    r.append(p);
    const t = el(linea);
    for (const x of m[5].matchAll(/([A-Za-zÁÉÍÓÚáéíóúñ ]+):\s*L\.\s*([\d.,]+)/g)) {
      const total = /total/i.test(x[1]) && !/sub/i.test(x[1]);
      t.append(fila(x[1].trim(), "L. " + x[2], total ? "font-size:18px;font-weight:800;margin-top:8px" : "opacity:.8"));
    }
    r.append(t);
    e.replaceChildren(r);
  };
  function historial() {
    const lista = document.getElementById("listContHistorial");
    if (!lista) return;
    const b = lista.previousElementSibling;
    if (b && b.tagName === "BUTTON") {
      b.style.width = "calc(100% - 32px)";
      b.style.margin = "0 16px 14px";
      if (b.textContent.includes("🔁")) b.textContent = "Repetir mi último pedido";
    }
    Array.from(lista.children).forEach(card => {
      if (card.querySelector(":scope > .llv-h")) return;
      const l = card.innerText.split("\n").map(x => x.trim()).filter(x => x && x !== "→" && x !== "➔");
      const m = l[0] && l[0].match(/^(.*?)\s*•\s*(L\.\s*[\d.,]+)$/);
      const i = l.findIndex(x => /^\W*(cancelado|entregado|pendiente|en |preparando|nuevo|aceptado)/i.test(x));
      if (!m || i < 1) return;
      const n = el("width:100%;min-width:0;text-align:left");
      n.className = "llv-h";
      n.append(fila(m[1], m[2], "font-size:15px;font-weight:800"),
        el("font-size:13px;opacity:.7;margin:6px 0 10px;white-space:pre-line", l.slice(1, i).join("\n")));
      const pie = el("display:flex;justify-content:space-between;align-items:center");
      pie.append(chip(l[i].replace(/^[^A-Za-z]+/, "")), el("font-size:13px;font-weight:700;color:#6c8bff", "Ver detalle ›"));
      n.append(pie);
      Array.from(card.children).forEach(x => x.style.setProperty("display", "none", "important"));
      card.append(n);
    });
  }
  setInterval(historial, 250);
})();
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
/* LLV-TAPA: cubre cada tarjeta nueva hasta que este lista */
;(function () {
  const st = document.createElement("style");
  st.textContent = ".llv-mp-card.llv-tapa{position:relative;pointer-events:none}.llv-mp-card.llv-tapa::after{content:'';position:absolute;inset:0;z-index:20;border-radius:inherit;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.8) 50%,transparent 70%) 0 0/200% 100%,linear-gradient(#e8ecf5,#e8ecf5) 10px 10px/calc(100% - 20px) 150px no-repeat,linear-gradient(#e8ecf5,#e8ecf5) 10px 176px/70% 14px no-repeat,linear-gradient(#e8ecf5,#e8ecf5) 10px 200px/48% 11px no-repeat,linear-gradient(#e8ecf5,#e8ecf5) 10px calc(100% - 22px)/34% 18px no-repeat,#fff;animation:llvBrillo 1.2s linear infinite}@keyframes llvBrillo{from{background-position-x:150%}to{background-position-x:-50%}}";
  document.head.appendChild(st);
  function tapar() {
    document.querySelectorAll(".llv-mp-card").forEach(k => {
      if (k.llvDesde) return;
      k.llvDesde = Date.now();
      k.classList.add("llv-tapa");
      const img = k.querySelector("img");
      if (img) img.loading = "eager";
    });
  }
  new MutationObserver(tapar).observe(document.body, { childList: true, subtree: true });
  setInterval(() => {
    document.querySelectorAll(".llv-mp-card.llv-tapa").forEach(k => {
      const img = k.querySelector("img"), t = Date.now() - k.llvDesde;
      if ((k.llvListo && (!img || img.complete) && t > 500) || t > 9000) k.classList.remove("llv-tapa");
    });
  }, 150);
})();
/* LLV-TARJETA: pedir de nuevo ordenado */
;(function () {
  const poner = (e, css) => css.split(";").forEach(r => {
    const i = r.indexOf(":");
    if (i > 0) e.style.setProperty(r.slice(0, i), r.slice(i + 1), "important");
  });
  const crear = (css, txt) => {
    const e = document.createElement("div");
    poner(e, css);
    if (txt) e.textContent = txt;
    return e;
  };
  const corto = "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
  setInterval(function () {
    const c = document.querySelector(".llv-repetir");
    if (!c || c.querySelector(".llv-t2")) return;
    let d;
    try { d = JSON.parse(localStorage.getItem("llvUlt")).d; } catch (e) { return; }
    if (!d) return;
    const local = String(d.restaurante_nombre || "").replace(/\s*\(.*\)/, "").toLowerCase();
    const plato = String(d.nombre_plato || "").split("\n").join(", ")
      .replace(/(\d+)x /g, "$1 × ").replace(/\(([^:()]+: )?/g, "· ").replace(/\)/g, "");
    const fila = crear("display:flex;align-items:center;gap:12px;width:100%;min-width:0");
    fila.className = "llv-t2";
    const ico = crear("flex:none;width:42px;height:42px;border-radius:13px;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center;font-size:22px", "↻");
    const txt = crear("flex:1;min-width:0;text-align:left");
    txt.append(
      crear("font-size:11px;font-weight:600;opacity:.75", "Pedir de nuevo"),
      crear("font-size:16px;font-weight:800;text-transform:capitalize;" + corto, local),
      crear("font-size:13px;opacity:.85;" + corto, plato));
    const btn = crear("flex:none;padding:9px 14px;border-radius:999px;background:#fff;font-size:13px;font-weight:800", "Repetir");
    poner(btn, "color:#0028ff;-webkit-text-fill-color:#0028ff");
    fila.append(ico, txt, btn);
    c.replaceChildren(fila);
    poner(c, "padding:14px;border-radius:18px;min-height:0;background:linear-gradient(135deg,#0028ff,#3d5afe)");
  }, 200);
})();
/* LLV-VISTA2: boton flotante sobre la foto */
;(function () {
  let b;
  function ver(src) {
    const v = document.createElement("div");
    v.style.cssText = "position:fixed;inset:0;" +
      "z-index:2147483647;background:#000 center/contain no-repeat";
    v.style.backgroundImage = 'url("' + src + '")';
    v.id = "llvVista";
    v.onclick = () => v.remove();
    document.body.appendChild(v);
  }
  setInterval(function () {
    const img = document.getElementById("modalHeroImg");
    const m = document.getElementById("modalPlatoPro");
    if (!b) {
      b = document.createElement("div");
      b.textContent = "⛶";
      b.style.cssText = "position:fixed;width:42px;height:42px;" +
        "border-radius:12px;background:rgba(20,20,30,.65);" +
        "color:#fff;font-size:24px;line-height:42px;" +
        "text-align:center;z-index:2147483000;display:none";
      b.onclick = e => { e.stopPropagation(); ver(b.dataset.src); };
      document.body.appendChild(b);
    }
    const src = img && img.src || "";
    const r = img && img.getBoundingClientRect();
    const ok = m && !m.classList.contains("hidden") && r &&
      r.height > 60 && r.top > -20 &&
      src && !src.startsWith("data:image/svg");
    b.style.display = ok ? "block" : "none";
    if (!ok) return;
    b.dataset.src = src;
    b.style.top = (r.top + 12) + "px";
    b.style.left = (r.right - 54) + "px";
  }, 200);
})();
/* LLV-MENU2: no guardar pedidos colgados */
llvMenu = function (rId) {
  const ok = window.llvBuenos || (window.llvBuenos = {});
  const pend = window.llvPend || (window.llvPend = {});
  const g = ok[rId];
  if (g && Date.now() - g.t < 300000) return Promise.resolve(g.s);
  if (!pend[rId]) {
    const q = db.collection("restaurantes").doc(rId).collection("productos").get().then(s => {
      if (s.empty) throw new Error("no cargó el menú, intenta otra vez");
      ok[rId] = { s: s, t: Date.now() };
      return s;
    });
    pend[rId] = q;
    const soltar = () => { if (pend[rId] === q) delete pend[rId]; };
    q.then(soltar, soltar);
    setTimeout(soltar, 8000);
  }
  if (g) return Promise.resolve(g.s);
  return Promise.race([pend[rId], new Promise((_, no) => setTimeout(() => no(new Error("la conexión está lenta, intenta otra vez")), 8000))]);
};
/* LLV-ZONA2: aviso al cambiar de ubicacion */
;(function () {
  const leer = () => {
    try {
      if (!miLat || !miLon) return null;
      return { c: String(miCiudad), d: String(miDireccionDesc), a: +miLat, o: +miLon };
    } catch (e) { return null; }
  };
  const cambio = (x, y) => x.c !== y.c || x.d !== y.d ||
    Math.abs(x.a - y.a) > 0.002 || Math.abs(x.o - y.o) > 0.002;
  function aviso() {
    if (document.getElementById("llvZona") || sessionStorage.getItem("llvActualiza")) return;
    const v = document.createElement("div");
    v.id = "llvZona";
    v.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:#fff;color:#0028ff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;font-weight:700;font-size:16px";
    v.innerHTML = '<div style="width:42px;height:42px;border-radius:50%;border:4px solid #dbe1ff;border-top-color:#0028ff"></div><div>Actualizando tu zona…</div>';
    document.body.appendChild(v);
    v.firstChild.animate([{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: 700, iterations: Infinity });
    setTimeout(() => v.remove(), 2200);
  }
  let antes = null;
  try { antes = JSON.parse(sessionStorage.getItem("llvZonaUlt")); } catch (e) {}
  setInterval(function () {
    const u = leer();
    if (!u) return;
    if (antes && cambio(antes, u)) aviso();
    if (!antes || cambio(antes, u)) {
      antes = u;
      try { sessionStorage.setItem("llvZonaUlt", JSON.stringify(u)); } catch (e) {}
    }
  }, 300);
})();
/* LLV-PALABRA2: nombre claro de la cantidad */
llvPalabra = function (nombre) {
  const n = " " + String(nombre || "").toLowerCase() + " ";
  const lista = [
    ["combos?", "combos"], ["packs?|paquetes?", "packs"],
    ["cervezas?", "cervezas"], ["refrescos?|sodas?|coca|pepsi", "refrescos"],
    ["jugos?", "jugos"], ["licuados?", "licuados"], ["caf[eé]s?", "cafés"],
    ["bebidas?|agua|horchata|chai|smoothie|frapp?[eé]", "bebidas"],
    ["tacos?", "tacos"], ["pupusas?", "pupusas"], ["baleadas?", "baleadas"],
    ["burritos?", "burritos"], ["hamburguesas?", "hamburguesas"],
    ["pizzas?", "pizzas"], ["bagels?", "bagels"], ["donas?", "donas"],
    ["tortas?", "tortas"], ["s[aá]ndwich(es)?", "sándwiches"]
  ];
  const t = lista.find(x => new RegExp("[\\s(](" + x[0] + ")[\\s),.]").test(n));
  return t ? t[1] : "unid.";
};
/* LLV-PILDORA: estetica del envio */
;(function () {
  const st = document.createElement("style");
  st.textContent = "html body .llv-pil{display:flex!important;justify-content:center!important;background:none!important;border:0!important;padding:0!important;margin-top:8px!important}" +
    "html body .llv-pil::before,html body .llv-pil::after{content:none!important}" +
    "html body .llv-pil b{display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:999px;background:rgba(0,40,255,.08);white-space:nowrap}" +
    "html body .llv-pil b em{font-style:normal;font-size:12px;font-weight:600;color:#64748b;-webkit-text-fill-color:#64748b}" +
    "html body .llv-pil b strong{font-size:14px;font-weight:800;color:#2f55ff;-webkit-text-fill-color:#2f55ff}";
  document.head.appendChild(st);
  const moto = '<svg viewBox="0 0 28 18" width="22" height="15" style="flex:none"><g fill="#2f55ff"><path d="M0 2h6v2H0zM1 7h5v2H1zM2 12h3v2H2zM8 1h8v8H8z"/></g><g fill="none" stroke="#2f55ff" stroke-width="2.2"><circle cx="11" cy="14" r="2.5"/><circle cx="23" cy="14" r="2.5"/><path d="M13 12h7l1-10h-3M21 5l3 7"/></g></svg>';
  const re = /^Env[ií]o\s*L\.?\s*(\d+(\.\d+)?)$/;
  setInterval(function () {
    document.querySelectorAll('[class*="rest-card"] *:not(.badge-fee)').forEach(function (e) {
      if (!e.isConnected || e.closest(".llv-pil, .badge-fee")) return;
      const m = e.textContent.trim().match(re);
      if (!m) return;
      e.classList.add("llv-pil");
      e.innerHTML = "<b>" + moto + "<em>Envío</em><strong>L. " + m[1] + "</strong></b>";
    });
  }, 250);
})();
/* LLV-FINAL: envio en inicio y aviso de actualizar */
;(function () {
  addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("button,a,div,span");
    const t = b ? b.textContent.trim() : "";
    if (t.length < 30 && /^\W*actualizar/i.test(t)) {
      try { sessionStorage.setItem("llvActualiza", "1"); sessionStorage.removeItem("llvZonaUlt"); } catch (x) {}
    }
  }, true);
  setTimeout(() => { try { sessionStorage.removeItem("llvActualiza"); } catch (x) {} }, 12000);
  const moto = '<svg viewBox="0 0 28 18" width="22" height="15" style="flex:none"><g fill="#2f55ff"><path d="M0 2h6v2H0zM1 7h5v2H1zM2 12h3v2H2zM8 1h8v8H8z"/></g><g fill="none" stroke="#2f55ff" stroke-width="2.2"><circle cx="11" cy="14" r="2.5"/><circle cx="23" cy="14" r="2.5"/><path d="M13 12h7l1-10h-3M21 5l3 7"/></g></svg>';
  const st = document.createElement("style");
  st.textContent = "html body .llv-fin{display:flex!important;justify-content:center!important;background:none!important;border:0!important;padding:0!important;margin-top:8px!important}html body .llv-fin::before,html body .llv-fin::after{content:none!important}";
  document.head.appendChild(st);
  const re = /\d+\s*-\s*\d+\s*min.*Env[ií]o\s*L\.?\s*(\d+)/i;
  const vale = e => e.textContent.length < 45 && re.test(e.textContent);
  setInterval(() => {
    document.querySelectorAll("#contRestaurantes *").forEach(e => {
      if (!e.isConnected || !vale(e) || Array.from(e.children).some(vale)) return;
      const n = e.textContent.match(re)[1];
      e.classList.add("llv-fin", "llv-pil");
      e.innerHTML = '<span style="display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:999px;background:rgba(0,40,255,.08);white-space:nowrap">' + moto +
        '<span style="font-size:12px;font-weight:600;color:#64748b">Envío</span><span style="font-size:14px;font-weight:800;color:#2f55ff">L. ' + n + '</span></span>';
    });
  }, 250);
})();
/* LLV-VERTODOS: tarjetas fantasma mientras se acomoda el diseño */
;(function () {
  const orig = window.verTodosLosRestaurantes;
  if (typeof orig !== "function") return;
  window.verTodosLosRestaurantes = function () {
    const ya = document.getElementById("gridTodosLocales");
    const r = orig.apply(this, arguments);
    const g = document.getElementById("gridTodosLocales");
    if (ya || !g) return r;
    const f = document.createElement("div");
    f.className = "grid-2";
    f.innerHTML = '<div class="llv-skc" data-llv="1"><div class="llv-sk-img"></div><div class="llv-sk-line w70"></div><div class="llv-sk-line w40"></div></div>'.repeat(4);
    g.parentNode.insertBefore(f, g);
    g.style.display = "none";
    const ini = Date.now();
    const reloj = setInterval(function () {
      const paso = Date.now() - ini;
      if ((g.querySelector(".llv-pil") && paso > 600) || paso > 3000) {
        clearInterval(reloj); f.remove(); g.style.display = "";
      }
    }, 100);
    return r;
  };
})();



/* LLV-CATEGORIAS: filtro inteligente del menu */
;(function () {
  const CAT = [["Pizzas","pizzas?|calzones?"],["Hamburguesas","hamburguesas?|burgers?|whopper"],["Pollo","pollo|alitas?|chicken|tenders|nuggets"],
    ["Tacos","tacos?|quesadillas?|nachos|enchiladas?"],["Burritos","burritos?"],["Típicos","baleadas?|pupusas?|catrachas?|tamal(es)?"],
    ["Sándwiches","sandwich(es)?|tortas?|subs?|bagels?|toast|panini|hot ?dog"],["Desayunos","desayunos?|pancakes?|waffles?|huevos?|omelette"],
    ["Carnes","carne|res|cerdo|chuletas?|costillas?|asado|steak|birria"],["Mariscos","camaron(es)?|pescado|mariscos?|ceviche"],["Pastas","pastas?|espagueti|lasagna"],
    ["Ensaladas","ensaladas?"],["Sopas","sopas?|caldo"],["Acompañantes","papas|fries|aros|dips?|twists|salsas?|tajadas|extras?"],
    ["Postres","postres?|pastel(es)?|cake|cheesecake|pie|donas?|donut|galletas?|cookie|brownie|muffin|helado|sundae|croissant|pan"],
    ["Cervezas","cervezas?"],["Bebidas","bebidas?|refrescos?|jugos?|sodas?|coca|pepsi|agua|cafe|coffee|latte|espresso|expresso|americano|capp?uccino|mocha|mocaccino|mochaccino|macchiato|frappe?|frappuccino|te|tea|chai|licuados?|smoothie|horchata|limonada"]
  ].map(c => [c[0], new RegExp("\\b(" + c[1] + ")\\b")]);
  const ORDEN = ["Combos", "Packs"].concat(CAT.map(c => c[0]), "Otros");
  let elegido = "", listaAnt = null;
  function categoria(nombre) {
    const n = nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (/\bcombos?\b/.test(n)) return "Combos";
    if (/\b(packs?|paquetes?|familiar)\b/.test(n)) return "Packs";
    let mejor = "Otros", pos = 999;
    CAT.forEach(c => { const m = n.match(c[1]); if (m && m.index < pos) { pos = m.index; mejor = c[0]; } });
    return mejor;
  }
  const st = document.createElement("style");
  st.textContent = "html body #listMenuPlatos>.llv-oc,html body .llv-vieja{display:none!important}.llv-mibar{position:sticky;top:0;z-index:20;background:#fff;display:flex;gap:10px;overflow-x:auto;padding:6px 16px;scrollbar-width:none}.llv-mibar::-webkit-scrollbar{display:none}";
  st.textContent += "@media (prefers-color-scheme:dark){.llv-mibar{background:#101014!important}}";
  document.head.appendChild(st);
  const caja = (css, t) => { const e = document.createElement("div"); e.style.cssText = css; if (t !== undefined) e.textContent = t; return e; };
  function elegir(v) { llvQuieto(); elegido = v; const f = document.getElementById("llvVista"); if (f) f.remove(); pintar(); }
  function abrir(grupos, total) {
    const osc = matchMedia("(prefers-color-scheme: dark)").matches, azul = osc ? "#9db0ff" : "#0028c8";
    const fondo = caja("position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end");
    fondo.id = "llvVista";
    const hoja = caja("width:100%;max-height:75vh;overflow:auto;border-radius:28px 28px 0 0;padding:18px 18px 28px;background:" + (osc ? "#1a1a20;color:#f2f4f8" : "#fff;color:#1f2937"));
    hoja.append(caja("font-size:20px;font-weight:800;margin:0 4px 12px", "Menú"));
    [["", "Todos", total]].concat(grupos.map(g => [g[0], g[0], g[1]])).forEach(o => {
      const on = o[0] === elegido;
      const f = caja("display:flex;align-items:center;gap:14px;padding:11px 14px;border-radius:18px;margin-bottom:4px;font-weight:700;" + (on ? "background:rgba(0,40,255,.12);color:" + azul : ""));
      f.append(caja("flex:none;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(0,40,255,.08);color:" + azul, o[0] ? o[1][0] : "★"), caja("flex:1", o[1]), caja("font-size:13px;opacity:.75", o[2] + (on ? " ✓" : "")));
      f.onclick = () => elegir(o[0]);
      hoja.appendChild(f);
    });
    fondo.onclick = e => { if (e.target === fondo) fondo.remove(); };
    fondo.appendChild(hoja);
    document.body.appendChild(fondo);
  }
  function llvInfo(info, total) {
  const m = info.textContent.match(/Env[ií]o\s*L\.?\s*(\d+(\.\d+)?)/);
  if (!m) return;
  const firma = total + "|" + m[1];
  if (info.dataset.llv === firma && info.querySelector("svg")) return;
  info.dataset.llv = firma;
  const pill = "display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;font-size:13px;font-weight:700;white-space:nowrap;";
  const moto = '<svg viewBox="0 0 28 18" width="22" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 3h5M2 8h4M8 2h7v7H8z"/><circle cx="11" cy="14" r="2.5"/><circle cx="23" cy="14" r="2.5"/><path d="M13 12h7l1-10h-3M21 5l3 7"/></svg>';
  info.style.cssText = "display:flex;gap:8px;padding:8px 16px 4px;margin:0";
  info.innerHTML = '<span style="' + pill + 'background:rgba(128,128,128,.13)">' + total + ' productos</span><i style="display:none">•</i>' +
    '<span style="' + pill + 'background:rgba(61,90,254,.12);color:#4c6fff">' + moto + 'Envío L. ' + m[1] + '</span>';
}
  function pintar() {
    const lista = document.getElementById("listMenuPlatos"), cont = document.getElementById("contRestaurantes");
    if (!lista || !cont) return;
    if (lista !== listaAnt) { listaAnt = lista; elegido = ""; }
    const filas = Array.from(lista.querySelectorAll(":scope>.product-row-card"));
    if (!filas.length) return;
    const n = {};
    filas.forEach(f => { f.llvCat = f.llvCat || categoria((f.querySelector("h4") || f).textContent); n[f.llvCat] = (n[f.llvCat] || 0) + 1; });
    const grupos = ORDEN.filter(c => n[c]).map(c => [c, n[c]]);
    lista.style.display = "flex";
    lista.style.flexDirection = "column";
    Array.from(lista.children).forEach(e => { if (!e.classList.contains("product-row-card") && !e.classList.contains("llv-cab")) e.classList.add("llv-oc"); });
    filas.forEach(f => { f.style.order = ORDEN.indexOf(f.llvCat) * 2 + 1; f.classList.toggle("llv-oc", !!elegido && f.llvCat !== elegido); });
    lista.querySelectorAll(":scope>.llv-cab").forEach(h => { if (!n[h.textContent] || (elegido && h.textContent !== elegido)) h.remove(); });
    grupos.forEach(g => {
      if ((elegido && g[0] !== elegido) || Array.from(lista.querySelectorAll(":scope>.llv-cab")).some(h => h.textContent === g[0])) return;
      const h = caja("font-size:20px;font-weight:800;padding:12px 6px 8px;order:" + ORDEN.indexOf(g[0]) * 2, g[0]);
      h.className = "llv-cab";
      lista.appendChild(h);
    });
    let barra = cont.querySelector(".llv-mibar");
    if (!barra) { barra = caja(""); barra.className = "llv-mibar"; lista.before(barra); }
    const firma = JSON.stringify([grupos, elegido]);
    if (barra.dataset.f !== firma) {
      barra.dataset.f = firma;
      barra.replaceChildren(...[["Menú", "Menú ▾"]].concat(grupos.map(g => [g[0], g[0]])).map((o, i) => {
        const on = i && o[0] === elegido;
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = o[1];
        b.style.cssText = "flex:none;height:42px;padding:0 18px;border-radius:999px;font-weight:700;font-size:14px;border:1px solid " + (on ? "#0028ff;background:#0028ff;color:#fff" : "rgba(128,128,128,.35);background:" + (i ? "transparent" : "rgba(128,128,128,.14)") + ";color:inherit");
        b.onclick = e => { e.stopPropagation(); i ? elegir(o[0] === elegido ? "" : o[0]) : abrir(grupos, filas.length); };
        return b;
      }));
    }
    const info = Array.from(cont.querySelectorAll(".sub-muted")).find(e => !lista.contains(e) && /productos\s*•/.test(e.textContent));
    if (info && barra.nextElementSibling !== info) barra.after(info);
    if (info) llvInfo(info, filas.length);
  }
  setInterval(pintar, 300);
})();
/* LLV-QUIETO: nunca bajar al elegir */
function llvQuieto() {
  const lista = document.getElementById("listMenuPlatos");
  if (!lista) return;
  lista.style.minHeight = "";
  setTimeout(function () {
    const b = document.querySelector(".llv-mibar");
    const d = b ? b.getBoundingClientRect().bottom - lista.getBoundingClientRect().top : 0;
    if (d <= 0) return;
    let z = lista.parentElement;
    while (z && !(z.scrollTop > 0)) z = z.parentElement;
    (z || document.scrollingElement).scrollTop -= d;
  }, 30);
}



/* LLV-ESTILO-AGREGAR */
(function () {
  var s = document.createElement("style");
  s.textContent = ".lv-pie{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:8px}" +
    ".lv-pie .product-price{margin:0!important}" +
    "html body .lv-agregar{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 14px;border:0;border-radius:12px;background:#0028ff!important;color:#fff!important;font-size:13px;font-weight:700;box-shadow:0 4px 12px rgba(0,40,255,.25)}" +
    ".lv-agregar svg{width:16px;height:16px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}";
  document.head.appendChild(s);
})();

/* LLV-MINIMO-LISTA: minimos en las listas de productos */
;(function () {
  function datos(card) {
    var f = card.onclick;
    if (!f || String(f).indexOf("mostrarPlatoPro(") < 0) return null;
    var real = mostrarPlatoPro, a = null;
    mostrarPlatoPro = function () { a = arguments; };
    try { f.call(card); } finally { mostrarPlatoPro = real; }
    return a ? { rId: a[0], nom: a[2], unit: Number(a[4]), lat: a[7], lon: a[8] } : null;
  }
  function minimo(d) {
    var km = kmHaciaSync(d.lat, d.lon);
    var kmMin = typeof cfgKmMinimo === "undefined" ? 5 : cfgKmMinimo;
    if (!(d.unit > 0) || d.unit >= 80 || !(Math.ceil(km) >= kmMin)) return 1;
    var otros = leerCarrito().filter(function (i) { return i.rId === d.rId; })
      .reduce(function (s, i) { return s + i.precio - (parseFloat(i.raw.split("||")[9]) || 0); }, 0);
    var n = 1;
    while (n < 5 && calcularTarifa(km, Math.round(otros + d.unit * n), 0).aumento > 0.8 * (otros + d.unit * n)) n++;
    return n;
  }
  function palabra(nom) {
    if (/caf[eé]|americano|capp?uc+ino|es?presso|latte|mocc?a/i.test(nom)) return "cafés";
    return llvPalabra(nom);
  }
  function revisar() {
    document.querySelectorAll(".product-row-card").forEach(function (card) {
      try {
        var el = card.querySelector(".product-price");
        if (!el) return;
        var d = card.llvD || (card.llvD = datos(card));
        if (!d) return;
        var n = minimo(d);
        var t = (n > 1 ? n + " " + palabra(d.nom) + " · " : "") + "L. " + precioVisible(d.unit * n, d.lat, d.lon).toFixed(2);
        if (el.textContent !== t) el.textContent = t;
      } catch (e) { console.warn("minimo lista", e); }
    });
  }
  setInterval(revisar, 800);
})();

/* LLV-MINIMO-BANNER */
window.llvBanPrecio = function (it, e) {
  var normal = "L. " + Math.round(it.precioVis * e);
  try {
    var p = it.prod || todosLosProductosCache.find(function (x) { return x.rId === it.rId && x.pNom === it.titulo; });
    if (!p) return normal;
    var unit = Number(p.pPrec), km = kmHaciaSync(p.rLat, p.rLon);
    var kmMin = typeof cfgKmMinimo === "undefined" ? 5 : cfgKmMinimo;
    if (!(unit > 0) || unit >= 80 || !(Math.ceil(km) >= kmMin)) return normal;
    var otros = leerCarrito().filter(function (i) { return i.rId === p.rId; })
      .reduce(function (s, i) { return s + i.precio - (parseFloat(i.raw.split("||")[9]) || 0); }, 0);
    var n = 1;
    while (n < 5 && calcularTarifa(km, Math.round(otros + unit * n), 0).aumento > 0.8 * (otros + unit * n)) n++;
    if (n < 2) return normal;
    var pal = /caf[eé]|americano|capp?uc+ino|es?presso|latte|mocc?a/i.test(p.pNom) ? "cafés" : llvPalabra(p.pNom);
    return n + " " + pal + " · L. " + Math.round(precioVisible(unit * n, p.rLat, p.rLon) * e);
  } catch (x) { console.warn("minimo banner", x); return normal; }
};


/* SIN-PARPADEO */
;(function(){
  var enInicio=false;
  window.addEventListener('click',function(e){
    var es=false;
    for(var n=e.target;n&&n!==document.body;n=n.parentElement){
      if((n.textContent||'').trim()==='Inicio'){es=e.clientY>window.innerHeight-140;break;}
    }
    if(es&&enInicio){e.preventDefault();e.stopImmediatePropagation();return;}
    enInicio=es;
  },true);
  window.addEventListener('popstate',function(){enInicio=false;});
})();


/* CARRITO-SIN-BOTONES */
;(function(){
  function ocultar(x){x.style.setProperty('display','none','important');}
  function limpiar(){
    document.querySelectorAll('button,a,div').forEach(function(x){
      var t=(x.textContent||'').trim();
      if(/^(🗑️?\s*)?Vaciar carrito$/.test(t)){ocultar(x);return;}
      if(x.tagName!=='BUTTON'||!/^(↻\s*)?Reemplazar$/.test(t))return;
      ocultar(x);
      for(var c=x.parentElement;c&&c!==document.body;c=c.parentElement){
        var botes=[].filter.call(c.querySelectorAll('button'),function(b){return /^(🗑️?)?$/.test(b.textContent.trim())&&b.querySelector('svg,img,i')||b.textContent.trim().indexOf('🗑')===0;});
        if(botes.length){botes.forEach(ocultar);break;}
        if(/Descripción/.test(c.textContent)&&/L\.\s*\d/.test(c.textContent))break;
      }
    });
  }
  new MutationObserver(limpiar).observe(document.body,{childList:true,subtree:true,characterData:true});
  limpiar();
})();

/* CONTADOR-OPS */
function llvAjustaOps(ops, q) {
  var a = String(ops).split(" + "), re = /^(\d+)× /, total = 0, primero = -1;
  a.forEach(function (s, i) { var m = re.exec(s); if (m) { total += +m[1]; if (primero < 0) primero = i; } });
  if (primero < 0) return ops;
  var d = q - total;
  function poner(i, v) { a[i] = v > 0 ? a[i].replace(re, v + "× ") : ""; }
  if (d > 0) poner(primero, +re.exec(a[primero])[1] + d);
  for (var i = a.length - 1; i >= 0 && d < 0; i--) {
    var m = re.exec(a[i]);
    if (!m) continue;
    var quita = Math.min(+m[1], -d);
    d += quita; poner(i, +m[1] - quita);
  }
  return a.filter(Boolean).join(" + ");
}

/* REPETIR-AL-CARRITO */
function llvRepetirAlCarrito(p, lineas, prods, total) {
  var items = lineas.map(function (l) {
    var m = l.match(/^(\d+)x (.+)$/), nom = m[2].trim().toLowerCase();
    var k = Object.keys(prods).filter(function (n) { return nom === n || nom.indexOf(n + " (") === 0; }).sort(function (a, b) { return b.length - a.length; })[0];
    var x = prods[k];
    return { l: l, v: Number(x.precio) * Number(m[1]), img: formatearImagen(x.imagenUrl), desc: String(x.descripcion || "") };
  });
  var suma = items.reduce(function (s, i) { return s + i.v; }, 0);
  items.forEach(function (it, i) {
    descCarritoTemp = it.desc;
    extraCarritoTemp = i ? it.v : 0;
    agregarAlCarrito(p.rId, p.restaurante_nombre, it.l, i ? it.v : it.v + (total - suma), "", it.img, p.restaurante_lat, p.restaurante_lon);
  });
  descCarritoTemp = ""; extraCarritoTemp = 0;
  var lbl = document.getElementById("lblNavCarrito");
  if (lbl) lbl.closest(".nav-item").click();
}



/* FILA-ACOMP */
function llvLista(com, caja, item) {
  if (!com.length) return;
  var em = [[/cerveza|michelada/i,"🍺"],[/\bagua\b/i,"💧"],[/caf[eé]/i,"☕"],[/bebida|refresco|jugo|gaseosa|soda|horchata|jamaica|limonada|coca|pepsi/i,"🥤"],[/aguacate/i,"🥑"],[/queso/i,"🧀"],[/chorizo|carne|\bres\b|cerdo|tocino/i,"🥩"],[/pollo/i,"🍗"],[/huevo/i,"🍳"],[/tortilla/i,"🫓"],[/papa/i,"🍟"],[/aderezo|salsa|cebolla|chile|encurtido|frijol|crema/i,"🥣"]];
  caja("lb", "Para acompañar tu pedido<span>Desliza →</span>");
  var fila = caja("llv-fila");
  com.forEach(function (p) {
    item(p, "llv-t", fila);
    var s = fila.lastChild.querySelector("span.ph");
    if (!s) return;
    var e = em.filter(function (x) { return x[0].test(p.n); })[0];
    s.className = "llv-em";
    s.textContent = e ? e[1] : "🍽️";
  });
}

/* LEER-DESC */
;(function(){
  var t,x=0,y=0;
  function soltar(){clearTimeout(t);var v=document.getElementById('llvLeer');if(v)v.remove();}
  document.addEventListener('pointerdown',function(e){
    var s=e.target.closest&&e.target.closest('#llvSug2 small');
    if(!s)return;
    soltar();x=e.clientX;y=e.clientY;
    t=setTimeout(function(){
      var v=document.createElement('div'),c=document.createElement('div'),n=document.createElement('b'),n0=s.parentNode.querySelector('.n');
      v.id='llvLeer';n.textContent=n0?n0.textContent:'';
      c.appendChild(n);c.appendChild(document.createTextNode(s.textContent));
      v.appendChild(c);document.body.appendChild(v);
    },350);
  },true);
  document.addEventListener('pointermove',function(e){if(!document.getElementById('llvLeer')&&Math.abs(e.clientX-x)+Math.abs(e.clientY-y)>12)clearTimeout(t);},true);
  ['pointerup','pointercancel','touchend','touchcancel'].forEach(function(n){document.addEventListener(n,soltar,true);});
  document.addEventListener('contextmenu',function(e){if(e.target.closest&&e.target.closest('#llvSug2 small'))e.preventDefault();},true);
})();




/* NO-COPIAR */
;['contextmenu','dragstart','copy','cut','paste','drop'].forEach(function(n){
  document.addEventListener(n,function(e){e.preventDefault();},true);
});


/*ESCALERA*/
(function () {
  var precio = document.getElementById("modalDishPrice"), opciones = document.getElementById("modalDishOptions");
  if (!precio || !opciones) return;
  var estilo = document.createElement("style");
  estilo.textContent = "#llvEsc{--t:#14182b;--s:#6b7280;--f:#f1f4ff;--b:#d5dcfb;--a:#0028ff;margin:4px 16px 16px;padding:16px;background:var(--f);border-radius:22px 22px 22px 6px;text-align:left}" +
    "@media (prefers-color-scheme:dark){#llvEsc{--t:#fff;--s:#8b8d98;--f:#262a3d;--b:#3a4060;--a:#8ea2ff}}" +
    "#llvEsc[hidden]{display:none}#llvEsc .t{font-size:15.5px;font-weight:700;line-height:1.35;color:var(--t)}#llvEsc .t em{font-style:normal;color:var(--a)}" +
    "#llvEsc .s{font-size:12px;color:var(--s);margin:3px 0 12px}#llvEsc .e{display:flex;gap:8px;align-items:flex-end}" +
    "#llvEsc button{flex:1;padding:0;border:0;background:none;font-family:inherit}" +
    "#llvEsc button b{display:flex;align-items:center;justify-content:center;box-sizing:border-box;border:1.5px solid var(--b);border-radius:14px 14px 6px 14px;color:var(--t);font-size:16px}" +
    "#llvEsc button.on b{background:#0028ff;border-color:#0028ff;color:#fff;box-shadow:0 8px 18px rgba(0,40,255,.35)}" +
    "#llvEsc button span{display:block;margin-top:6px;font-size:12px;color:var(--s)}#llvEsc button.on span{font-weight:700}";
  document.head.appendChild(estilo);
  var caja = document.createElement("div");
  caja.id = "llvEsc";
  caja.hidden = true;
  opciones.parentNode.insertBefore(caja, opciones);

  function unidad(n) {
    var sub = Math.round(currentDishBasePrice * n);
    return (sub + calcularTarifa(kmHaciaSync(currentDishData.rLat, currentDishData.rLon), sub).aumento) / n;
  }
  function ir(n) {
    for (var i = 0; i < 20 && currentDishQty !== n; i++) {
      var antes = currentDishQty;
      document.getElementById(currentDishQty < n ? "btnDishPlus" : "btnDishMinus").click();
      if (currentDishQty === antes) break;
    }
    pintar();
  }
  function pintar() {
    try {
      var m = window.llvMin || 1, q = currentDishQty;
      var p = [unidad(m), unidad(m + 1), unidad(m + 2)];
      var coincide = q > m + 2 || precio.textContent.indexOf(unidad(q).toFixed(2)) >= 0;
      var baja = p[1] < p[0] && p[2] < p[1] && p[0] - p[2] >= 5;
      if (currentDishExtra || !coincide || (m === 1 && !baja)) { caja.hidden = true; return; }
      var nombre = document.getElementById("modalDishTitle").textContent.trim().toLowerCase();
      var plural = /^\S+[ao]s$/.test(nombre);
      var cada = /as$/.test(nombre) && plural ? "cada una" : plural ? "cada uno" : "cada unidad";
      var L = function (v) { return "L. " + v.toFixed(2).replace(".00", ""); };
      var titulo = m > 1 ? "Por la distancia, el pedido es desde <em>" + m + " " + (plural ? nombre : "unidades") + "</em>"
        : "Lleva 3 y " + cada + " te sale en <em>" + L(p[2]) + "</em>";
      var nota = m === 1 ? "El mismo viaje, más comida 🛵" : baja ? "Entre más lleves, menos pagas por " + cada.replace("cada ", "") + " 🛵" : "Así el viaje hasta tu casa sí conviene 🛵";
      var html = '<div class="t">' + titulo + '</div><div class="s">' + nota + "</div>";
      if (baja) {
        html += '<div class="e">';
        p.forEach(function (v, i) {
          var n = m + i;
          html += '<button type="button" data-n="' + n + '"' + (q === n || (i === 2 && q > n) ? ' class="on"' : "") +
            '><b style="height:' + (74 - i * 10) + 'px">' + L(v) + "</b><span>" + n + " " + (plural ? (n > 1 ? nombre : nombre.slice(0, -1)) : "und") + "</span></button>";
        });
        html += "</div>";
      }
      caja.innerHTML = html;
      caja.hidden = false;
    } catch (e) { caja.hidden = true; }
  }
  caja.addEventListener("click", function (ev) {
    var b = ev.target.closest("button");
    if (b) ir(Number(b.dataset.n));
  });
  new MutationObserver(function () { setTimeout(pintar, 60); }).observe(precio, { childList: true, characterData: true, subtree: true });
})();

/* LLV-SEL */
(function () {
  var c = document.getElementById("modalDishOptions");
  if (!c) return;
  function marcar() {
    c.querySelectorAll(".option-row").forEach(function (r) {
      var b = r.querySelector("[data-lvp] b");
      var on = r.closest(".lv-multi") ? !!b && Number(b.textContent) > 0 : r.classList.contains("sel");
      r.classList.toggle("llv-on", on);
    });
  }
  new MutationObserver(marcar).observe(c, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class"] });
  marcar();
})();

;/* LLV-APPGRID */
(function () {
  var TIENDA = '<svg viewBox="0 0 24 24"><path d="M5 3h14l2 5q0 3-3 3t-3-3q0 3-3 3t-3-3q0 3-3 3T3 8ZM5 11v10h14V11M10 21v-5h4v5"/></svg>';
  function fijar(e, p, v) { if (e.style.getPropertyValue(p) !== v) e.style.setProperty(p, v, "important"); }
  function texto(e, t) { if (e.textContent !== t) e.textContent = t; }
  function pintar() {
    var home = Array.from(document.querySelectorAll("button,div")).some(function (b) { return b.childElementCount === 0 && b.textContent.trim() === "Ver todos los restaurantes" && b.offsetParent; });
    // if (!home) return;
    document.querySelectorAll(".rest-card-cover").forEach(function (c) {
      var card = c.parentElement, body = card.querySelector(".rest-card-body"), h = card.querySelector("h4"), grid = card.parentElement;
      if (!body || !h) return;
      grid.classList.add("lv-app");
      card.classList.add("lv-card");
      fijar(card, "background", "transparent"); fijar(card, "border", "0px"); fijar(card, "box-shadow", "none"); fijar(card, "padding", "0px");
      fijar(body, "display", "none");
      var off = !!c.querySelector(".badge-status.cerrado");
      card.classList.toggle("lv-off", off);
      if (!c.querySelector("img.img-fill") && !c.querySelector(".lv-ph")) {
        var d = document.createElement("div");
        d.className = "lv-ph";
        d.innerHTML = TIENDA;
        c.appendChild(d);
      }
      var info = card.querySelector(".lv-info");
      if (!info) {
        info = document.createElement("div");
        info.className = "lv-info";
        info.innerHTML = '<div class="lv-nom"></div><div class="lv-sub"></div>';
        card.appendChild(info);
      }
      var nom = h.textContent.trim().toLowerCase().replace(/(^|\s)(\S)/g, function (x, a, b) { return a + b.toUpperCase(); });
      var m = body.textContent.match(/L\.\s*\d+/);
      texto(info.firstChild, nom);
      texto(info.lastChild, off ? "No disponible" : "20-35 min" + (m ? "  ·  Envío " + m[0] : ""));
    });
    document.querySelectorAll(".lv-app>:not(.lv-card)").forEach(function (s) {
      if (s.textContent.indexOf("Cerrados por ahora") < 0 && s.textContent.trim()) return;
      var hay = !!s.parentElement.querySelector(".lv-off");
      fijar(s, "display", "none");
    });
  }
  var pend = false;
  new MutationObserver(function () {
    if (pend) return;
    pend = true;
    requestAnimationFrame(function () { pend = false; pintar(); });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  pintar();
})();
;/* LLV-CENTRO */
(function () {
  function ver() {
    var hay = Array.from(document.querySelectorAll(".lv-off")).some(function (x) { return x.offsetParent; });
    document.querySelectorAll("div,h3,h4,p,span").forEach(function (s) {
      if (s.childElementCount || s.textContent.trim() !== "Cerrados por ahora") return;
      var v = "none";
      if (s.style.display !== v) s.style.setProperty("display", v, v ? "important" : "");
    });
  }
  var pend = false;
  new MutationObserver(function () {
    if (pend) return;
    pend = true;
    setTimeout(function () { pend = false; ver(); }, 150);
  }).observe(document.body, { childList: true, subtree: true });
  ver();
})();
;/* LLV-PEDIDO */
(function () {
  function ver() {
    document.querySelectorAll(".llv-mp-card").forEach(function (k) {
      k.querySelectorAll("button,span,div,i").forEach(function (e) {
        var t = e.textContent.trim();
        if ((t === "+" || t === "＋") && !e.classList.contains("lv-mas")) e.classList.add("lv-mas");
      });
      var caja = k.querySelector(".llv-mp-img");
      if (!caja || caja.querySelector(".lv-campana")) return;
      var img = caja.querySelector("img");
      if (img && img.getAttribute("src").indexOf("data:image/svg") !== 0) return;
      k.classList.add("lv-sinfoto");
      caja.insertAdjacentHTML("beforeend", '<svg class="lv-campana" viewBox="0 0 24 24"><path d="M3 18h18M5 18a7 7 0 0 1 14 0M12 11V9M11 8.5h2"/></svg>');
    });
  }
  var pend = false;
  new MutationObserver(function () {
    if (pend) return;
    pend = true;
    requestAnimationFrame(function () { pend = false; ver(); });
  }).observe(document.body, { childList: true, subtree: true });
  ver();
})();
;/* LLV-ICOWEB-V1 */
(function () {
  var P = [
    ["📍","M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5"],
    ["⚙","M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"],
    ["🛒 🛍","M3 4h2l2 11h11l2-8H6M9 20h.01M17 20h.01"],
    ["🛵 🚀","M9 17h6l3-7h-4M15 6h3l3 11M2 8h6M3 17a3 3 0 1 0 6 0 3 3 0 0 0-6 0M16 17a3 3 0 1 0 6 0 3 3 0 0 0-6 0"],
    ["🔔","M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"],
    ["🔍","M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l5 5"],
    ["🍽","M5 3v6a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-3 2-3 7-3 10h3"],
    ["🍔","M4 10a8 6 0 0 1 16 0zM3 14h18M4 18h16"],
    ["🍕","M3 6q9-5 18 0L12 22zM9 9h.01M15 9h.01M12 14h.01"],
    ["🍗 🥩","M10 13a5.5 5.5 0 1 1 1 1l-4 4a2 2 0 1 1-2 1 2 2 0 1 1 1-2z"],
    ["🌮 🌯 🫓","M3 19a9 9 0 0 1 18 0zM6 11c0-3 3-4 5-2 1-3 6-3 7 2"],
    ["☕","M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 11h1a2.5 2.5 0 0 1 0 5h-1M9 3v3M13 3v3"],
    ["🥤 💧 🍺 🍻","M6 7h12l-2 14H8zM5 7h14M12 7l2-5h3"],
    ["🍰 🧁 🍦","M5 12h14l-2 9H7zM6 12a6 6 0 0 1 12 0M12 6V3"],
    ["🥐 🧀 🥑 🍲 🥣 🐟","M3 12h18a9 8 0 0 1-18 0zM8 8V5M12 8V4M16 8V5"],
    ["🍳","M6 13a4 4 0 0 1 1-8 5 5 0 0 1 10 0 4 4 0 0 1 1 8v7H6zM6 17h12"],
    ["☀ 🌤","M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M19 5l-1 1M6 18l-1 1"],
    ["🌙","M20 15A8 8 0 0 1 9 4a8.5 8.5 0 1 0 11 11z"],
    ["⭐ 🌟 ✨ 🎉 🏆 👏 😋","M12 3l3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z"],
    ["🔥","M12 22a7 7 0 0 0 7-7c0-6-7-12-7-12 1 5-7 7-7 12a7 7 0 0 0 7 7z"],
    ["⚡","M13 2L4 14h7l-1 8 9-12h-7z"],
    ["💸 💵 💳","M3 6h18v12H3zM3 10h18M7 15h4"],
    ["⚠ 🛑 🚩 🐞","M12 3l10 18H2zM12 10v5M12 18h.01"],
    ["✅ 🟢","M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M7 12l4 4 6-7"],
    ["❌ ✖","M6 6l12 12M18 6L6 18"],
    ["➕","M12 5v14M5 12h14"],
    ["🏠","M3 11l9-8 9 8M5 10v11h14V10"],
    ["💼","M3 8h18v12H3zM9 8V4h6v4"],
    ["👤 👋","M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 7 0 0 1 16 0"],
    ["🗑","M4 7h16M6 7l1 14h10l1-14M9 7V4h6v3"],
    ["✏ 📝","M4 20l4-1L19 8l-3-3L5 16z"],
    ["⏳ ⏱ 🕘 🕒 🕓","M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M12 6v6l4 2"],
    ["📋 🧾","M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"],
    ["📷","M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8"],
    ["🔁","M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"]
  ];
  var M = {};
  function url(d) { return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='" + d + "'/></svg>") + '")'; }
  P.forEach(function (p) { p[0].split(" ").forEach(function (e) { M[e] = url(p[1]); }); });
  var RE = /\p{Extended_Pictographic}\uFE0F?(\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
  var NO = 'script,style,textarea,option,svg,lv-i,[class*="chat" i],[id*="chat" i],[class^="ay-"],[class*=" ay-"],[id*="ayuda" i]';
  function uno(n) {
    var el = n.parentElement, t = n.nodeValue;
    if (!el || el.closest(NO)) return;
    var f = document.createDocumentFragment(), i = 0, hubo = false;
    t.replace(RE, function (e, z, pos) {
      var m = M[e.indexOf("🍳") > 0 ? "🍳" : e.replace(/\uFE0F/g, "")];
      if (!m) return e;
      var ic = document.createElement("lv-i"), tx = document.createElement("lv-t");
      ic.style.setProperty("--m", m); tx.textContent = e; ic.appendChild(tx);
      f.append(t.slice(i, pos), ic); i = pos + e.length; hubo = true;
      return e;
    });
    if (hubo) { f.append(t.slice(i)); n.replaceWith(f); }
  }
  function ver(x) {
    if (x.nodeType === 3) return uno(x);
    if (x.nodeType !== 1) return;
    var w = document.createTreeWalker(x, NodeFilter.SHOW_TEXT), l = [];
    while (w.nextNode()) l.push(w.currentNode);
    l.forEach(uno);
  }
  var S = ":not(#a)".repeat(40), h = new Date().getHours();
  var st = document.createElement("style");
  st.textContent = "lv-t{font-size:0}lv-i{display:inline-block;margin:0 .1em;vertical-align:-.15em}" +
    "lv-i::before{content:'';display:inline-block;width:1.1em;height:1.1em;background:currentColor;-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}" +
    "#tvSaludo" + S + "{background:none!important;-webkit-text-fill-color:#9db0ff!important;color:#9db0ff!important;display:flex!important;align-items:center;gap:10px}" +
    "#tvSaludo" + S + "::before{content:'';flex:none;width:22px;height:22px;background:#8ea2ff;-webkit-mask:" + M[h >= 5 && h < 18 ? "☀" : "🌙"] + " center/contain no-repeat}" +
    "#tvUbicacion lv-i{color:#8ea2ff}" +
    ".header-actions .circle-btn" + S + "{width:44px!important;height:44px!important;border-radius:14px!important;color:#8ea2ff!important;border:1px solid rgba(255,255,255,.18)!important;background:transparent!important;font-size:20px!important}";
  document.head.appendChild(st);
  ver(document.body);
  new MutationObserver(function (l) {
    l.forEach(function (m) {
      if (m.type === "characterData") uno(m.target);
      else m.addedNodes.forEach(ver);
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
;/* LLV-BOTAYUDA */
(function () {
  var S = ":not(#a)".repeat(40), n = 0;
  var st = document.createElement("style");
  st.textContent = "#headerBar .header-actions #lv-ayuda" + S + "{position:static!important;transform:none!important;animation:none!important;margin:0!important;padding:0!important;flex:none!important;width:44px!important;height:44px!important;min-width:0!important;border-radius:14px!important;background:transparent!important;border:1px solid rgba(255,255,255,.18)!important;box-shadow:none!important;color:#8ea2ff!important;display:flex!important;align-items:center;justify-content:center}" +
    "#lv-ayuda svg" + S + "{width:22px!important;height:22px!important;fill:none!important;stroke:#8ea2ff!important;stroke-width:2!important}";
  document.head.appendChild(st);
  var t = setInterval(function () {
    var caja = document.querySelector("#headerBar .header-actions");
    var b = Array.from(document.querySelectorAll("body button, body > div, #appRoot > div")).find(function (e) {
      var r = e.getBoundingClientRect();
      return r.width >= 36 && r.width <= 80 && r.left < 40 && r.top > innerHeight / 2 && getComputedStyle(e).position === "fixed" && e.querySelector("svg");
    });
    if (caja && b) {
      b.id = b.id || "lv-ayuda";
      if (b.id !== "lv-ayuda") st.textContent = st.textContent.split("#lv-ayuda").join("#" + b.id);
      b.querySelector("svg").outerHTML = '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5a1 1 0 0 1-1-1zM20 14h-3v5h2a1 1 0 0 0 1-1zM18 19c0 2-2 2-5 2"/></svg>';
      caja.appendChild(b);
      clearInterval(t);
    } else if (++n > 120) clearInterval(t);
  }, 500);
})();
;/* LLV-MENUWEB-V1 */
(function () {
  var d = {}, prev = abrirMenuRestaurante;
  abrirMenuRestaurante = function (id, nom, lat, lon, logo) {
    d = { nom: nom, lat: lat, lon: lon, logo: logo };
    return prev.apply(this, arguments);
  };
  var S = ":not(#a)".repeat(40), C = "#listMenuPlatos .product-row-card" + S;
  function r(s, v) { return s + "{" + v.split(";").map(function (x) { return x + "!important"; }).join(";") + "}"; }
  var st = document.createElement("style");
  st.textContent =
    r(".llv-ocu" + S, "display:none") +
    r(".llv-port" + S, "position:relative;height:148px;margin:6px 16px 0;border-radius:24px;overflow:hidden;background:linear-gradient(120deg,#9b6bff,#5f3dc4);display:flex;align-items:center;justify-content:center;color:#fff;font-size:34px;font-weight:800") +
    r(".llv-port img" + S, "position:absolute;inset:0;width:100%;height:100%;object-fit:cover") +
    r(".llv-port button" + S, "position:absolute;left:14px;top:14px;width:44px;height:44px;border-radius:50%;border:0;background:#1c1c1e;color:#fff;font-size:24px;z-index:2") +
    r(".llv-mnom" + S, "margin:18px 20px 6px;font-size:18px;font-weight:800") +
    r(".llv-minf" + S, "margin:0 20px 8px;font-size:12px;font-weight:700;color:#94a3b8") +
    r(C, "position:relative;display:flex;gap:10px;min-height:140px;margin:0 0 12px;padding:11px;border-radius:22px;border:1px solid #3a3a3e;background:transparent;box-shadow:none") +
    r(C + " .product-info-left", "position:static;flex:1;min-width:0;display:flex;flex-direction:column;justify-content:space-between;padding:0") +
    r(C + " .lv-pie", "position:static;margin:0") +
    r(C + " .product-price", "color:#8ea2ff;font-size:15px;font-weight:800") +
    r(C + " .product-thumb-box", "width:122px;height:76px;min-height:0;flex:none;align-self:flex-start;margin:0;border-radius:16px;overflow:hidden;background:#1c1c1e;box-shadow:none") +
    r(C + " .lv-agregar", "position:absolute;right:11px;bottom:11px;width:122px;height:36px;margin:0;border:0;border-radius:18px;background:#0f1a4a;color:#8ea2ff;font-weight:800;box-shadow:none;display:flex;align-items:center;justify-content:center;gap:6px");
  document.head.appendChild(st);
  function ver() {
    var l = document.getElementById("listMenuPlatos");
    if (!l || !d.nom) return;
    var cab = l.parentElement.querySelector(".section-header");
    var p = l.parentElement.querySelector(".llv-port");
    if (!p) {
      if (cab) cab.classList.add("llv-ocu");
      var img = d.logo ? formatearImagen(d.logo) : "";
      if (img.indexOf("data:image/svg") === 0) img = "";
      p = document.createElement("div");
      p.className = "llv-port";
      p.innerHTML = '<button type="button">←</button>' + (img ? '<img src="' + img + '" alt="">' : esc(d.nom.trim().charAt(0).toUpperCase()));
      p.firstChild.onclick = function () { cargarInicioPrincipal(); };
      var n = document.createElement("div"); n.className = "llv-mnom"; n.textContent = d.nom;
      var i = document.createElement("div"); i.className = "llv-minf";
      l.before(p, n, i);
    }
    var inf = l.parentElement.querySelector(".llv-minf");
    var t = l.querySelectorAll(".product-row-card").length + " productos • Envío L. " + envioPara(d.lat, d.lon);
    if (inf && inf.textContent !== t) inf.textContent = t;
  }
  var pend = false;
  new MutationObserver(function () {
    if (pend) return;
    pend = true;
    requestAnimationFrame(function () { pend = false; ver(); });
  }).observe(document.body, { childList: true, subtree: true });
})();
