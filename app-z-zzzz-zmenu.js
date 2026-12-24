/* LLV-MENU2: no guardar pedidos colgados */
llvMenu = function (rId) {
  const ok = window.llvBuenos || (window.llvBuenos = {});
  const pend = window.llvPend || (window.llvPend = {});
  const g = ok[rId];
  if (g && Date.now() - g.t < 300000) return Promise.resolve(g.s);
  if (!pend[rId]) {
    const q = db.collection("restaurantes").doc(rId).collection("productos").get().then(s => {
      if (s.empty) throw new Error("no cargó el menú, intenta otra vez");
      ok[rId] = { s: s, t: Date.now() };
      return s;
    });
    pend[rId] = q;
    const soltar = () => { if (pend[rId] === q) delete pend[rId]; };
    q.then(soltar, soltar);
    setTimeout(soltar, 8000);
  }
  if (g) return Promise.resolve(g.s);
  return Promise.race([pend[rId], new Promise((_, no) => setTimeout(() => no(new Error("la conexión está lenta, intenta otra vez")), 8000))]);
};
