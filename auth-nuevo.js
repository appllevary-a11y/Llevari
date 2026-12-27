(function () {
  var au = firebase.auth(), login = document.getElementById("layoutLogin"), auth = document.getElementById("layoutAuth");
  if (!login || !auth) return;
  var $ = function (id) { return document.getElementById(id); };
  async function entrar() {
    /*SINMEZCLA*/
    try { localStorage.clear(); } catch (e) {}
    try { miTelefono = ""; miNombre = ""; miDireccionDesc = ""; } catch (e) {}
    try { listaDireccionesReg.length = 0; indiceDireccionSeleccionada = -1; actualizarListaDireccionesReg(); } catch (e) {}
    var g = new firebase.auth.GoogleAuthProvider();
    g.setCustomParameters({ prompt: "select_account" });
    try {
      var res = await au.signInWithPopup(g), u = res.user; /*NUEVO*/ if (res.additionalUserInfo && res.additionalUserInfo.isNewUser) localStorage.setItem("lvPendiente", u.uid);
      var correo = u.email.toLowerCase();
      var q = await firebase.firestore().collection("clientes").where("correo", "==", correo).get();
      if (!q.empty) {
        var d = q.docs[0].data();
        var datos = { nombre: d.nombre || "", telefono: d.telefono || q.docs[0].id, ciudad: d.ciudad || "Choluteca", lat: d.latitud || 13.3024, lon: d.longitud || -87.1921, dir_desc: d.direccion_desc || "" };
        Object.keys(datos).forEach(function (k) { localStorage.setItem(k, datos[k]); });
        location.reload();
        return;
      }
      login.classList.add("hidden");
      $("layoutRegistro").classList.remove("hidden");
      $("etRegNombre").value = u.displayName || "";
      $("etRegCorreo").value = correo;
      $("etRegCorreo").readOnly = true;
      $("layoutRegistro").querySelector("h2").textContent = "Completa tu perfil";
    } catch (e) {
      if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") alert("No se pudo entrar con Google (" + (e.code || e.message) + ")");
    }
  }
  login.querySelector(".lv-google").onclick = entrar;
  login.querySelector(".lv-crear").onclick = entrar;

  var crear = au.createUserWithEmailAndPassword.bind(au);
  au.createUserWithEmailAndPassword = function (c, p) {
    var u = au.currentUser;
    if (u && u.email && u.email.toLowerCase() === c) {
      if (u.providerData.some(function (x) { return x.providerId === "password"; })) return u.updatePassword(p);
      return u.linkWithCredential(firebase.auth.EmailAuthProvider.credential(c, p));
    }
    return crear(c, p);
  };

  $("lnkRegVolverLog").addEventListener("click", function () {
    $("etRegCorreo").readOnly = false;
    var p = au.currentUser; if (p) { if (localStorage.getItem("lvPendiente") === p.uid) p.delete().catch(function () { au.signOut(); }); else au.signOut(); }
  });

  for (var x = login.parentNode; x && x !== auth; x = x.parentNode) {
    x.style.setProperty("padding", "0", "important");
    x.style.setProperty("margin", "0 auto", "important");
    x.style.setProperty("width", "100%", "important");
  }
  function subir() {
    if (!login.offsetParent) return;
    if (innerWidth >= 600) { login.style.removeProperty("margin-top"); return; }
    var hueco = login.getBoundingClientRect().top + window.scrollY;
    if (Math.abs(hueco) > 1) login.style.setProperty("margin-top", ((parseFloat(login.style.marginTop) || 0) - hueco) + "px", "important");
  }
  function legales() {
    var e = Array.prototype.find.call(login.querySelectorAll("a,button,span"), function (n) { return /Términos/.test(n.textContent); });
    var panel = login.querySelector(".lv-panel");
    if (!e) return;
    var caja = e.parentNode === panel || e.parentNode === login ? e : e.parentNode;
    caja.classList.add("lv-legal");
    panel.appendChild(caja);
  }
  [0, 600, 2000].forEach(function (ms) { setTimeout(function () { legales(); subir(); }, ms); });
  new ResizeObserver(subir).observe(document.body);
  au.onAuthStateChanged(function (u) { try { if (u) localStorage.setItem("lvSesion", "1"); else localStorage.removeItem("lvSesion"); } catch (e) {} });
})();

