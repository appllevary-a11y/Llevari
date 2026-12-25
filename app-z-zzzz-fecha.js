/* LLV-FECHA: pedidos del mas reciente al mas viejo */
;(function () {
  const C = firebase.firestore.CollectionReference.prototype;
  const original = C.get;
  const meses = { ene: 0, jan: 0, feb: 1, mar: 2, abr: 3, apr: 3, may: 4, jun: 5, jul: 6, ago: 7, aug: 7, sep: 8, oct: 9, nov: 10, dic: 11, dec: 11 };
  function hora(doc) {
    const d = doc.data(), t = d.timestamp;
    if (t && t.toMillis) return t.toMillis();
    if (typeof t === "number") return t;
    const m = String(d.fecha || "").match(/(\d{1,2})\/([A-Za-z]{3}|\d{1,2})\S*(?:\s+(\d{1,2}):(\d{2}))?/);
    if (!m) return 0;
    const hoy = new Date();
    const mes = isNaN(m[2]) ? meses[m[2].toLowerCase()] : m[2] - 1;
    const f = new Date(hoy.getFullYear(), mes || 0, +m[1], +(m[3] || 0), +(m[4] || 0));
    if (f > hoy) f.setFullYear(f.getFullYear() - 1);
    return f.getTime();
  }
  C.get = function () {
    const p = original.apply(this, arguments);
    if (this.id !== "mis_pedidos") return p;
    return p.then(function (snap) {
      const docs = snap.docs.slice().sort((a, b) => hora(b) - hora(a));
      const copia = Object.create(snap);
      Object.defineProperty(copia, "docs", { value: docs });
      Object.defineProperty(copia, "forEach", { value: (fn, yo) => docs.forEach(fn, yo) });
      return copia;
    });
  };
})();
