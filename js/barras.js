(function() {
  "use strict";
  var d = document;
  var TIPOS = {
    ean13: {
      bcid: "ean13",
      nums: [ 12, 13 ],
      nota: "Productos en comercios, en casi todo el mundo. 12 números; el 13.º (de control) se calcula solo.",
      ej: "590123412345"
    },
    upca: {
      bcid: "upca",
      nums: [ 11, 12 ],
      nota: "Productos en comercios de Estados Unidos y Canadá. 11 números; el 12.º (de control) se calcula solo.",
      ej: "03600029145"
    },
    code128: {
      bcid: "code128",
      nota: "Envíos, depósitos e inventario. Letras, números y símbolos.",
      ej: "ABC-123"
    },
    code39: {
      bcid: "code39",
      nota: "Industria y credenciales. Mayúsculas, números, espacio y - . $ / + %.",
      ej: "ABC 123"
    },
    itf14: {
      bcid: "itf14",
      nums: [ 13, 14 ],
      nota: "Cajas y bultos. 13 números; el 14.º (de control) se calcula solo.",
      ej: "1540014128876"
    },
    isbn: {
      bcid: "ean13",
      nums: [ 12, 13 ],
      isbn: true,
      nota: "Libros. El ISBN de 13 números (empieza con 978 o 979; el último se calcula solo) o el viejo de 10, que se pasa solo al de 13.",
      ej: "978156581231"
    },
    datamatrix: {
      bcid: "datamatrix",
      nota: "Código cuadrado para piezas chicas, medicamentos y electrónica. Cualquier texto.",
      ej: "Lote 2026-12"
    }
  };
  var estado = {
    tipo: "ean13",
    frente: "#2A2723",
    fondo: "#FFFFFF",
    altura: 1,
    texto: 1,
    escala: 4,
    listo: null
  };
  var campo = d.getElementById("c-valor"), nota = d.getElementById("nota-tipo"), aviso = d.getElementById("aviso");
  var caja = d.getElementById("codigo"), dPng = d.getElementById("d-png"), dSvg = d.getElementById("d-svg");
  function control(num) {
    var s = 0, n = num.length;
    for (var i = 0; i < n; i++) s += Number(num[n - 1 - i]) * (i % 2 === 0 ? 3 : 1);
    return String((10 - s % 10) % 10);
  }
  function revisar(texto) {
    if (LOTE && texto === undefined) {
      var l = renglones(), malos = [], primero = null;
      l.forEach(function(x, i) {
        var r = revisar(x);
        if (r.error) malos.push(i + 1); else if (!primero) primero = r.texto;
      });
      d.getElementById("lote-cuenta").textContent = (l.length === 1 ? "1 código" : l.length + " códigos") + (malos.length ? " · " + malos.length + " con errores" : "");
      if (malos.length) return {
        texto: primero,
        error: "Revisá " + (malos.length === 1 ? "el renglón " : "los renglones ") + malos.slice(0, 8).join(", ") + (malos.length > 8 ? "…" : "") + (malos.length === 1 ? ": no cumple las reglas del tipo elegido. Se saltea al armar el ZIP." : ": no cumplen las reglas del tipo elegido. Se saltean al armar el ZIP.")
      };
      return {
        texto: primero
      };
    }
    var t = TIPOS[estado.tipo], v = (texto === undefined ? campo.value : texto).trim();
    if (!v) return {};
    if (t.nums) {
      v = v.replace(/[\s-]/g, "");
      if (t.isbn && /^\d{9}[\dXx]$/.test(v)) {
        var sum = 0;
        for (var k = 0; k < 9; k++) sum += Number(v[k]) * (10 - k);
        var c10 = (11 - sum % 11) % 11, esp = c10 === 10 ? "X" : String(c10);
        if (v[9].toUpperCase() !== esp) return {
          error: "El último número (de control) del ISBN de 10 no coincide: debería ser " + esp + "."
        };
        v = "978" + v.slice(0, 9);
      }
      if (!/^\d+$/.test(v)) return {
        error: "Solo números."
      };
      if (t.isbn && !/^97[89]/.test(v)) return {
        error: "El ISBN de 13 números empieza con 978 o 979."
      };
      var corto = t.nums[0], largo = t.nums[1];
      if (v.length < corto) return {
        error: "Faltan números: van " + corto + " (escribiste " + v.length + ")."
      };
      if (v.length > largo) return {
        error: "Sobran números: van " + corto + " o " + largo + " (escribiste " + v.length + ")."
      };
      var base = v.slice(0, corto), dc = control(base);
      if (v.length === largo && v[corto] !== dc) return {
        error: "El último número (de control) no coincide: debería ser " + dc + ". Revisá el número o borrá el último y se calcula solo."
      };
      return {
        texto: base + dc
      };
    }
    if (estado.tipo === "code39") {
      v = v.toUpperCase();
      if (!/^[A-Z0-9 \-.$\/+%]+$/.test(v)) return {
        error: "Code 39 acepta solo mayúsculas, números, espacio y - . $ / + %."
      };
    }
    return {
      texto: v
    };
  }
  function opciones(texto) {
    var t = TIPOS[estado.tipo], dos = t.bcid === "datamatrix";
    var o = {
      bcid: t.bcid,
      text: texto,
      scale: 2,
      barcolor: estado.frente.slice(1),
      textcolor: estado.frente.slice(1),
      paddingwidth: 8,
      paddingheight: 8
    };
    if (!dos) {
      o.height = [ 8, 12, 18 ][estado.altura];
      o.includetext = !!estado.texto;
      if (!/^(ean13|upca)$/.test(t.bcid)) o.textxalign = "center";
      if (t.bcid === "itf14") {
        o.showborder = true;
        o.borderwidth = 2;
      }
    }
    if (estado.fondo !== "transparent") o.backgroundcolor = estado.fondo.slice(1);
    return o;
  }
  function opcionesVisibles() {
    var dos = estado.tipo === "datamatrix";
    d.querySelectorAll('[data-op="altura"], [data-op="texto"]').forEach(function(x) {
      x.hidden = dos;
    });
  }
  function dibujar() {
    opcionesVisibles();
    var r = revisar();
    nota.textContent = TIPOS[estado.tipo].nota;
    aviso.textContent = r.error || "";
    aviso.hidden = !r.error;
    if (!r.texto || !window.bwipjs) {
      estado.listo = null;
      caja.classList.add("vacio");
      caja.innerHTML = '<p class="gen-espera">El código aparece acá mientras escribís.</p>';
      dPng.disabled = dSvg.disabled = true;
      return;
    }
    try {
      caja.innerHTML = bwipjs.toSVG(opciones(r.texto));
      caja.classList.remove("vacio");
      estado.listo = r.texto;
      dPng.disabled = dSvg.disabled = false;
    } catch (e) {
      estado.listo = null;
      caja.classList.add("vacio");
      caja.innerHTML = '<p class="gen-espera">No se puede armar con ese contenido.</p>';
      dPng.disabled = dSvg.disabled = true;
    }
  }
  var LOTE = d.documentElement.dataset.modo === "lote";
  function renglones() {
    return campo.value.split(/\r?\n/).map(function(x) {
      return x.trim();
    }).filter(Boolean);
  }
  Signo.desp(d.querySelector('[data-op="tipo"]'), function(v) {
    estado.tipo = v;
    if (!LOTE) campo.placeholder = "Por ejemplo: " + TIPOS[v].ej;
    campo.inputMode = TIPOS[v].nums ? "numeric" : "text";
    dibujar();
  });
  campo.addEventListener("input", dibujar);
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
  function nombre(ext) {
    return "codigo-" + estado.tipo + "-" + estado.listo.replace(/[^A-Za-z0-9-]+/g, "_").slice(0, 40) + "." + ext;
  }
  function zipLote(ext) {
    var l = renglones(), capa = Signo.espera(), corte = false, archivos = {}, i = 0, n = 0;
    capa.alCancelar(function() {
      corte = true;
      capa.cerrar();
    });
    function siguiente() {
      if (corte) return;
      if (i >= l.length) {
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
            n: l.length
          });
          Signo.bajar(new Blob([ zip ], {
            type: "application/zip"
          }), "codigos-de-barras.zip");
        }, 30);
        return;
      }
      capa.texto("Código " + (i + 1) + " de " + l.length + ".");
      var r = revisar(l[i]), nom = String(i + 1).padStart(3, "0") + "-" + (r.texto || "").replace(/[^A-Za-z0-9-]+/g, "_").slice(0, 40);
      if (r.error || !r.texto) {
        i++;
        return setTimeout(siguiente, 0);
      }
      if (ext === "svg") {
        archivos[nom + ".svg"] = fflate.strToU8(bwipjs.toSVG(opciones(r.texto)));
        i++;
        setTimeout(siguiente, 0);
      } else {
        var c = d.createElement("canvas"), o = opciones(r.texto);
        o.scale = estado.escala;
        bwipjs.toCanvas(c, o);
        c.toBlob(function(b) {
          b.arrayBuffer().then(function(ab) {
            archivos[nom + ".png"] = new Uint8Array(ab);
            i++;
            siguiente();
          });
        }, "image/png");
      }
    }
    siguiente();
  }
  dSvg.addEventListener("click", function() {
    if (LOTE) return zipLote("svg");
    if (estado.listo) Signo.contar({
      accion: "descargar",
      resultado: "bien",
      formato: "svg",
      n: 1
    });
    if (estado.listo) Signo.bajar(new Blob([ bwipjs.toSVG(opciones(estado.listo)) ], {
      type: "image/svg+xml"
    }), nombre("svg"));
  });
  dPng.addEventListener("click", function() {
    if (LOTE) return zipLote("png");
    if (!estado.listo) return;
    Signo.contar({
      accion: "descargar",
      resultado: "bien",
      formato: "png",
      n: 1
    });
    var c = d.createElement("canvas"), o = opciones(estado.listo);
    o.scale = estado.escala;
    bwipjs.toCanvas(c, o);
    c.toBlob(function(b) {
      Signo.bajar(b, nombre("png"));
    }, "image/png");
  });
  var inicial = d.documentElement.dataset.tipo;
  if (inicial && TIPOS[inicial]) {
    var li = d.querySelector('[data-op="tipo"] li[data-v="' + inicial + '"]');
    if (li) li.click();
  }
  window.addEventListener("load", dibujar);
})();