/*MOV*/
(function () {
  var suave = "cubic-bezier(.2,.8,.2,1)";
  function anima(e, desde, ms, espera) {
    if (e && e.animate) e.animate([desde, {}], { duration: ms, delay: espera || 0, easing: suave, fill: "backwards" });
  }
  var ver = new IntersectionObserver(function (lista) {
    lista.forEach(function (x) {
      if (!x.isIntersecting) { x.target.lvVisto = false; return; }
      if (x.target.lvVisto) return;
      x.target.lvVisto = true;
      var e = x.target;
      if (e.id === "layoutLogin") {
        anima(e.querySelector(".lv-cabeza b"), { opacity: 0, letterSpacing: ".8em" }, 1200);
        anima(e.querySelector(".lv-cabeza i"), { transform: "scaleX(0)" }, 500, 700);
        anima(e.querySelector(".lv-cabeza small"), { opacity: 0, transform: "translateY(14px)" }, 600, 900);
        anima(e.querySelector(".lv-panel"), { opacity: 0, transform: "translateY(90px)" }, 800, 250);
      } else if (e.id === "layoutAppMain") {
        anima(e, { opacity: 0 }, 300);
      } else {
        anima(e, { opacity: 0, transform: "translateX(40px)" }, 350);
      }
    });
  });
  ["layoutLogin", "layoutRegistro", "layoutRegPaso1", "layoutRegPaso2", "layoutAppMain"].forEach(function (id) {
    var e = document.getElementById(id);
    if (e) ver.observe(e);
  });
})();

/*OJO*/
["etLogPin", "etRegPin"].forEach(function (id) {
  var i = document.getElementById(id);
  if (!i) return;
  var b = document.createElement("button");
  b.type = "button";
  b.className = "lv-ojo";
  b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g class="a"><path d="M2 12C5 6.500 8.500 5 12 5s7 1.500 10 7c-3 5.500-6.500 7-10 7S5 17.500 2 12Z"/><circle cx="12" cy="12" r="3.500" fill="currentColor"/><circle cx="13.300" cy="10.700" r="1.100" fill="#fff" stroke="none"/></g><g class="c"><path d="M3 10c2.500 3.500 5.500 5 9 5s6.500-1.500 9-5M12 15v3.500M7 13.800l-1.800 3M17 13.800l1.800 3"/></g></svg>';
  function pintar() {
    var oculta = i.type === "password";
    b.classList.toggle("oculta", oculta);
    b.setAttribute("aria-label", oculta ? "Mostrar contraseña" : "Ocultar contraseña");
  }
  b.onclick = function () {
    i.type = i.type === "password" ? "text" : "password";
    pintar();
    if (b.firstChild.animate) b.firstChild.animate([{ transform: "scaleY(.2)" }, { transform: "scaleY(1)" }], 180);
  };
  i.parentNode.style.position = "relative";
  i.parentNode.appendChild(b);
  pintar();
});

/*PENDIENTE*/
(function () {
  var fin = firebase.auth().onAuthStateChanged(async function (u) {
    fin();
    if (!u || localStorage.getItem("lvPendiente") !== u.uid) return;
    try {
      var q = await firebase.firestore().collection("clientes").where("correo", "==", u.email.toLowerCase()).get({ source: "server" });
      if (q.empty) await u.delete();
      localStorage.removeItem("lvPendiente");
    } catch (e) { firebase.auth().signOut(); }
  });
})();

