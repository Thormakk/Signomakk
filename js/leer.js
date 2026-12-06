(function() {
  "use strict";
  var d = document;
  var SOLO_QR = d.documentElement.dataset.leer === "qr";
  var zona = d.getElementById("zona"), entrada = d.getElementById("selector"), vista = d.getElementById("lector-vista"), video = d.getElementById("lector-video"), estadoTxt = d.getElementById("estado"), lista = d.getElementById("leidos");
  var listo = null, flujo = null, buscando = false;
  function lector() {
    if (!listo) {
      ZXingWASM.prepareZXingModule({
        overrides: window.SIGNO_WASM ? {
          wasmBinary: Uint8Array.from(atob(window.SIGNO_WASM), function(c) {
            return c.charCodeAt(0);
          })
        } : {
          locateFile: function(p, pre) {
            return p.endsWith(".wasm") ? "/vendor/zxing/" + p : pre + p;
          }
        },
        fireImmediately: true
      });
      listo = Promise.resolve();
    }
    return listo;
  }
  var OPC = {
    tryHarder: true,
    maxNumberOfSymbols: 8,
    formats: []
  };
  var NOMBRES = {
    QRCode: "QR",
    MicroQRCode: "Micro QR",
    rMQRCode: "rMQR",
    EAN13: "EAN-13",
    EAN8: "EAN-8",
    UPCA: "UPC-A",
    UPCE: "UPC-E",
    Code128: "Code 128",
    Code39: "Code 39",
    Code93: "Code 93",
    ITF: "ITF",
    Codabar: "Codabar",
    DataMatrix: "Data Matrix",
    PDF417: "PDF417",
    Aztec: "Aztec",
    MaxiCode: "MaxiCode",
    DataBar: "DataBar",
    DataBarExpanded: "DataBar Expanded",
    DataBarLimited: "DataBar Limited",
    DXFilmEdge: "DX"
  };
  function T(s) {
    return window.TR ? window.TR(s) : s;
  }
  function estado(t) {
    estadoTxt.textContent = t || "";
  }
  var vistos = {};
  function mostrar(res) {
    var nuevos = 0;
    res.forEach(function(r) {
      if (!r.isValid || !r.text) return;
      var clave = r.format + "|" + r.text;
      if (vistos[clave]) return;
      vistos[clave] = 1;
      nuevos++;
      var li = d.createElement("li"), cab = d.createElement("p"), txt = d.createElement("p"), acc = d.createElement("p");
      cab.className = "leido-tipo";
      cab.textContent = NOMBRES[r.format] || r.format;
      txt.className = "leido-texto";
      txt.setAttribute("data-no-traducir", "");
      txt.textContent = describir(r.text);
      acc.className = "leido-acciones";
      var copiar = d.createElement("button");
      copiar.type = "button";
      copiar.textContent = "Copiar";
      copiar.addEventListener("click", function() {
        navigator.clipboard.writeText(r.text).then(function() {
          copiar.textContent = "Copiado";
          setTimeout(function() {
            copiar.textContent = "Copiar";
          }, 1600);
        });
      });
      acc.appendChild(copiar);
      if (/^https?:\/\/\S+$/i.test(r.text)) {
        var abrir = d.createElement("a");
        abrir.href = r.text;
        abrir.target = "_blank";
        abrir.rel = "noopener noreferrer nofollow";
        abrir.textContent = "Abrir el enlace";
        acc.appendChild(abrir);
      }
      li.appendChild(cab);
      li.appendChild(txt);
      li.appendChild(acc);
      lista.insertBefore(li, lista.firstChild);
    });
    lista.hidden = !lista.children.length;
    return nuevos;
  }
  function describir(t) {
    var w = /^WIFI:/i.test(t) && t;
    if (w) {
      var red = (/[;:]S:((?:\\.|[^;])*)/.exec(w) || [])[1] || "", clave = (/[;:]P:((?:\\.|[^;])*)/.exec(w) || [])[1] || "";
      var sin = function(x) {
        return x.replace(/\\(.)/g, "$1");
      };
      return "Wifi · " + T("Red") + ": " + sin(red) + (clave ? " · " + T("Contraseña") + ": " + sin(clave) : " · " + T("Sin contraseña"));
    }
    if (/^BEGIN:VCARD/i.test(t)) {
      var fn = (/^FN:(.*)$/im.exec(t) || [])[1], tel = (/^TEL[^:]*:(.*)$/im.exec(t) || [])[1], mail = (/^EMAIL[^:]*:(.*)$/im.exec(t) || [])[1];
      return T("Contacto") + " · " + [ fn, tel, mail ].filter(Boolean).join(" · ");
    }
    return t;
  }
  function leerArchivo(f) {
    if (!f || !/^image\//.test(f.type)) {
      estado("Eso no es una imagen. Probá con una foto o una captura.");
      return;
    }
    estado("Leyendo…");
    lector().then(function() {
      return ZXingWASM.readBarcodes(f, OPC);
    }).then(function(r) {
      var n = mostrar(r);
      Signo.contar({
        accion: "leer",
        resultado: r.length ? "bien" : "nada",
        via: "imagen",
        n: r.length
      });
      estado(r.length ? n ? "" : "Ese código ya está en la lista." : "No se encontró ningún código en la imagen. Probá con una más nítida o más cerca.");
    }).catch(function() {
      estado("No se pudo leer la imagen.");
    });
  }
  d.querySelectorAll("[data-elegir]").forEach(function(b) {
    b.addEventListener("click", function() {
      entrada.click();
    });
  });
  entrada.addEventListener("change", function() {
    Array.prototype.forEach.call(entrada.files, leerArchivo);
    entrada.value = "";
  });
  zona.addEventListener("dragover", function(e) {
    e.preventDefault();
    zona.classList.add("arrastrando");
  });
  zona.addEventListener("dragleave", function() {
    zona.classList.remove("arrastrando");
  });
  zona.addEventListener("drop", function(e) {
    e.preventDefault();
    zona.classList.remove("arrastrando");
    Array.prototype.forEach.call(e.dataTransfer.files, leerArchivo);
  });
  d.addEventListener("paste", function(e) {
    var it = Array.prototype.find.call(e.clipboardData ? e.clipboardData.items : [], function(x) {
      return x.kind === "file" && /^image\//.test(x.type);
    });
    if (it) {
      e.preventDefault();
      leerArchivo(it.getAsFile());
    }
  });
  var lienzo = d.createElement("canvas"), ctx = lienzo.getContext("2d", {
    willReadFrequently: true
  });
  function detener() {
    buscando = false;
    if (flujo) flujo.getTracks().forEach(function(t) {
      t.stop();
    });
    flujo = null;
    video.srcObject = null;
    vista.hidden = true;
    zona.classList.remove("en-vivo");
  }
  function buscar(desdePantalla) {
    buscando = true;
    var inicio = Date.now();
    (function paso() {
      if (!buscando) return;
      if (video.readyState >= 2 && video.videoWidth) {
        lienzo.width = video.videoWidth;
        lienzo.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);
        var img = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
        ZXingWASM.readBarcodes(img, OPC).then(function(r) {
          if (r.some(function(x) {
            return x.isValid;
          })) {
            mostrar(r);
            estado("");
            detener();
            Signo.contar({
              accion: "leer",
              resultado: "bien",
              via: desdePantalla ? "pantalla" : "camara",
              n: r.length
            });
            return;
          }
          if (desdePantalla && Date.now() - inicio > 8e3) {
            Signo.contar({
              accion: "leer",
              resultado: "nada",
              via: "pantalla"
            });
            estado("No se encontró ningún código en esa ventana. Fijate que se vea entero.");
            detener();
            return;
          }
          setTimeout(paso, 180);
        });
      } else setTimeout(paso, 120);
    })();
  }
  function enVivo(promesa, desdePantalla) {
    detener();
    lector().then(function() {
      return promesa;
    }).then(function(s) {
      flujo = s;
      video.srcObject = s;
      vista.hidden = false;
      zona.classList.add("en-vivo");
      s.getVideoTracks()[0].addEventListener("ended", detener);
      return video.play();
    }).then(function() {
      estado(desdePantalla ? "Buscando el código en la ventana elegida…" : "Apuntá la cámara al código.");
      buscar(desdePantalla);
    }).catch(function(e) {
      detener();
      estado(e && e.name === "NotAllowedError" ? "No se dio permiso. Podés probar de nuevo cuando quieras." : "No se pudo abrir. Probá soltando una imagen.");
    });
  }
  var bPantalla = d.getElementById("leer-pantalla"), bCamara = d.getElementById("leer-camara"), bParar = d.getElementById("lector-parar");
  if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && !matchMedia("(pointer: coarse)").matches) {
    bPantalla.hidden = false;
    bPantalla.addEventListener("click", function() {
      enVivo(navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false
      }), true);
    });
  }
  if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
    navigator.mediaDevices.enumerateDevices().then(function(l) {
      if (l.some(function(x) {
        return x.kind === "videoinput";
      })) {
        bCamara.hidden = false;
        bCamara.addEventListener("click", function() {
          enVivo(navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: {
                ideal: "environment"
              },
              width: {
                ideal: 1280
              }
            },
            audio: false
          }), false);
        });
      }
    });
  }
  bParar.addEventListener("click", function() {
    detener();
    estado("");
  });
  window.addEventListener("pagehide", detener);
})();