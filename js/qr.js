(function() {
  "use strict";
  var d = document, raiz = d.documentElement;
  var estado = {
    tipo: "enlace",
    frente: "#2A2723",
    fondo: "#FFFFFF",
    margen: 4,
    tamano: 1e3,
    matriz: null,
    logo: null,
    logoImg: null,
    logoForma: 0,
    logoBorde: 0,
    logoTam: 90
  };
  Signo.muestras(d.querySelector('[data-color="frente"]'), Signo.FRENTES, estado.frente, function(c) {
    estado.frente = c;
    dibujar();
  });
  Signo.muestras(d.querySelector('[data-color="fondo"]'), Signo.FONDOS, estado.fondo, function(c) {
    estado.fondo = c;
    dibujar();
  });
  d.querySelectorAll(".h-opciones .desp").forEach(function(dp) {
    Signo.desp(dp, function(v) {
      estado[dp.dataset.op] = Number(v);
      dibujar();
    });
  });
  d.querySelectorAll(".gen-tipos button").forEach(function(b) {
    b.addEventListener("click", function() {
      estado.tipo = b.dataset.tipo;
      d.querySelectorAll(".gen-tipos button").forEach(function(x) {
        x.setAttribute("aria-selected", String(x === b));
      });
      d.querySelectorAll(".gen-panel").forEach(function(p) {
        p.classList.toggle("activo", p.dataset.panel === estado.tipo);
      });
      dibujar();
    });
  });
  d.querySelectorAll(".gen-panel input, .gen-panel textarea, #c-lote").forEach(function(c) {
    c.addEventListener("input", dibujar);
  });
  function v(id) {
    var e = d.getElementById(id);
    return e ? e.value.trim() : "";
  }
  function esc(s) {
    return s.replace(/([\\;,:"])/g, "\\$1");
  }
  var LOTE = d.documentElement.dataset.modo === "lote";
  function renglones() {
    return v("c-lote").split(/\r?\n/).map(function(x) {
      return x.trim();
    }).filter(Boolean).map(function(x) {
      return /^[^\s:\/@]+\.[a-z]{2,}(\/\S*)?$/i.test(x) ? "https://" + x : x;
    });
  }
  function contenido() {
    if (LOTE) return renglones()[0] || "";
    switch (estado.tipo) {
     case "enlace":
      var u = v("c-enlace");
      if (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) u = "https://" + u;
      return u;

     case "texto":
      return v("c-texto");

     case "wifi":
      if (!v("c-red")) return "";
      return "WIFI:T:" + (v("c-clave") ? "WPA" : "nopass") + ";S:" + esc(v("c-red")) + ";" + (v("c-clave") ? "P:" + esc(v("c-clave")) + ";" : "") + ";";

     case "contacto":
      if (!v("c-nombre") && !v("c-tel") && !v("c-mail")) return "";
      return [ "BEGIN:VCARD", "VERSION:3.0", "N:;" + v("c-nombre") + ";;;", "FN:" + v("c-nombre"), v("c-tel") ? "TEL:" + v("c-tel") : "", v("c-mail") ? "EMAIL:" + v("c-mail") : "", v("c-empresa") ? "ORG:" + v("c-empresa") : "", "END:VCARD" ].filter(Boolean).join("\n");

     case "correo":
      if (!v("c-para")) return "";
      return "mailto:" + v("c-para") + (v("c-asunto") ? "?subject=" + encodeURIComponent(v("c-asunto")) : "");
    }
    return "";
  }
  function cajaLogo(t) {
    var lado = t - estado.margen * 2, P = lado * .22 * 1.24, img = estado.logoImg, f = estado.logoTam / 100, G = .35;
    var Q = (P - (estado.logoBorde === 1 ? 2 * G : 0)) * f;
    var r = img.width / img.height, w = r >= 1 ? Q : Q * r, h = r >= 1 ? Q / r : Q;
    var circ = estado.logoForma === 1, pw = circ ? P : w + (P - Q), ph = circ ? P : h + (P - Q);
    return {
      x: (t - w) / 2,
      y: (t - h) / 2,
      w: w,
      h: h,
      px: (t - pw) / 2,
      py: (t - ph) / 2,
      pw: pw,
      ph: ph,
      circ: circ,
      borde: estado.logoBorde === 1,
      cx: t / 2,
      R: P / 2,
      g: G
    };
  }
  function logoSvg(t) {
    if (!estado.logo) return "";
    var k = cajaLogo(t), f = estado.fondo === "transparent" ? "#FFFFFF" : estado.fondo;
    var trazo = k.borde ? ' stroke="' + estado.frente + '" stroke-width="' + k.g + '"' : "";
    var placa = k.circ ? '<circle cx="' + k.cx + '" cy="' + k.cx + '" r="' + (k.R - (k.borde ? k.g / 2 : 0)) + '" fill="' + f + '"' + trazo + "/>" : '<rect x="' + (k.px + (k.borde ? k.g / 2 : 0)) + '" y="' + (k.py + (k.borde ? k.g / 2 : 0)) + '" width="' + (k.pw - (k.borde ? k.g : 0)) + '" height="' + (k.ph - (k.borde ? k.g : 0)) + '" rx="' + Math.min(k.pw, k.ph) * .12 + '" fill="' + f + '"' + trazo + "/>";
    var recorte = k.circ ? '<clipPath id="logo-circ"><circle cx="' + k.cx + '" cy="' + k.cx + '" r="' + (k.R - (k.borde ? k.g : 0)) + '"/></clipPath>' : "";
    return placa + recorte + '<image href="' + estado.logo + '" x="' + k.x + '" y="' + k.y + '" width="' + k.w + '" height="' + k.h + '" preserveAspectRatio="xMidYMid meet"' + (k.circ ? ' clip-path="url(#logo-circ)"' : "") + "/>";
  }
  function sinMargen(img) {
    var c = d.createElement("canvas"), W = c.width = img.naturalWidth, H = c.height = img.naturalHeight, g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    var a;
    try {
      a = g.getImageData(0, 0, W, H).data;
    } catch (e) {
      return null;
    }
    var x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (a[(y * W + x) * 4 + 3] > 8) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (x1 < 0 || x0 === 0 && y0 === 0 && x1 === W - 1 && y1 === H - 1) return null;
    var o = d.createElement("canvas");
    o.width = x1 - x0 + 1;
    o.height = y1 - y0 + 1;
    o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o.toDataURL("image/png");
  }
  var eLogo = d.getElementById("logo-archivo"), bLogo = d.getElementById("logo-elegir"), qLogo = d.getElementById("logo-quitar"), nLogo = d.getElementById("logo-nombre"), aLogo = d.getElementById("logo-ajustes");
  if (bLogo) {
    bLogo.addEventListener("click", function() {
      eLogo.click();
    });
    eLogo.addEventListener("change", function() {
      var f = eLogo.files[0];
      if (!f) return;
      var lector = new FileReader;
      lector.onload = function() {
        var img = new Image;
        img.onload = function() {
          var recortado = sinMargen(img);
          if (recortado) {
            var i2 = new Image;
            i2.onload = function() {
              listo(recortado, i2);
            };
            i2.src = recortado;
          } else listo(lector.result, img);
        };
        img.src = lector.result;
        function listo(url, im) {
          Signo.conLogo = true;
          estado.logo = url;
          estado.logoImg = im;
          nLogo.textContent = f.name;
          qLogo.hidden = false;
          if (aLogo) aLogo.hidden = false;
          dibujar();
        }
      };
      lector.readAsDataURL(f);
      eLogo.value = "";
    });
    qLogo.addEventListener("click", function() {
      Signo.conLogo = false;
      estado.logo = estado.logoImg = null;
      nLogo.textContent = "Ninguno";
      qLogo.hidden = true;
      if (aLogo) aLogo.hidden = true;
      dibujar();
    });
  }
  var caja = d.getElementById("codigo"), dPng = d.getElementById("d-png"), dSvg = d.getElementById("d-svg");
  function svgDe(m) {
    var n = m.pixx, mg = estado.margen, t = n + mg * 2, p = "";
    for (var y = 0; y < m.pixy; y++) for (var x = 0; x < n; x++) if (m.pixs[y * n + x]) p += "M" + (x + mg) + " " + (y + mg) + "h1v1h-1z";
    var fondo = estado.fondo === "transparent" ? "" : '<rect width="' + t + '" height="' + t + '" fill="' + estado.fondo + '"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + t + " " + t + '" shape-rendering="crispEdges">' + fondo + '<path fill="' + estado.frente + '" d="' + p + '"/>' + logoSvg(t) + "</svg>";
  }
  function dibujar() {
    var texto = contenido();
    if (!texto || !window.bwipjs) {
      estado.matriz = null;
      caja.classList.add("vacio");
      caja.innerHTML = '<p class="gen-espera">' + (LOTE ? "Acá aparece el primero de la lista." : "El código aparece acá mientras escribís.") + "</p>";
      dPng.disabled = dSvg.disabled = true;
      return;
    }
    if (LOTE) {
      var n = renglones().length;
      d.getElementById("lote-cuenta").textContent = n === 1 ? "1 QR" : n + " QR";
    }
    try {
      var r = bwipjs.raw("qrcode", texto, estado.logo ? "eclevel=H" : "eclevel=M")[0];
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
  function redondeado(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  dSvg.addEventListener("click", function() {
    if (LOTE) return zipLote("svg");
    if (estado.matriz) Signo.contar({
      accion: "descargar",
      resultado: "bien",
      formato: "svg",
      n: 1
    });
    if (estado.matriz) Signo.bajar(new Blob([ svgDe(estado.matriz) ], {
      type: "image/svg+xml"
    }), "codigo-qr.svg");
  });
  function pngDe(m, alListo) {
    var n = m.pixx, t = n + estado.margen * 2, lado = estado.tamano, c = d.createElement("canvas");
    c.width = c.height = lado;
    var g = c.getContext("2d"), k = lado / t;
    if (estado.fondo !== "transparent") {
      g.fillStyle = estado.fondo;
      g.fillRect(0, 0, lado, lado);
    }
    g.fillStyle = estado.frente;
    for (var y = 0; y < m.pixy; y++) for (var x = 0; x < n; x++) if (m.pixs[y * n + x]) g.fillRect(Math.floor((x + estado.margen) * k), Math.floor((y + estado.margen) * k), Math.ceil(k), Math.ceil(k));
    if (estado.logo) {
      var kk = cajaLogo(t);
      var e = kk.borde ? kk.g * k : 0;
      g.fillStyle = estado.fondo === "transparent" ? "#FFFFFF" : estado.fondo;
      if (kk.circ) {
        g.beginPath();
        g.arc(kk.cx * k, kk.cx * k, kk.R * k - e / 2, 0, Math.PI * 2);
      } else redondeado(g, kk.px * k + e / 2, kk.py * k + e / 2, kk.pw * k - e, kk.ph * k - e, Math.min(kk.pw, kk.ph) * k * .12);
      g.fill();
      if (e) {
        g.lineWidth = e;
        g.strokeStyle = estado.frente;
        g.stroke();
      }
      g.save();
      if (kk.circ) {
        g.beginPath();
        g.arc(kk.cx * k, kk.cx * k, kk.R * k - e, 0, Math.PI * 2);
        g.clip();
      }
      g.imageSmoothingQuality = "high";
      g.drawImage(estado.logoImg, kk.x * k, kk.y * k, kk.w * k, kk.h * k);
      g.restore();
    }
    c.toBlob(alListo, "image/png");
  }
  function matrizDe(texto) {
    return bwipjs.raw("qrcode", texto, estado.logo ? "eclevel=H" : "eclevel=M")[0];
  }
  function nombreLote(i, texto) {
    var base = texto.replace(/^[a-z]+:\/\//i, "").replace(/[^A-Za-z0-9áéíóúñÁÉÍÓÚÑ._-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
    return String(i + 1).padStart(3, "0") + "-" + (base || "qr");
  }
  function zipLote(ext) {
    var lista = renglones();
    if (!lista.length) return;
    var capa = Signo.espera(), corte = false, archivos = {}, i = 0;
    capa.alCancelar(function() {
      corte = true;
      capa.cerrar();
      Signo.contar({
        accion: "descargar",
        resultado: "cancelado",
        n: lista.length
      });
    });
    function siguiente() {
      if (corte) return;
      if (i >= lista.length) {
        capa.texto("Armando el ZIP…");
        setTimeout(function() {
          if (corte) return;
          var zip = fflate.zipSync(archivos, {
            level: 0
          });
          capa.cerrar();
          Signo.contar({
            accion: "descargar",
            resultado: "bien",
            formato: "zip-" + ext,
            n: lista.length
          });
          Signo.bajar(new Blob([ zip ], {
            type: "application/zip"
          }), "codigos-qr.zip");
        }, 30);
        return;
      }
      capa.texto("QR " + (i + 1) + " de " + lista.length + ".");
      var m, nombre = nombreLote(i, lista[i]);
      try {
        m = matrizDe(lista[i]);
      } catch (e) {
        i++;
        return setTimeout(siguiente, 0);
      }
      if (ext === "svg") {
        archivos[nombre + ".svg"] = fflate.strToU8(svgDe(m));
        i++;
        setTimeout(siguiente, 0);
      } else {
        pngDe(m, function(b) {
          b.arrayBuffer().then(function(ab) {
            archivos[nombre + ".png"] = new Uint8Array(ab);
            i++;
            siguiente();
          });
        });
      }
    }
    siguiente();
  }
  dPng.addEventListener("click", function() {
    if (LOTE) return zipLote("png");
    if (estado.matriz) {
      Signo.contar({
        accion: "descargar",
        resultado: "bien",
        formato: "png",
        n: 1
      });
      pngDe(estado.matriz, function(b) {
        Signo.bajar(b, "codigo-qr.png");
      });
    }
  });
  var inicial = d.documentElement.dataset.tipo;
  if (inicial) {
    var bi = d.querySelector('.gen-tipos [data-tipo="' + inicial + '"]');
    if (bi) bi.click();
  }
  window.addEventListener("load", dibujar);
})();