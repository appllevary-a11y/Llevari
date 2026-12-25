/* LLV-OBLIGA: actualizar es obligatorio */
;(function () {
  function bloquear() {
    if (document.getElementById("llvObliga")) return;
    const v = document.createElement("div");
    v.id = "llvObliga";
    v.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(10,15,40,.75);display:flex;align-items:center;justify-content:center;touch-action:none";
    v.innerHTML = '<div style="width:80%;max-width:340px;background:#fff;border-radius:24px;padding:24px;text-align:center">' +
      '<div style="font-size:19px;font-weight:800;color:#1f2937">Hay una nueva versión</div>' +
      '<div style="font-size:14px;color:#64748b;margin-top:8px">Actualiza para seguir usando Llevari.</div>' +
      '<button type="button" style="width:100%;height:50px;margin-top:18px;border:0;border-radius:14px;background:#0028ff;color:#fff;font-size:16px;font-weight:700">Actualizar</button></div>';
    const b = v.querySelector("button");
    b.addEventListener("click", function () {
      try { sessionStorage.setItem("llvActualiza", "1"); } catch (e) {}
      setTimeout(() => { b.textContent = "Actualizando…"; }, 0);
      setTimeout(() => location.reload(), 3500);
    });
    document.body.appendChild(v);
  }
  if (/[?&]probaraviso=1/.test(location.search)) setTimeout(bloquear, 4000);
  setInterval(function () {
    document.querySelectorAll("button, a").forEach(b => {
      if (b.closest("#llvObliga") || !b.getClientRects().length) return;
      if (!/^\W*actualizar( ahora| p[aá]gina| app)?\W*$/i.test(b.textContent)) return;
      let p = b.parentElement;
      for (let i = 0; i < 3 && p && p !== document.body; i++, p = p.parentElement) {
        if (/versi[oó]n|nuev[oa]|cambios|mejoras|actualizaci[oó]n/i.test(p.textContent)) { bloquear(); return; }
      }
    });
  }, 300);
})();
