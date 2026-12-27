(function () {
  var au = firebase.auth(), login = document.getElementById("layoutLogin"), auth = document.getElementById("layoutAuth");
  if (!login || !auth) return;
  var $ = function (id) { return document.getElementById(id); };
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
    if (au.currentUser) au.signOut();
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
  ["layoutLogin", "layoutRegistro", "layoutRecuperar", "layoutRegPaso1", "layoutRegPaso2", "layoutAppMain"].forEach(function (id) {
    var e = document.getElementById(id);
    if (e) ver.observe(e);
  });
})();
