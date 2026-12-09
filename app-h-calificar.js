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
    var c = nuevo("div", "background:#fff;color:#14102E;border-radius:22px;padding:20px;width:100%;max-width:340px;text-align:center;font-family:system-ui,sans-serif");
    c.appendChild(nuevo("div", "font-size:20px;font-weight:800", "¡Pedido entregado! 🎉"));
    var loc = estrellas(c, p.restaurante_nombre || "El restaurante");
    var rep = p.tipo_servicio === "PICKUP" ? null : estrellas(c, "Tu repartidor " + (p.repartidor_nombre || ""));
    var t = nuevo("textarea", "width:100%;box-sizing:border-box;margin:14px 0;padding:10px;border-radius:12px;border:1px solid #CBD5E1;background:#fff;color:#111;font-size:14px");
    t.maxLength = 200;
    t.placeholder = "Comentario (opcional)";
    var ok = nuevo("button", "width:100%;border:0;border-radius:14px;padding:13px;background:#5B21B6;color:#fff;font-weight:800;font-size:16px", "Enviar calificación");
    var no = nuevo("button", "border:0;background:none;color:#6B6890;margin-top:10px;font-size:14px", "Ahora no");
    ok.onclick = function () {
      if (!loc.n || (rep && !rep.n)) return alert("Toca las estrellas para calificar.");
      ok.disabled = true;
      var d = { calif_local: loc.n, calif_comentario: t.value.trim() };
      if (rep) d.calif_repartidor = rep.n;
      ref.update(d).then(window.llvCerrarCalif).catch(function () {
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
  async function revisar() {
    var x = JSON.parse(localStorage.getItem(K) || "null");
    if (!x || document.hidden || document.getElementById("llvCalif")) return;
    var ref = db.collection("restaurantes").doc(x.r).collection("pedidos").doc(x.p);
    var p = (await ref.get()).data();
    if (!p) return;
    var es = String(p.estado || "").toUpperCase();
    if (/CANCEL|RECHAZ/.test(es)) localStorage.removeItem(K);
    else if (/ENTREGAD|FINALIZAD|COMPLETAD/.test(es) && !document.getElementById("llvCalif")) mostrar(ref, p);
  }
  setInterval(function () { revisar().catch(function () {}); }, 15000);
})();
