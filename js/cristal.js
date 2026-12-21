// Creme Bureau — selector de idioma ES / EN
(function () {
  "use strict";

  var raiz = document.documentElement;

  var TEXTOS_INTERFAZ = {
    es: { saltar: "Ir al contenido", idiomaBoton: "English" },
    en: { saltar: "Skip to content", idiomaBoton: "Español" }
  };

  function aplicarIdioma(idioma) {
    raiz.lang = idioma;
    raiz.setAttribute("data-lang", idioma);

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      el.hidden = el.getAttribute("data-i18n") !== idioma;
    });

    var textos = TEXTOS_INTERFAZ[idioma];

    var salto = document.querySelector(".salto");
    if (salto) salto.textContent = textos.saltar;

    var botonIdioma = document.getElementById("idioma-btn");
    if (botonIdioma) botonIdioma.textContent = textos.idiomaBoton;

    try {
      localStorage.setItem("cb-idioma", idioma);
    } catch (e) {
      /* almacenamiento no disponible, seguimos sin persistir */
    }
  }

  var idiomaGuardado = "es";
  try {
    idiomaGuardado = localStorage.getItem("cb-idioma") || "es";
  } catch (e) {
    idiomaGuardado = "es";
  }

  aplicarIdioma(idiomaGuardado === "en" ? "en" : "es");

  var botonIdioma = document.getElementById("idioma-btn");
  if (botonIdioma) {
    botonIdioma.addEventListener("click", function () {
      aplicarIdioma(raiz.getAttribute("data-lang") === "es" ? "en" : "es");
    });
  }
})();

