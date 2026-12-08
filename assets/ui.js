/* MovilizarMe: reveal sutil al hacer scroll.
   Sin librerias. Si no hay IntersectionObserver o el usuario prefiere
   movimiento reducido, no se activa nada y todo el contenido se ve. */
(function () {
  if (!document.documentElement.classList.contains("anim")) return;
  var els = document.querySelectorAll(".rv");
  if (!els.length) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
  els.forEach(function (el) { io.observe(el); });
})();

/* MovilizarMe: menu movil. El boton solo se ve en pantallas chicas
   (CSS) y abre o cierra la navegacion principal. */
(function () {
  var btn = document.querySelector(".nav-toggle");
  var header = document.querySelector(".site-header");
  if (!btn || !header) return;
  btn.addEventListener("click", function () {
    var open = header.classList.toggle("nav-open");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  header.querySelectorAll(".main-nav a").forEach(function (a) {
    a.addEventListener("click", function () {
      header.classList.remove("nav-open");
      btn.setAttribute("aria-expanded", "false");
    });
  });
})();
