;(function () {
  const antes = cambiarTab;
window.llvAvisoCarrito = function () { aviso(function () { guardarCarrito([]); actualizarBadgeCarrito(); antes(0); }); };
  let atrasT = 0; window.addEventListener("popstate", function () { atrasT = Date.now(); }, true);
  function aviso(salir) {
    if (document.getElementById("lvSalir")) return;
    const f = document.createElement("div");
    f.id = "lvSalir";
    f.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center";
    const boton = "display:block;width:100%;border:0;cursor:pointer;font-family:inherit;font-weight:700;";
    f.innerHTML = '<div role="dialog" aria-modal="true" style="width:100%;max-width:480px;background:#fff;border-radius:28px 28px 0 0;padding:12px 24px calc(16px + env(safe-area-inset-bottom));text-align:center">'
      + '<div style="width:40px;height:4px;border-radius:2px;background:#d1d5db;margin:0 auto 24px"></div>'
      + '<div style="width:64px;height:64px;border-radius:50%;background:#0028ff1a;margin:0 auto;display:flex;align-items:center;justify-content:center">'
      + '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0028ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11h10.2l2.4-8H6M9 19.5h.01M17 19.5h.01"/></svg></div>'
      + '<div style="font-size:20px;font-weight:700;color:#1f2937;margin-top:16px">¿Salir del carrito?</div>'
      + '<div style="font-size:14px;color:#6b7280;margin-top:8px">Se eliminarán los productos que agregaste.</div>'
      + '<button data-a="seguir" style="' + boton + 'margin-top:28px;height:54px;border-radius:16px;background:#0028ff;color:#fff;font-size:16px">Seguir en mi carrito</button>'
      + '<button data-a="salir" style="' + boton + 'margin-top:4px;height:48px;background:none;color:#dc2626;font-size:14px">Salir y vaciar carrito</button></div>';
    f.onclick = function (ev) {
      const a = ev.target.getAttribute("data-a");
      if (a === null && ev.target !== f) return;
      f.remove();
      if (a === "salir") salir();
    };
    document.body.appendChild(f);
  }
  cambiarTab = function (idx) {
    const ev = window.event;
    const toco = ev && ev.target && ev.target.closest && ev.target.closest(".nav-item[data-tab]");
    if ((toco || Date.now() - atrasT < 500) && tabActualIndex === 1 && idx !== 1 && leerCarrito().length) {
      aviso(function () { guardarCarrito([]); actualizarBadgeCarrito(); antes(idx); });
      return;
    }
    return antes.apply(this, arguments);
  };
  /* LLV-ATRAS-CARRITO */
  let saltar = false;
  function enCarrito() {
    const c = document.getElementById("contCarrito");
    return tabActualIndex === 1 && c && c.getClientRects().length > 0 && leerCarrito().length > 0;
  }
  function preguntar() {
    aviso(function () { guardarCarrito([]); actualizarBadgeCarrito(); antes(0); });
  }
  window.addEventListener("popstate", function (e) {
    if (saltar) { saltar = false; e.stopImmediatePropagation(); return; }
    if (!enCarrito()) return;
    e.stopImmediatePropagation(); saltar = true; history.forward();
    const v = document.getElementById("lvSalir");
    if (v) v.remove(); else preguntar();
  }, true);
  window.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest(".back-btn, .llc-top button") || !enCarrito()) return;
    e.preventDefault(); e.stopImmediatePropagation(); preguntar();
  }, true);
})();
