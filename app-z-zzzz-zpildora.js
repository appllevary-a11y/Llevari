/* LLV-PILDORA: estetica del envio */
;(function () {
  const st = document.createElement("style");
  st.textContent = "html body .llv-pil{display:flex!important;justify-content:center!important;background:none!important;border:0!important;padding:0!important;margin-top:8px!important}" +
    "html body .llv-pil::before,html body .llv-pil::after{content:none!important}" +
    "html body .llv-pil b{display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:999px;background:rgba(0,40,255,.08);white-space:nowrap}" +
    "html body .llv-pil b em{font-style:normal;font-size:12px;font-weight:600;color:#64748b;-webkit-text-fill-color:#64748b}" +
    "html body .llv-pil b strong{font-size:14px;font-weight:800;color:#2f55ff;-webkit-text-fill-color:#2f55ff}";
  document.head.appendChild(st);
  const moto = '<svg viewBox="0 0 28 18" width="22" height="15" style="flex:none"><g fill="#2f55ff"><path d="M0 2h6v2H0zM1 7h5v2H1zM2 12h3v2H2zM8 1h8v8H8z"/></g><g fill="none" stroke="#2f55ff" stroke-width="2.2"><circle cx="11" cy="14" r="2.5"/><circle cx="23" cy="14" r="2.5"/><path d="M13 12h7l1-10h-3M21 5l3 7"/></g></svg>';
  const re = /^Env[ií]o\s*L\.?\s*(\d+(\.\d+)?)$/;
  setInterval(function () {
    document.querySelectorAll('[class*="rest-card"] *:not(.badge-fee)').forEach(function (e) {
      if (!e.isConnected || e.closest(".llv-pil, .badge-fee")) return;
      const m = e.textContent.trim().match(re);
      if (!m) return;
      e.classList.add("llv-pil");
      e.innerHTML = "<b>" + moto + "<em>Envío</em><strong>L. " + m[1] + "</strong></b>";
    });
  }, 250);
})();
