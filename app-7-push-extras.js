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
    $("modalDishPrice").innerHTML = htmlPrecio(m.solo / q, m.mostrado / q) + (q > 1 ? " c/u" : "");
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
    body.appendChild(el("span", "cb-tag", it.tag || ""));
    const tt = el("div", "cb-title", it.titulo || ""); body.appendChild(tt);
    const ts = el("div", "cb-sub");
    if (it.subFmt && it.n > 0) {
      ts.textContent = it.subFmt.replace("{n}", "0");
      animar(900, 420, e => { ts.textContent = it.subFmt.replace("{n}", String(Math.round(it.n * e))); }, gen, ts);
    } else ts.textContent = it.subtitulo || "";
    body.appendChild(ts);
    if (it.cta) {
      const row = el("div", "cb-row"); row.appendChild(el("span", "cb-cta", it.cta));
      if (it.chip) row.appendChild(el("span", "cb-chip", it.chip));
      body.appendChild(row);
    }
    s.appendChild(body);
    if (hero && it.rLogo) { const ih = insignia(it.rLogo, "", 40); ih.classList.add("cb-ins-h"); s.appendChild(ih); }
    escribir(tt, it.titulo || "", 220, gen);
    if (typeof it.precioVis === "number" && it.precioVis > 0) {
      const pr = el("div", "cb-price", "L. 0"); s.appendChild(pr);
      animar(850, 380, e => { pr.textContent = "L. " + Math.round(it.precioVis * e); }, gen, pr);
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
    pend = requestAnimationFrame(() => { pend = 0; try { sincronizar(); } catch (e) {} });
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
  setInterval(tick, 250);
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
    p[2] = q + "x " + x.n;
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
          '<div class="llc-line"><button class="llc-pill r">↻ Reemplazar</button><button class="llc-pill d">Descripción</button></div></div><button class="llc-del"><svg viewBox=\"0 0 24 24\" width=\"22\" height=\"22\" fill=\"none\" stroke=\"#DC2626\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"vertical-align:middle\"><path d=\"M4 6.5h16M9 6.5V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v1.5M6 6.5V18a2.5 2.5 0 0 0 2.5 2.5h7A2.5 2.5 0 0 0 18 18V6.5M10 10.5v6M14 10.5v6\"/></svg></button>');
        if (it.img) c.querySelector("img").src = it.img;
        c.querySelector(".m").onclick = function () { cambiar(it.idx, -1); };
        c.querySelector(".p").onclick = function () { cambiar(it.idx, 1); };
        c.querySelector(".llc-del").onclick = function () { quitar(it.idx); };
        c.querySelector(".d").onclick = function () { alert(it.desc || it.ops || "Sin descripción"); };
        c.querySelector(".r").onclick = function () {
          reemplazo = { rId: it.rId, raw: it.raw };
          mostrarTabInicioSinRecargar();
          abrirMenuRestaurante(g.rId, g.rNom, g.lat, g.lon, "");
        };
        cont.appendChild(c);
      });
      cont.appendChild(el("div", "", resumen + '<div class="llc-row"><span>Envío</span><b>L. ' + t.envio.toFixed(2) + "</b></div>"));
      var falta = t.minimo > 0 && Math.round(g.sub) < t.minimo;
      if (falta) cont.appendChild(el("div", "llc-row", "⚠️ Pedido mínimo: L. " + t.minimo));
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

    if (principales.length && sug.length) caja("ban", "🎉 ¡Por pedir " + esc(nombres[0]) + (nombres.length > 1 ? " y " + (nombres.length - 1) + " más" : "") + ", estas sugerencias tienen descuento especial! Aprovéchalas");
    if (sug.length) {
      caja("lb", "Agregar más<span>Desliza →</span>");
      var mitad = sug.length > 3 ? Math.ceil(sug.length / 2) : sug.length;
      [sug.slice(0, mitad), sug.slice(mitad)].forEach(function (f) {
        if (!f.length) return;
        var c = caja("c");
        f.forEach(function (p) { item(p, "k", c); });
      });
    }
    if (com.length) {
      caja("lb", "Para acompañar tu pedido");
      var l = caja("l");
      com.forEach(function (p) { item(p, "f", l); });
    }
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
/* LLV-SUAVE-INI */
(function () {
  function suave() {
    if (document.body.animate) document.body.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
  }
  document.addEventListener("click", function (e) {
    var n = e.target;
    for (var i = 0; n && n !== document.body && i < 4; i++, n = n.parentElement) {
      if (/^(Inicio|←|❮|‹)$/.test((n.textContent || "").trim()) || /back|volver|atras|inicio/i.test(n.id || "")) { suave(); return; }
    }
  }, true);
  window.addEventListener("popstate", suave);
})();
/* LLV-SUAVE-FIN */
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
