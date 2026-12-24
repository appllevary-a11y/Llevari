;(function () {
  function css(e, reglas) {
    Object.keys(reglas).forEach(function (k) { e.style.setProperty(k, reglas[k], "important"); });
  }
  function dibujar() {
    document.querySelectorAll("#modalDishOptions .option-row").forEach(function (r) {
      r.querySelectorAll(".opt-radio").forEach(function (viejo) { viejo.remove(); });
      let p = r.querySelector("[data-lvradio]");
      if (!p) {
        p = document.createElement("span");
        p.dataset.lvradio = "1";
        p.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10"/></svg>';
        r.appendChild(p);
      }
      const si = r.classList.contains("sel");
      css(p, { order: "3", flex: "0 0 24px", width: "24px", height: "24px", "margin-left": "auto", "line-height": "0" });
      if (r.querySelector("[data-lvp]")) css(p, { display: "none" }); else css(p, { display: "block" });
      css(p.querySelector("circle"), { fill: si ? "#0028ff" : "none", stroke: si ? "#0028ff" : "#8b95a7", "stroke-width": "2px" });
    });
  }
  new MutationObserver(dibujar).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  dibujar();
})();
