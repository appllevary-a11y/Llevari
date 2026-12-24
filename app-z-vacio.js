;(function () {
  const cont = document.getElementById("contCarrito");
  if (!cont) return;
  function vestir() {
    if (cont.querySelector("[data-lvvacio]") || leerCarrito().length) return;
    if (cont.textContent.indexOf("carrito está vacío") < 0) return;
    cont.innerHTML = '<div data-lvvacio="1" style="width:100%;box-sizing:border-box;padding:64px 32px;text-align:center">'
      + '<div style="width:104px;height:104px;border-radius:50%;background:#0028ff1a;margin:0 auto;display:flex;align-items:center;justify-content:center">'
      + '<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#0028ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11h10.2l2.4-8H6M9 19.5h.01M17 19.5h.01"/></svg></div>'
      + '<div style="font-size:20px;font-weight:700;color:#111827;margin-top:24px">Tu carrito está vacío</div>'
      + '<div style="font-size:14px;color:#6b7280;margin-top:8px">Agrega platillos de tus locales favoritos.</div>'
      + '<button type="button" style="margin-top:28px;width:220px;height:52px;border:0;border-radius:16px;background:#0028ff;color:#fff;font-family:inherit;font-size:15px;font-weight:700">Ver restaurantes</button></div>';
    cont.querySelector("button").onclick = function () { cambiarTab(0); };
  }
  new MutationObserver(vestir).observe(cont, { childList: true, subtree: true });
  vestir();
})();
