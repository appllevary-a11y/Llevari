;(function () {
  function poner(e, k, v) { e.style.setProperty(k, v, "important"); }
  function pintar() {
    document.querySelectorAll("#modalDishOptions .opt-radio, button[data-r]").forEach(function (c) {
      const fila = c.closest(".option-row");
      const si = fila ? fila.classList.contains("sel") : /0, ?40, ?255/.test(c.style.background + c.style.borderColor);
      poner(c, "box-sizing", "border-box");
      poner(c, "width", "22px");
      poner(c, "height", "22px");
      poner(c, "min-width", "22px");
      poner(c, "padding", "0");
      poner(c, "border-radius", "50%");
      poner(c, "opacity", "1");
      poner(c, "border", "2px solid " + (si ? "#0028ff" : "#8b95a7"));
      poner(c, "background", si ? "#0028ff" : "transparent");
      poner(c, "box-shadow", si ? "inset 0 0 0 4px #fff" : "none");
    });
  }
  new MutationObserver(pintar).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  pintar();
})();
