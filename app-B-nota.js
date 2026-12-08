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
