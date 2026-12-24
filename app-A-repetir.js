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
    b.disabled = true; b.textContent = "⏳ Preparando tu pedido...";
    repetir().catch(function () {
      alert("No se pudo repetir el pedido. Intenta de nuevo.");
    }).then(function () { b.disabled = false; b.textContent = "🔁 Repetir mi último pedido"; });
  };
})();
