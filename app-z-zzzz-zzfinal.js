/* LLV-FINAL: envio en inicio y aviso de actualizar */
;(function () {
  addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("button,a,div,span");
    const t = b ? b.textContent.trim() : "";
    if (t.length < 30 && /^\W*actualizar/i.test(t)) {
      try { sessionStorage.setItem("llvActualiza", "1"); sessionStorage.removeItem("llvZonaUlt"); } catch (x) {}
    }
  }, true);
  setTimeout(() => { try { sessionStorage.removeItem("llvActualiza"); } catch (x) {} }, 12000);
  const moto = '<svg viewBox="0 0 28 18" width="22" height="15" style="flex:none"><g fill="#2f55ff"><path d="M0 2h6v2H0zM1 7h5v2H1zM2 12h3v2H2zM8 1h8v8H8z"/></g><g fill="none" stroke="#2f55ff" stroke-width="2.2"><circle cx="11" cy="14" r="2.5"/><circle cx="23" cy="14" r="2.5"/><path d="M13 12h7l1-10h-3M21 5l3 7"/></g></svg>';
  const st = document.createElement("style");
  st.textContent = "html body .llv-fin{display:flex!important;justify-content:center!important;background:none!important;border:0!important;padding:0!important;margin-top:8px!important}html body .llv-fin::before,html body .llv-fin::after{content:none!important}";
  document.head.appendChild(st);
  const re = /\d+\s*-\s*\d+\s*min.*Env[ií]o\s*L\.?\s*(\d+)/i;
  const vale = e => e.textContent.length < 45 && re.test(e.textContent);
  setInterval(() => {
    document.querySelectorAll("#contRestaurantes *").forEach(e => {
      if (!e.isConnected || !vale(e) || Array.from(e.children).some(vale)) return;
      const n = e.textContent.match(re)[1];
      e.classList.add("llv-fin", "llv-pil");
      e.innerHTML = '<span style="display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:999px;background:rgba(0,40,255,.08);white-space:nowrap">' + moto +
        '<span style="font-size:12px;font-weight:600;color:#64748b">Envío</span><span style="font-size:14px;font-weight:800;color:#2f55ff">L. ' + n + '</span></span>';
    });
  }, 250);
})();
