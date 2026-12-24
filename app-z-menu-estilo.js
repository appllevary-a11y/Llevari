;(function () {
  const s = document.createElement("style");
  const c = "#modalDishOptions .option-group-card.lv-multi ";
  s.textContent = c + "[data-lvh]," + c + ".opt-radio{display:none!important}"
    + c + ".option-row{display:flex!important;align-items:center!important;gap:10px!important;padding:10px 0!important;min-height:58px!important}"
    + c + ".option-row[data-lvno]{display:none!important}"
    + c + ".opt-name{order:1!important;flex:1!important;text-align:left!important;margin:0!important}"
    + c + ".opt-price{order:2!important;margin:0!important;white-space:nowrap}"
    + c + "[data-lvp]{order:3!important;margin:0!important;gap:2px!important;background:rgba(127,127,127,.16);border-radius:24px;padding:3px}"
    + c + "[data-lvp] button{width:34px!important;height:34px!important;border:0!important;background:transparent!important;color:inherit!important;padding:0!important}"
    + c + "[data-lvp] button[data-d='1']{background:#0028ff!important;color:#fff!important}"
    + c + "[data-lvc]{display:inline-block;background:#0028ff;color:#fff!important;border-radius:20px;padding:5px 12px;margin:8px 0!important;font-size:12px}";
  document.head.appendChild(s);
  const cont = document.getElementById("modalDishOptions");
  if (!cont) return;
  function vestir() {
    cont.querySelectorAll(".option-group-card").forEach(function (g) {
      const etiqueta = g.querySelector("[data-lvc]");
      g.classList.toggle("lv-multi", !!etiqueta);
      if (!etiqueta) return;
      let ayuda = null;
      g.querySelectorAll("div, span, p, small").forEach(function (e) {
        if (e === etiqueta || e.closest(".option-row")) return;
        const t = e.textContent.trim();
        if (/^Elige /.test(t)) { e.dataset.lvh = "1"; ayuda = e; }
        else if (/^[●•\s]*(Completado|Requerido|Opcional)$/.test(t)) e.dataset.lvh = "1";
      });
      if (ayuda && ayuda.nextSibling !== etiqueta) ayuda.after(etiqueta);
      const texto = etiqueta.textContent.replace(/^(Repartidas )?/, "Repartidas ");
      if (etiqueta.textContent !== texto) etiqueta.textContent = texto;
      g.querySelectorAll(".option-row").forEach(function (r) {
        if ((r.getAttribute("data-nom") || "").toLowerCase() === "no gracias") r.dataset.lvno = "1";
      });
    });
  }
  new MutationObserver(vestir).observe(cont, { childList: true, subtree: true });
})();
