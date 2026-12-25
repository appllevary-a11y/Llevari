/* LLV-SUBMENU: entregados y cancelados separados */
;(function () {
  let ver = "e";
  setInterval(function () {
    const lista = document.getElementById("listContHistorial");
    if (!lista) return;
    const cards = Array.from(lista.children).filter(c => c.querySelector(":scope > .llv-h"));
    let m = lista.querySelector(":scope > .llv-sub");
    let v = lista.querySelector(":scope > .llv-vacio");
    if (!cards.length) { if (m) m.remove(); if (v) v.remove(); return; }
    if (!m) {
      m = document.createElement("div");
      m.className = "llv-sub";
      m.style.cssText = "display:flex;gap:10px;margin:0 16px 14px";
      ["e", "c"].forEach(k => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.k = k;
        b.onclick = e => { e.stopPropagation(); ver = k; };
        m.appendChild(b);
      });
      lista.prepend(m);
      v = document.createElement("div");
      v.className = "llv-vacio";
      v.style.cssText = "text-align:center;opacity:.65;padding:30px 16px";
      lista.appendChild(v);
    }
    const total = { e: 0, c: 0 };
    cards.forEach(c => {
      const k = /Cancelado/.test(c.querySelector(":scope > .llv-h").textContent) ? "c" : "e";
      total[k]++;
      if (k !== ver) c.style.setProperty("display", "none", "important");
      else if (c.style.display === "none") c.style.removeProperty("display");
    });
    Array.from(m.children).forEach(b => {
      const k = b.dataset.k;
      const color = k === "e" ? "#16a34a" : "#dc2626";
      const t = (k === "e" ? "Entregados" : "Cancelados") + " (" + total[k] + ")";
      if (b.textContent !== t) b.textContent = t;
      b.style.cssText = "flex:1;height:40px;border-radius:999px;font-weight:700;font-size:13px;border:1.5px solid " +
        (k === ver ? color + ";background:" + color + ";color:#fff" : "rgba(128,128,128,.4);background:transparent;color:inherit;opacity:.75");
    });
    if (v) {
      v.style.display = total[ver] ? "none" : "block";
      v.textContent = ver === "e" ? "Aún no tienes pedidos entregados." : "No tienes pedidos cancelados.";
    }
  }, 200);
})();
