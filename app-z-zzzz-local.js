/* LLV-LOCAL: icono para restaurantes sin imagen */
;(function () {
  const icono = t => '<svg class="llv-local" viewBox="0 0 48 48" width="' + t + '" height="' + t + '" fill="none" stroke="#3d5afe" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="flex:none">' +
    '<path d="M9 8h30l4 10H5z" fill="rgba(61,90,254,.16)"/><path d="M5 18a4.75 4.75 0 0 0 9.500 0a4.75 4.75 0 0 0 9.500 0a4.75 4.75 0 0 0 9.500 0a4.75 4.75 0 0 0 9.500 0M9 24v17h30V24M4 41h40M20 41V30h8v11"/></svg>';
  setInterval(function () {
    document.querySelectorAll('[class*="rest-card"] svg.ph-svg').forEach(s => { s.outerHTML = icono(72); });
    document.querySelectorAll(".llv-logo-box").forEach(b => {
      if (!b.querySelector("img, svg.llv-local")) b.innerHTML = icono("62%");
    });
    document.querySelectorAll('#contRestaurantes *, [class*="rest-card"] *').forEach(e => {
      if (e.isConnected && !e.children.length && /^🍽\uFE0F?$/.test(e.textContent.trim())) e.innerHTML = icono(72);
    });
    const p = document.querySelector(".llv-portada");
    if (p && !p.querySelector("img, svg.llv-local")) {
      p.style.display = "flex";
      p.style.alignItems = "center";
      p.style.justifyContent = "center";
      p.insertAdjacentHTML("beforeend", icono(96));
    }
  }, 250);
})();
