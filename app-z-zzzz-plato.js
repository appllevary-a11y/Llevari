/* LLV-PLATO2: cambiar el plato por icono de local en todo */
;(function () {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="72" height="72" fill="none" stroke="#3d5afe" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 8h30l4 10H5z" fill="#d9dfff"/><path d="M5 18a4.750 4.750 0 0 0 9.500 0a4.750 4.750 0 0 0 9.500 0a4.750 4.750 0 0 0 9.500 0a4.750 4.750 0 0 0 9.500 0M9 24v17h30V24M4 41h40M20 41V30h8v11"/></svg>';
  setInterval(function () {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const lista = [];
    while (w.nextNode()) {
      if (/^\s*\u{1F37D}\uFE0F?\s*$/u.test(w.currentNode.nodeValue)) lista.push(w.currentNode);
    }
    lista.forEach(n => {
      const s = document.createElement("span");
      s.style.cssText = "display:inline-flex;opacity:1;filter:none";
      s.innerHTML = svg;
      n.replaceWith(s);
    });
    document.querySelectorAll('img[src*="%F0%9F%8D%BD"], img[src*="\u{1F37D}"]').forEach(i => {
      i.src = "data:image/svg+xml," + encodeURIComponent(svg);
      i.style.objectFit = "contain";
    });
  }, 250);
})();
