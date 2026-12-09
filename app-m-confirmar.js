/* LLV-CONFIRMAR */
;(function () {
  var nativo = window.confirm.bind(window);
  var ultimo = null, tUlt = 0, ok = null;

  document.addEventListener("click", function (e) {
    if (e.isTrusted && !(e.target.closest && e.target.closest("#llvConfirm"))) {
      ultimo = e.target;
      tUlt = Date.now();
    }
  }, true);

  window.llvCerrarConfirm = function () {
    var v = document.getElementById("llvConfirm");
    if (v) v.remove();
  };

  function el(tag, css, txt) {
    var x = document.createElement(tag);
    x.style.cssText = css;
    if (txt) x.textContent = txt;
    return x;
  }

  function perfil(m) {
    var t = m.toLowerCase();
    if (/cancelar tu pedido/.test(t)) return { i: "⚠️", t: "Cancelar pedido", no: "Volver", si: "Sí, cancelar", rojo: true };
    if (/cerrar sesi/.test(t)) return { i: "👋", t: "Cerrar sesión", no: "Cancelar", si: "Sí, salir", rojo: false };
    if (/elimin|borrar/.test(t)) return { i: "🗑️", t: "Confirmar", no: "Cancelar", si: "Sí, borrar", rojo: true };
    return { i: "❓", t: "Confirmar", no: "Cancelar", si: "Aceptar", rojo: false };
  }

  function mostrar(msg, destino) {
    window.llvCerrarConfirm();
    var p = perfil(msg);
    var osc = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
    var fondo = el("div", "position:fixed;top:0;left:0;right:0;bottom:0;z-index:100002;background:rgba(15,23,42,.62);display:flex;align-items:center;justify-content:center;padding:20px");
    fondo.id = "llvConfirm";
    var c = el("div", "width:100%;max-width:340px;box-sizing:border-box;padding:26px 20px 18px;border-radius:26px;text-align:center;font-family:system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.35);background:" + (osc ? "#1F1A30;color:#F5F3FF" : "#fff;color:#14102E"));
    c.appendChild(el("div", "width:68px;height:68px;margin:0 auto 14px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:32px;background:" + (p.rojo ? "linear-gradient(135deg,#FEE2E2,#FECACA)" : "linear-gradient(135deg,#EDE9FE,#DDD6FE)"), p.i));
    c.appendChild(el("div", "font-size:20px;font-weight:800;margin-bottom:8px", p.t));
    c.appendChild(el("div", "font-size:15px;line-height:1.45;opacity:.75;margin-bottom:22px", msg));
    var fila = el("div", "display:flex;gap:10px");
    var no = el("button", "flex:1;border:0;border-radius:15px;padding:14px 8px;font-size:15px;font-weight:800;outline:none;-webkit-tap-highlight-color:transparent;background:" + (osc ? "#2D2646;color:#C4B5FD" : "#EDE9FE;color:#5B21B6"), p.no);
    var si = el("button", "flex:1;border:0;border-radius:15px;padding:14px 8px;font-size:15px;font-weight:800;color:#fff;outline:none;-webkit-tap-highlight-color:transparent;background:" + (p.rojo ? "linear-gradient(135deg,#EF4444,#B91C1C)" : "linear-gradient(135deg,#7C3AED,#5B21B6)"), p.si);
    no.type = si.type = "button";
    no.onclick = window.llvCerrarConfirm;
    si.onclick = function () {
      window.llvCerrarConfirm();
      ok = msg;
      try { if (destino && destino.isConnected) destino.click(); } finally { ok = null; }
    };
    fondo.onclick = function (e) { if (e.target === fondo) window.llvCerrarConfirm(); };
    fila.appendChild(no);
    fila.appendChild(si);
    c.appendChild(fila);
    fondo.appendChild(c);
    document.body.appendChild(fondo);
  }

  window.confirm = function (msg) {
    msg = String(msg == null ? "" : msg);
    if (ok === msg) { ok = null; return true; }
    if (!ultimo || !ultimo.isConnected || Date.now() - tUlt > 1500) return nativo(msg);
    mostrar(msg, ultimo);
    return false;
  };
})();
