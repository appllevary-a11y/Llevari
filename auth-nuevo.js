(function () {
  var au = firebase.auth(), login = document.getElementById("layoutLogin");
  if (!login) return;
  var $ = function (id) { return document.getElementById(id); };

  var cab = document.createElement("div");
  cab.className = "lv-cabeza";
  cab.innerHTML = "<b>LLEVARI</b><small>Tu antojo, en camino</small>";
  login.insertBefore(cab, login.firstChild);

  var extra = document.createElement("div");
  extra.innerHTML = '<div class="lv-o">o continúa con</div><button type="button" class="lv-google">G&nbsp;&nbsp;Continuar con Google</button><a href="javascript:void(0)" class="text-link center lv-crear">¿No tienes cuenta? Regístrate</a>';
  login.appendChild(extra);

  async function entrar() {
    var g = new firebase.auth.GoogleAuthProvider();
    g.setCustomParameters({ prompt: "select_account" });
    try {
      var u = (await au.signInWithPopup(g)).user;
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
  extra.querySelector(".lv-google").onclick = entrar;
  extra.querySelector(".lv-crear").onclick = entrar;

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
    if (au.currentUser) au.signOut();
  });
})();
/*V2*/
(function () {
  var login = document.getElementById("layoutLogin"), auth = document.getElementById("layoutAuth");
  if (!login || !auth) return;
  var otras = ["layoutRegistro", "layoutRecuperar"].map(function (i) { return document.getElementById(i); });
  for (var x = login; x && x !== auth; x = x.parentNode) {
    for (var s = x.previousElementSibling; s; s = s.previousElementSibling) {
      if (!otras.some(function (o) { return o && (s === o || s.contains(o)); })) s.style.setProperty("display", "none", "important");
    }
    if (x !== login) { x.style.setProperty("padding", "0", "important"); x.style.setProperty("margin", "0 auto", "important"); x.style.setProperty("width", "100%", "important"); }
  }
  auth.style.setProperty("padding", "0", "important");

  var cab = login.querySelector(".lv-cabeza");
  cab.insertBefore(document.createElement("i"), cab.querySelector("small"));
  var panel = document.createElement("div");
  panel.className = "lv-panel";
  while (cab.nextSibling) panel.appendChild(cab.nextSibling);
  login.appendChild(panel);

  [["etLogTelefono", "Correo electrónico", "Escribe tu correo"], ["etLogPin", "Contraseña", "Escribe tu contraseña"]].forEach(function (c) {
    var i = document.getElementById(c[0]), t = document.createElement("span");
    t.className = "lv-et";
    t.textContent = c[1];
    i.placeholder = c[2];
    i.parentNode.parentNode.insertBefore(t, i.parentNode);
  });
  document.getElementById("btnIniciarSesion").textContent = "Iniciar sesión";
  panel.querySelector(".lv-google").innerHTML = "<b>G</b>Continuar con Google";
  panel.querySelector(".lv-crear").innerHTML = "¿No tienes cuenta?&nbsp; <em>Regístrate</em>";

  setTimeout(function () {
    var a = Array.prototype.find.call(panel.querySelectorAll("a,button,span"), function (e) { return /Términos/.test(e.textContent); });
    if (!a) return;
    var caja = a.parentNode === panel ? a : a.parentNode;
    caja.classList.add("lv-legal");
    panel.appendChild(caja);
  }, 600);
})();
/*V3*/
(function () {
  var o = document.getElementById("lnkOlvidoPin"), b = document.getElementById("btnIniciarSesion");
  if (o && b) b.parentNode.insertBefore(o, b);
})();
/*V4*/
(function () {
  var login = document.getElementById("layoutLogin");
  function subir() {
    if (!login.offsetParent) return;
    if (innerWidth >= 600) { login.style.removeProperty("margin-top"); return; }
    var actual = parseFloat(login.style.marginTop) || 0;
    var hueco = login.getBoundingClientRect().top + window.scrollY;
    if (Math.abs(hueco) > 1) login.style.setProperty("margin-top", (actual - hueco) + "px", "important");
  }
  [100, 700, 2000, 4000].forEach(function (ms) { setTimeout(subir, ms); });
  new ResizeObserver(subir).observe(document.body);
  setTimeout(function () {
    login.querySelectorAll(".lv-legal, .lv-legal *").forEach(function (e) {
      e.childNodes.forEach(function (n) { if (n.nodeType === 3) n.textContent = n.textContent.replace(/📜|📄/g, ""); });
    });
  }, 900);
})();

firebase.auth().onAuthStateChanged(function (u) { try { if (u) localStorage.setItem("lvSesion", "1"); else localStorage.removeItem("lvSesion"); } catch (e) {} });