/*VIGIA*/
(function () {
  var au = firebase.auth(), actual = "", soltar = null;
  function vive(d) { var x = d.data(); return !!(d.exists && x && (x.nombre || x.correo)); }
  function revisar() {
    var tel = au.currentUser ? localStorage.getItem("telefono") || "" : "";
    if (tel === actual) return;
    if (soltar) soltar();
    soltar = null;
    actual = tel;
    if (!tel) return;
    var ref = firebase.firestore().collection("clientes").doc(tel);
    soltar = ref.onSnapshot({ includeMetadataChanges: true }, function (d) {
      if (vive(d) || d.metadata.fromCache) return;
      setTimeout(async function () {
        try {
          var s = await ref.get({ source: "server" });
          if (vive(s) || tel !== actual) return;
          if (soltar) soltar();
          if (s.exists) await ref.delete().catch(function () {});
          await au.signOut();
          localStorage.clear();
          alert("Tu cuenta fue eliminada");
          location.reload();
        } catch (e) {}
      }, 3000);
    }, function () { actual = ""; });
  }
  setInterval(revisar, 2000);
})();

/*PERFIL-VALIDA*/
(function () {
  var LARGO = { "+504": 8, "+503": 8, "+502": 8, "+52": 10, "+1": 10 };
  var $ = function (id) { return document.getElementById(id); };
  var largo = function () { return LARGO[$("spRegPais").value] || 8; };
  var CAMPOS = [
    ["etRegNombre", ".input-group", function (e) { return e.value.trim() ? "" : "Completa tu nombre"; }],
    ["etRegTelefono", ".phone-row", function (e) { return !e.value ? "Rellena tu número de teléfono" : e.value.length === largo() ? "" : "El número debe tener " + largo() + " dígitos"; }],
    ["etRegPin", ".input-group", function (e) { return e.value.length >= 6 ? "" : "Crea una contraseña de mínimo 6 caracteres"; }],
    ["cbAcepto", ".checkbox-row", function (e) { return e.checked ? "" : "Marca esta casilla para continuar"; }]
  ];
  function marca(id, caja, texto) {
    var e = $(id), c = e.closest(caja), m = $("err-" + id);
    (id === "cbAcepto" ? c : e).classList.toggle("lv-mal", !!texto);
    if (!texto) { if (m) m.remove(); return; }
    if (!m) { m = document.createElement("div"); m.id = "err-" + id; m.className = "lv-error"; c.insertAdjacentElement("afterend", m); }
    m.textContent = texto;
  }
  function limpiaNumero() {
    var e = $("etRegTelefono"), n = e.value.replace(/\D/g, ""), cod = $("spRegPais").value.slice(1);
    if (n.length > largo() && n.indexOf(cod) === 0) n = n.slice(cod.length);
    e.value = n.slice(0, largo());
  }
  function alEscribir(ev) {
    var id = ev.target.id;
    if (id === "etRegTelefono" || id === "spRegPais") { limpiaNumero(); marca("etRegTelefono", ".phone-row", ""); return; }
    CAMPOS.forEach(function (c) { if (c[0] === id) marca(id, c[1], ""); });
  }
  document.addEventListener("input", alEscribir, true);
  document.addEventListener("change", alEscribir, true);
  document.addEventListener("click", function (ev) {
    if (!ev.target.closest("#btnRegPasoSiguiente")) return;
    limpiaNumero();
    var primero = null;
    CAMPOS.forEach(function (c) {
      var t = c[2]($(c[0]));
      marca(c[0], c[1], t);
      if (t && !primero) primero = $(c[0]);
    });
    if (primero) { ev.preventDefault(); ev.stopImmediatePropagation(); primero.focus(); }
  }, true);
})();

