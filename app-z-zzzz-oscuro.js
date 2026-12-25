/* LLV-OSCURO: envio bonito en modo oscuro */
;(function () {
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const poner = (e, p, v) => {
    if (e.style.getPropertyValue(p) !== v || !e.style.getPropertyPriority(p)) e.style.setProperty(p, v, "important");
  };
  setInterval(function () {
    document.querySelectorAll('[class*="rest-card"] .llv-pil').forEach(function (s) {
      const pil = s.firstElementChild;
      if (!pil) return;
      for (let e = s; e && !/rest-card/.test(e.className); e = e.parentElement) {
        poner(e, "background", "transparent");
        poner(e, "border", "0");
        poner(e, "box-shadow", "none");
      }
      const oscuro = mq.matches;
      poner(pil, "background", oscuro ? "rgba(108,139,255,.16)" : "rgba(0,40,255,.08)");
      const t = pil.querySelectorAll("em, strong, span");
      if (t.length < 2) return;
      const gris = oscuro ? "#aab4c8" : "#64748b";
      const azul = oscuro ? "#9db0ff" : "#2f55ff";
      [[t[0], gris], [t[t.length - 1], azul]].forEach(function (x) {
        poner(x[0], "color", x[1]);
        poner(x[0], "-webkit-text-fill-color", x[1]);
        poner(x[0], "background", "transparent");
      });
    });
  }, 250);
})();
