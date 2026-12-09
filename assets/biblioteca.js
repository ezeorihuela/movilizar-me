/* Biblioteca MovilizarMe — consulta del catálogo en el navegador.
   El catálogo público (assets/catalogo.json) contiene SOLO metadatos:
   código, autor, título, año y temas. Los enlaces de descarga nunca
   están en la página: se entregan por correo mediante el formulario
   de solicitud, con el código del libro ya rellenado. */
(function () {
  'use strict';

  var FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSczQcyTvBTSrpLphHmiOcbntNd5BPYaw2SL7Y-3AWw4QBlgOQ/viewform';
  var ENTRY_CODIGO = '762189361'; // Campo «Código del libro» del formulario.
  var MAX_RESULTADOS = 60;

  var es = (document.documentElement.lang || 'es').toLowerCase().indexOf('en') !== 0;
  var T = es ? {
    cargando: 'Cargando el catálogo…',
    error: 'No se pudo cargar el catálogo. Inténtalo de nuevo en un momento.',
    escribe: 'Escribe un autor, un título, un tema o un código y pulsa Buscar.',
    sinResultados: 'Ningún libro coincide con tu búsqueda. Prueba con otra palabra, o escríbenos y lo buscamos por ti.',
    resultados: function (n) { return n === 1 ? '1 libro encontrado' : n + ' libros encontrados'; },
    mostrando: function (m, n) { return 'Mostrando ' + m + ' de ' + n + '. Afina tu búsqueda para ver menos resultados.'; },
    autorDesconocido: 'Autor no registrado',
    anio: 'Año',
    codigo: 'Código',
    solicitar: 'Solicitar este libro',
    todosTemas: 'Todos los temas'
  } : {
    cargando: 'Loading the catalog…',
    error: 'The catalog could not be loaded. Please try again in a moment.',
    escribe: 'Type an author, a title, a subject or a code, then press Search.',
    sinResultados: 'No book matches your search. Try another word, or write to us and we will look it up for you.',
    resultados: function (n) { return n === 1 ? '1 book found' : n + ' books found'; },
    mostrando: function (m, n) { return 'Showing ' + m + ' of ' + n + '. Refine your search to see fewer results.'; },
    autorDesconocido: 'Author not listed',
    anio: 'Year',
    codigo: 'Code',
    solicitar: 'Request this book',
    todosTemas: 'All subjects'
  };

  var input = document.getElementById('buscador-libros');
  var boton = document.getElementById('boton-buscar');
  var select = document.getElementById('filtro-tema');
  var salida = document.getElementById('resultados-libros');
  var conteo = document.getElementById('conteo-libros');
  if (!input || !salida) return;

  function normalizar(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function escapar(s) {
    return (s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function urlSolicitud(codigo) {
    return FORM_URL + '?usp=pp_url&entry.' + ENTRY_CODIGO + '=' + encodeURIComponent(codigo);
  }

  var libros = null;
  var indice = [];

  function mensaje(texto) {
    salida.innerHTML = '';
    if (conteo) conteo.textContent = texto;
  }

  function buscar() {
    if (!libros) return;
    var q = normalizar(input.value).trim();
    var tema = select ? select.value : '';
    if (!q && !tema) { mensaje(T.escribe); return; }
    var tokens = q ? q.split(/\s+/) : [];
    var hallados = [];
    for (var i = 0; i < libros.length; i++) {
      var b = libros[i];
      if (tema && b.temas.indexOf(tema) === -1) continue;
      var ok = true;
      for (var j = 0; j < tokens.length; j++) {
        if (indice[i].indexOf(tokens[j]) === -1) { ok = false; break; }
      }
      if (ok) hallados.push(b);
    }
    if (!hallados.length) { mensaje(T.sinResultados); return; }
    if (conteo) {
      conteo.textContent = T.resultados(hallados.length) +
        (hallados.length > MAX_RESULTADOS ? ' ' + T.mostrando(MAX_RESULTADOS, hallados.length) : '');
    }
    var html = '<ul class="cards">';
    hallados.slice(0, MAX_RESULTADOS).forEach(function (b) {
      var meta = [];
      if (b.anio) meta.push(T.anio + ' ' + escapar(b.anio));
      if (b.temas.length) meta.push(escapar(b.temas.join(', ')));
      html += '<li class="card"><h3>' + escapar(b.titulo) + '</h3>' +
        '<p>' + escapar(b.autor || T.autorDesconocido) + '</p>' +
        (meta.length ? '<p class="small">' + meta.join(' · ') + '</p>' : '') +
        '<p class="small">' + T.codigo + ': ' + escapar(b.codigo) + '</p>' +
        '<a class="btn" target="_blank" rel="noopener" href="' + urlSolicitud(b.codigo) + '">' + T.solicitar + '</a></li>';
    });
    html += '</ul>';
    salida.innerHTML = html;
  }

  mensaje(T.cargando);
  fetch('../../assets/catalogo.json')
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      libros = data;
      indice = data.map(function (b) {
        return normalizar([b.autor, b.titulo, b.codigo].concat(b.temas).join(' '));
      });
      if (select) {
        var temas = {};
        data.forEach(function (b) { b.temas.forEach(function (t) { temas[t] = true; }); });
        Object.keys(temas).sort(function (a, b2) { return a.localeCompare(b2, 'es'); }).forEach(function (t) {
          var op = document.createElement('option');
          op.value = t; op.textContent = t;
          select.appendChild(op);
        });
      }
      var inicial = new URLSearchParams(window.location.search).get('q');
      if (inicial) { input.value = inicial; }
      input.disabled = false;
      if (boton) boton.disabled = false;
      // Estado inicial: solo la línea guía. Los resultados aparecen
      // únicamente cuando el visitante pulsa Buscar o la tecla Enter.
      mensaje(T.escribe);
    })
    .catch(function () { mensaje(T.error); });

  // Buscador tradicional: escribir o cambiar el tema NO filtra nada.
  // La búsqueda corre solo al enviar el formulario (botón Buscar o Enter),
  // y aplica a la vez el texto y el tema seleccionado.
  var form = document.getElementById('form-catalogo');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    buscar();
    if (salida && salida.scrollIntoView) {
      salida.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
})();
