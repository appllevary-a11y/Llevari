/* LLV-TAPA: cubre cada tarjeta nueva hasta que este lista */
;(function () {
  const st = document.createElement("style");
  st.textContent = ".llv-mp-card.llv-tapa{position:relative;pointer-events:none}.llv-mp-card.llv-tapa::after{content:'';position:absolute;inset:0;z-index:20;border-radius:inherit;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.8) 50%,transparent 70%) 0 0/200% 100%,linear-gradient(#e8ecf5,#e8ecf5) 10px 10px/calc(100% - 20px) 150px no-repeat,linear-gradient(#e8ecf5,#e8ecf5) 10px 176px/70% 14px no-repeat,linear-gradient(#e8ecf5,#e8ecf5) 10px 200px/48% 11px no-repeat,linear-gradient(#e8ecf5,#e8ecf5) 10px calc(100% - 22px)/34% 18px no-repeat,#fff;animation:llvBrillo 1.2s linear infinite}@keyframes llvBrillo{from{background-position-x:150%}to{background-position-x:-50%}}";
  document.head.appendChild(st);
  function tapar() {
    document.querySelectorAll(".llv-mp-card").forEach(k => {
      if (k.llvDesde) return;
      k.llvDesde = Date.now();
      k.classList.add("llv-tapa");
      const img = k.querySelector("img");
      if (img) img.loading = "eager";
    });
  }
  new MutationObserver(tapar).observe(document.body, { childList: true, subtree: true });
  setInterval(() => {
    document.querySelectorAll(".llv-mp-card.llv-tapa").forEach(k => {
      const img = k.querySelector("img"), t = Date.now() - k.llvDesde;
      if ((k.llvListo && (!img || img.complete) && t > 500) || t > 9000) k.classList.remove("llv-tapa");
    });
  }, 150);
})();
