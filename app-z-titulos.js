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
      css(g, { background: "rgba(127,127,127,.12)", border: "1px solid rgba(127,127,127,.35)", "border-radius": "20px", padding: "0 0 8px", margin: "18px 0", overflow: "hidden" });
      css(h, { background: "#0028ff", color: "#fff", padding: "14px 16px", "margin-bottom": "4px", "box-sizing": "border-box" });
      css(h.querySelector("div"), { "font-size": "17px", "font-weight": "800", color: "#fff" });
      css(h.querySelector("small"), { color: "#fff", opacity: ".85", "margin-top": "4px" });
      const e = h.querySelector("em"), listo = e.textContent === "Completado";
      css(e, { background: listo ? "#16a34a" : "#fff", color: listo ? "#fff" : "#0028ff" });
      g.querySelectorAll(".option-row").forEach(function (r) {
        css(r, { "padding-left": "16px", "padding-right": "12px", "box-sizing": "border-box" });
      });
    });
  }
  new MutationObserver(vestir).observe(cont, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
  vestir();
})();
