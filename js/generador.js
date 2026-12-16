/* Signomakk — generador de QR (prototipo). Todo en el navegador: nada sale a la red. */
(function () {
  "use strict";
  var d = document, raiz = d.documentElement;

  /* ---------- Tema ---------- */
  var bt = d.getElementById("boton-tema");
  if (bt) bt.addEventListener("click", function () {
    var t = raiz.dataset.tema === "tinta" ? "papel" : "tinta";
    raiz.dataset.tema = t;
    try { localStorage.setItem("signomakk-tema", t); } catch (e) {}
  });

  /* ---------- Estado ---------- */
  var estado = { tipo: "enlace", frente: "#2A2723", fondo: "#FFFFFF", margen: 4, tamano: 1000, matriz: null };

  var FRENTES = [["Tinta", "#2A2723"], ["Negro", "#000000"], ["Ámbar", "#8A4F0C"], ["Azul", "#1F3A5F"], ["Verde", "#25503A"], ["Bordó", "#6E1E2B"], ["Violeta", "#4A2E6B"]];
  var FONDOS = [["Blanco", "#FFFFFF"], ["Papel", "#F2EFE8"], ["Arena", "#EDE3CF"], ["Celeste", "#E3ECF4"], ["Menta", "#E2EFE6"], ["Transparente", "transparent"]];

  /* ---------- Muestras de color ---------- */
  function armarMuestras(caja, lista, clave) {
    var cont = caja.querySelector(".muestras"), rot = caja.querySelector(".colores-rot b");
    lista.forEach(function (m) {
      var b = d.createElement("button");
      b.type = "button";
      b.title = m[0];
      b.setAttribute("aria-label", m[0]);
      b.setAttribute("aria-pressed", String(m[1] === estado[clave]));
      b.style.background = m[1] === "transparent"
        ? "repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 0 0/8px 8px"
        : m[1];
      b.addEventListener("click", function () {
        estado[clave] = m[1];
        rot.textContent = m[0];
        cont.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        dibujar();
      });
      cont.appendChild(b);
    });
  }
  armarMuestras(d.querySelector('[data-color="frente"]'), FRENTES, "frente");
  armarMuestras(d.querySelector('[data-color="fondo"]'), FONDOS, "fondo");

  /* ---------- Listas propias (nunca la del sistema) ---------- */
  d.querySelectorAll(".desp").forEach(function (dp) {
    var boton = dp.querySelector(".desp-boton"), lista = dp.querySelector(".desp-lista"), valor = dp.querySelector(".desp-valor");
    boton.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var abrir = lista.hidden;
      cerrarTodas();
      lista.hidden = !abrir;
      boton.setAttribute("aria-expanded", String(abrir));
    });
    lista.querySelectorAll("li").forEach(function (li) {
      li.tabIndex = -1;
      li.addEventListener("click", function () {
        lista.querySelectorAll("li").forEach(function (x) { x.setAttribute("aria-selected", String(x === li)); });
        valor.textContent = li.textContent.replace(/\s*\(.*\)$/, "");
        estado[dp.dataset.op] = Number(li.dataset.v);
        cerrarTodas();
        dibujar();
      });
    });
  });
  function cerrarTodas() {
    d.querySelectorAll(".desp-lista").forEach(function (l) { l.hidden = true; });
    d.querySelectorAll(".desp-boton").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  }
  d.addEventListener("click", cerrarTodas);

  /* ---------- Pestañas de tipo ---------- */
  d.querySelectorAll(".gen-tipos button").forEach(function (b) {
    b.addEventListener("click", function () {
      estado.tipo = b.dataset.tipo;
      d.querySelectorAll(".gen-tipos button").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
      d.querySelectorAll(".gen-panel").forEach(function (p) { p.classList.toggle("activo", p.dataset.panel === estado.tipo); });
      dibujar();
    });
  });
  d.querySelectorAll(".gen-panel input, .gen-panel textarea").forEach(function (c) { c.addEventListener("input", dibujar); });

  /* ---------- Qué lleva el QR ---------- */
  function v(id) { var e = d.getElementById(id); return e ? e.value.trim() : ""; }
  function esc(s) { return s.replace(/([\\;,:"])/g, "\\$1"); }
  function contenido() {
    switch (estado.tipo) {
      case "enlace":
        /* Sin "https://" el teléfono lo toma como texto suelto: se agrega solo. */
        var u = v("c-enlace");
        if (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) u = "https://" + u;
        return u;
      case "texto": return v("c-texto");
      case "wifi":
        if (!v("c-red")) return "";
        return "WIFI:T:" + (v("c-clave") ? "WPA" : "nopass") + ";S:" + esc(v("c-red")) + ";" + (v("c-clave") ? "P:" + esc(v("c-clave")) + ";" : "") + ";";
      case "contacto":
        if (!v("c-nombre") && !v("c-tel") && !v("c-mail")) return "";
        return ["BEGIN:VCARD", "VERSION:3.0", "FN:" + v("c-nombre"), v("c-tel") ? "TEL:" + v("c-tel") : "", v("c-mail") ? "EMAIL:" + v("c-mail") : "", v("c-empresa") ? "ORG:" + v("c-empresa") : "", "END:VCARD"].filter(Boolean).join("\n");
      case "correo":
        if (!v("c-para")) return "";
        return "mailto:" + v("c-para") + (v("c-asunto") ? "?subject=" + encodeURIComponent(v("c-asunto")) : "");
    }
    return "";
  }

  /* ---------- Dibujo propio a partir de la matriz de cuadritos ---------- */
  var caja = d.getElementById("codigo"), dPng = d.getElementById("d-png"), dSvg = d.getElementById("d-svg");

  function svgDe(m) {
    var n = m.pixx, mg = estado.margen, t = n + mg * 2, p = "";
    for (var y = 0; y < m.pixy; y++) for (var x = 0; x < n; x++)
      if (m.pixs[y * n + x]) p += "M" + (x + mg) + " " + (y + mg) + "h1v1h-1z";
    var fondo = estado.fondo === "transparent" ? "" : '<rect width="' + t + '" height="' + t + '" fill="' + estado.fondo + '"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + t + " " + t + '" shape-rendering="crispEdges">' + fondo + '<path fill="' + estado.frente + '" d="' + p + '"/></svg>';
  }

  function dibujar() {
    var texto = contenido();
    if (!texto || !window.bwipjs) {
      estado.matriz = null;
      caja.classList.add("vacio");
      caja.innerHTML = '<p class="gen-espera">El código aparece acá mientras escribís.</p>';
      dPng.disabled = dSvg.disabled = true;
      return;
    }
    try {
      var r = bwipjs.raw("qrcode", texto, "eclevel=M")[0];
      estado.matriz = r;
      caja.classList.remove("vacio");
      caja.innerHTML = svgDe(r);
      dPng.disabled = dSvg.disabled = false;
    } catch (e) {
      estado.matriz = null;
      caja.classList.add("vacio");
      caja.innerHTML = '<p class="gen-espera">Es demasiado largo para un QR. Acortalo un poco.</p>';
      dPng.disabled = dSvg.disabled = true;
    }
  }

  /* ---------- Descargas ---------- */
  function bajar(blob, nombre) {
    var a = d.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    d.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  dSvg.addEventListener("click", function () {
    if (estado.matriz) bajar(new Blob([svgDe(estado.matriz)], { type: "image/svg+xml" }), "codigo-qr.svg");
  });
  dPng.addEventListener("click", function () {
    var m = estado.matriz; if (!m) return;
    var n = m.pixx, t = n + estado.margen * 2, lado = estado.tamano, c = d.createElement("canvas");
    c.width = c.height = lado;
    var g = c.getContext("2d"), k = lado / t;
    if (estado.fondo !== "transparent") { g.fillStyle = estado.fondo; g.fillRect(0, 0, lado, lado); }
    g.fillStyle = estado.frente;
    for (var y = 0; y < m.pixy; y++) for (var x = 0; x < n; x++)
      if (m.pixs[y * n + x]) g.fillRect(Math.floor((x + estado.margen) * k), Math.floor((y + estado.margen) * k), Math.ceil(k), Math.ceil(k));
    c.toBlob(function (b) { bajar(b, "codigo-qr.png"); }, "image/png");
  });

  /* La librería llega con "defer": cuando está, dibuja lo que ya haya escrito. */
  window.addEventListener("load", dibujar);
})();
