/* LLV-FLUJO: menú de restaurante con portada */
;(function () {
  var ARR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  var _o = abrirMenuRestaurante;
  abrirMenuRestaurante = async function (rId, rNom, rLat, rLon, logoUrl) {
    await _o.apply(this, arguments);
    try {
      var cont = document.getElementById("contRestaurantes");
      var hd = cont && cont.querySelector(".section-header");
      var lista = document.getElementById("listMenuPlatos");
      if (!hd || !lista || cont.querySelector(".llv-portada")) return;
      var back = hd.querySelector(".back-btn");
      if (back) back.innerHTML = ARR;
      var por = document.createElement("div"); por.className = "llv-portada";
      var src = formatearImagen(logoUrl);
      if (src) { var im = document.createElement("img"); im.src = src; im.alt = ""; por.appendChild(im); }
      if (back) por.appendChild(back);
      cont.insertBefore(por, hd);
      var s = hd.querySelector(".sub-muted");
      if (s) s.textContent = lista.querySelectorAll(".product-row-card").length + " productos • " + s.textContent;
    } catch (e) {}
  };
})();
