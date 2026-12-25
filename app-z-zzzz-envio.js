/* LLV-ENVIO2: envio en inicio igual que en la lista */
;(function () {
  const st = document.createElement("style");
  st.textContent = "html body .llv-env2::before,html body .llv-env2::after{content:none!important}" +
    "html body .llv-env2{display:flex!important;align-items:center!important;justify-content:center!important;gap:6px!important;background:none!important;border:0!important;padding:0!important;margin-top:8px!important;font-size:13px!important;font-weight:600!important}";
  document.head.appendChild(st);
  const moto = '<svg viewBox="0 0 28 18" width="24" height="16" style="flex:none"><g fill="#0028ff"><path d="M0 2h6v2H0zM1 7h5v2H1zM2 12h3v2H2zM8 1h8v8H8z"/></g><g fill="none" stroke="#0028ff" stroke-width="2.2"><circle cx="11" cy="14" r="2.5"/><circle cx="23" cy="14" r="2.5"/><path d="M13 12h7l1-10h-3M21 5l3 7"/></g></svg>';
  setInterval(function () {
    document.querySelectorAll(".llv-grid-rest .rest-card-big").forEach(function (c) {
      const s = c.querySelector(".rest-card-body .sub-muted");
      const f = c.querySelector(".badge-fee");
      if (!s || !f || s.querySelector("svg")) return;
      const m = f.textContent.match(/L\.?\s*(\d+(\.\d+)?)/);
      if (!m) return;
      s.classList.add("llv-env2");
      s.innerHTML = moto + "<span>Envío L. " + m[1] + "</span>";
    });
  }, 250);
})();
