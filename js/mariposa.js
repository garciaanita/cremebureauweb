/* Mariposa que revolotea por la portada.
   Dos mitades (alas izquierda y derecha) que aletean en 3D sobre el eje del cuerpo,
   y un vuelo errante: elige puntos al azar, gira suave hacia ellos, sube y baja
   con cada aletazo, a ratos planea y se aparta si el cursor se le acerca. */
(function () {
  if (!document.body.classList.contains("portada")) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var raiz = document.createElement("div");
  raiz.className = "mariposa";
  raiz.setAttribute("aria-hidden", "true");
  raiz.innerHTML =
    '<div class="mariposa__cuerpo">' +
    '<img class="mariposa__ala mariposa__ala--izq" src="img/mariposa/ala-izq.webp" alt="" draggable="false">' +
    '<img class="mariposa__ala mariposa__ala--der" src="img/mariposa/ala-der.webp" alt="" draggable="false">' +
    "</div>";
  document.body.appendChild(raiz);

  var alaIzq = raiz.querySelector(".mariposa__ala--izq");
  var alaDer = raiz.querySelector(".mariposa__ala--der");

  var vw = window.innerWidth, vh = window.innerHeight;
  window.addEventListener("resize", function () {
    vw = window.innerWidth;
    vh = window.innerHeight;
  });

  function azar(a, b) { return a + Math.random() * (b - a); }

  // Entra desde fuera, por la izquierda
  var x = -80, y = vh * azar(0.35, 0.75);
  var vx = 90, vy = -20;
  var rumbo = Math.atan2(vy, vx);
  var meta = nuevaMeta();
  var fase = 0;
  var planeo = 0;            // segundos que le quedan planeando
  var proximoPlaneo = azar(3, 7);
  var raton = { x: -9999, y: -9999 };

  window.addEventListener("pointermove", function (e) {
    raton.x = e.clientX;
    raton.y = e.clientY;
  }, { passive: true });

  function nuevaMeta() {
    var m = Math.min(vw, vh) * 0.12;
    return { x: azar(m, vw - m), y: azar(m, vh - m) };
  }

  var antes = performance.now();

  function paso(ahora) {
    var dt = Math.min((ahora - antes) / 1000, 0.05);
    antes = ahora;

    // Huir del cursor si se acerca
    var dxr = x - raton.x, dyr = y - raton.y;
    var dr = Math.hypot(dxr, dyr);
    var asustada = dr < 140;
    if (asustada) {
      meta = {
        x: Math.max(40, Math.min(vw - 40, x + (dxr / dr) * 260)),
        y: Math.max(40, Math.min(vh - 40, y + (dyr / dr) * 260))
      };
      planeo = 0;
    }

    var dx = meta.x - x, dy = meta.y - y;
    var d = Math.hypot(dx, dy);
    if (d < 40) meta = nuevaMeta();

    // Planear de vez en cuando
    proximoPlaneo -= dt;
    if (proximoPlaneo <= 0 && !asustada) {
      planeo = azar(0.6, 1.4);
      proximoPlaneo = azar(4, 9);
    }
    planeo = Math.max(0, planeo - dt);
    var planeando = planeo > 0;

    var velocidad = asustada ? 260 : planeando ? 70 : 120;
    var deseadaX = (dx / (d || 1)) * velocidad;
    var deseadaY = (dy / (d || 1)) * velocidad;
    var giro = asustada ? 4 : 1.6;
    vx += (deseadaX - vx) * Math.min(1, dt * giro);
    vy += (deseadaY - vy) * Math.min(1, dt * giro);

    // Aleteo: más rápido si va asustada; casi quieta al planear
    var frecuencia = asustada ? 9 : planeando ? 1.2 : 5.5;
    fase += dt * frecuencia * Math.PI * 2;
    var apertura = 0.5 - 0.5 * Math.cos(fase);          // 0 abierta → 1 cerrada
    var amplitud = planeando ? 14 : 68;
    var angulo = 6 + apertura * amplitud;

    // Cada aletazo la eleva un poco
    var bote = planeando ? 0 : Math.sin(fase) * 4;

    x += vx * dt;
    y += vy * dt;

    // Gira suave hacia donde vuela (la imagen mira hacia arriba)
    var objetivo = Math.atan2(vy, vx);
    var diferencia = Math.atan2(Math.sin(objetivo - rumbo), Math.cos(objetivo - rumbo));
    rumbo += diferencia * Math.min(1, dt * 5);

    var ancho = raiz.offsetWidth;
    raiz.style.transform =
      "translate3d(" + (x - ancho / 2).toFixed(1) + "px," + (y - ancho / 3 + bote).toFixed(1) + "px,0)" +
      " rotate(" + (rumbo * 180 / Math.PI + 90).toFixed(1) + "deg)";
    alaIzq.style.transform = "rotateY(" + angulo.toFixed(1) + "deg)";
    alaDer.style.transform = "rotateY(" + (-angulo).toFixed(1) + "deg)";

    requestAnimationFrame(paso);
  }

  requestAnimationFrame(paso);
})();
