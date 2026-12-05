// ===== BUSCADOR NUEVO: inicio (locales + platos) y dentro de local (solo sus platos) =====
const _vNorm = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const _vCoincide = (texto, palabras) => { const t = _vNorm(texto); return palabras.every(w => t.includes(w)); };
const _vPalabras = q => _vNorm(q).split(/\s+/).filter(Boolean);
let _vLocales = null, _vLocalesT = 0, _vMenuId = null, _vBusqSeq = 0;
const _vMenuItems = {};
const _vSugerencias = ["Buscar locales y platos…", "🍔 Hamburguesas, 🍕 pizza…", "¿Qué se te antoja hoy?", "🌮 Tacos, 🍗 pollo, 🥤 bebidas…"];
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
    ? '<p class="sub-muted">De: ' + _vResaltar(p.rNom, palabras) + " • 🛵 Envío L. " + envioPara(p.rLat, p.rLon) + "</p>"
    : "<p>" + _vResaltar(p.pDesc, palabras) + "</p>";
  row.innerHTML = '<div class="product-info-left"><div><h4>' + _vResaltar(p.pNom, palabras) + "</h4>" + sub + '</div><div class="product-price">L. ' + precio.toFixed(2) + '</div></div><div class="product-thumb-box">' + (p.pImg ? '<img src="' + p.pImg + '" class="img-fill" />' : "🍽️") + '<button type="button" class="btn-plus-abs">+</button></div>';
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
    cont.insertAdjacentHTML("beforeend", '<div class="v-sec">🏪 Locales</div><div class="grid-2" id="vResLocales"></div>');
    const grid = document.getElementById("vResLocales");
    locs.forEach(l => {
      const logoSrc = formatearImagen(l.logo);
      const card = document.createElement("div");
      card.className = "rest-card-grid";
      card.innerHTML = '<div class="rest-card-cover">' + (logoSrc ? '<img src="' + logoSrc + '" class="img-fill" />' : "🍽️") + '<span class="badge-status ' + (l.cerrado ? "cerrado" : "abierto") + '">' + (l.cerrado ? "🛑 CERRADO" : "🟢 ABIERTO") + '</span></div><div class="rest-card-body"><h4>' + _vResaltar(l.nombre, palabras) + '</h4><span class="sub-muted">🛵 L. ' + envioPara(l.lat, l.lon) + "</span></div>";
      card.onclick = () => {
        if (l.cerrado) { alert({ titulo: l.nombre || "Local", mensaje: "Este local está cerrado actualmente 🛑", imagen: logoSrc }); return; }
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
      titulo: p.pNom, sub: _bnGancho(p.pNom), rest: "🏪 " + p.rNom,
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
      tag: barato ? "🚀 ENVÍO MÁS BAJO" : "🏪 DESCUBRE",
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
        rest: "🏪 " + b.p.rNom, precio: b.v, envio: envioPara(b.p.rLat, b.p.rLon), img: b.p.pImg, datos: b.p, claves: [kP(b.p), kR(b.p)]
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
  e.textContent = it.tipo === "plato" ? "🍽️" : it.tipo === "hasta" ? "🏷️" : it.tipo === "barato" ? "🛵" : "🏪";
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
    ["🛵 Envío L. " + it.envio, "⏱ 20-35 min"].forEach(t => { const c = document.createElement("span"); c.textContent = t; ch.appendChild(c); });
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
  e.textContent = it.tipo === "plato" ? (_bnIconos[it.tkn] || "🍽️") : it.tipo === "hasta" ? "🏷️" : it.tipo === "barato" ? "🛵" : "🏪";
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
    return [d.id, x.nombre, x.estado, x.latitud, x.longitud, x.marca_id, String(x.logoUrl || "").length].join(":");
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

