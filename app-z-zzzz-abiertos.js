/* LLV-ABIERTOS: abiertos primero, cerrados marcados */
;(function () {
  const st = document.createElement("style");
  st.textContent =
    "html body .llv-cer .rest-card-cover{position:relative!important}" +
    "html body .llv-cer .rest-card-cover>img,html body .llv-cer .rest-card-cover svg[viewBox='0 0 48 48']{filter:grayscale(1)!important;opacity:.55!important}" +
    "html body .llv-cer .rest-card-cover::after{content:'Cerrado por ahora';position:absolute;left:0;right:0;bottom:0;padding:7px;background:rgba(15,23,42,.78);color:#fff;font-size:12px;font-weight:700;text-align:center}" +
    "html body .rest-card-cover svg[viewBox='0 0 48 48']{width:64px!important;height:64px!important;margin-top:20px!important}" +
    ".llv-sep{grid-column:1/-1;width:100%;font-size:15px;font-weight:800;color:#64748b;padding:10px 4px 0;border-top:1px dashed #cbd5e1}";
  document.head.appendChild(st);
  setInterval(function () {
    const grupos = new Map();
    document.querySelectorAll(".rest-card-cover").forEach(cover => {
      const c = cover.parentElement, p = c.parentElement;
      const cerrado = Array.from(c.querySelectorAll("span,div")).some(e => !e.children.length && /^\W*cerrado\W*$/i.test(e.textContent));
      c.classList.toggle("llv-cer", cerrado);
      const orden = cerrado ? "3" : "1";
      if (c.style.order !== orden) c.style.order = orden;
      const g = grupos.get(p) || { a: 0, c: 0 };
      cerrado ? g.c++ : g.a++;
      grupos.set(p, g);
    });
    grupos.forEach((g, p) => {
      let sep = p.querySelector(":scope > .llv-sep");
      const poner = g.a && g.c && getComputedStyle(p).display === "grid";
      if (poner && !sep) {
        sep = document.createElement("div");
        sep.className = "llv-sep";
        sep.style.order = "2";
        sep.textContent = "Cerrados por ahora";
        p.appendChild(sep);
      } else if (!poner && sep) sep.remove();
    });
  }, 300);
})();
