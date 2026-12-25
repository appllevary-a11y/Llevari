/* LLV-MOTO: icono propio en el aviso de actualizar */
;(function () {
  const svg = '<svg viewBox="0 0 64 48" width="62" height="47" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
    '<g class="llv-vel"><path d="M2 14h9M4 22h7M2 30h6"/></g>' +
    '<rect x="14" y="10" width="17" height="16" rx="3" fill="#fff"/><path d="M19 16h7" stroke="#0028ff"/>' +
    '<circle cx="21" cy="37" r="6"/><circle cx="52" cy="37" r="6"/>' +
    '<path d="M27 37h19c0-7 3-10 7-11M14 31h22l5 6M53 26l-7-17h-7"/></svg>';
  setInterval(function () {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const lista = [];
    while (w.nextNode()) if (w.currentNode.nodeValue.includes("\u{1F680}")) lista.push(w.currentNode);
    lista.forEach(function (n) {
      let p = n.parentElement, es = false;
      for (let i = 0; i < 4 && p && p !== document.body; i++, p = p.parentElement) {
        if (/actualiza|versi[oó]n/i.test(p.textContent)) { es = true; break; }
      }
      if (!es) return;
      const s = document.createElement("span");
      s.style.cssText = "display:inline-flex;align-items:center;justify-content:center";
      s.innerHTML = svg;
      n.replaceWith(s);
      s.querySelector(".llv-vel").animate(
        [{ transform: "translateX(3px)", opacity: .35 }, { transform: "translateX(-1px)", opacity: 1 }],
        { duration: 650, iterations: Infinity, direction: "alternate" });
    });
  }, 200);
})();