// Creme Bureau — fotos: huecos vacíos y fotos ancladas
(function () {
  "use strict";

  /* Si una foto no existe, se marca su hueco como vacío (el CSS lo oculta) */
  function sinFoto(img) {
    var hueco = img.closest(".galeria__foto");
    if (hueco) {
      hueco.classList.add("vacia");
    } else {
      img.style.visibility = "hidden";
    }
  }

  document.querySelectorAll("img").forEach(function (img) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) {
      sinFoto(img);
    } else {
      img.addEventListener("error", function () { sinFoto(img); });
    }
  });

  /* Fotos ancladas: al pinchar una foto de la galería se pega en grande
     en un lugar aleatorio de la pantalla. Se quedan fijas mientras la página
     se desplaza por detrás. Cada una tiene su × para despegarla. */
  var galerias = document.querySelectorAll(".galeria");
  if (!galerias.length) return;

  var esIngles = function () { return document.documentElement.getAttribute("data-lang") === "en"; };
  var capa = 100;          // z-index creciente: la última pinchada queda encima
  var ancladas = [];

  var despejar = document.createElement("button");
  despejar.type = "button";
  despejar.className = "despejar";
  despejar.hidden = true;
  document.body.appendChild(despejar);

  function actualizarDespejar() {
    despejar.hidden = ancladas.length < 2;
    despejar.textContent = esIngles() ? "Clear all" : "Quitar todas";
    despejar.style.zIndex = capa + 1;
  }

  function alFrente(el) {
    capa += 1;
    el.style.zIndex = capa;
    actualizarDespejar();
  }

  function aleatorio(min, max) {
    return min + Math.random() * (max - min);
  }

  function quitar(el) {
    ancladas = ancladas.filter(function (a) { return a !== el; });
    el.remove();
    actualizarDespejar();
  }

  function anclar(img) {
    // Si ya está pegada, solo se trae al frente
    for (var k = 0; k < ancladas.length; k++) {
      if (ancladas[k].dataset.src === img.currentSrc) {
        alFrente(ancladas[k]);
        return;
      }
    }

    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var movil = vw < 640;
    var margen = 10;
    var proporcion = img.naturalHeight / img.naturalWidth || 1.25;

    var ancho = movil ? aleatorio(0.68, 0.86) * vw : aleatorio(0.24, 0.36) * vw;
    var alto = ancho * proporcion;
    var altoMax = vh * 0.82;
    if (alto > altoMax) {
      alto = altoMax;
      ancho = alto / proporcion;
    }

    var x = aleatorio(margen, Math.max(margen, vw - ancho - margen));
    var y = aleatorio(margen, Math.max(margen, vh - alto - margen));

    var el = document.createElement("figure");
    el.className = "anclada";
    el.dataset.src = img.currentSrc;
    el.style.width = Math.round(ancho) + "px";
    el.style.left = Math.round(x) + "px";
    el.style.top = Math.round(y) + "px";

    var foto = document.createElement("img");
    foto.src = img.currentSrc;
    foto.alt = img.alt;

    var cerrar = document.createElement("button");
    cerrar.type = "button";
    cerrar.className = "anclada__cerrar";
    cerrar.textContent = "×";
    cerrar.setAttribute("aria-label", esIngles() ? "Remove photo" : "Quitar foto");

    cerrar.addEventListener("click", function (e) {
      e.stopPropagation();
      quitar(el);
    });
    // Arrastrar con un dedo (o el ratón) y, en el móvil, pellizcar con dos dedos
    // para agrandarla o encogerla mientras se coloca donde cada uno quiera
    var punteros = {};
    var gesto = null;

    function listaPunteros() {
      return Object.keys(punteros).map(function (id) { return punteros[id]; });
    }

    // Guarda el estado de partida; se rehace cada vez que entra o sale un dedo
    function empezarGesto() {
      var p = listaPunteros();
      gesto = {
        izq: parseFloat(el.style.left) || 0,
        arr: parseFloat(el.style.top) || 0,
        ancho: el.offsetWidth,
        x: p[0].x,
        y: p[0].y
      };
      if (p.length > 1) {
        gesto.dist = Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y) || 1;
        gesto.x = (p[0].x + p[1].x) / 2;
        gesto.y = (p[0].y + p[1].y) / 2;
      }
    }

    function mover(ev) {
      if (!punteros[ev.pointerId] || !gesto) return;
      punteros[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var p = listaPunteros();
      var vw = window.innerWidth, vh = window.innerHeight;
      var nx, ny;

      if (p.length > 1 && gesto.dist) {
        var dist = Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y);
        var mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
        var ancho = Math.min(vw * 2.5, Math.max(90, gesto.ancho * dist / gesto.dist));
        var s = ancho / gesto.ancho;
        // El punto de la foto que queda entre los dedos sigue entre los dedos
        nx = mx - (gesto.x - gesto.izq) * s;
        ny = my - (gesto.y - gesto.arr) * s;
        el.style.width = Math.round(ancho) + "px";
      } else {
        nx = gesto.izq + ev.clientX - gesto.x;
        ny = gesto.arr + ev.clientY - gesto.y;
      }
      // Que siempre quede al menos un trozo visible para poder recuperarla
      var w = el.offsetWidth, h = el.offsetHeight;
      nx = Math.min(vw - 40, Math.max(40 - w, nx));
      ny = Math.min(vh - 40, Math.max(40 - h, ny));
      el.style.left = nx + "px";
      el.style.top = ny + "px";
    }

    function soltar(ev) {
      if (!punteros[ev.pointerId]) return;
      delete punteros[ev.pointerId];
      if (listaPunteros().length) {
        empezarGesto();
      } else {
        gesto = null;
        el.classList.remove("anclada--arrastrando");
      }
    }

    el.addEventListener("pointerdown", function (e) {
      alFrente(el);
      if (e.target.closest(".anclada__cerrar, .anclada__tirador")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      punteros[e.pointerId] = { x: e.clientX, y: e.clientY };
      el.classList.add("anclada--arrastrando");
      empezarGesto();
    });
    el.addEventListener("pointermove", mover);
    el.addEventListener("pointerup", soltar);
    el.addEventListener("pointercancel", soltar);

    // En el ordenador: cambiar el tamaño manteniendo fijo el punto (px, py) de la pantalla
    function redimensionar(anchoNuevo, px, py) {
      var vw = window.innerWidth;
      var izq = parseFloat(el.style.left) || 0, arr = parseFloat(el.style.top) || 0;
      var ancho0 = el.offsetWidth;
      var ancho = Math.min(vw * 2.5, Math.max(90, anchoNuevo));
      var s = ancho / ancho0;
      el.style.width = Math.round(ancho) + "px";
      el.style.left = (px - (px - izq) * s) + "px";
      el.style.top = (py - (py - arr) * s) + "px";
    }

    // Pellizco en el trackpad (o Ctrl + rueda): amplía o reduce desde donde está el cursor
    el.addEventListener("wheel", function (e) {
      if (!e.ctrlKey) return;
      e.preventDefault();
      alFrente(el);
      redimensionar(el.offsetWidth * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
    }, { passive: false });

    // Esquina inferior derecha: se arrastra para ampliar o reducir
    var tirador = document.createElement("span");
    tirador.className = "anclada__tirador";
    tirador.setAttribute("aria-hidden", "true");
    tirador.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      alFrente(el);
      var inicioX = e.clientX;
      var ancho0 = el.offsetWidth;
      var izq = parseFloat(el.style.left) || 0, arr = parseFloat(el.style.top) || 0;
      el.classList.add("anclada--redimensionando");
      try { tirador.setPointerCapture(e.pointerId); } catch (err) {}
      function estirar(ev) {
        redimensionar(ancho0 + ev.clientX - inicioX, izq, arr);
      }
      function acabar() {
        el.classList.remove("anclada--redimensionando");
        tirador.removeEventListener("pointermove", estirar);
        tirador.removeEventListener("pointerup", acabar);
        tirador.removeEventListener("pointercancel", acabar);
      }
      tirador.addEventListener("pointermove", estirar);
      tirador.addEventListener("pointerup", acabar);
      tirador.addEventListener("pointercancel", acabar);
    });

    el.appendChild(foto);
    el.appendChild(cerrar);
    el.appendChild(tirador);
    document.body.appendChild(el);
    ancladas.push(el);
    alFrente(el);
  }

  galerias.forEach(function (galeria) {
    galeria.querySelectorAll(".galeria__foto").forEach(function (hueco) {
      hueco.tabIndex = 0;
      function activar() {
        if (hueco.classList.contains("vacia")) return;
        var img = hueco.querySelector("img");
        if (!img.complete || !img.naturalWidth) return;
        anclar(img);
      }
      hueco.addEventListener("click", activar);
      hueco.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activar(); }
      });
    });
  });

  despejar.addEventListener("click", function () {
    ancladas.slice().forEach(quitar);
  });

  // Esc despega la última foto anclada
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !ancladas.length) return;
    var ultima = ancladas.reduce(function (a, b) {
      return Number(a.style.zIndex) > Number(b.style.zIndex) ? a : b;
    });
    quitar(ultima);
  });
})();