/*RECUPERA*/
(function () {
  var API = "https://us-central1-llevari.cloudfunctions.net/";
  var caja, q = function (s) { return caja.querySelector(s); };
  var paso, correo, codigo, ocupado, reloj, avisoT;
  function llamar(nombre, data) {
    return fetch(API + nombre, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: data }) })
      .then(function (r) {
        if (r.ok) return "";
        return r.json().then(function (j) { return j.error.message.replace("Codigo", "Código"); });
      })
      .catch(function () { return "Sin conexión, intenta de nuevo"; });
  }
  function guardado() { try { return JSON.parse(localStorage.getItem("llvCod")) || {}; } catch (e) { return {}; } }
  function guardar(v) { try { v ? localStorage.setItem("llvCod", JSON.stringify(v)) : localStorage.removeItem("llvCod"); } catch (e) {} }
  function aviso(t) {
    var a = q(".rc-aviso"); a.textContent = "⚠  " + t; a.hidden = false;
    clearTimeout(avisoT); avisoT = setTimeout(function () { a.hidden = true; }, 4500);
  }
  function pintar() {
    var v = q(".rc-cod").value;
    caja.querySelectorAll(".rc-cajas b").forEach(function (b, i) { b.textContent = v.charAt(i); b.classList.toggle("act", i === v.length); });
  }
  function ver(n, sub) {
    paso = n;
    q("h2").textContent = ["Recupera tu contraseña", "Pon el código", "Nueva contraseña"][n - 1];
    q("p").textContent = sub;
    q(".rc-mail").hidden = n !== 1;
    q(".rc-zona").hidden = n !== 2;
    q(".rc-claves").hidden = n !== 3;
    q(".rc-ok").textContent = ["Enviar código", "Verificar código", "Guardar contraseña"][n - 1];
    q(".rc-ok").disabled = false;
    q(".rc-aviso").hidden = true;
    if (n === 2) { q(".rc-cod").value = ""; pintar(); q(".rc-cod").focus(); tiempo(); }
  }
  function tiempo() {
    if (paso !== 2) return;
    var r = (guardado().vence || 0) - Date.now();
    q(".rc-barra i").style.width = Math.max(0, Math.min(100, r / 6000)) + "%";
    if (r > 0) q(".rc-reloj").textContent = "Vence en " + Math.floor(r / 60000) + ":" + ("0" + Math.floor(r / 1000) % 60).slice(-2);
    else { q(".rc-reloj").textContent = "El código venció. Toca Cancelar y pide otro."; q(".rc-ok").disabled = true; }
  }
  function cerrar(olvidar) {
    if (olvidar) guardar(null);
    clearInterval(reloj);
    if (window.visualViewport) visualViewport.removeEventListener("resize", ajustar);
    caja.remove(); caja = null;
  }
  function ajustar() { if (caja) { caja.style.height = visualViewport.height + "px"; caja.style.top = visualViewport.offsetTop + "px"; } }
  function enviar() {
    if (ocupado) return;
    var data = {};
    if (paso === 1) {
      var m = q(".rc-mail").value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) return aviso("Escribe tu correo");
      correo = m;
    } else if (paso === 2) {
      codigo = q(".rc-cod").value;
      if (codigo.length !== 6) return aviso("El código tiene 6 números");
      data.codigo = codigo;
    } else {
      var a = q(".rc-c1").value.trim(), b = q(".rc-c2").value.trim();
      if (a.length < 6 || a !== b) return aviso("Deben coincidir y tener mínimo 6 caracteres");
      data.codigo = codigo; data.clave = a;
    }
    data.correo = correo;
    var ok = q(".rc-ok"), texto = ok.textContent, mia = caja;
    ocupado = true; ok.disabled = true; ok.textContent = "Espera...";
    llamar(paso === 1 ? "pedirCodigoCliente" : "cambiarConCodigoCliente", data).then(function (error) {
      ocupado = false;
      if (caja !== mia) return;
      ok.disabled = false; ok.textContent = texto;
      if (error) {
        aviso(error);
        if (paso === 2) { q(".rc-zona").classList.add("mal"); setTimeout(function () { if (caja !== mia) return; q(".rc-zona").classList.remove("mal"); q(".rc-cod").value = ""; pintar(); }, 900); }
        return;
      }
      if (paso === 1) {
        guardar({ correo: correo, vence: Date.now() + 600000 });
        ver(2, "Si tu cuenta existe, te llegó a " + correo + ". Revisa también Spam.");
      } else if (paso === 2) {
        ok.disabled = true; ok.textContent = "Código correcto"; q(".rc-zona").classList.add("bien");
        setTimeout(function () { if (caja === mia) ver(3, "Mínimo 6 caracteres"); }, 800);
      } else {
        var campo = document.querySelector("#layoutLogin input:not([type=password])");
        if (campo) campo.value = correo;
        cerrar(true);
        alert("Listo, inicia sesión con tu nueva contraseña");
      }
    });
  }
  function abrir() {
    if (caja) return;
    caja = document.createElement("div");
    caja.id = "llvRec";
    caja.innerHTML = '<div class="rc-hoja"><h2></h2><p></p>' +
      '<input class="rc-mail" type="email" placeholder="Correo electrónico" autocomplete="email">' +
      '<div class="rc-zona"><div class="rc-reloj"></div><div class="rc-barra"><i></i></div><div class="rc-cajas"><b></b><b></b><b></b><b></b><b></b><b></b><input class="rc-cod" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></div></div>' +
      '<div class="rc-claves"><input class="rc-c1" type="password" placeholder="Nueva contraseña"><input class="rc-c2" type="password" placeholder="Repite la contraseña"></div>' +
      '<div class="rc-aviso"></div><button type="button" class="rc-ok"></button><button type="button" class="rc-no">Cancelar</button></div>';
    document.body.appendChild(caja);
    var previo = document.querySelector("#layoutLogin input:not([type=password])");
    if (previo && previo.value.indexOf("@") > 0) q(".rc-mail").value = previo.value.trim();
    q(".rc-ok").onclick = enviar;
    q(".rc-no").onclick = function () { cerrar(true); };
    q(".rc-cod").oninput = function () { this.value = this.value.replace(/\D/g, "").slice(0, 6); pintar(); if (this.value.length === 6) enviar(); };
    var g = guardado();
    if (g.vence > Date.now()) { correo = g.correo; ver(2, "Usa el código que te llegó a " + correo + ". Revisa también Spam."); }
    else ver(1, "Te enviaremos un código a tu correo");
    reloj = setInterval(tiempo, 500);
    if (window.visualViewport) { visualViewport.addEventListener("resize", ajustar); ajustar(); }
  }
  window.llvCerrarRec = function () { if (caja) cerrar(false); };
  document.addEventListener("click", function (ev) {
    if (!ev.target.closest("#lnkOlvidoPin")) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); abrir();
  }, true);
})();

/*AVISOSEG*/
(function () {
  try { if (localStorage.getItem("llvSeg1")) return; } catch (e) {}
  var espera = setInterval(function () {
    var login = document.getElementById("layoutLogin");
    if (!login || !login.getClientRects().length) return;
    clearInterval(espera);
    var d = document.createElement("div");
    d.id = "llvSeg";
    d.innerHTML = '<div class="sg-caja"><h2>Mejoramos tu seguridad</h2>' +
      '<p>Actualizamos el inicio de sesión para proteger mejor tu cuenta.\n\n• Si tu contraseña es correcta pero aparece como incorrecta, toca «¿Olvidaste tu contraseña?» y crea una nueva.\n\n• El código llega al correo de tu cuenta. Revisa también Spam.\n\n• Si no te llega o ya no tienes acceso a ese correo, crea una cuenta nueva con «Continuar con Google».\n\nDisculpa las molestias. ¡Gracias por preferir Llevari!</p>' +
      '<button type="button">Entendido</button></div>';
    d.querySelector("button").onclick = function () {
      try { localStorage.setItem("llvSeg1", "1"); } catch (e) {}
      d.remove();
    };
    document.body.appendChild(d);
  }, 3000);
})();
