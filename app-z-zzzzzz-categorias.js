/* LLV-CATEGORIAS: barra del menu por palabras clave */
;(function () {
  const CAT = [["Paquetes", "combos?|paquetes?|packs?"], ["Bebidas", "bebidas?|refrescos?|jugos?|licuados?|caf[eé]|cappuccino|americano|espresso|latte|macchiato|mocha|frapp?[eé]|smoothie|chai|horchata|agua|sodas?|coca|pepsi"],
    ["Burritos", "burritos?"], ["Tacos", "tacos?"], ["Pupusas", "pupusas?"], ["Baleadas", "baleadas?"],
    ["Hamburguesas", "hamburguesas?"], ["Pizzas", "pizzas?"], ["Bagels", "bagels?"], ["Donas", "donas?"], ["Pollo", "pollo|alitas|nuggets|tenders"]]
    .map(c => [c[0], new RegExp("(^|[\\s(])(" + c[1] + ")([\\s),.]|$)", "i")]);
  let sel = "";
  const cat = card => {
    const h = card.querySelector("h4, .product-name") || card;
    const c = CAT.find(x => x[1].test(h.textContent.trim()));
    return c ? c[0] : "Otros";
  };
  function revisar() {
    const l = document.getElementById("listMenuPlatos");
    if (!l) return;
    const cards = Array.from(l.querySelectorAll(":scope > .product-row-card"));
document.querySelectorAll("#contRestaurantes *").forEach(e => e.childNodes.forEach(n => { if (n.nodeType === 3 && cards.length && /(^|[^0-9])0 productos/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace("0 productos", cards.length + " productos"); }));
    const hay = Array.from(new Set(cards.map(cat))).sort((a, b) => (a === "Otros") - (b === "Otros") || a.localeCompare(b));
    let bar = document.getElementById("llvCats");
    if (!bar) {
      if (hay.length < 2) return;
      sel = "";
      bar = document.createElement("div");
      bar.id = "llvCats";
      bar.style.cssText = "display:flex;gap:10px;overflow-x:auto;padding:8px 2px 12px";
      l.parentNode.insertBefore(bar, l);
    }
    const firma = hay.join() + "|" + sel;
    if (bar.dataset.f !== firma) {
      bar.dataset.f = firma;
      bar.innerHTML = "";
      [""].concat(hay).forEach(n => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = n || "🍴 Menú";
        const on = sel === n;
        b.style.cssText = "flex:0 0 auto;border-radius:999px;padding:10px 18px;font:700 14px inherit;font-family:inherit;border:1px solid " +
          (on ? "#0028ff;background:#0028ff;color:#fff" : "#e2e8f0;background:#fff;color:#1f2937");
        b.onclick = () => { sel = n; revisar(); };
        bar.appendChild(b);
      });
    }
    cards.forEach(c => {
      if (sel && cat(c) !== sel) c.style.setProperty("display", "none", "important");
      else c.style.removeProperty("display");
    });
  }
  setInterval(revisar, 400);
})();