// Creme Bureau — About: línea de tiempo del Project Journey.
// Al tocar (móvil) o pulsar una fase se abre su descripción; las demás se cierran.
(function () {
  "use strict";
  document.querySelectorAll(".linea-tiempo").forEach(function (linea) {
    var hitos = linea.querySelectorAll(".hito");
    hitos.forEach(function (hito) {
      var boton = hito.querySelector(".hito__punto");
      boton.addEventListener("click", function () {
        var abrir = !hito.classList.contains("hito--abierto");
        hitos.forEach(function (h) {
          h.classList.remove("hito--abierto");
          h.querySelector(".hito__punto").setAttribute("aria-expanded", "false");
        });
        if (abrir) {
          hito.classList.add("hito--abierto");
          boton.setAttribute("aria-expanded", "true");
        }
      });
    });
  });
})();

// Creme Bureau — Contacto: envío del formulario sin salir de la página (FormSubmit)
(function () {
  "use strict";
  // PDF de servicios: si todavía no está subido, se oculta el enlace
  if (window.fetch && document.querySelector(".contacto-pdf")) {
    fetch("docs/creme-bureau-servicios.pdf", { method: "HEAD", cache: "no-cache" })
      .then(function (r) {
        if (!r.ok) document.querySelectorAll(".contacto-pdf").forEach(function (b) { b.hidden = true; });
      })
      .catch(function () {});
  }

  document.querySelectorAll(".contacto-form").forEach(function (form) {
    var estado = form.querySelector(".contacto-form__estado");
    var boton = form.querySelector('button[type="submit"]');
    form.addEventListener("submit", function (e) {
      if (!window.fetch || !window.FormData) return;     // sin JS moderno: envío normal
      e.preventDefault();
      boton.disabled = true;
      estado.textContent = form.getAttribute("data-enviando");
      var datos = new FormData(form);
      fetch(form.action.replace("formsubmit.co/", "formsubmit.co/ajax/"), {
        method: "POST",
        headers: { Accept: "application/json" },
        body: datos
      })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          var bien = res.ok && (res.j.success === true || res.j.success === "true");
          var aviso = String((res.j && res.j.message) || "");
          if (!bien && /activat/i.test(aviso)) {
            // Primer envío: FormSubmit pide activar el formulario desde el correo
            estado.textContent = "El formulario está pendiente de activación: revisa el correo de hey@cremebureau.com (también spam) y pulsa “Activate Form”.";
          } else {
            estado.textContent = form.getAttribute(bien ? "data-ok" : "data-error") + (!bien && aviso ? " (" + aviso + ")" : "");
          }
          if (bien) form.reset();
        })
        .catch(function () { estado.textContent = form.getAttribute("data-error"); })
        .then(function () { boton.disabled = false; });
    });
  });
})();

