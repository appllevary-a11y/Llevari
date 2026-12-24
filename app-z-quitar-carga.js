;(function () {
  const frase = "Preparando todo para ti";
  function ocultar() {
    Array.from(document.body.children).forEach(function (hijo) {
      if (hijo.tagName === "SCRIPT" || hijo.textContent.indexOf(frase) < 0) return;
      const vieja = [hijo].concat(Array.from(hijo.querySelectorAll("div"))).find(function (el) {
        return el.textContent.indexOf(frase) >= 0 && getComputedStyle(el).position === "fixed";
      });
      if (vieja) vieja.style.setProperty("display", "none", "important");
    });
  }
  new MutationObserver(ocultar).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });
  ocultar();
})();
