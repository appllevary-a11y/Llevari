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