// Creme Bureau — Portada: franja vertical con las disciplinas, que avanza sin parar.
(function () {
  "use strict";
  var franja = document.querySelector(".franja");
  if (!franja) return;
  var pista = franja.querySelector(".franja__pista");
  var marca = document.querySelector(".nav__marca");
  var logo = document.querySelector(".nav__logo");
  var reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var PALABRAS = {
    es: ["Branding", "Identidad visual", "Diseño editorial", "Packaging", "Dirección de arte",
         "Ilustración", "Tipografía", "Print", "Diseño web", "UX/UI", "Redes sociales", "Tattoo design"],
    en: ["Branding", "Visual identity", "Editorial design", "Packaging", "Art direction",
         "Illustration", "Typography", "Print", "Web design", "UX/UI", "Social media", "Tattoo design"]
  };
  var VELOCIDAD = 16;   // píxeles por segundo: lento y constante
  var y = 0, largo = 0, idioma = null, anterior = null;

  function idiomaActual() {
    return document.documentElement.getAttribute("data-lang") === "en" ? "en" : "es";
  }

  // Coloca la franja justo entre el final de "Creme Bureau" y el logo
  function colocar() {
    var a = marca.getBoundingClientRect(), b = logo.getBoundingClientRect();
    franja.style.setProperty("--franja-x", ((a.right + b.left) / 2).toFixed(1) + "px");
  }

  function montar() {
    idioma = idiomaActual();
    var frase = PALABRAS[idioma].map(function (p) { return "(" + p + ")"; }).join("\u2003") + "\u2003";
    pista.textContent = frase;
    largo = pista.scrollHeight;                       // largo de una vuelta
    var veces = Math.max(3, Math.ceil(window.innerHeight * 2 / Math.max(1, largo)) + 2);
    pista.textContent = new Array(veces + 1).join(frase);
    // Largo exacto de una vuelta, medido sobre el texto ya repetido
    largo = pista.getBoundingClientRect().height / veces;
    if (largo) y = y % largo;              // sin saltos al rehacer la frase
  }

  function paso(t) {
    if (anterior === null) anterior = t;
    var dt = Math.min(0.05, (t - anterior) / 1000);
    anterior = t;
    if (idiomaActual() !== idioma) montar();
    y += VELOCIDAD * dt;
    if (largo && y >= largo) y -= largo;
    // rotate(180deg) invierte el eje: sumar y hace que el texto suba
    // Se parte desplazado una vuelta hacia arriba: así nunca queda hueco arriba,
    // y al completar una vuelta la frase siguiente ocupa exactamente su sitio
    pista.style.transform = "rotate(180deg) translateY(" + (largo - y).toFixed(2) + "px)";
    requestAnimationFrame(paso);
  }

  colocar();
  montar();
  // Solo se rehace si cambia el ancho (en el móvil la barra de Safari cambia el alto a menudo)
  var ancho = window.innerWidth;
  window.addEventListener("resize", function () {
    colocar();
    if (window.innerWidth !== ancho) { ancho = window.innerWidth; montar(); }
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { colocar(); montar(); });
  if (!reducido) requestAnimationFrame(paso);
})();

// Creme Bureau — Cursor propio con el logo (solo con ratón).
(function () {
  "use strict";
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  var cursor = document.createElement("div");
  cursor.className = "cursor";
  cursor.setAttribute("aria-hidden", "true");
  cursor.innerHTML = '<span class="cursor__halo"></span><span class="cursor__forma"></span>';
  document.body.appendChild(cursor);
  document.documentElement.classList.add("cursor-propio");

  var INTERACTIVO = "a, button, label, input, textarea, select, summary, [role='button'], .galeria__foto, .hito__punto, .anclada__cerrar";
  var x = -100, y = -100, cx = -100, cy = -100, visto = false;
  var reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    x = e.clientX; y = e.clientY;
    if (!visto) { cx = x; cy = y; visto = true; }
    var t = e.target;
    // En el lienzo de Playground manda el cursor del boli
    var enLienzo = t.closest && t.closest(".boli-lienzo");
    cursor.classList.toggle("cursor--visible", !enLienzo);
    cursor.classList.toggle("cursor--activo", !!(t.closest && t.closest(INTERACTIVO)));
  }, { passive: true });

  document.addEventListener("pointerdown", function () { cursor.classList.add("cursor--pulsado"); });
  document.addEventListener("pointerup", function () { cursor.classList.remove("cursor--pulsado"); });
  document.documentElement.addEventListener("mouseleave", function () { cursor.classList.remove("cursor--visible"); });

  (function paso() {
    var k = reducido ? 1 : 0.35;          // seguimiento suave
    cx += (x - cx) * k;
    cy += (y - cy) * k;
    cursor.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
    requestAnimationFrame(paso);
  })();
})();

