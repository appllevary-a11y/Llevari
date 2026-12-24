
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
