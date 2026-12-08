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

  async function repetir() {
    var s = await db.collection("clientes").doc(miTelefono)
      .collection("mis_pedidos").get();
    var p = s.docs.map(function (d) { return d.data(); })
      .sort(function (x, y) { return hora(y) - hora(x); })[0];
    if (!p) return alert("Aún no tienes pedidos.");
    var rd = (await db.collection("restaurantes").doc(p.rId).get()).data() || {};
    if (String(rd.estado || "").toUpperCase() === "CERRADO")
      return alert(p.restaurante_nombre + " está cerrado ahora.");
    var prods = {};
    (await window.llvProdsCache(p.rId)).forEach(function (d) {
      var x = d.data();
      prods[low(x.nombre)] = x;
    });
    var lineas = [], descs = [], total = 0, extras = 0, img = "";
    var viejas = String(p.nombre_plato || "").split("\n");
    for (var i = 0; i < viejas.length; i++) {
      var m = viejas[i].trim().match(/^(\d+)x (.+)$/);
      var x = m && prods[low(m[2])];
      if (!x || x.disponible === false || !(Number(x.precio) > 0))
        return alert("Ese pedido tiene opciones o productos que cambiaron. Ármalo desde el menú de " + p.restaurante_nombre + ".");
      var v = Number(x.precio) * Number(m[1]);
      total += v;
      if (i) extras += v;
      else img = formatearImagen(x.imagenUrl);
      lineas.push(viejas[i].trim());
      descs.push(String(x.descripcion || "").replace(/\n/g, " "));
    }
    carritoRestPendiente = null;
    restIdSeleccionadoTemp = p.rId;
    rNombreTemp = p.restaurante_nombre;
    imgPlatoTemp = img;
    platoTemp = lineas.join("\n");
    descPlatoTemp = descs.join("\n");
    precioPlatoTemp = total;
    extrasPlatoTemp = extras;
    restauranteLatTemp = p.restaurante_lat;
    restauranteLonTemp = p.restaurante_lon;
    abrirPantallaTipoServicio();
    document.getElementById("svItemNombre").style.whiteSpace = "pre-line";
  }

  b.onclick = function () {
    b.disabled = true;
    repetir().catch(function () {
      alert("No se pudo repetir el pedido. Intenta de nuevo.");
    }).then(function () { b.disabled = false; });
  };
})();
