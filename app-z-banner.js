;(function () {
  const antes = seleccionarUbicacion;
  seleccionarUbicacion = function (lat, lon) {
    const cambia = Math.abs(lat - miLat) > 0.0001 || Math.abs(lon - miLon) > 0.0001;
    const r = antes.apply(this, arguments);
    if (cambia) {
      try { sessionStorage.setItem("lvMismaVisita", "1"); } catch (e) {}
      setTimeout(function () { location.reload(); }, 1500);
    }
    return r;
  };
})();
