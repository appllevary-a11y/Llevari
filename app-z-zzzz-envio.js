/* LLV-ENVIO: tiempo y envio en las tarjetas */
;(function () {
  const st = document.createElement("style");
  st.textContent = "html body .llv-env::before,html body .llv-env::after{content:none!important}" +
    "html body .llv-env{display:flex!important;flex-wrap:wrap!important;justify-content:center!important;gap:6px!important;background:none!important;border:0!important;padding:0!important;margin-top:8px!important}" +
    "html body .llv-env i{display:inline-flex!important;align-items:center;gap:4px;font-style:normal;font-size:11.5px;font-weight:700;white-space:nowrap;padding:5px 8px;border-radius:8px;background:rgba(120,130,150,.12)}" +
    "html body .llv-env i+i{background:rgba(0,40,255,.09);color:#2f55ff!important;-webkit-text-fill-color:#2f55ff!important}";
  document.head.appendChild(st);
  const svg = d => '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const reloj = svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>');
  const moto = svg('<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h6l2-9h-3M6 14l3-4h5"/>');
  setInterval(function () {
    document.querySelectorAll(".rest-card-big span, .rest-card-grid span").forEach(function (s) {
      if (s.querySelector("i")) return;
      const m = s.textContent.match(/(\d+\s*-\s*\d+)\s*min.*?Env[ií]o\s*L\.?\s*(\d+(\.\d+)?)/);
      if (!m) return;
      s.classList.add("llv-env");
      s.innerHTML = "<i>" + reloj + m[1] + " min</i><i>" + moto + "Envío L. " + m[2] + "</i>";
    });
  }, 250);
})();