// Creme Bureau — Portada: viaje en 3D. El scroll mueve la cámara hacia delante y las
// fotos (a distintas profundidades y a izquierda/derecha) pasan junto al espectador.
// Las fotos salen de las galerías de archive.html: al añadir una foto allí, aparece aquí.
(function () {
  "use strict";
  var tunel = document.querySelector(".tunel");
  if (!tunel) return;
  var mundo = tunel.querySelector(".tunel__mundo");
  var fotos = Array.prototype.slice.call(tunel.querySelectorAll(".tunel__foto"));
  var reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var SEPARACION = 1100;                 // distancia en profundidad entre fotos (px)
  var INICIO = 350;                      // la primera foto empieza algo lejos
  // Cada visita la portada se reparte distinta: orden de las fotos, lado,
  // altura y profundidad se sortean al cargar (no cambian al redimensionar)
  function azar(a, b) { return a + Math.random() * (b - a); }
  function barajar(lista) {
    for (var i = lista.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = lista[i]; lista[i] = lista[j]; lista[j] = t;
    }
    return lista;
  }
  var ladoPrevio = 0, repetidos = 0;
  function sortearSitio(f) {
    // Izquierda o derecha al azar, pero nunca tres seguidas en el mismo lado
    var lado = Math.random() < 0.5 ? -1 : 1;
    if (lado === ladoPrevio && repetidos >= 1) lado = -lado;
    repetidos = lado === ladoPrevio ? repetidos + 1 : 0;
    ladoPrevio = lado;
    f._sx = lado * azar(0.24, 0.40);       // fracción del ancho de la ventana
    f._sy = azar(-0.2, 0.2);               // fracción del alto
    f._sz = azar(-0.18, 0.18);             // variación de la separación en profundidad
  }

  var objetivo = 0, camara = 0;
  // Ratón: la cámara se desplaza un pelín y las fotos cercanas se mueven más que las lejanas
  var MOVIMIENTO = 120;                  // desplazamiento máximo (px)
  var raton = { x: 0, y: 0 }, mirada = { x: 0, y: 0 };
  var luz = tunel.querySelector(".tunel__luz");
  if (!reducido && window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", function (e) {
      raton.x = (e.clientX / window.innerWidth - 0.5) * 2;     // de -1 a 1
      raton.y = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    document.addEventListener("mouseleave", function () { raton.x = 0; raton.y = 0; });
  }

  function ajustarAltura() {
    // Recorrido de scroll proporcional al número de fotos
    tunel.style.height = Math.max(3, fotos.length * 1.1 + 1) * 100 + "vh";
  }

  function colocar() {
    var movil = window.innerWidth < 640;
    var w = window.innerWidth, h = window.innerHeight;
    fotos.forEach(function (f, i) {
      if (f._sx === undefined) sortearSitio(f);
      var ancho = f.offsetWidth, alto = f.offsetHeight || ancho * 1.25;
      f._x = f._sx * w * (movil ? 0.55 : 1) - ancho / 2;
      f._y = f._sy * h - alto / 2;
      f._z = -(INICIO + (i + (i ? f._sz : 0)) * SEPARACION);
    });
  }

  function pintar() {
    mundo.style.transform = "translate3d(" + (-mirada.x * MOVIMIENTO).toFixed(2) + "px," +
      (-mirada.y * MOVIMIENTO).toFixed(2) + "px," + camara.toFixed(1) + "px)";
    if (luz) luz.style.translate = (mirada.x * 28).toFixed(2) + "px " + (mirada.y * 28).toFixed(2) + "px";
    fotos.forEach(function (f) {
      var z = f._z + camara;                       // profundidad respecto a la cámara
      // Aparecen desde la niebla al fondo y se desvanecen al pasar junto a la cámara
      var lejos = Math.min(1, Math.max(0, (z + 3200) / 1600));
      var cerca = Math.min(1, Math.max(0, (650 - z) / 450));
      f.style.opacity = (lejos * cerca).toFixed(3);
      f.style.visibility = lejos * cerca < 0.01 ? "hidden" : "visible";
      f.style.transform = "translate3d(" + f._x.toFixed(1) + "px," + f._y.toFixed(1) + "px," + f._z + "px)";
    });
  }

  function leerScroll() {
    var recorrido = tunel.offsetHeight - window.innerHeight;
    var p = recorrido > 0 ? Math.min(1, Math.max(0, window.scrollY / recorrido)) : 0;
    // Al final la última foto queda delante, a distancia cómoda
    objetivo = p * (INICIO + (fotos.length - 1) * SEPARACION + 100);
  }

  function paso() {
    camara += (objetivo - camara) * (reducido ? 1 : 0.1);     // avance suave
    mirada.x += (raton.x - mirada.x) * 0.04;                  // el ratón se sigue con calma
    mirada.y += (raton.y - mirada.y) * 0.04;
    pintar();
    requestAnimationFrame(paso);
  }

  function rehacer() { colocar(); leerScroll(); }

  // Lee archive.html y usa las fotos que existan en sus galerías,
  // alternando proyectos para que el recorrido sea variado
  function cargarDesdeArchive() {
    if (!window.fetch || !window.DOMParser) return;
    fetch("archive.html", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.text() : Promise.reject(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var bloque = doc.querySelector('[data-i18n="es"]') || doc;
        var porProyecto = [];
        bloque.querySelectorAll(".galeria").forEach(function (g) {
          var lista = [];
          g.querySelectorAll("img").forEach(function (img) {
            lista.push({ src: img.getAttribute("src"), alt: img.getAttribute("alt") || "" });
          });
          porProyecto.push(lista);
        });
        // Comprueba qué fotos existen de verdad
        var todas = [];
        porProyecto.forEach(function (lista, p) { lista.forEach(function (f, i) { f.p = p; f.i = i; todas.push(f); }); });
        return Promise.all(todas.map(function (f) {
          return new Promise(function (ok) {
            var im = new Image();
            im.onload = function () { f.existe = true; ok(); };
            im.onerror = function () { ok(); };
            im.src = f.src;
          });
        })).then(function () {
          // Orden al azar en cada visita, evitando dos fotos seguidas del mismo proyecto
          var orden = barajar(todas.filter(function (f) { return f.existe; }));
          for (var k = 1; k < orden.length; k++) {
            if (orden[k].p !== orden[k - 1].p) continue;
            for (var m = k + 1; m < orden.length; m++) {
              if (orden[m].p !== orden[k - 1].p) { var t = orden[k]; orden[k] = orden[m]; orden[m] = t; break; }
            }
          }
          return orden;
        });
      })
      .then(function (orden) {
        if (!orden || !orden.length) return;
        // Las fotos propias de la portada (en index.html, ya barajadas) van primero;
        // detrás se añaden las de archive, conservando el sitio sorteado de las primeras
        orden.forEach(function (f) {
          var fig = document.createElement("figure");
          fig.className = "tunel__foto";
          var im = document.createElement("img");
          im.src = f.src;
          im.alt = f.alt;
          fig.appendChild(im);
          mundo.appendChild(fig);
        });
        fotos = Array.prototype.slice.call(mundo.querySelectorAll(".tunel__foto"));
        ajustarAltura();
        // Recolocar cuando cada foto conozca su tamaño
        fotos.forEach(function (f) { var im = f.querySelector("img"); if (!im.complete) im.addEventListener("load", rehacer); });
        rehacer();
        pintar();
      })
      .catch(function () { /* sin conexión o abierta en local: se quedan las fotos de reserva */ });
  }

  // Las fotos de portada salen en orden distinto cada vez (antes de pintar nada)
  barajar(fotos).forEach(function (f) { mundo.appendChild(f); });

  window.addEventListener("scroll", leerScroll, { passive: true });
  window.addEventListener("resize", rehacer);
  window.addEventListener("load", rehacer);
  ajustarAltura();
  rehacer();
  camara = objetivo;
  pintar();
  requestAnimationFrame(paso);
  cargarDesdeArchive();
})();


