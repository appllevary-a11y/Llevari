/* LLV-ESQUELETO: carga de "Lo mas pedido" */
;(function () {
  const S = ".llv-masped:not(.llv-lista) ";
  const gris = "linear-gradient(#e8ecf5,#e8ecf5)";
  const brillo = "linear-gradient(100deg,transparent 30%,rgba(255,255,255,.8) 50%,transparent 70%)";
  const st = document.createElement("style");
  st.textContent =
    S + ".llv-mp-card{position:relative;pointer-events:none}" +
    S + ".llv-mp-card::after{content:'';position:absolute;inset:0;z-index:20;border-radius:inherit;" +
    "background:" + brillo + " 0 0/200% 100%," +
    gris + " 10px 10px/calc(100% - 20px) 150px no-repeat," +
    gris + " 10px 176px/70% 14px no-repeat," +
    gris + " 10px 200px/48% 11px no-repeat," +
    gris + " 10px calc(100% - 22px)/34% 18px no-repeat,#fff;animation:llvBrillo 1.2s linear infinite}" +
    S + ".llv-mp-row:empty::before," + S + ".llv-mp-row:empty::after{content:'';flex:0 0 62%;max-width:240px;height:270px;border-radius:16px;background:" + brillo + " 0 0/200% 100%,#fff;animation:llvBrillo 1.2s linear infinite}" +
    "@keyframes llvBrillo{from{background-position-x:150%}to{background-position-x:-50%}}";
  document.head.appendChild(st);
  setInterval(function () {
    document.querySelectorAll(".llv-masped:not(.llv-lista)").forEach(function (s) {
      const fila = s.querySelector(".llv-mp-row"), ahora = Date.now();
      if (!fila || !fila.children.length) return;
      s.llvIni = s.llvIni || ahora;
      if (s.llvTexto !== fila.textContent) { s.llvTexto = fila.textContent; s.llvCambio = ahora; }
      if (ahora - s.llvCambio > 1800 || ahora - s.llvIni > 9000) s.classList.add("llv-lista");
    });
  }, 200);
})();
