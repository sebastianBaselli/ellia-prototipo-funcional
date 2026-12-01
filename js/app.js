/* Prototipo 4, aplicación funcional de Ellia. Borrador v0.1 (etapa 3: pantallas y navegación).
   Reúne el primer uso, las cinco pestañas, la alerta de nivel 3 y la conversación (js/chat.js).
   Los textos salen de data/textos.json y data/respuestas.json. Las cifras las calcula js/calculo.js
   con los datos de data/escenarios.json. No guarda nada del participante: el estado vive solo en memoria. */
(function () {
  'use strict';

  var C = window.ElliaCalculo;
  var params = new URLSearchParams(location.search);
  var conPanel = params.get('panel') === '1';
  var T, DATOS, RESP;
  var uid = 0;

  // ---------- estado (solo en memoria) ----------
  var est;
  function estadoInicial(inicio) {
    return {
      inicio: inicio,                 // 'primeruso' | 'esc1' | 'esc2'
      esc: inicio === 'esc1' ? '1' : inicio === 'esc2' ? '2' : null,
      primerUsoHecho: false,
      autorizacion: 'apps',           // por defecto: "Autorizo en aplicaciones elegidas"
      permiso: true,                  // permiso de notificaciones del sistema
      avisoRecibido: false,           // llegó la notificación del escenario 2
      avisoPendiente: false,          // indicador sobre la pestaña Notificaciones
      ops: {},                        // por escenario: { estado, tomada, recordatorio }
      nombre: '', correo: '',
      frecuencia: 1, intensidad: 1
    };
  }

  // ---------- utilidades ----------
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, texto) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (texto !== undefined) n.textContent = texto;
    return n;
  }
  function vaciar(n) { while (n.firstChild) n.removeChild(n.firstChild); return n; }
  function relleno(txt, valores) {
    return txt.replace(/\{(\w+)\}/g, function (m, k) { return valores[k] !== undefined ? valores[k] : m; });
  }
  function calc(esc) { return C.calcular(DATOS.perfil, DATOS.escenarios[esc]); }
  function cifras(esc) {
    var r = calc(esc);
    return {
      margen: C.pesos(r.margenConCuota), total: C.pesos(r.total), costo: C.pesos(r.costo), cuota: C.pesos(r.cuota),
      peso: C.porcentaje(r.pesoConCuotaPorcentaje, 1), pesoConCuota: C.porcentaje(r.pesoConCuotaPorcentaje, 1),
      cuotas: String(DATOS.escenarios[esc].cuotas)
    };
  }
  function estadoPanel(txt) { var o = $('panel-estado'); if (o) o.textContent = txt; if (window.console) console.log('[prototipo 4] ' + txt); }

  // ---------- iconos (trazo, 24 px) ----------
  var ICONOS = {
    ellia: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M6 5v14M12 5v14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M18 12v7" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="18" cy="7.5" r="1.4" fill="currentColor"/></svg>',
    notificaciones: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    proyecciones: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M4 5v14h16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 14l3.5-4 3 3L19 8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    historial: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    perfil: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><circle cx="12" cy="8.5" r="3.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    volver: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ok: '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4.5 10.5l3.8 3.8L15.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    aviso: '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M10 2.8 18 16.6H2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 8v4M10 14.2v.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    pausa: '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false"><path d="M7 5v10M13 5v10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    flecha: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function icono(nombre) { var s = el('span', 'ico'); s.innerHTML = ICONOS[nombre]; s.setAttribute('aria-hidden', 'true'); return s; }

  // ---------- componentes ----------
  function boton(texto, cls, alClic) {
    var b = el('button', 'boton' + (cls ? ' ' + cls : ''), texto); b.type = 'button';
    if (alClic) b.addEventListener('click', alClic);
    return b;
  }
  function enlace(texto, alClic) {
    var b = el('button', 'enlace', texto); b.type = 'button';
    if (alClic) b.addEventListener('click', alClic);
    return b;
  }
  function campo(etiqueta, o) {
    o = o || {};
    var w = el('div', 'campo-form');
    var id = 'cf' + (++uid);
    var l = el('label', null, etiqueta); l.setAttribute('for', id);
    var i = el('input'); i.id = id; i.type = o.tipo || 'text'; i.value = o.valor || ''; i.placeholder = o.ayuda || '';
    i.autocomplete = 'off'; i.setAttribute('autocapitalize', 'off'); i.spellcheck = false;
    if (o.modo) i.setAttribute('inputmode', o.modo);
    w.appendChild(l); w.appendChild(i);
    return { nodo: w, input: i };
  }
  function chipsUnicos(etiquetas, inicial, alCambiar) {
    var g = el('div', 'fila-chips'); g.setAttribute('role', 'group');
    var sel = inicial;
    var bs = etiquetas.map(function (t, i) {
      var b = el('button', 'chip chip-sel', t); b.type = 'button';
      b.addEventListener('click', function () { sel = i; bs.forEach(function (x) { x.pintar(); }); if (alCambiar) alCambiar(sel); });
      b.pintar = function () { b.setAttribute('aria-pressed', sel === i ? 'true' : 'false'); };
      b.pintar();
      g.appendChild(b);
      return b;
    });
    return { nodo: g, valor: function () { return sel; } };
  }
  function casilla(texto, marcada, alCambiar) {
    var b = el('button', 'casilla'); b.type = 'button'; b.setAttribute('role', 'checkbox');
    var caja = el('span', 'caja'); caja.innerHTML = ICONOS.ok; caja.setAttribute('aria-hidden', 'true');
    b.appendChild(caja); b.appendChild(el('span', 'txt', texto));
    var v = !!marcada;
    function pintar() { b.setAttribute('aria-checked', v ? 'true' : 'false'); }
    b.addEventListener('click', function () { v = !v; pintar(); if (alCambiar) alCambiar(v); });
    pintar();
    b.valor = function () { return v; };
    return b;
  }
  function interruptor(texto, activo) {
    var b = el('button', 'interruptor'); b.type = 'button'; b.setAttribute('role', 'switch');
    b.appendChild(el('span', 'txt', texto));
    var pista = el('span', 'pista'); pista.appendChild(el('span', 'bola')); b.appendChild(pista);
    var v = !!activo;
    function pintar() { b.setAttribute('aria-checked', v ? 'true' : 'false'); }
    b.addEventListener('click', function () { v = !v; pintar(); });
    pintar();
    b.valor = function () { return v; };
    return b;
  }
  function pasos(n, de, etiqueta) {
    var w = el('div', 'pasos');
    var seg = el('div', 'segmentos'); seg.setAttribute('aria-hidden', 'true');
    for (var i = 1; i <= de; i++) seg.appendChild(el('span', i <= n ? 'lleno' : ''));
    w.appendChild(seg); w.appendChild(el('p', 'pie', etiqueta));
    return w;
  }

  // ---------- pila de pantallas ----------
  var pila = [];
  var nodoPila = $('pila');
  function pantalla(o) {
    var s = el('section', 'pantalla' + (o.cls ? ' ' + o.cls : ''));
    if (o.encabezado !== false) {
      var h = el('header', 'enc-pantalla');
      if (o.volver) {
        var v = el('button', 'volver'); v.type = 'button'; v.setAttribute('aria-label', T.volver); v.appendChild(icono('volver'));
        v.addEventListener('click', o.volver); h.appendChild(v);
      }
      if (o.titulo) h.appendChild(el('h1', 'enc-titulo', o.titulo));
      s.appendChild(h);
    }
    var cuerpo = el('div', 'cuerpo'); s.appendChild(cuerpo);
    s.cuerpo = cuerpo;
    return s;
  }
  function empujar(nodo) {
    var ant = pila[pila.length - 1]; if (ant) ant.hidden = true;
    pila.push(nodo); nodoPila.appendChild(nodo); nodoPila.hidden = false;
    $('telefono').classList.add('con-pila');
    var f = nodo.querySelector('h1, h2, input, button'); if (f && f.focus) { try { f.focus({ preventScroll: true }); } catch (e) {} }
  }
  function sacar() {
    var n = pila.pop(); if (n) n.remove();
    var ant = pila[pila.length - 1];
    if (ant) ant.hidden = false; else { nodoPila.hidden = true; $('telefono').classList.remove('con-pila'); }
  }
  function vaciarPila() { pila.forEach(function (n) { n.remove(); }); pila = []; nodoPila.hidden = true; $('telefono').classList.remove('con-pila'); }

  function hoja(titulo, filas, textoConfirmar, textoCorregir, alConfirmar) {
    var v = el('div', 'velo-hoja');
    var h = el('section', 'hoja'); h.setAttribute('role', 'dialog'); h.setAttribute('aria-modal', 'true'); h.setAttribute('aria-label', titulo);
    h.appendChild(el('h2', null, titulo));
    if (filas.length) {
      var dl = el('dl', 'datos');
      filas.forEach(function (f) { dl.appendChild(el('dt', null, f[0])); dl.appendChild(el('dd', null, f[1])); });
      h.appendChild(dl);
    }
    h.appendChild(boton(textoConfirmar, '', function () { v.remove(); alConfirmar(); }));
    h.appendChild(boton(textoCorregir, 'secundario', function () { v.remove(); }));
    v.appendChild(h);
    pila[pila.length - 1].appendChild(v);
    var b = h.querySelector('button'); if (b) b.focus();
  }

  // ---------- aviso del sistema (alerta y permiso) ----------
  function avisoSistema(titulo, texto, botones) {
    var s = $('sistema'); vaciar(s); s.hidden = false;
    var v = el('div', 'velo'); var a = el('div', 'aviso-sistema'); a.setAttribute('role', 'alertdialog'); a.setAttribute('aria-modal', 'true'); a.setAttribute('aria-label', titulo);
    var tx = el('div', 'aviso-texto'); tx.appendChild(el('h2', null, titulo)); tx.appendChild(el('p', null, texto)); a.appendChild(tx);
    botones.forEach(function (b) {
      var x = el('button', 'aviso-boton', b.texto); x.type = 'button';
      x.addEventListener('click', function () { s.hidden = true; vaciar(s); b.alClic(); });
      a.appendChild(x);
    });
    v.appendChild(a); s.appendChild(v);
    var p = a.querySelector('button'); if (p) p.focus();
  }

  // ---------- pestañas ----------
  var TABS = ['ellia', 'notificaciones', 'proyecciones', 'historial', 'perfil'];
  function armarTabs() {
    var nav = vaciar($('tabs'));
    TABS.forEach(function (id, i) {
      var b = el('button', 'tab'); b.type = 'button'; b.dataset.tab = id;
      var p = el('span', 'pildora'); p.appendChild(icono(id));
      if (id === 'notificaciones') { var pt = el('span', 'punto'); pt.setAttribute('aria-hidden', 'true'); pt.hidden = true; pt.id = 'punto-notif'; p.appendChild(pt); }
      b.appendChild(p); b.appendChild(el('span', 'etq', T.tabs[i]));
      b.addEventListener('click', function () { irTab(id, true); });
      nav.appendChild(b);
    });
  }
  function irTab(id, desdeToque) {
    if (desdeToque) vaciarPila();
    TABS.forEach(function (t) { $('v-' + t).hidden = (t !== id); });
    Array.prototype.forEach.call($('tabs').children, function (b) {
      if (b.dataset.tab === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (id === 'notificaciones') est.avisoPendiente = false;
    pintarPunto();
    if (id === 'notificaciones') renderNotificaciones();
    if (id === 'proyecciones') renderProyecciones();
    if (id === 'historial') renderHistorial();
    if (id === 'perfil') renderPerfil();
    estadoPanel('Pestaña ' + T.tabs[TABS.indexOf(id)]);
  }
  function pintarPunto() { var p = $('punto-notif'); if (p) p.hidden = !est.avisoPendiente; }

  function vacio(titulo, texto) {
    var v = el('div', 'estado-vacio');
    v.appendChild(el('h2', null, titulo)); v.appendChild(el('p', null, texto));
    return v;
  }
  function vistaTab(id, titulo) {
    var s = vaciar($('v-' + id));
    var h = el('header', 'enc-pantalla enc-tab'); h.appendChild(el('h1', 'enc-titulo', titulo)); s.appendChild(h);
    var c = el('div', 'cuerpo'); s.appendChild(c);
    return c;
  }

  // ---------- Notificaciones ----------
  function renderNotificaciones() {
    var c = vistaTab('notificaciones', T.avisos.titulo);
    if (est.autorizacion === 'no' || !est.permiso) { c.appendChild(vacio(T.avisos.sinAutTitulo, T.avisos.sinAutTexto)); return; }
    if (!est.avisoRecibido) { c.appendChild(vacio(T.avisos.vacioTitulo, T.avisos.vacioTexto)); return; }
    var v = cifras('2');
    c.appendChild(el('p', 'hoy', T.historial.hoy));
    var f = el('button', 'fila fila-aviso'); f.type = 'button';
    var tx = el('span', 'fila-texto');
    tx.appendChild(el('span', 'fila-titulo', T.avisos.nivel3));
    tx.appendChild(el('span', 'fila-detalle', relleno(T.avisos.porque, v)));
    f.appendChild(tx);
    f.addEventListener('click', abrirEllia);
    c.appendChild(f);
  }

  // ---------- Proyecciones ----------
  function barraDe(e) {
    // Composición del mes con la operación. Solo presentación: usa las cifras de calculo.js.
    var r = calc(e);
    var partes = [['compromisos', r.compromisosDePago], ['deudas', r.cuotasDeudas], ['nueva', r.cuota], ['margen', r.margenConCuota]];
    var b = el('div', 'barra'); b.setAttribute('aria-hidden', 'true');
    partes.forEach(function (p) { var s = el('span', 'seg seg-' + p[0]); s.style.flexGrow = p[1]; b.appendChild(s); });
    return b;
  }
  function renderProyecciones() {
    var c = vistaTab('proyecciones', T.proyecciones.titulo);
    var tomadas = ['1', '2'].filter(function (e) { return est.ops[e] && est.ops[e].tomada; });
    if (!tomadas.length) { c.appendChild(vacio(T.proyecciones.vacioTitulo, T.proyecciones.vacioTexto)); return; }
    c.appendChild(el('p', 'subtitulo-tab', T.proyecciones.subtitulo));
    tomadas.forEach(function (e) {
      var v = cifras(e);
      var t = el('article', 'tarjeta tarjeta-fija');
      t.appendChild(el('p', null, relleno(T.proyecciones.fila, { operacion: T.escenarios[e].nombre, margen: v.margen, peso: v.peso })));
      t.appendChild(barraDe(e));
      t.appendChild(el('p', 'apoyo', relleno(T.proyecciones.linea, { cuota: v.cuota, cuotas: v.cuotas })));
      c.appendChild(t);
    });
    c.appendChild(el('p', 'apoyo', T.proyecciones.pie));
  }

  // ---------- Historial ----------
  function renderHistorial() {
    var c = vistaTab('historial', T.historial.titulo);
    var hay = ['1', '2'].filter(function (e) { return est.ops[e]; });
    if (!hay.length) { c.appendChild(vacio(T.historial.vacioTitulo, T.historial.vacioTexto)); return; }
    hay.forEach(function (e) {
      c.appendChild(el('p', 'hoy', T.historial.hoy));
      var f = el('button', 'fila'); f.type = 'button';
      f.appendChild(el('span', 'fila-titulo', T.escenarios[e].titulo));
      var op = est.ops[e];
      var s = el('span', 'estado'); s.appendChild(icono(op.estado === 'pausa' ? 'pausa' : 'ok')); s.appendChild(el('span', null, T.historial.estados[op.estado]));
      f.appendChild(s);
      f.addEventListener('click', function () { detalleOperacion(e); });
      c.appendChild(f);
    });
  }
  function detalleOperacion(e) {
    var v = cifras(e);
    var p = pantalla({ titulo: T.escenarios[e].operacion, volver: sacar });
    var c = p.cuerpo;
    var t = el('article', 'tarjeta tarjeta-fija');
    t.appendChild(el('p', 'texto-fuerte', T.historial.guardadas));
    [['margen', v.margen], ['total', v.total], ['peso', v.peso]].forEach(function (k, i) {
      var d = el('div', 'cifra cifra-' + (i + 1));
      d.appendChild(el('span', 'valor', k[1])); d.appendChild(el('span', 'texto', T.cifrasClave[k[0]]));
      t.appendChild(d);
    });
    t.appendChild(barraDe(e));
    t.appendChild(el('p', 'apoyo', T.escenarios[e].porque));
    c.appendChild(t);
    c.appendChild(boton(T.historial.tomada, '', function () { est.ops[e].tomada = true; vaciarPila(); irTab('proyecciones'); }));
    c.appendChild(boton(T.historial.pausar, 'secundario', function () { recordatorio(e); }));
    c.appendChild(el('p', 'apoyo', T.historial.nota));
    empujar(p);
  }
  function recordatorio(e) {
    var p = pantalla({ titulo: T.historial.recordatorio, volver: sacar });
    var c = p.cuerpo;
    c.appendChild(el('p', null, T.historial.recordatorioTexto));
    var sw = interruptor(T.historial.activarRecordatorio, false);
    c.appendChild(sw);
    c.appendChild(boton(T.historial.guardar, '', function () {
      est.ops[e].estado = 'pausa'; est.ops[e].recordatorio = sw.valor(); vaciarPila(); irTab('historial');
    }));
    empujar(p);
  }

  // ---------- Perfil ----------
  function renderPerfil() {
    var c = vistaTab('perfil', T.perfilTab.titulo);
    var lista = el('ul', 'lista-perfil');
    var acc = [f02, f03, f04, f05, f06];
    T.perfilTab.filas.forEach(function (t, i) {
      var li = el('li'); var b = el('button', 'fila-perfil'); b.type = 'button';
      b.appendChild(el('span', null, t)); b.appendChild(icono('flecha'));
      b.addEventListener('click', acc[i]);
      li.appendChild(b); lista.appendChild(li);
    });
    c.appendChild(lista);
  }
  function f02() {
    var F = T.perfilTab.f02; var llena = est.primerUsoHecho;
    var p = pantalla({ titulo: F.titulo, volver: sacar }); var c = p.cuerpo;
    c.appendChild(campo(F.nombre, { valor: est.nombre }).nodo);
    c.appendChild(campo(F.correo, { valor: est.correo }).nodo);
    c.appendChild(campo(F.ingreso, { valor: llena ? T.perfil.s1.ingresoValor : '' }).nodo);
    c.appendChild(campo(F.compromisos, { valor: llena ? T.perfil.s2.montoValor : '' }).nodo);
    c.appendChild(campo('Deuda', { valor: llena ? F.deuda.split(': ')[1] : '' }).nodo);
    c.appendChild(campo('Objetivo', { valor: llena ? F.objetivo.split(': ')[1] : '' }).nodo);
    c.appendChild(boton(F.guardar, '', sacar));
    empujar(p);
  }
  function f03() {
    var F = T.perfilTab.f03;
    var p = pantalla({ titulo: F.titulo, volver: sacar }); var c = p.cuerpo;
    var t1 = el('article', 'tarjeta tarjeta-fija'); t1.appendChild(el('h2', null, F.autorizacion)); t1.appendChild(el('p', null, F.estados[est.autorizacion])); c.appendChild(t1);
    var t2 = el('article', 'tarjeta tarjeta-fija'); t2.appendChild(el('h2', null, F.datos)); t2.appendChild(el('p', null, F.datosTexto)); c.appendChild(t2);
    c.appendChild(boton(F.cambiar, 'secundario', function () { sacar(); empujar(pAutorizacion(true)); }));
    c.appendChild(boton(F.corregir, 'secundario', function () { sacar(); f02(); }));
    empujar(p);
  }
  function f04() {
    var F = T.perfilTab.f04;
    var p = pantalla({ titulo: F.titulo, volver: sacar }); var c = p.cuerpo;
    c.appendChild(el('p', 'etiqueta', F.frecuencia));
    c.appendChild(chipsUnicos(F.frecuencias, est.frecuencia, function (v) { est.frecuencia = v; }).nodo);
    c.appendChild(el('p', 'etiqueta', F.intensidad));
    c.appendChild(chipsUnicos(F.intensidades, est.intensidad, function (v) { est.intensidad = v; }).nodo);
    c.appendChild(el('p', 'apoyo', F.nota));
    empujar(p);
  }
  function f05() {
    var F = T.perfilTab.f05;
    var p = pantalla({ titulo: F.titulo, volver: sacar }); var c = p.cuerpo;
    var t = el('article', 'tarjeta tarjeta-fija'); t.appendChild(el('p', null, F.texto)); c.appendChild(t);
    var t2 = el('article', 'tarjeta tarjeta-fija'); t2.appendChild(el('h2', null, F.limitesTitulo)); t2.appendChild(el('p', null, F.limitesTexto)); c.appendChild(t2);
    empujar(p);
  }
  function f06() {
    var F = T.perfilTab.f06;
    var p = pantalla({ titulo: F.titulo, volver: sacar }); var c = p.cuerpo;
    c.appendChild(el('p', null, F.texto));
    c.appendChild(boton(F.borrar, '', sacar));          // el prototipo no guarda datos: no hay nada que borrar
    c.appendChild(boton(F.cancelar, 'secundario', sacar));
    empujar(p);
  }

  // ---------- alerta de nivel 3 (A02) y apertura de Ellia ----------
  function mostrarAlerta() {
    if (est.esc !== '2') return;
    est.avisoRecibido = true; est.avisoPendiente = true; pintarPunto();
    estadoPanel('Escenario 2: alerta de nivel 3');
    avisoSistema(T.alerta.titulo, relleno(T.alerta.texto, cifras('2')), [
      { texto: T.alerta.botones[0], alClic: function () { cerrarAviso(); } },
      { texto: T.alerta.botones[1], alClic: function () { cerrarAviso(); } },
      { texto: T.alerta.botones[2], alClic: abrirEllia }
    ]);
  }
  function cerrarAviso() {
    // Seguir con la tarea y Aceptar la alerta llevan al Historial, como en el prototipo de interfaz.
    est.ops['2'] = { estado: 'ignorada', tomada: false };
    vaciarPila(); irTab('historial');
  }
  function abrirEllia() {
    vaciarPila();
    window.ElliaChat.iniciar({ esc: '2', modo: 'aviso', consulta: false });
    irTab('ellia');
  }

  // ---------- fin del recorrido del chat ----------
  window.ElliaChat.alFin(function (e) {
    est.ops[e] = { estado: 'decidida', tomada: false };
    irTab('historial');
  });

  // ---------- primer uso ----------
  function iniciarPrimerUso() { vaciarPila(); $('telefono').classList.add('sin-tabs'); empujar(pAcceso()); }
  function terminarPrimerUso() {
    est.primerUsoHecho = true;
    $('telefono').classList.remove('sin-tabs');
    vaciarPila();
    window.ElliaChat.iniciar({ esc: est.esc || '1', modo: 'inicio', consulta: est.esc !== '2' });
    irTab('ellia');
    estadoPanel('Primer uso terminado');
  }

  function pAcceso() {
    var p = pantalla({ encabezado: false, cls: 'pantalla-acceso' }); var c = p.cuerpo;
    c.appendChild(el('div', 'espacio'));
    var logo = el('img', 'logo-grande'); logo.src = 'img/ellia-isologo.png'; logo.alt = 'Ellia'; logo.width = 234; c.appendChild(logo);
    c.appendChild(el('p', 'lema', T.acceso.lema));
    c.appendChild(el('div', 'espacio'));
    c.appendChild(boton(T.acceso.iniciar, '', function () { empujar(pLogin()); }));
    c.appendChild(boton(T.acceso.crear, 'secundario', function () { empujar(pCuenta()); }));
    return p;
  }
  function pLogin() {
    var L = T.login; var p = pantalla({ volver: sacar }); var c = p.cuerpo;
    c.appendChild(el('h2', 'titulo-pantalla', L.titulo));
    c.appendChild(campo(L.correo + ' (' + L.correoEjemplo + ')', { tipo: 'email', modo: 'email' }).nodo);
    c.appendChild(campo(L.contrasena, { tipo: 'password' }).nodo);
    c.appendChild(el('div', 'espacio'));
    c.appendChild(boton(L.boton, '', terminarPrimerUso));
    return p;
  }
  function pCuenta() {
    var K = T.cuenta; var p = pantalla({ titulo: K.encabezado, volver: sacar }); var c = p.cuerpo;
    c.appendChild(el('h2', 'titulo-pantalla', K.titulo));
    var n = campo(K.nombre + ' (' + K.nombreAyuda + ')');
    var m = campo(K.correo + ' (' + K.correoEjemplo + ')', { tipo: 'email', modo: 'email' });
    c.appendChild(n.nodo); c.appendChild(m.nodo);
    c.appendChild(campo(K.contrasena, { tipo: 'password' }).nodo);
    c.appendChild(campo(K.confirmar, { tipo: 'password' }).nodo);
    c.appendChild(casilla(K.terminos, false)); c.appendChild(casilla(K.privacidad, false));
    c.appendChild(el('div', 'espacio'));
    c.appendChild(boton(K.boton, '', function () { est.nombre = n.input.value; est.correo = m.input.value; empujar(pSeccion(1)); }));
    return p;
  }

  // Secciones 1 a 4 del perfil financiero, cada una con su confirmación y su aviso al omitir.
  function pSeccion(n) {
    var S = T.perfil['s' + n]; var P = T.perfil;
    var p = pantalla({ titulo: P.encabezado, volver: sacar }); var c = p.cuerpo;
    c.appendChild(pasos(n, 4, S.paso));
    c.appendChild(el('h2', 'titulo-pantalla', S.titulo));
    var filas;   // lo que muestra la confirmación, tomado de lo que el participante tiene en pantalla
    if (n === 1) {
      var ing = campo(S.ingreso, { valor: S.ingresoValor, modo: 'numeric' }); c.appendChild(ing.nodo);
      c.appendChild(el('p', 'etiqueta', S.tipo));
      var tipo = chipsUnicos(S.tipos, -1); c.appendChild(tipo.nodo);
      var wP = el('div', 'campo-form'); var idP = 'cf' + (++uid);
      var lP = el('label', null, S.periodicidad); lP.setAttribute('for', idP);
      var sel = el('select'); sel.id = idP;
      [S.periodicidadAyuda, 'Mensual', 'Quincenal', 'Semanal'].forEach(function (o, i) { var op = el('option', null, o); op.value = i === 0 ? '' : o; sel.appendChild(op); });
      wP.appendChild(lP); wP.appendChild(sel); c.appendChild(wP);
      c.appendChild(campo(S.segunda, { ayuda: S.segundaAyuda, modo: 'numeric' }).nodo);
      filas = function () {
        var f = [[T.confirmacion.ingreso, ing.input.value]];
        if (tipo.valor() >= 0) f.push([T.confirmacion.tipoIngresos, S.tipos[tipo.valor()]]);
        if (sel.value) f.push([T.confirmacion.periodicidad, sel.value]);
        return f;
      };
    } else if (n === 2) {
      c.appendChild(el('p', 'etiqueta', S.tipos));
      var marcadas = S.opciones.map(function (o, i) { return casilla(o, S.seleccionados.indexOf(i) >= 0); });
      marcadas.forEach(function (m) { c.appendChild(m); });
      var mto = campo(S.monto, { valor: S.montoValor, modo: 'numeric' }); c.appendChild(mto.nodo);
      c.appendChild(campo(S.variables, { modo: 'numeric' }).nodo);
      filas = function () {
        var elegidas = S.opciones.filter(function (o, i) { return marcadas[i].valor(); });
        return [[T.confirmacion.compromisos, elegidas.join(', ')], [T.confirmacion.montoMensual, mto.input.value]];
      };
    } else if (n === 3) {
      c.appendChild(el('p', 'etiqueta', S.pregunta));
      c.appendChild(chipsUnicos(S.respuestas, 0).nodo);
      var td = campo(S.tipo, { valor: S.tipoValor }); c.appendChild(td.nodo);
      c.appendChild(campo(S.adeudado, { modo: 'numeric' }).nodo);
      var cm = campo(S.cuota, { valor: S.cuotaValor, modo: 'numeric' }); c.appendChild(cm.nodo);
      var cp = campo(S.pendientes, { valor: S.pendientesValor, modo: 'numeric' }); c.appendChild(cp.nodo);
      filas = function () { return [[T.confirmacion.tipoDeuda, td.input.value], [T.confirmacion.cuotaMensual, cm.input.value], [T.confirmacion.cuotasPendientes, cp.input.value]]; };
    } else {
      var ob = campo(S.objetivo, { valor: S.objetivoValor }); c.appendChild(ob.nodo);
      var pl = campo(S.plazo, { valor: S.plazoValor }); c.appendChild(pl.nodo);
      filas = function () { return [[T.confirmacion.objetivo, ob.input.value], [T.confirmacion.plazo, pl.input.value]]; };
    }
    c.appendChild(el('div', 'espacio'));
    function siguiente() { if (n < 4) empujar(pSeccion(n + 1)); else empujar(pAutorizacion(false)); }
    c.appendChild(boton(P.continuar, '', function () {
      hoja(T.confirmacion.titulo, filas(), T.confirmacion.confirmar, T.confirmacion.corregir, siguiente);
    }));
    c.appendChild(enlace(P.omitir, function () {
      hoja(T.omitir.texto, [], T.omitir.omitir, T.omitir.volver, siguiente);
    }));
    return p;
  }

  function pAutorizacion(edicion) {
    var A = T.autorizacion; var p = pantalla({ titulo: A.encabezado, volver: sacar }); var c = p.cuerpo;
    c.appendChild(el('h2', 'titulo-pantalla titulo-medio', A.titulo));
    c.appendChild(el('p', null, A.texto));
    var elegido = est.autorizacion;
    var grupo = el('div', 'opciones'); grupo.setAttribute('role', 'radiogroup'); grupo.setAttribute('aria-label', A.titulo);
    var bs = A.opciones.map(function (o) {
      var b = el('button', 'opcion'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.id = o.id;
      var tx = el('span', 'opcion-texto'); tx.appendChild(el('span', 'opcion-titulo', o.titulo)); tx.appendChild(el('span', 'opcion-detalle', o.detalle)); b.appendChild(tx);
      b.addEventListener('click', function () { elegido = o.id; pintar(); });
      grupo.appendChild(b); return b;
    });
    function pintar() { bs.forEach(function (b) { b.setAttribute('aria-checked', b.dataset.id === elegido ? 'true' : 'false'); }); }
    pintar(); c.appendChild(grupo);
    c.appendChild(el('div', 'espacio'));
    c.appendChild(boton(A.boton, '', function () {
      est.autorizacion = elegido;
      if (edicion) { sacar(); return; }
      if (elegido === 'apps') empujar(pAplicaciones());
      else if (elegido === 'general') empujar(pNotificaciones());
      else empujar(pSinAutorizacion());
    }));
    return p;
  }
  function pAplicaciones() {
    var A = T.aplicaciones; var p = pantalla({ titulo: T.autorizacion.encabezado, volver: sacar }); var c = p.cuerpo;
    c.appendChild(el('h2', 'titulo-pantalla titulo-medio', A.titulo));
    var bc;
    function actualizar() { bc.disabled = !cs.some(function (x) { return x.valor(); }); }
    var cs = A.lista.map(function (a) { var x = casilla(a, false, actualizar); c.appendChild(x); return x; });
    c.appendChild(el('p', 'apoyo', A.ayuda));
    c.appendChild(el('div', 'espacio'));
    bc = boton(A.boton, '', function () { empujar(pNotificaciones()); }); bc.disabled = true; c.appendChild(bc);
    return p;
  }
  function pNotificaciones() {
    var N = T.notificaciones; var p = pantalla({ encabezado: false }); var c = p.cuerpo;
    c.appendChild(el('div', 'espacio'));
    var ic = el('div', 'icono-grande'); ic.innerHTML = ICONOS.notificaciones; ic.setAttribute('aria-hidden', 'true'); c.appendChild(ic);
    c.appendChild(el('h2', 'titulo-pantalla titulo-centro', N.titulo));
    c.appendChild(el('p', 'centro', N.texto));
    c.appendChild(el('div', 'espacio'));
    c.appendChild(boton(N.activar, '', pedirPermiso));
    c.appendChild(enlace(N.ahoraNo, terminarPrimerUso));
    return p;
  }
  function pedirPermiso() {
    var S = T.permisoSistema;
    avisoSistema(S.titulo, S.texto, [
      { texto: S.noPermitir, alClic: function () { est.permiso = false; empujar(pSinAutorizacion()); } },
      { texto: S.permitir, alClic: function () { est.permiso = true; terminarPrimerUso(); } }
    ]);
  }
  function pSinAutorizacion() {
    var S = T.sinAutorizacion; var p = pantalla({ encabezado: false }); var c = p.cuerpo;
    c.appendChild(el('div', 'espacio'));
    c.appendChild(el('h2', 'titulo-pantalla titulo-centro', S.titulo));
    c.appendChild(el('p', 'centro', S.texto));
    c.appendChild(el('div', 'espacio'));
    c.appendChild(boton(S.boton, '', terminarPrimerUso));
    return p;
  }

  // ---------- arranque y panel ----------
  function iniciarSesion(inicio) {
    est = estadoInicial(inicio);
    vaciarPila(); $('sistema').hidden = true; vaciar($('sistema'));
    $('telefono').classList.remove('sin-tabs');
    armarTabs();
    if (conPanel) { $('panel-inicio').value = inicio; $('panel-alerta').hidden = est.esc !== '2'; $('panel-pushcut').hidden = est.esc !== '2'; }
    window.ElliaChat.iniciar({ esc: est.esc || '1', modo: 'inicio', consulta: est.esc !== '2' });
    irTab('ellia');
    if (inicio === 'primeruso') iniciarPrimerUso();
    else if (params.get('entrada') === 'aviso' && est.esc === '2') mostrarAlerta();
    estadoPanel('Inicio: ' + inicio);
  }
  function inicioDesdeUrl() {
    var e = params.get('escenario');
    if (params.get('inicio') === 'primeruso') return 'primeruso';
    if (e === '1') return 'esc1';
    if (e === '2') return 'esc2';
    return 'primeruso';
  }

  Promise.all([
    fetch('data/textos.json').then(function (r) { return r.json(); }),
    fetch('data/respuestas.json').then(function (r) { return r.json(); }),
    fetch('data/escenarios.json').then(function (r) { return r.json(); })
  ]).then(function (r) {
    T = r[0]; RESP = r[1]; DATOS = r[2];
    // Las cifras de la conversación se calculan con las reglas de calculo.js y se insertan en los marcadores de respuestas.json.
    ['1', '2'].forEach(function (e) {
      RESP.escenarios[e] = window.ElliaPlantillas.resolver(RESP.escenarios[e],
        window.ElliaPlantillas.cifrasDe(window.ElliaCalculo, DATOS.perfil, DATOS.escenarios[e]));
    });
    window.ElliaChat.cargar(RESP);
    // La simulación se muestra en una pantalla aparte, a la que se llega desde el chat (9.3.4). Al volver, sigue la conversación.
    window.ElliaChat.abrirSimulacion(function (nodo, rotulo, alCerrar) {
      var p = pantalla({ volver: function () { sacar(); if (alCerrar) alCerrar(); } });
      p.setAttribute('aria-label', rotulo); p.classList.add('pantalla-simulacion');
      p.cuerpo.appendChild(nodo); empujar(p);
      nodo.scrollIntoView && nodo.scrollIntoView({ block: 'start' });
    });
    if (conPanel) {
      $('panel').hidden = false;
      $('panel-inicio').addEventListener('change', function (e) { iniciarSesion(e.target.value); });
      $('panel-reiniciar').addEventListener('click', function () { iniciarSesion($('panel-inicio').value); });
      $('panel-alerta').addEventListener('click', mostrarAlerta);
      // Envío del aviso con Pushcut. La clave solo se lee del campo en el momento del clic y no se guarda.
      var urlBase = location.origin + location.pathname.replace(/[^\/]*$/, '');
      // Solo se propone una dirección si la página se abrió desde http o https (publicada o con servidor local).
      $('pc-url').value = /^https?:$/.test(location.protocol) ? urlBase + '?escenario=2&entrada=aviso' : '';
      $('pc-enviar').addEventListener('click', function () {
        var sal = $('pc-estado'); sal.textContent = 'Enviando...';
        window.ElliaPushcut.programar({
          clave: $('pc-clave').value.trim(), nombre: $('pc-nombre').value.trim(),
          retrasoSegundos: $('pc-retraso').value, urlDestino: $('pc-url').value.trim()
        }).then(function (r) { sal.textContent = r.mensaje; });
      });
    }
    iniciarSesion(inicioDesdeUrl());
  }).catch(function (err) {
    var m = el('p', null, 'No se pudieron cargar los datos del prototipo. Ábrelo desde la dirección publicada o con un servidor local (por ejemplo Live Server de Visual Studio Code). ' + (err && err.message ? err.message : ''));
    m.style.padding = '1.5rem'; document.body.appendChild(m);
  });
})();
