/* LLV-CARGANDO: aviso mientras se repite el pedido */
;(function () {
  var st = document.createElement("style");
  st.textContent = ".llv-repetir{position:relative}.llv-repetir.llv-cargando{pointer-events:none}.llv-cargando::after{content:'Preparando tu pedido…';position:absolute;inset:0;border-radius:inherit;background:rgba(0,30,190,.94);color:#fff;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;padding-left:34px}.llv-cargando::before{content:'';position:absolute;z-index:1;top:50%;left:calc(50% - 100px);width:20px;height:20px;margin-top:-12px;border:3px solid rgba(255,255,255,.3);border-top-color:#fff;border-radius:50%;animation:llvGira .7s linear infinite}@keyframes llvGira{to{transform:rotate(360deg)}}";
  document.head.appendChild(st);
  var original = window.llvRepetir;
  if (!original) return;
  window.llvRepetir = function () {
    var c = document.querySelector(".llv-repetir");
    if (c) c.classList.add("llv-cargando");
    return Promise.resolve(original()).finally(function () { if (c) c.classList.remove("llv-cargando"); });
  };
})();
