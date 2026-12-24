;(function () {
  const cont = document.getElementById("modalDishOptions");
  if (!cont) return;
  function css(e, reglas) {
    Object.keys(reglas).forEach(function (k) { e.style.setProperty(k, reglas[k], "important"); });
  }
  function forzar() {
    cont.querySelectorAll(".option-group-card").forEach(function (g) {
      const h = g.querySelector("[data-lvhd]");
      if (!h) return;
      Array.from(g.children).forEach(function (hijo) {
        if (hijo !== h && !hijo.classList.contains("option-row")) css(hijo, { display: "none" });
      });
      css(h, { display: "block", width: "100%" });
      css(h.querySelector("div"), { display: "flex", "justify-content": "space-between", "align-items": "center", width: "100%" });
      css(h.querySelector("small"), { display: "block", "margin-top": "8px", opacity: ".6" });
      g.querySelectorAll(".option-row").forEach(function (r) {
        const varias = !!r.querySelector("[data-lvp]");
        Array.from(r.children).forEach(function (x) {
          if (x.matches(".opt-name, .opt-price, [data-lvp]")) return;
          if (varias) css(x, { display: "none" }); else x.style.removeProperty("display");
        });
      });
    });
  }
  new MutationObserver(forzar).observe(cont, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  forzar();
})();
