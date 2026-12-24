;(function () {
  const antes = seleccionarUbicacion;
  seleccionarUbicacion = function (lat, lon) {
    const cambia = Math.abs(lat - miLat) > 0.0001 || Math.abs(lon - miLon) > 0.0001;
    const r = antes.apply(this, arguments);
    if (cambia) {
      let color = getComputedStyle(document.body).backgroundColor;
      if (color === "rgba(0, 0, 0, 0)") color = matchMedia("(prefers-color-scheme: dark)").matches ? "#111014" : "#ffffff";
      try { sessionStorage.setItem("lvMismaVisita", "1"); sessionStorage.setItem("lvZona", color); } catch (e) {}
      if (window.lvVelo) window.lvVelo(color, true);
      setTimeout(function () { location.reload(); }, 1500);
    }
    return r;
  };
})();
