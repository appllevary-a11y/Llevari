/* LLV-RECIBO: historial y detalle ordenados */
;(function () {
  const el = (css, t) => { const e = document.createElement("div"); e.style.cssText = css; if (t) e.textContent = t; return e; };
  const fila = (a, b, css) => { const f = el("display:flex;justify-content:space-between;align-items:flex-start;gap:12px;" + (css || "")); f.append(el("min-width:0", a), el("white-space:nowrap", b)); return f; };
  const color = s => /cancel/i.test(s) ? "#ef4444" : /entreg/i.test(s) ? "#22c55e" : "#f59e0b";
  const chip = s => el("display:inline-block;padding:4px 11px;border-radius:999px;font-size:12px;font-weight:700;border:1px solid " + color(s) + ";color:" + color(s), s.charAt(0).toUpperCase() + s.slice(1).toLowerCase());
  const linea = "border-top:1px solid rgba(128,128,128,.3);margin-top:12px;padding-top:12px;";
  function recibo() {
    const re = /Restaurante:\s*([\s\S]*?)\s*Fecha:\s*([\s\S]*?)\s*Estado:\s*([^\d]*?)\s*(\d+\s*[x×][\s\S]*?)\s*(Productos:[\s\S]*)/;
    const vale = e => e.textContent.length < 900 && re.test(e.textContent);
    document.querySelectorAll("body div, body p, body span").forEach(e => {
      if (e.dataset.llvRec || !e.isConnected || !vale(e) || Array.from(e.children).some(vale)) return;
      const m = e.textContent.match(re);
      const r = el("text-align:left;font-size:14px;line-height:1.45;white-space:normal");
      r.append(el("font-size:16px;font-weight:800;text-align:center", m[1]),
        el("opacity:.65;font-size:12px;text-align:center;margin:2px 0 8px", m[2].replace("Dec", "dic")));
      const c = el("text-align:center"); c.append(chip(m[3].trim())); r.append(c);
      const p = el(linea);
      m[4].split(/\n|(?=\b\d+x )/).filter(x => x.trim()).forEach(x => p.append(el("font-weight:600", x.trim())));
      r.append(p);
      const t = el(linea);
      for (const x of m[5].matchAll(/([A-Za-zÁÉÍÓÚáéíóúñ ]+):\s*L\.\s*([\d.,]+)/g)) {
        const total = /total/i.test(x[1]) && !/sub/i.test(x[1]);
        t.append(fila(x[1].trim(), "L. " + x[2], total ? "font-size:18px;font-weight:800;margin-top:8px" : "opacity:.8"));
      }
      r.append(t);
      e.dataset.llvRec = "1";
      e.replaceChildren(r);
    });
  }
  function historial() {
    const lista = document.getElementById("listContHistorial");
    if (!lista) return;
    const b = lista.previousElementSibling;
    if (b && b.tagName === "BUTTON") {
      b.style.width = "calc(100% - 32px)";
      b.style.margin = "0 16px 14px";
      if (b.textContent.includes("🔁")) b.textContent = "Repetir mi último pedido";
    }
    Array.from(lista.children).forEach(card => {
      if (card.querySelector(":scope > .llv-h")) return;
      const l = card.innerText.split("\n").map(x => x.trim()).filter(x => x && x !== "→" && x !== "➔");
      const m = l[0] && l[0].match(/^(.*?)\s*•\s*(L\.\s*[\d.,]+)$/);
      const i = l.findIndex(x => /^\W*(cancelado|entregado|pendiente|en |preparando|nuevo|aceptado)/i.test(x));
      if (!m || i < 1) return;
      const n = el("width:100%;min-width:0;text-align:left");
      n.className = "llv-h";
      n.append(fila(m[1], m[2], "font-size:15px;font-weight:800"),
        el("font-size:13px;opacity:.7;margin:6px 0 10px;white-space:pre-line", l.slice(1, i).join("\n")));
      const pie = el("display:flex;justify-content:space-between;align-items:center");
      pie.append(chip(l[i].replace(/^[^A-Za-z]+/, "")), el("font-size:13px;font-weight:700;color:#6c8bff", "Ver detalle ›"));
      n.append(pie);
      Array.from(card.children).forEach(x => x.style.setProperty("display", "none", "important"));
      card.append(n);
    });
  }
  setInterval(() => { recibo(); historial(); }, 250);
})();
