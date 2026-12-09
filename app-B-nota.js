/* LLV-NOTA */
;(function () {
  var card = document.querySelector("#layoutTipoServicio .item-preview-card");
  if (!card) return;
  var t = document.createElement("textarea");
  t.id = "llvNota";
  t.maxLength = 150;
  t.rows = 2;
  t.placeholder = "📝 Nota (opcional): sin cebolla, tocar el portón...";
  t.style.cssText = "display:block;box-sizing:border-box;width:calc(100% - 32px);margin:12px auto;padding:12px;border-radius:14px;border:1px solid #CBD5E1;background:#fff;color:#111;font:500 15px system-ui,sans-serif;resize:none";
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

/* LLV-NOTA-VISIBLE */
;(function () {
  var t = document.getElementById("llvNota");
  if (!t) return;
  function css(el, s) {
    s.split(";").forEach(function (r) {
      var i = r.indexOf(":");
      if (i > 0) el.style.setProperty(r.slice(0, i), r.slice(i + 1), "important");
    });
  }
  var h = document.createElement("div");
  h.textContent = "📝 ¿Alguna indicación? (opcional)";
  css(h, "margin:18px 16px 8px;font-size:17px;font-weight:800;color:#C2410C");
  t.parentNode.insertBefore(h, t);
  t.placeholder = "Toca aquí: sin cebolla, tocar el portón...";
  css(t, "margin:0 auto 14px;border:2px solid #F97316;background:#FFF7ED;color:#111;box-shadow:0 4px 14px rgba(249,115,22,.3)");
})();
