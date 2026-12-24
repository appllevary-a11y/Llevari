;(function () {
  const cont = document.getElementById("modalDishOptions");
  if (!cont) return;
  function css(e, reglas) {
    Object.keys(reglas).forEach(function (k) { e.style.setProperty(k, reglas[k], "important"); });
  }
  function vestir() {
    cont.querySelectorAll(".option-group-card").forEach(function (g) {
      const h = g.querySelector("[data-lvhd]");
      if (!h) return;
      css(g, { background: "rgba(127,127,127,.09)", border: "0", "border-radius": "16px", padding: "14px 14px 4px", margin: "12px 16px" });
      css(h, { background: "transparent", color: "inherit", padding: "0 0 8px", "border-left": "0" });
      css(h.querySelector("div"), { "font-size": "14px", "font-weight": "700", color: "inherit" });
      css(h.querySelector("div span"), { "border-left": "3px solid #0028ff", "padding-left": "8px", "letter-spacing": ".3px" });
      css(h.querySelector("small"), { color: "inherit", opacity: ".55", "font-size": "12px", "padding-left": "11px", "margin-top": "2px" });
      const e = h.querySelector("em"), listo = e.textContent === "Completado";
      css(e, { background: listo ? "rgba(22,163,74,.16)" : "rgba(127,127,127,.2)", color: listo ? "#22c55e" : "inherit", "font-size": "11px", padding: "4px 10px" });
      g.querySelectorAll(".option-row").forEach(function (r) {
        css(r, { "min-height": "48px", height: "auto", margin: "0", padding: "4px 0", "font-size": "14px", "border-top": "1px solid rgba(127,127,127,.18)", "border-radius": "0" });
        const c = r.querySelector(".opt-radio");
        if (c) {
          const si = r.classList.contains("sel");
          css(c, { width: "22px", height: "22px", "min-width": "22px", border: "2px solid " + (si ? "#0028ff" : "#64748b"), background: si ? "#0028ff" : "transparent" });
        }
      });
    });
  }
  new MutationObserver(vestir).observe(cont, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
  vestir();
})();
