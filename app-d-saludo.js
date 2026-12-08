/* LLV-SALUDO: frase inteligente y rotativa en el encabezado */
(function () {
  var nombre = "", hist = [], lock = false, actual = "";
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : ""; }
  function frases() {
    var n = nombre, x = n ? ", " + n : "";
    var d = new Date(), h = d.getHours(), dia = d.getDay(), f = d.getDate(), mes = d.getMonth() + 1, p = [], fuertes = [];
    if (h >= 5 && h < 11) p.push("\u00A1Buenos d\u00EDas" + x + "!", "Arranca el d\u00EDa con sabor", "\u00BFDesayunamos" + x + "?", "Un desayuno rico te espera");
    else if (h >= 11 && h < 14) p.push("\u00A1Buen mediod\u00EDa" + x + "!", "Hora del almuerzo", "\u00BFAlmorzamos" + x + "?", "El almuerzo est\u00E1 a un toque");
    else if (h >= 14 && h < 18) p.push("\u00A1Buenas tardes" + x + "!", "\u00BFUn antojito" + x + "?", "Hora de la merienda", "Un helado cae perfecto");
    else if (h >= 18 && h < 22) p.push("\u00A1Buenas noches" + x + "!", "\u00BFCenamos" + x + "?", "Cena sin cocinar", "Noche de antojos");
    else p.push("\u00BFDesvelo" + x + "? Hay antojo", "Los desvelados tambi\u00E9n comen", "Antojo de madrugada");
    p.push("\u00A1Qu\u00E9 gusto verte" + x + "!", "\u00BFQu\u00E9 se te antoja" + x + "?", "Hoy mereces un gustito", "R\u00E1pido hasta tu puerta", "Prueba algo nuevo hoy", "Locales cerca de ti");
    if (dia === 1) p.push("\u00A1\u00C1nimo, es lunes!");
    if (dia === 2) p.push("\u00A1Martes de antojos!");
    if (dia === 3) p.push("Mitad de semana, \u00A1t\u00FA puedes!");
    if (dia === 4) p.push("Ya casi es viernes");
    if (dia === 5) p.push("\u00A1Por fin viernes!", "Viernes de antojos");
    if (dia === 6) p.push("\u00A1Feliz s\u00E1bado!", "S\u00E1bado de peli y antojo");
    if (dia === 0) p.push("\u00A1Feliz domingo!", "Domingo en casa, antojo seguro");
    if (f === 15 || f === 30) p.push("\u00A1D\u00EDa de pago!", "\u00A1D\u00EDa de pago! Date un gusto");
    if (mes === 12 && f >= 24 && f <= 25) fuertes.push("\u00A1Feliz Navidad" + x + "!");
    else if (mes === 12 && f < 24) p.push("\u00A1Ya huele a Navidad!");
    if ((mes === 12 && f === 31) || (mes === 1 && f === 1)) fuertes.push("\u00A1Feliz A\u00F1o Nuevo" + x + "!");
    if (mes === 9 && f === 15) fuertes.push("\u00A1Viva Honduras!"); else if (mes === 9) p.push("Mes patrio");
    if (mes === 2 && f === 14) fuertes.push("\u00A1Feliz San Valent\u00EDn!");
    if (mes === 10 && f === 31) fuertes.push("\u00A1Feliz Halloween!");
    return fuertes.concat(fuertes, fuertes, p);
  }
  function elegir() {
    var l = frases(), c = l.filter(function (s) { return hist.indexOf(s) < 0; });
    if (!c.length) c = l.filter(function (s) { return s !== actual; });
    if (!c.length) c = l;
    var e = c[Math.floor(Math.random() * c.length)];
    hist.push(e); if (hist.length > 8) hist.shift();
    return e;
  }
  function escribir(el, t) { lock = true; el.textContent = t; actual = t; lock = false; }
  function poner() {
    var el = document.getElementById("tvSaludo");
    if (!el || lock) return;
    var t = el.textContent || "", m = t.match(/^Hola,\s*(\S+)/);
    if (m) nombre = cap(m[1]);
    if (!m && t !== "Entregar en") return;
    escribir(el, elegir());
  }
  function rotar() {
    var el = document.getElementById("tvSaludo");
    if (!el || document.hidden) return;
    el.style.opacity = "0";
    setTimeout(function () { escribir(el, elegir()); el.style.opacity = "1"; }, 250);
  }
  function iniciar() {
    var el = document.getElementById("tvSaludo");
    if (!el) { setTimeout(iniciar, 500); return; }
    try { new MutationObserver(poner).observe(el, { childList: true, characterData: true, subtree: true }); } catch (e) {}
    poner();
    setInterval(rotar, 4500);
  }
  iniciar();
})();
/* /LLV-SALUDO */