// Creme Bureau — About: en móvil, Formación y Experiencia se pliegan y despliegan
(function () {
  "use strict";
  var plegables = document.querySelectorAll(".plegable");
  if (!plegables.length) return;
  var movil = window.matchMedia("(max-width: 40rem)");

  function preparar() {
    plegables.forEach(function (p) {
      var boton = p.querySelector(".plegable__boton");
      if (movil.matches) {
        boton.setAttribute("role", "button");
        boton.setAttribute("tabindex", "0");
        boton.setAttribute("aria-expanded", p.classList.contains("plegable--abierto") ? "true" : "false");
      } else {
        boton.removeAttribute("role");
        boton.removeAttribute("tabindex");
        boton.removeAttribute("aria-expanded");
      }
    });
  }

  plegables.forEach(function (p) {
    var boton = p.querySelector(".plegable__boton");
    function alternar() {
      if (!movil.matches) return;
      var abierto = p.classList.toggle("plegable--abierto");
      boton.setAttribute("aria-expanded", abierto ? "true" : "false");
    }
    boton.addEventListener("click", alternar);
    boton.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); alternar(); }
    });
  });

  if (movil.addEventListener) movil.addEventListener("change", preparar);
  preparar();
})();

// Creme Bureau — Archive: con más de 6 fotos, la galería es un carrusel en la misma banda
(function () {
  "use strict";
  var MAXIMO = 6;
  // Flecha dibujada (la tipografía del texto no trae el carácter →)
  var FLECHA = '<svg viewBox="0 0 26 12" aria-hidden="true" focusable="false"><path d="M1 6h23M19 1.5l4.5 4.5-4.5 4.5"/></svg>';
  var movil = window.matchMedia("(max-width: 40rem)");

  document.querySelectorAll(".galeria").forEach(function (galeria) {
    var ingles = !!galeria.closest('[data-i18n="en"]');
    var controles = document.createElement("div");
    controles.className = "galeria__controles";
    controles.hidden = true;
    controles.innerHTML =
      '<span class="galeria__cuenta" aria-hidden="true"></span>' +
      '<button type="button" class="galeria__flecha" data-dir="-1" aria-label="' + (ingles ? "Previous photos" : "Fotos anteriores") + '">' + FLECHA + '</button>' +
      '<button type="button" class="galeria__flecha" data-dir="1" aria-label="' + (ingles ? "Next photos" : "Fotos siguientes") + '">' + FLECHA + '</button>';
    galeria.insertAdjacentElement("afterend", controles);
    var cuenta = controles.querySelector(".galeria__cuenta");
    var atras = controles.querySelector('[data-dir="-1"]');
    var alante = controles.querySelector('[data-dir="1"]');

    function visibles() {
      return Array.prototype.filter.call(galeria.querySelectorAll(".galeria__foto"), function (f) {
        return !f.classList.contains("vacia");
      });
    }

    function actualizar() {
      if (!galeria.classList.contains("galeria--carrusel")) return;
      var fotos = visibles();
      var ancho = fotos.length ? fotos[0].getBoundingClientRect().width : 1;
      var porVista = Math.max(1, Math.round(galeria.clientWidth / ancho));
      var primera = Math.round(galeria.scrollLeft / ancho);
      var ultima = Math.min(fotos.length, primera + porVista);
      cuenta.textContent = (primera + 1) + "–" + ultima + " / " + fotos.length;
      atras.disabled = galeria.scrollLeft <= 2;
      alante.disabled = galeria.scrollLeft + galeria.clientWidth >= galeria.scrollWidth - 2;
    }

    function revisar() {
      // En el móvil se desliza siempre que haya más fotos de las que caben (2 a la vez)
      var carrusel = visibles().length > (movil.matches ? 2 : MAXIMO);
      galeria.classList.toggle("galeria--carrusel", carrusel);
      controles.hidden = !carrusel;
      actualizar();
    }

    controles.addEventListener("click", function (e) {
      var b = e.target.closest(".galeria__flecha");
      if (!b) return;
      galeria.scrollBy({ left: Number(b.getAttribute("data-dir")) * galeria.clientWidth, behavior: "smooth" });
    });
    galeria.addEventListener("scroll", actualizar, { passive: true });
    // Las fotos que no existen se marcan como vacías al fallar la carga: se vuelve a contar
    galeria.querySelectorAll("img").forEach(function (img) {
      img.addEventListener("error", function () { setTimeout(revisar, 0); });
      img.addEventListener("load", actualizar);
    });
    window.addEventListener("resize", actualizar);
    var idioma = document.getElementById("idioma-btn");
    if (idioma) idioma.addEventListener("click", function () { setTimeout(actualizar, 50); });
    if (movil.addEventListener) movil.addEventListener("change", revisar);
    revisar();
    window.addEventListener("load", revisar);
  });
})();
