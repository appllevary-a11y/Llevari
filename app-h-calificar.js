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
    var ok = nuevo("button", "width:100%;border:0;border-radius:14px;padding:13px;background:#5B21B6;color:#fff;font-weight:800;font-size:16px", "Enviar calificación");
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
    c.appendChild(no);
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
