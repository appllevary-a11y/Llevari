/* LLV-FILTRO: apariencia del filtro del menu */
;(function () {
  const es = e => /^[^A-Za-z]*Menú[^A-Za-z]*$/.test(e.textContent);
  const poner = (e, o) => Object.entries(o).forEach(([p, v]) => e.style.setProperty(p, v, "important"));
  const st = document.createElement("style");
  st.textContent = ".llv-barra{scrollbar-width:none}.llv-barra::-webkit-scrollbar{display:none}";
  document.head.appendChild(st);
  setInterval(function () {
    const lista = document.getElementById("listMenuPlatos"), cont = document.getElementById("contRestaurantes");
    if (!lista || !cont) return;
    let chip = Array.from(cont.querySelectorAll("button,div,span,a")).find(e => !lista.contains(e) && es(e));
    if (!chip) return;
    while (chip.parentElement && es(chip.parentElement)) chip = chip.parentElement;
    const barra = chip.parentElement, chips = Array.from(barra.children);
    if (chips.length < 2) return;
    barra.classList.add("llv-barra");
    if (!chip.querySelector(".llv-flechita")) chip.insertAdjacentHTML("beforeend", '<span class="llv-flechita" style="margin-left:5px;font-size:11px">▼</span>');
    if (!barra.dataset.llv) {
      barra.dataset.llv = chips[1].textContent.trim();
      barra.addEventListener("click", e => {
        const c = Array.from(barra.children).find(x => x.contains(e.target));
        if (c && c !== barra.children[0]) barra.dataset.llv = c.textContent.trim();
      }, true);
    }
    chips.slice(1).forEach(c => {
      const on = c.textContent.trim() === barra.dataset.llv;
      poner(c, { background: on ? "#0028ff" : "transparent", color: on ? "#fff" : "inherit", "-webkit-text-fill-color": on ? "#fff" : "currentColor", "border-color": on ? "#0028ff" : "rgba(128,128,128,.3)", "font-weight": "700" });
    });
    poner(chip, { "font-weight": "700" });
    const info = Array.from(cont.querySelectorAll(".sub-muted")).find(e => !lista.contains(e) && /productos\s*•/.test(e.textContent));
    if (info && barra.nextElementSibling !== info) {
      barra.after(info);
      poner(info, { display: "block", padding: "8px 16px 0", "font-weight": "700", "font-size": "13px" });
    }
  }, 250);
})();
