/*
 * APEX Session Peek
 * Agrega el botón "Session Peek" a la barra de desarrollo de APEX. Muestra los items de página (navegador vs servidor),
 * los items de aplicación, las Interactive Grids y las llamadas Ajax (apex.server.process / plugin). Los valores de
 * servidor y de aplicación se leen de la pantalla estándar "Ver Estado de la Sesión" del Builder (la misma que abre el
 * menú Sesión de la barra); no hay servidores externos ni se envía información fuera del navegador.
 * Se ejecuta en el mundo MAIN de la página porque necesita el objeto global `apex`.
 */
(function () {
  'use strict';
  if (window.__apexSessionPeek) return;
  window.__apexSessionPeek = true;

  var BTN_ID = 'apexSessionPeekBtn', PANEL_ID = 'apexSessionPeekPanel', STYLE_ID = 'apexSessionPeekCss';
  var state = { tab: 'page', server: null, serverErr: null, appErr: null, onlyDiff: false, editing: false, open: {}, msg: null };
  var errs = [], loadFail = {}, MAX_ERR = 100;
  var log = [], seq = 0, MAX_LOG = 100, MAX_TXT = 8000, MAX_IR_ROWS = 200, chgTimer = null;

  var ES = /^es/i.test(navigator.language || '');
  var D = {
    btn: ['Session Peek', 'Session Peek'], title: ['Valores de sesión', 'Session values'],
    refresh: ['Actualizar', 'Refresh'], close: ['Cerrar', 'Close'], tPage: ['Página', 'Page'], tApp: ['Aplicación', 'Application'], tGrid: ['Grids / IR', 'Grids / IR'],
    tAjax: ['Ajax', 'Ajax'],
    filter: ['Filtrar por nombre o valor…', 'Filter by name or value…'], empty: ['(vacío)', '(empty)'],
    item: ['Item', 'Item'], value: ['Valor', 'Value'], browser: ['Navegador', 'Browser'], server: ['Servidor', 'Server'],
    copy: ['Clic para copiar', 'Click to copy'], none: ['Sin resultados.', 'No results.'], loading: ['Cargando…', 'Loading…'],
    onlyDiff: ['Solo diferencias', 'Only differences'],
    copyAll: ['Copiar como JSON', 'Copy as JSON'], copyAllT: ['Copiar el contenido de la pestaña como JSON', 'Copy the tab content as JSON'],
    menu: ['Más opciones', 'More options'],
    copied: ['Copiado', 'Copied'], copyVal: ['Copiar valor', 'Copy value'],
    editHint: ['Doble clic para editar (Enter guarda, Esc cancela)', 'Double-click to edit (Enter saves, Esc cancels)'],
    editErr: ['No se pudo asignar el valor de', 'Could not set the value of'],
    noBuilder: ['No se encontró la sesión del Builder en la barra de desarrollo.', 'Builder session not found in the developer toolbar.'],
    errSession: ['No se pudo leer el estado de sesión', 'Could not read the session state'],
    errApp: ['No se pudo leer los items de aplicación', 'Could not read the application items'],
    noView: ['la pantalla no aplicó la vista', 'the screen did not apply the view'],
    onlyBrowser: ['Se muestran solo los valores del navegador.', 'Showing browser values only.'],
    appHint: ['Los items de aplicación solo se pueden leer del estado de sesión del Builder.', 'Application items can only be read from the Builder session state.'],
    records: ['registros', 'records'], gBorrado: ['borrado', 'deleted'], gNuevo: ['nuevo', 'new'], gMod: ['modificado', 'modified'], gSel: ['seleccionado', 'selected'],
    gNoRows: ['Sin filas nuevas, modificadas ni seleccionadas.', 'No new, modified or selected rows.'],
    gFail: ['No se pudo leer esta grilla.', 'Could not read this grid.'], gNone: ['La página no tiene Interactive Grids ni Interactive Reports.', 'This page has no Interactive Grids or Interactive Reports.'],
    rRows: ['filas', 'rows'], rHidden: ['ocultas', 'hidden'], rHidKey: ['_oculta', '_hidden'], rReport: ['Reporte', 'Report'], rSearch: ['Búsqueda', 'Search'],
    rFilters: ['Filtros', 'Filters'], rSort: ['Orden', 'Sort'], rOff: ['desactivado', 'disabled'],
    rData: ['Filas por columna (items ocultos como Columna.fNN)', 'Rows by column (hidden items as Column.fNN)'], rNoData: ['Sin datos.', 'No data.'],
    rFail: ['No se pudo leer este reporte.', 'Could not read this report.'],
    tRes: ['JS / CSS', 'JS / CSS'], resLibs: ['Librerías detectadas', 'Detected libraries'],
    resApp: ['Archivos de la aplicación / workspace', 'Application / workspace files'], resExt: ['Externos (CDN)', 'External (CDN)'],
    resOther: ['Otros del servidor', 'Other server files'], resApex: ['APEX (núcleo)', 'APEX (core)'],
    resInline: ['Bloques inline', 'Inline blocks'], resFail: ['falló', 'failed'],
    resOk: ['Todos los archivos cargaron bien y no hubo errores de JavaScript.', 'All files loaded fine and there were no JavaScript errors.'],
    resProb: ['archivos con problemas', 'files with problems'], resProbS: ['con problemas', 'with problems'],
    resProb1: ['archivo con problemas', 'file with problems'], errJs1: ['error de JavaScript', 'JavaScript error'],
    errShort1: ['error', 'error'], rHidden1: ['oculta', 'hidden'], rRows1: ['fila', 'row'], records1: ['registro', 'record'],
    resBlocks1: ['bloque', 'block'], errJs: ['errores de JavaScript', 'JavaScript errors'],
    errTitle: ['Errores de JavaScript', 'JavaScript errors'], errHint: ['Registrados desde que se abrió la página.', 'Recorded since the page opened.'],
    errLoad: ['No se pudo cargar el archivo', 'The file could not be loaded'], errShort: ['errores', 'errors'],
    kLoad: ['carga', 'load'], kJs: ['error', 'error'], kProm: ['promesa', 'promise'], resMime: ['tipo', 'type'],
    resUnknown: ['El navegador no informó cómo cargó este archivo.', 'The browser did not report how this file loaded.'],
    resMimeT: ['El servidor lo devolvió con un tipo que no corresponde (suele ser una página de error o de login).', 'The server returned it with the wrong type (usually an error or login page).'], resNone: ['Sin archivos.', 'No files.'],
    resUrl: ['Clic para copiar la URL', 'Click to copy the URL'], resCache: ['caché', 'cache'],
    resBlocks: ['bloques', 'blocks'],
    aHint: ['Llamadas apex.server.process / plugin desde que se cargó la página.', 'apex.server.process / plugin calls since the page loaded.'],
    aNone: ['Todavía no hubo llamadas Ajax.', 'No Ajax calls yet.'], aClear: ['Limpiar', 'Clear'],
    aReq: ['Petición', 'Request'], aResp: ['Respuesta', 'Response'],
    aPend: ['pendiente', 'pending'], aErr: ['error', 'error'], aAbort: ['cancelada', 'aborted']
  };
  function T(k) { return D[k][ES ? 0 : 1]; }
  // Cantidad con su palabra en singular o plural (la forma singular está en la clave con sufijo 1)
  function TN(n, k) { return n + ' ' + T(n === 1 && D[k + '1'] ? k + '1' : k); }

  var P = '#' + PANEL_ID;
  // Estilo de herramienta de desarrollo: plano, bordes finos, grises neutros, valores en monoespaciada.
  // Colores en variables para el modo oscuro (sigue el tema del sistema).
  var LIGHT = '--bg:#fff;--bg2:#f6f7f9;--bd:#d5d8dd;--bd2:#eceef1;--fg:#1d2127;--fg2:#5d6470;--fg3:#8a909a;--ac:#0b62c4;' +
    '--hov:#f0f2f5;--sel:#e7effa;--diff:#fff8df;--diffbd:#c99700;--ok:#1d7a38;--err:#c4271b;--warnbg:#fff6df;--warnfg:#6e4c00;--name:#7b2d8e;';
  var DARK = '--bg:#202226;--bg2:#2a2c31;--bd:#3c3f46;--bd2:#303338;--fg:#e2e4e8;--fg2:#a8adb5;--fg3:#7c818a;--ac:#5ea3ff;' +
    '--hov:#2f3237;--sel:#27364b;--diff:#3a3320;--diffbd:#d0a72a;--ok:#5cc27a;--err:#ff7b72;--warnbg:#3a3220;--warnfg:#f0c96a;--name:#d69be3;';
  var MONO = 'Consolas,"Cascadia Mono","SF Mono",Menlo,monospace';
  var CSS = P + '{' + LIGHT + 'position:fixed;right:16px;bottom:56px;width:540px;height:460px;min-width:360px;min-height:240px;' +
    'display:flex;flex-direction:column;resize:both;overflow:hidden;background:var(--bg);color:var(--fg);border:1px solid var(--bd);' +
    'border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.14);z-index:99999;font:12px/1.45 system-ui,"Segoe UI",sans-serif;text-align:left}' +
    '@media (prefers-color-scheme:dark){' + P + '{' + DARK + 'box-shadow:0 6px 24px rgba(0,0,0,.45)}}' +
    P + ' *{box-sizing:border-box}' +
    P + ' .h{display:flex;align-items:center;gap:2px;height:32px;padding:0 4px 0 10px;background:var(--bg2);border-bottom:1px solid var(--bd);cursor:move;user-select:none}' +
    P + ' .h b{flex:1;font-size:12px;font-weight:600}' +
    P + ' .h button{display:inline-flex;align-items:center;justify-content:center;width:26px;height:24px;padding:0;border:0;border-radius:4px;' +
    'background:transparent;color:var(--fg2);cursor:pointer}' +
    P + ' .h button:hover,' + P + ' .h button.mb.on{background:var(--hov);color:var(--fg)}' +
    P + ' svg{width:15px;height:15px;display:block}' +
    P + ' .t{display:flex;padding:0 6px;background:var(--bg2);border-bottom:1px solid var(--bd)}' +
    P + ' .t a{position:relative;padding:6px 10px 7px;color:var(--fg2);cursor:pointer;white-space:nowrap;user-select:none;text-decoration:none}' +
    P + ' .t a:hover{color:var(--fg)}' +
    P + ' .t a.on{color:var(--ac)}' +
    P + ' .t a.on::after{content:"";position:absolute;left:6px;right:6px;bottom:-1px;height:2px;background:var(--ac)}' +
    P + ' .s{display:flex;align-items:center;gap:10px;padding:5px 8px;border-bottom:1px solid var(--bd2)}' +
    P + ' .s input.q{flex:1;min-width:0;height:24px;padding:0 8px;border:1px solid var(--bd);border-radius:4px;background:var(--bg);color:var(--fg);font:inherit;outline:0}' +
    P + ' .s input.q:focus{border-color:var(--ac)}' +
    P + ' .s label{display:flex;align-items:center;gap:5px;margin:0;color:var(--fg2);font:inherit;white-space:nowrap;cursor:pointer;user-select:none}' +
    P + ' .s input[type=checkbox]{margin:0;accent-color:var(--ac)}' +
    P + ' .b{flex:1;overflow:auto;padding:0 0 8px}' +
    P + ' table{width:100%;border-collapse:collapse}' +
    P + ' th{position:sticky;top:0;z-index:1;padding:4px 8px;background:var(--bg2);border-bottom:1px solid var(--bd);text-align:left;font-weight:500;color:var(--fg2)}' +
    P + ' td{padding:3px 8px;border-bottom:1px solid var(--bd2);font:11.5px/1.5 ' + MONO + ';vertical-align:top;word-break:break-all}' +
    P + ' tr:hover td{background:var(--hov)}' +
    P + ' td.n{color:var(--name);white-space:nowrap;cursor:pointer}' +
    P + ' td.n:hover{text-decoration:underline}' +
    P + ' td.c{cursor:text}' +
    P + ' tr.d td{background:var(--diff)}' +
    P + ' tr.d td:first-child{box-shadow:inset 2px 0 var(--diffbd)}' +
    P + ' .df{margin-left:6px;color:var(--diffbd);font-weight:700}' +
    P + ' .cp{display:inline-block;vertical-align:-2px;margin-left:6px;color:var(--fg3);cursor:pointer;visibility:hidden}' +
    P + ' .cp svg{width:12px;height:12px}' +
    P + ' tr:hover .cp{visibility:visible}' +
    P + ' .cp:hover{color:var(--ac)}' +
    P + ' input.ed{width:100%;height:20px;padding:0 4px;border:1px solid var(--ac);border-radius:3px;background:var(--bg);color:var(--fg);font:11.5px ' + MONO + ';outline:0}' +
    P + ' .e{color:var(--fg3)}' +
    P + ' .b p{margin:8px}' +
    P + ' .pill{display:inline-block;padding:0 5px;border:1px solid var(--bd);border-radius:3px;font:500 10.5px/16px system-ui,"Segoe UI",sans-serif;color:var(--fg2);white-space:nowrap}' +
    P + ' .pill.w{border-color:var(--err);color:var(--err)}' +
    P + ' .pill.ok{border-color:var(--ok);color:var(--ok)}' +
    P + ' .pill.pe{color:var(--fg3)}' +
    P + ' .note{margin:8px;padding:6px 10px;border-left:3px solid var(--diffbd);background:var(--warnbg);color:var(--warnfg)}' +
    P + ' .note.err{border-left-color:var(--err)}' +
    P + ' .okbox{margin:8px;padding:6px 10px;border-left:3px solid var(--ok);background:var(--bg2);color:var(--fg)}' +
    P + ' pre{margin:4px 8px 8px;padding:6px 8px;border:1px solid var(--bd2);border-radius:4px;background:var(--bg2);color:var(--fg);' +
    'font:11px/1.5 ' + MONO + ';white-space:pre-wrap;word-break:break-all}' +
    P + ' h4{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0;padding:10px 8px 4px;font-size:12px;font-weight:600;color:var(--fg)}' +
    P + ' .ah{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px}' +
    P + ' .ah button{height:22px;padding:0 10px;border:1px solid var(--bd);border-radius:4px;background:var(--bg);color:var(--fg);font:inherit;cursor:pointer}' +
    P + ' .ah button:hover{background:var(--hov)}' +
    P + ' details{border-bottom:1px solid var(--bd2)}' +
    P + ' summary{display:flex;align-items:center;gap:8px;padding:4px 8px;cursor:pointer;list-style:none;user-select:none}' +
    P + ' summary::-webkit-details-marker{display:none}' +
    P + ' summary::before{content:"";flex:none;border-left:4px solid var(--fg3);border-top:4px solid transparent;border-bottom:4px solid transparent;transition:transform .1s}' +
    P + ' details[open]>summary::before{transform:rotate(90deg)}' +
    P + ' summary:hover{background:var(--hov)}' +
    P + ' summary b{flex:1;font:500 11.5px ' + MONO + ';word-break:break-all}' +
    P + ' summary .e{font-size:11px;white-space:nowrap}' +
    P + ' .lb{margin:6px 8px 0;font-size:11px;color:var(--fg3)}' +
    P + ' .toast{position:absolute;left:50%;bottom:10px;max-width:85%;padding:5px 10px;border-radius:4px;background:#2b2e33;color:#f1f2f4;' +
    'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:0;transform:translate(-50%,4px);pointer-events:none;' +
    'transition:opacity .12s,transform .12s;box-shadow:0 2px 8px rgba(0,0,0,.2)}' +
    P + ' .toast.on{opacity:1;transform:translate(-50%,0)}' +
    P + ' .mn{display:none;position:absolute;top:30px;right:30px;z-index:3;min-width:190px;padding:4px 0;background:var(--bg);' +
    'border:1px solid var(--bd);border-radius:4px;box-shadow:0 4px 14px rgba(0,0,0,.14)}' +
    P + ' .mn.on{display:block}' +
    P + ' .mn a{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:5px 12px;color:var(--fg);cursor:pointer;user-select:none;text-decoration:none}' +
    P + ' .mn a:hover{background:var(--sel)}' +
    P + ' .mn a.on{color:var(--ac)}' +
    P + ' .mn hr{margin:4px 0;border:0;border-top:1px solid var(--bd2)}';

  // Íconos de trazo, del mismo grosor que los de las herramientas del navegador
  var ICONS = {
    refresh: '<path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9"/><path d="M13.5 2.5v3h-3"/>',
    menu: '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/>',
    close: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>',
    copy: '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/>'
  };
  function ico(n) {
    return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[n] + '</svg>';
  }

  function ready() { return window.apex && window.apex.item && document.getElementById('apexDevToolbar'); }

  // Contexto: si hay un modal en iframe del mismo origen y visible, se lee ese
  function ctx() {
    var f = document.querySelectorAll('iframe');
    for (var i = f.length - 1; i >= 0; i--) {
      try {
        var w = f[i].contentWindow;
        if (w && w.apex && w.apex.item && f[i].offsetParent !== null &&
            /ui-dialog|a-Dialog|t-Dialog/i.test((f[i].className || '') + (f[i].parentNode.className || ''))) return w;
      } catch (e) { /* otro origen */ }
    }
    return window;
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function val(v) { return v === '' || v == null ? '<span class="e">' + T('empty') + '</span>' : esc(v); }
  function nz(v) { return v === undefined ? null : v; }

  // Copia al portapapeles; en http (sin contexto seguro) no existe navigator.clipboard y se usa execCommand
  function copyText(s) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = s; ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) { }
      ta.remove();
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(s).catch(fallback);
    else fallback();
  }

  function clientItems(w) {
    var seen = {}, map = {};
    w.document.querySelectorAll('input[id],select[id],textarea[id]').forEach(function (e) {
      if (!/^P\d+_/.test(e.id) || seen[e.id]) return;
      seen[e.id] = 1;
      var v; try { v = w.apex.item(e.id).getValue(); } catch (x) { v = e.value; }
      map[e.id] = Array.isArray(v) ? v.join(':') : v;
    });
    return map;
  }

  // ---------- Monitor Ajax: envuelve apex.server.process y apex.server.plugin ----------

  function rep(k, v) {
    if (v && v.jquery) return '[jQuery ' + v.length + ']';
    if (v && v.nodeType) return '<' + (v.id ? '#' + v.id : v.nodeName) + '>';
    if (typeof v === 'function') return undefined;
    return v;
  }

  function stringify(v) {
    if (v == null || v === '') return '';
    var s;
    if (typeof v === 'string') { try { s = JSON.stringify(JSON.parse(v), null, 1); } catch (e) { s = v; } }
    else { try { s = JSON.stringify(v, rep, 1); } catch (e) { s = String(v); } }
    return s && s.length > MAX_TXT ? s.slice(0, MAX_TXT) + '\n…' : s;
  }

  // Id de la región a la que apunta refreshObject (texto '#id', jQuery o elemento)
  function refreshId(opts) {
    var r = opts && opts.refreshObject, id = '';
    if (typeof r === 'string') id = r.replace(/^#/, '');
    else if (r && r.jquery && r[0]) id = r[0].id || '';
    else if (r && r.nodeType) id = r.id || '';
    return id.replace(/_ir$/, '');
  }

  function ajaxName(kind, name, data, opts) {
    if (kind === 'process') return String(name);
    try {
      if (data && data.regions && data.regions[0] && data.regions[0].id) return 'region ' + data.regions[0].id;
      // Interactive Report: p_widget_name = worksheet y la acción en p_widget_action (FILTER, SORT, PAGE…)
      if (data && data.p_widget_name === 'worksheet') {
        var rid = refreshId(opts);
        return 'IR' + (rid ? ' ' + rid : '') + (data.p_widget_action ? ' · ' + data.p_widget_action : '');
      }
    } catch (e) { }
    var s = String(name || '');
    return s.length > 20 ? s.slice(0, 20) + '…' : s;
  }

  function changed() {
    if (chgTimer) return;
    chgTimer = setTimeout(function () {
      chgTimer = null;
      var p = document.getElementById(PANEL_ID);
      if (!p) return;
      if (state.tab === 'ajax' || state.tab === 'res') render(); else updateTabs(p);
    }, 150);
  }

  function track(kind, name, data, ret, t0, opts) {
    var e = { id: ++seq, kind: kind, name: ajaxName(kind, name, data, opts), t: new Date().toLocaleTimeString(), t0: t0,
              req: stringify(data), status: 'p', ms: null, resp: '' };
    log.unshift(e);
    if (log.length > MAX_LOG) log.pop();
    function ok(d) {
      e.ms = Date.now() - e.t0;
      e.status = d && typeof d === 'object' && (d.error || d.errors) ? 'e' : 'o';
      e.resp = stringify(d); changed();
    }
    function ko(x, ts, er) {
      e.ms = Date.now() - e.t0;
      e.status = ts === 'abort' ? 'a' : 'e';
      e.resp = ((x && x.status ? 'HTTP ' + x.status + ' ' : '') + (ts || '') + (er ? ' ' + er : '')).trim() +
        (x && x.responseText ? '\n' + stringify(x.responseText) : '');
      changed();
    }
    if (ret && typeof ret.done === 'function' && typeof ret.fail === 'function') ret.done(ok).fail(ko);
    else if (ret && typeof ret.then === 'function') ret.then(ok, ko);
    else { e.status = 'o'; e.ms = Date.now() - t0; }
    changed();
  }

  function hookAjax(w) {
    try {
      var s = w.apex && w.apex.server;
      if (!s || s.__aspHooked) return;
      ['process', 'plugin'].forEach(function (k) {
        var orig = s[k];
        if (typeof orig !== 'function') return;
        s[k] = function (pName, pData, pOptions) {
          var t0 = Date.now(), ret = orig.apply(this, arguments);
          try { track(k, pName, pData, ret, t0, pOptions); } catch (e) { }
          return ret;
        };
      });
      s.__aspHooked = true;
    } catch (e) { /* otro origen o apex no cargado */ }
  }

  // ---------- Errores: archivos que no cargan y errores de JavaScript ----------

  function isOwn(u) { return /^(chrome-extension|extension|moz-extension):/.test(u || ''); }

  function pushErr(e) {
    e.t = new Date().toLocaleTimeString();
    errs.unshift(e);
    if (errs.length > MAX_ERR) errs.pop();
    changed();
  }

  function hookErrors(w) {
    try {
      if (w.__aspErr) return;
      w.__aspErr = true;
      // El búfer de Resource Timing trae 250 entradas por defecto; una página APEX con muchos archivos lo puede llenar
      try { w.performance.setResourceTimingBufferSize(1000); } catch (e) { }
      // En captura: el error de carga de <script>/<link> no burbujea
      w.addEventListener('error', function (e) {
        var t = e.target;
        if (t && t !== w && (t.tagName === 'SCRIPT' || t.tagName === 'LINK')) {
          var u = t.src || t.href;
          if (!u || isOwn(u)) return;
          loadFail[u] = true;
          pushErr({ kind: 'load', msg: T('errLoad'), file: u });
        } else if (e.message && !isOwn(e.filename)) {
          pushErr({ kind: 'js', msg: e.message, file: e.filename || '', line: e.lineno, col: e.colno });
        }
      }, true);
      w.addEventListener('unhandledrejection', function (e) {
        var r = e.reason;
        pushErr({ kind: 'prom', msg: (r && (r.message || r.statusText)) || String(r), file: '' });
      });
    } catch (e) { /* otro origen */ }
  }

  // La página y los modales (cada iframe tiene su propio apex; un modal que navega crea uno nuevo)
  function hookAll() {
    hookAjax(window); hookErrors(window);
    document.querySelectorAll('iframe').forEach(function (f) {
      try { hookAjax(f.contentWindow); hookErrors(f.contentWindow); } catch (e) { }
    });
  }

  // ---------- Estado de sesión del servidor ----------

  // URL de la pantalla "Ver Estado de la Sesión" (view: P = items de página, I = items de aplicación)
  function sessionUrl(w, view) {
    var b = document.querySelector('#apexDevToolbar button[data-link]'), link = b && b.dataset.link;
    var bs = link && /[?&]session=(\d+)/.exec(link);
    if (!bs) return null;
    var base = link.split('?')[0].replace(/workspace\/home$/, 'app-builder/session-state');
    var app = w.$v('pFlowId'), pg = w.$v('pFlowStepId'), ses = w.$v('pInstance');
    return base + '?f4000_flow_session=' + ses + '&f4000_p34_flow=' + app + '&f4000_p34_page=' + pg +
      '&p34_view=' + view + '&p34_rows=5000' +
      '&fb_flow_id=' + app + '&request=PAGE&clear=34&debug=NO&session=' + bs[1];
  }

  // Extrae {n, v} de la tabla; las columnas se ubican por el encabezado (inglés o español)
  function parseRows(html, view) {
    var d = new DOMParser().parseFromString(html, 'text/html'), out = [];
    var sel = d.querySelector('[name="P34_VIEW"]');
    if (sel && view && sel.value !== view) throw new Error(T('noView') + ' ' + view);
    d.querySelectorAll('table').forEach(function (t) {
      var hs = [].slice.call(t.querySelectorAll('th')).map(function (x) { return x.textContent.trim(); });
      var ni = hs.findIndex(function (x) { return /item name|nombre/i.test(x); });
      var vi = hs.findIndex(function (x) { return /item value|valor/i.test(x); });
      if (ni < 0 || vi < 0) return;
      [].slice.call(t.querySelectorAll('tr')).forEach(function (tr) {
        var c = tr.cells;
        if (tr.querySelector('th') || c.length <= Math.max(ni, vi)) return;
        var n = c[ni].textContent.trim();
        if (n) out.push({ n: n, v: c[vi].textContent.trim() });
      });
    });
    return out;
  }

  function loadServer(done) {
    state.server = null; state.serverErr = null; state.appErr = null;
    var pu, au;
    try { var w = ctx(); pu = sessionUrl(w, 'P'); au = sessionUrl(w, 'I'); } catch (e) { }
    if (!pu) { state.serverErr = T('noBuilder'); return done(); }
    function get(u, view) {
      return fetch(u, { credentials: 'include' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(function (h) { return parseRows(h, view); });
    }
    state.server = { page: [], app: [] };
    var pReq = get(pu, 'P').then(function (r) { state.server.page = r; }, function (e) { state.serverErr = T('errSession') + ' (' + e.message + ').'; });
    var aReq = get(au, 'I').then(function (r) { state.server.app = r; }, function (e) { state.appErr = T('errApp') + ' (' + e.message + ').'; });
    Promise.all([pReq, aReq]).then(done);
  }

  // ---------- Datos de cada pestaña ----------

  function filt(rows, q) { return rows.filter(function (r) { return !q || (r.n + ' ' + (r.c || '') + ' ' + (r.s || '')).toLowerCase().indexOf(q) >= 0; }); }

  function pageData(w, q) {
    var c = clientItems(w), srv = {}, hasSrv = !!(state.server && state.server.page && state.server.page.length);
    if (hasSrv) state.server.page.forEach(function (i) { srv[i.n] = i.v; });
    var names = {}; Object.keys(c).forEach(function (k) { names[k] = 1; }); Object.keys(srv).forEach(function (k) { names[k] = 1; });
    var rows = Object.keys(names).sort().map(function (n) {
      var r = { n: n, c: c[n], s: hasSrv ? srv[n] : undefined };
      r.diff = hasSrv && r.s !== undefined && r.c !== undefined && String(r.c || '') !== String(r.s || '');
      return r;
    });
    rows = filt(rows, q);
    if (state.onlyDiff) rows = rows.filter(function (r) { return r.diff; });
    return { rows: rows, hasSrv: hasSrv };
  }

  function appRows(q) { return filt(((state.server && state.server.app) || []).map(function (i) { return { n: i.n, c: i.v }; }), q); }

  function gridData(w) {
    var out = [];
    w.document.querySelectorAll('.a-IG').forEach(function (el) {
      var id = (el.id || '').replace(/_ig$/, '');
      try {
        var view = w.apex.region(id).widget().interactiveGrid('getViews', 'grid');
        var model = view.model, fields = Object.keys(model.getOption('fields')), recs = [], sels = view.getSelectedRecords();
        model.forEach(function (rec, idx, rid) {
          var md = model.getRecordMetadata(rid) || {};
          var st = md.deleted ? T('gBorrado') : md.inserted ? T('gNuevo') : md.updated ? T('gMod') : '';
          if (st || sels.indexOf(rec) >= 0) {
            var o = { _state: st || T('gSel') };
            fields.forEach(function (f) { o[f] = model.getValue(rec, f); });
            recs.push(o);
          }
        });
        out.push({ id: id, total: model.getTotalRecords(), rows: recs });
      } catch (e) { out.push({ id: id, error: T('gFail') }); }
    });
    return out;
  }

  // Interactive Reports: no tienen modelo en el cliente como el IG, así que se leen del DOM que dibuja APEX.
  // Las columnas se identifican por el id del th (alias de la columna) y el atributo headers de cada td.
  function txt(e) { return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }

  // Valor de una celda: los checkbox (APEX_ITEM.CHECKBOX2 y similares) no tienen texto, se muestra su estado
  function cellValue(td) {
    var cb = td.querySelector('input[type="checkbox"], input[type="radio"]');
    if (cb) return (cb.checked ? '[x]' : '[ ]') + (cb.value && cb.value !== 'on' ? ' ' + cb.value : '');
    var f = td.querySelector('input:not([type="hidden"]), select, textarea');
    if (f) return f.value;
    return txt(td);
  }

  // Fila oculta por CSS o JavaScript (display:none, visibility, atributo hidden). Se mira el estilo propio de la fila,
  // no el de sus contenedores, para que una región oculta no marque todas sus filas.
  function hiddenRow(tr) {
    if (tr.hidden) return true;
    var cs = tr.ownerDocument.defaultView.getComputedStyle(tr);
    return cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse';
  }

  function reportData(w) {
    var out = [], seen = [];
    var conts = [].slice.call(w.document.querySelectorAll('.a-IRR-container'));
    w.document.querySelectorAll('table.a-IRR-table').forEach(function (t) {
      var c = t.closest('.a-IRR-container, [id$="_ir"]') || t.parentNode;
      if (conts.indexOf(c) < 0 && !conts.some(function (x) { return x.contains(c); })) conts.push(c);
    });
    conts.forEach(function (el) {
      if (seen.indexOf(el) >= 0) return; seen.push(el);
      var id = (el.id || '').replace(/_ir$/, '') || ((el.closest('[id]') || {}).id || '?');
      try {
        var r = { id: id }, sel = el.querySelector('select[id$="_saved_reports"], select.a-IRR-savedReports, .a-IRR-savedReports select');
        if (sel && sel.selectedIndex >= 0) r.report = txt(sel.options[sel.selectedIndex]);
        var srch = el.querySelector('input.a-IRR-search-field, input[id$="_search_field"]');
        if (srch && srch.value) r.search = srch.value;
        r.filters = [].map.call(el.querySelectorAll('.a-IRR-controls-item'), function (it) {
          var cb = it.querySelector('input[type="checkbox"]'), s = txt(it.querySelector('.a-IRR-controls-label') || it);
          return s + (cb && !cb.checked ? ' (' + T('rOff') + ')' : '');
        }).filter(Boolean);
        var pag = el.querySelector('.a-IRR-pagination-label');
        if (pag) r.pagination = txt(pag);
        // Con encabezado fijo APEX dibuja dos tablas a-IRR-table: una solo con los th y otra con los datos.
        // Se toma como tabla de datos la que tiene más filas con td; los encabezados se juntan de todas.
        var tbls = [].slice.call(el.querySelectorAll('table.a-IRR-table'));
        var dataRows = function (t) { return [].filter.call(t.rows, function (tr) { return [].some.call(tr.cells, function (c) { return c.tagName === 'TD'; }); }); };
        var tbl = null, best = -1, cols = [], seenTh = {};
        tbls.forEach(function (t) { var n = dataRows(t).length; if (n > best) { best = n; tbl = t; } });
        r.sort = []; r.rows = [];
        // Nombre de cada columna: su título (sin Static ID, el id del th es interno, tipo C957111).
        // Si dos columnas tienen el mismo título, se agrega el id para distinguirlas.
        var used = {};
        tbls.forEach(function (t) {
          t.querySelectorAll('th').forEach(function (th) {
            var a = th.id || txt(th);
            if (!a || seenTh[a]) return;
            var lb = txt(th) || a;
            if (used[lb] && used[lb] !== a) lb += ' (' + a + ')';
            used[lb] = a; seenTh[a] = lb;
            if (t === tbl || !tbl.querySelector('th')) cols.push(a);
            var ic = th.querySelector('[class*="sortIcon"], [class*="icon-irr-sort"]');
            if (ic) r.sort.push(lb + (/desc/i.test(ic.className) ? ' ↓' : ' ↑'));
          });
        });
        if (!cols.length) cols = Object.keys(seenTh);
        var rowsData = tbl ? dataRows(tbl) : [];
        rowsData.slice(0, MAX_IR_ROWS).forEach(function (tr) {
          var o = {};
          if (hiddenRow(tr)) o[T('rHidKey')] = true;
          [].forEach.call(tr.cells, function (td, i) {
            if (td.tagName !== 'TD') return;
            var hid = (td.getAttribute('headers') || '').split(/\s+/)[0] || cols[i], k = (hid && seenTh[hid]) || hid || ('col' + (i + 1));
            o[k] = cellValue(td);
            // Items ocultos de la celda (APEX_ITEM.HIDDEN, ids junto al checkbox, checksums…)
            td.querySelectorAll('input[type="hidden"]').forEach(function (h) {
              var hk = k + '.' + (h.name || h.id || 'hidden');
              while (hk in o) hk += '_';
              o[hk] = h.value;
            });
          });
          r.rows.push(o);
        });
        r.total = rowsData.length;
        r.hidden = rowsData.filter(hiddenRow).length;
        out.push(r);
      } catch (e) { out.push({ id: id, error: T('rFail') }); }
    });
    return out;
  }

  // ---------- Librerías y archivos JS / CSS ----------

  // Librerías conocidas que dejan un global con su versión
  function detectLibs(w) {
    var $ = w.jQuery, L = [
      ['APEX', function () { return w.apex.env.APEX_VERSION; }],
      ['jQuery', function () { return $.fn.jquery; }],
      ['jQuery UI', function () { return $.ui.version; }],
      ['jQuery Migrate', function () { return $.migrateVersion; }],
      ['DataTables', function () { return $.fn.dataTable.version; }],
      ['Select2', function () { return $.fn.select2 && (ES ? 'cargado' : 'loaded'); }],
      ['Bootstrap', function () { return (w.bootstrap && w.bootstrap.Tooltip && w.bootstrap.Tooltip.VERSION) || ($.fn.tooltip && $.fn.tooltip.Constructor && $.fn.tooltip.Constructor.VERSION); }],
      ['Moment.js', function () { return w.moment.version; }],
      ['Chart.js', function () { return w.Chart.version; }],
      ['D3', function () { return w.d3.version; }],
      ['Lodash', function () { return w._.VERSION; }],
      ['SheetJS (XLSX)', function () { return w.XLSX.version; }],
      ['jsPDF', function () { return (w.jspdf && w.jspdf.jsPDF && w.jspdf.jsPDF.version) || w.jsPDF.version; }],
      ['SweetAlert2', function () { return w.Swal.version; }],
      ['Vue', function () { return w.Vue.version; }],
      ['React', function () { return w.React.version; }],
      ['RequireJS', function () { return w.requirejs.version; }]
    ], out = [];
    L.forEach(function (l) { var v; try { v = l[1](); } catch (e) { } if (v) out.push({ name: l[0], version: String(v) }); });
    return out;
  }

  function resGroup(url, w) {
    var u; try { u = new URL(url, w.location.href); } catch (e) { return 'other'; }
    var pre = '/i/'; try { pre = w.apex.env.APEX_FILES || pre; } catch (e) { }
    if (url.indexOf(pre) === 0 || u.pathname.indexOf(pre) === 0) return 'apex';
    if (u.origin !== w.location.origin) return 'ext';
    if (/\/files\/static\/|\/files\/workspace\/|wwv_flow_file_mgr|wwv_flow\.show_file/i.test(u.pathname + u.search)) return 'app';
    return 'other';
  }

  function resData(w, q) {
    var perf = {};
    try { w.performance.getEntriesByType('resource').forEach(function (e) { perf[e.name] = e; }); } catch (e) { }
    var files = [].map.call(w.document.querySelectorAll('script[src]'), function (s) { return { type: 'JS', url: s.src, el: s }; })
      .concat([].map.call(w.document.querySelectorAll('link[rel~="stylesheet"][href]'), function (l) { return { type: 'CSS', url: l.href, el: l }; }))
      .filter(function (f) { return !isOwn(f.url); });
    files.forEach(function (f) {
      var pe = perf[f.url];
      f.group = resGroup(f.url, w);
      f.name = decodeURIComponent((f.url.split('?')[0].split('/').pop() || f.url));
      f.size = pe ? (pe.encodedBodySize || pe.decodedBodySize || 0) : null;
      f.cache = !!(pe && pe.transferSize === 0 && pe.decodedBodySize > 0);
      f.status = pe && pe.responseStatus ? pe.responseStatus : null;
      f.ctype = (pe && pe.contentType) || '';
      f.errors = errs.filter(function (e) { return e.kind === 'js' && e.file === f.url; }).length;
      // Estado: fail = no cargó; warn = cargó con un tipo que no corresponde; unk = sin datos; ok
      if (loadFail[f.url] || f.status >= 400) { f.state = 'fail'; f.label = f.status >= 400 ? String(f.status) : T('resFail'); }
      else if (f.type === 'CSS' && !f.el.disabled && !f.el.sheet) { f.state = 'fail'; f.label = T('resFail'); }
      else if (f.ctype && (f.type === 'JS' ? /html/i.test(f.ctype) : !/css/i.test(f.ctype))) { f.state = 'warn'; f.label = T('resMime') + ' ' + f.ctype; }
      else if (!pe) { f.state = 'unk'; f.label = '?'; }
      else { f.state = 'ok'; f.label = 'OK'; }
      delete f.el;
    });
    var inl = { js: [], css: [] };
    w.document.querySelectorAll('script:not([src])').forEach(function (s) { if (s.textContent.trim()) inl.js.push(s.textContent); });
    w.document.querySelectorAll('style').forEach(function (s) { if (s.id !== STYLE_ID && s.textContent.trim()) inl.css.push(s.textContent); });
    var libs = detectLibs(w);
    if (q) {
      files = files.filter(function (f) { return (f.type + ' ' + f.url).toLowerCase().indexOf(q) >= 0; });
      libs = libs.filter(function (l) { return (l.name + ' ' + l.version).toLowerCase().indexOf(q) >= 0; });
    }
    return { libs: libs, files: files, inline: inl };
  }

  function kb(n) { return n == null ? '—' : n < 1024 ? n + ' B' : (n / 1024).toFixed(1) + ' KB'; }

  function tabRes(w, q) {
    var d = resData(w, q), h = '';
    var bad = d.files.filter(function (f) { return f.state === 'fail' || f.state === 'warn'; }).length;
    h += !bad && !errs.length ? '<div class="okbox">' + T('resOk') + '</div>' :
      '<div class="note err">' + [bad ? TN(bad, 'resProb') : '', errs.length ? TN(errs.length, 'errJs') : ''].filter(Boolean).join(' · ') + '</div>';
    if (errs.length) {
      var KN = { load: ['w', T('kLoad')], js: ['w', T('kJs')], prom: ['w', T('kProm')] };
      h += '<details data-id="res-errs"' + (state.open['res-errs'] !== false ? ' open' : '') + '><summary><b>' + T('errTitle') +
        '</b><span class="pill w">' + errs.length + '</span></summary>' +
        '<div class="ah"><span class="e">' + T('errHint') + '</span><button class="clre" type="button">' + T('aClear') + '</button></div><table>' +
        errs.map(function (e) {
          var f = e.file ? decodeURIComponent(e.file.split('?')[0].split('/').pop() || e.file) + (e.line ? ':' + e.line : '') : '';
          return '<tr><td style="width:64px"><span class="pill ' + KN[e.kind][0] + '">' + KN[e.kind][1] + '</span></td>' +
            '<td>' + esc(e.msg) + '<div class="e" style="font-family:system-ui,sans-serif;font-size:11px">' +
            (f ? '<span title="' + esc(e.file) + '">' + esc(f) + '</span> · ' : '') + esc(e.t) + '</div></td></tr>';
        }).join('') + '</table></details>';
    }
    h += '<h4>' + T('resLibs') + '</h4>';
    h += d.libs.length ? '<table>' + d.libs.map(function (l) {
      return '<tr><td class="n" data-copy="' + esc(l.name + ' ' + l.version) + '">' + esc(l.name) + '</td><td>' + esc(l.version) + '</td></tr>';
    }).join('') + '</table>' : '<p class="e">' + T('none') + '</p>';
    // Orden: lo propio y lo externo primero (abierto); el núcleo de APEX al final (cerrado)
    [['app', 'resApp'], ['ext', 'resExt'], ['other', 'resOther'], ['apex', 'resApex']].forEach(function (g) {
      var fs = d.files.filter(function (f) { return f.group === g[0]; });
      if (!fs.length && g[0] !== 'app') return;
      var key = 'res-' + g[0], open = key in state.open ? state.open[key] : g[0] !== 'apex';
      var fails = fs.filter(function (f) { return f.state === 'fail' || f.state === 'warn'; }).length;
      h += '<details data-id="' + key + '"' + (open ? ' open' : '') + '>' +
        '<summary><b>' + T(g[1]) + '</b><span class="pill">' + fs.length + '</span>' +
        (fails ? '<span class="pill w">' + fails + ' ' + T('resProbS') + '</span>' : '') + '</summary>' +
        (fs.length ? '<table>' + fs.map(function (f) {
          var bad = f.state === 'fail' || f.state === 'warn';
          var st = { ok: 'ok', fail: 'w', warn: 'w', unk: 'pe' }[f.state];
          var tip = f.state === 'warn' ? T('resMimeT') : f.state === 'unk' ? T('resUnknown') : '';
          return '<tr' + (bad ? ' class="d"' : '') + '><td style="width:34px"><span class="pill">' + f.type + '</span></td>' +
            '<td class="n" style="white-space:normal" title="' + esc(f.url) + '\n' + T('resUrl') + '" data-copy="' + esc(f.url) + '">' + esc(f.name) + '</td>' +
            '<td style="white-space:nowrap"><span class="pill ' + st + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + esc(f.label) + '</span>' +
            (f.errors ? ' <span class="pill w">' + TN(f.errors, 'errShort') + '</span>' : '') + '</td>' +
            '<td style="white-space:nowrap;text-align:right" class="e">' + (bad ? '' : f.cache ? T('resCache') : kb(f.size)) + '</td></tr>';
        }).join('') + '</table>' : '<p class="e">' + T('resNone') + '</p>') + '</details>';
    });
    var sum = function (a) { return a.reduce(function (n, s) { return n + s.length; }, 0); };
    h += '<h4>' + T('resInline') + '</h4><table>' +
      '<tr><td class="n">JS</td><td>' + TN(d.inline.js.length, 'resBlocks') + ' · ' + kb(sum(d.inline.js)) + '</td></tr>' +
      '<tr><td class="n">CSS</td><td>' + TN(d.inline.css.length, 'resBlocks') + ' · ' + kb(sum(d.inline.css)) + '</td></tr></table>' +
      (d.inline.css.length ? '<details data-id="res-inline-css"' + (state.open['res-inline-css'] ? ' open' : '') + '><summary><b>CSS inline</b></summary><pre>' +
        esc(d.inline.css.join('\n/* ---- */\n').slice(0, MAX_TXT)) + '</pre></details>' : '');
    return h;
  }

  function ajaxRows(q) {
    return log.filter(function (e) { return !q || (e.name + ' ' + e.kind + ' ' + e.req).toLowerCase().indexOf(q) >= 0; });
  }

  // ---------- Presentación ----------

  function cell(v, item, diff) {
    var a = item ? ' class="c" data-item="' + esc(item) + '" title="' + T('editHint') + '"' : '';
    return '<td' + a + '>' + (v === undefined ? '<span class="e">—</span>' :
      val(v) + '<span class="cp" title="' + T('copyVal') + '" data-copy="' + esc(v) + '">' + ico('copy') + '</span>') +
      (diff ? '<span class="df" title="≠">≠</span>' : '') + '</td>';
  }

  function rowsTable(rows, withServer, editable) {
    if (!rows.length) return '<p class="e">' + T('none') + '</p>';
    var h = '<table><tr><th>' + T('item') + '</th><th>' + (withServer ? T('browser') + '</th><th>' + T('server') : T('value')) + '</th></tr>';
    rows.forEach(function (r) {
      h += '<tr' + (r.diff ? ' class="d"' : '') + '><td class="n" title="' + T('copy') + '" data-copy="' + esc(r.n) + '">' + esc(r.n) + '</td>' +
        cell(r.c, editable && r.c !== undefined ? r.n : null) + (withServer ? cell(r.s, null, r.diff) : '') + '</tr>';
    });
    return h + '</table>';
  }

  function tabPage(w, q) {
    var d = pageData(w, q), h = '';
    if (state.msg) { h += '<div class="note">' + esc(state.msg) + '</div>'; state.msg = null; }
    if (state.serverErr) h += '<div class="note">' + esc(state.serverErr) + ' ' + T('onlyBrowser') + '</div>';
    return h + rowsTable(d.rows, d.hasSrv, true);
  }

  function tabApp(q) {
    if (state.serverErr) return '<div class="note">' + esc(state.serverErr) + '<br>' + T('appHint') + '</div>';
    if (!state.server) return '<p class="e">' + T('loading') + '</p>';
    if (state.appErr) return '<div class="note">' + esc(state.appErr) + '</div>';
    return rowsTable(appRows(q), false, false);
  }

  function tabGrids(w) {
    var out = '';
    gridData(w).forEach(function (g) {
      if (g.error) { out += '<h4>' + esc(g.id) + '</h4><p class="e">' + esc(g.error) + '</p>'; return; }
      out += '<h4><span class="pill pe">IG</span> ' + esc(g.id) + ' <span class="pill">' + esc(TN(g.total, 'records')) + '</span></h4>' +
        (g.rows.length ? '<pre>' + esc(JSON.stringify(g.rows, null, 1)) + '</pre>' : '<p class="e">' + T('gNoRows') + '</p>');
    });
    reportData(w).forEach(function (r) {
      if (r.error) { out += '<h4><span class="pill pe">IR</span> ' + esc(r.id) + '</h4><p class="e">' + esc(r.error) + '</p>'; return; }
      var kv = [];
      if (r.report) kv.push([T('rReport'), esc(r.report)]);
      if (r.search) kv.push([T('rSearch'), esc(r.search)]);
      if (r.filters.length) kv.push([T('rFilters'), r.filters.map(esc).join('<br>')]);
      if (r.sort.length) kv.push([T('rSort'), esc(r.sort.join(', '))]);
      out += '<h4><span class="pill pe">IR</span> ' + esc(r.id) +
        ' <span class="pill">' + TN(r.total, 'rRows') + '</span>' +
        (r.hidden ? ' <span class="pill w">' + TN(r.hidden, 'rHidden') + '</span>' : '') +
        (r.pagination ? ' <span class="e" style="font-weight:400">' + esc(r.pagination) + '</span>' : '') + '</h4>' +
        (kv.length ? '<table>' + kv.map(function (x) { return '<tr><td class="n">' + x[0] + '</td><td>' + x[1] + '</td></tr>'; }).join('') + '</table>' : '') +
        (r.rows.length ? '<details data-id="ir-' + esc(r.id) + '"' + (state.open['ir-' + r.id] ? ' open' : '') + '><summary><b>' + T('rData') +
          '</b></summary><pre>' + esc(JSON.stringify(r.rows, null, 1)) + '</pre></details>' : '<p class="e">' + T('rNoData') + '</p>');
    });
    return out || '<p class="e">' + T('gNone') + '</p>';
  }

  function tabAjax(q) {
    var rows = ajaxRows(q);
    var h = '<div class="ah"><span class="e">' + T('aHint') + '</span><button class="clr" type="button">' + T('aClear') + '</button></div>';
    if (!rows.length) return h + '<p class="e">' + (log.length ? T('none') : T('aNone')) + '</p>';
    var ST = { p: ['pe', T('aPend')], o: ['ok', 'ok'], e: ['w', T('aErr')], a: ['pe', T('aAbort')] };
    rows.forEach(function (e) {
      var st = ST[e.status];
      h += '<details data-id="' + e.id + '"' + (state.open[e.id] ? ' open' : '') + '><summary>' +
        '<span class="pill ' + st[0] + '">' + esc(st[1]) + '</span><b>' + esc(e.name) + '</b>' +
        '<span class="e">' + esc(e.kind) + ' · ' + esc(e.t) + (e.ms != null ? ' · ' + e.ms + ' ms' : '') + '</span></summary>' +
        '<div class="lb">' + T('aReq') + '</div><pre>' + (e.req ? esc(e.req) : '—') + '</pre>' +
        '<div class="lb">' + T('aResp') + '</div><pre>' + (e.resp ? esc(e.resp) : '—') + '</pre></details>';
    });
    return h;
  }

  function query(p) { return (p.querySelector('input.q').value || '').toLowerCase(); }

  // Pestañas a la vista: page, app, grid. Las del menú ☰ (res, ajax) se muestran como pestaña extra mientras están abiertas.
  var MENU_TABS = { res: 'tRes', ajax: 'tAjax' };

  function updateTabs(p) {
    p.querySelectorAll('.t a[data-t], .mn a[data-t]').forEach(function (a) { a.classList.toggle('on', a.dataset.t === state.tab); });
    var x = p.querySelector('.t a.xt'), k = MENU_TABS[state.tab];
    x.style.display = k ? '' : 'none';
    x.classList.toggle('on', !!k);
    if (k) x.textContent = T(k) + (state.tab === 'ajax' && log.length ? ' (' + log.length + ')' : '');
    p.querySelector('.mn a[data-t="ajax"] .pill').textContent = log.length;
    p.querySelector('.mn a[data-t="ajax"] .pill').style.display = log.length ? '' : 'none';
    var ep = p.querySelector('.mn a[data-t="res"] .pill');
    ep.textContent = errs.length; ep.style.display = errs.length ? '' : 'none';
  }

  function menu(p, show) {
    var m = p.querySelector('.mn'), on = show === undefined ? !m.classList.contains('on') : show;
    m.classList.toggle('on', on); p.querySelector('.mb').classList.toggle('on', on);
  }

  function render() {
    var p = document.getElementById(PANEL_ID); if (!p || state.editing) return;
    var w = ctx(), q = query(p), b = p.querySelector('.b'), top = b.scrollTop;
    updateTabs(p);
    p.querySelector('.s').style.display = state.tab === 'grid' ? 'none' : '';
    p.querySelector('.s label').style.display = state.tab === 'page' ? '' : 'none';
    b.innerHTML = state.tab === 'page' ? tabPage(w, q) : state.tab === 'app' ? tabApp(q) : state.tab === 'grid' ? tabGrids(w) : state.tab === 'res' ? tabRes(w, q) : tabAjax(q);
    b.scrollTop = top;
  }

  function refresh() { render(); loadServer(render); }

  // Copia la pestaña actual (con el filtro aplicado) como JSON
  function exportTab(p) {
    var w = ctx(), q = query(p), o = {};
    if (state.tab === 'page') {
      var d = pageData(w, q), kb = T('browser').toLowerCase(), ks = T('server').toLowerCase();
      d.rows.forEach(function (r) {
        if (d.hasSrv) { o[r.n] = {}; o[r.n][kb] = nz(r.c); o[r.n][ks] = nz(r.s); } else o[r.n] = nz(r.c);
      });
    } else if (state.tab === 'app') {
      appRows(q).forEach(function (r) { o[r.n] = r.c; });
    } else if (state.tab === 'grid') {
      o = { grids: gridData(w), reports: reportData(w) };
    } else if (state.tab === 'res') {
      var rd = resData(w, q);
      o = { libraries: rd.libs,
            files: rd.files.map(function (f) { return { type: f.type, group: f.group, url: f.url, state: f.label, httpStatus: f.status, contentType: f.ctype || null, size: f.size, jsErrors: f.errors }; }),
            errors: errs.map(function (e) { return { time: e.t, kind: e.kind, message: e.msg, file: e.file, line: e.line || null }; }),
            inline: { js: rd.inline.js.length, css: rd.inline.css.length } };
    } else {
      o = ajaxRows(q).map(function (e) {
        return { time: e.t, kind: e.kind, name: e.name, status: { p: 'pending', o: 'ok', e: 'error', a: 'aborted' }[e.status],
                 ms: e.ms, request: e.req, response: e.resp };
      });
    }
    copyText(JSON.stringify(o, null, 2));
  }

  // Edición en línea del valor del navegador; setValue dispara el evento change (y las Dynamic Actions)
  function startEdit(td) {
    var name = td.dataset.item, w = ctx(), it, cur;
    try { it = w.apex.item(name); cur = it.getValue(); } catch (e) { return; }
    var arr = Array.isArray(cur), orig = arr ? cur.join(':') : String(cur == null ? '' : cur), done = false;
    var inp = document.createElement('input');
    inp.className = 'ed'; inp.value = orig;
    state.editing = true;
    td.innerHTML = ''; td.appendChild(inp); inp.focus(); inp.select();
    function finish(save) {
      if (done) return; done = true;
      if (save && inp.value !== orig) {
        try { it.setValue(arr ? (inp.value === '' ? [] : inp.value.split(':')) : inp.value); }
        catch (e) { state.msg = T('editErr') + ' ' + name + ': ' + e.message; }
      }
      state.editing = false; render();
    }
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); }
    });
    inp.addEventListener('blur', function () { finish(true); });
  }

  function drag(p) {
    var h = p.querySelector('.h'), ox, oy;
    h.addEventListener('mousedown', function (e) {
      if (e.target.tagName === 'BUTTON') return;
      var r = p.getBoundingClientRect(); ox = e.clientX - r.left; oy = e.clientY - r.top;
      function mv(ev) { p.style.left = (ev.clientX - ox) + 'px'; p.style.top = (ev.clientY - oy) + 'px'; p.style.right = 'auto'; p.style.bottom = 'auto'; }
      function up() { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); }
      document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); e.preventDefault();
    });
  }

  function flash(el, color) { el.style.color = color; setTimeout(function () { el.style.color = ''; }, 600); }

  // Aviso "✓ Copiado" al pie del panel, con lo que se copió
  var toastTimer = null;
  function toast(p, s) {
    var t = p.querySelector('.toast');
    var txt = s === '' ? T('empty') : s.length > 60 ? s.slice(0, 60) + '…' : s;
    t.textContent = T('copied') + ': ' + txt.replace(/\s+/g, ' ');
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 1500);
  }

  function toggle() {
    var p = document.getElementById(PANEL_ID);
    if (p) { p.remove(); state.editing = false; return; }
    if (!document.getElementById(STYLE_ID)) {
      var st = document.createElement('style'); st.id = STYLE_ID; st.textContent = CSS; document.head.appendChild(st);
    }
    p = document.createElement('div'); p.id = PANEL_ID;
    p.innerHTML = '<div class="h"><b>' + T('title') + '</b>' +
      '<button class="r" type="button" title="' + T('refresh') + '">' + ico('refresh') + '</button>' +
      '<button class="mb" type="button" title="' + T('menu') + '" aria-haspopup="true">' + ico('menu') + '</button>' +
      '<button class="c" type="button" title="' + T('close') + '">' + ico('close') + '</button></div>' +
      '<div class="mn" role="menu"><a data-t="res" role="menuitem">' + T('tRes') + '<span class="pill w"></span></a>' +
      '<a data-t="ajax" role="menuitem">' + T('tAjax') + '<span class="pill"></span></a><hr>' +
      '<a class="x" role="menuitem" title="' + T('copyAllT') + '">' + T('copyAll') + '</a></div>' +
      '<div class="t"><a data-t="page">' + T('tPage') + '</a><a data-t="app">' + T('tApp') + '</a><a data-t="grid">' + T('tGrid') +
      '</a><a class="xt"></a></div>' +
      '<div class="s"><input class="q" placeholder="' + T('filter') + '">' +
      '<label><input type="checkbox" class="od"' + (state.onlyDiff ? ' checked' : '') + '>' + T('onlyDiff') + '</label></div>' +
      '<div class="b"></div><div class="toast" role="status"></div>';
    document.body.appendChild(p);
    p.querySelector('input.q').addEventListener('input', render);
    p.querySelector('input.od').addEventListener('change', function () { state.onlyDiff = this.checked; render(); });
    p.querySelector('.r').addEventListener('click', refresh);
    p.querySelector('.c').addEventListener('click', function () { p.remove(); state.editing = false; });
    p.querySelector('.mb').addEventListener('click', function () { menu(p); });
    p.querySelector('.mn .x').addEventListener('click', function () {
      exportTab(p); menu(p, false);
      var tab = p.querySelector('.t a.on, .mn a.on');
      toast(p, 'JSON · ' + (tab ? tab.firstChild.textContent : ''));
    });
    p.querySelectorAll('.t a[data-t], .mn a[data-t]').forEach(function (a) {
      a.addEventListener('click', function () { state.tab = a.dataset.t; menu(p, false); p.querySelector('.b').scrollTop = 0; render(); });
    });
    // El menú se cierra con un clic fuera de él o con Esc
    p.addEventListener('mousedown', function (e) { if (!e.target.closest('.mn, .mb')) menu(p, false); });
    p.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(p, false); });
    p.addEventListener('click', function (e) {
      var t = e.target;
      if (!t.closest) return;
      if (t.closest('.clr')) { log.length = 0; state.open = {}; render(); return; }
      if (t.closest('.clre')) { errs.length = 0; render(); return; }
      var c = t.closest('[data-copy]');
      if (c) { copyText(c.dataset.copy); flash(c, '#1a9b4a'); toast(p, c.dataset.copy); }
    });
    p.addEventListener('dblclick', function (e) {
      var td = e.target.closest && e.target.closest('td.c');
      if (!td || e.target.closest('.cp') || state.editing) return;
      e.preventDefault(); startEdit(td);
    });
    // toggle no burbujea: se escucha en captura para recordar qué llamadas Ajax están abiertas
    p.addEventListener('toggle', function (e) {
      var d = e.target;
      if (d.tagName === 'DETAILS' && d.dataset.id) state.open[d.dataset.id] = d.open;
    }, true);
    drag(p); refresh();
  }

  function inject() {
    if (document.getElementById(BTN_ID) || !ready()) return;
    var bar = document.getElementById('apexDevToolbar');
    var ref = Array.prototype.slice.call(bar.querySelectorAll('a,button')).filter(function (e) {
      return /quick.?edit|edici[oó]n r[aá]pida/i.test(e.textContent + ' ' + (e.className || '') + ' ' + (e.id || ''));
    })[0];
    var btn;
    if (ref) {
      var host = ref.closest('li') || ref, clone = host.cloneNode(true);
      btn = clone.matches('a,button') ? clone : clone.querySelector('a,button');
      btn.removeAttribute('href'); btn.removeAttribute('onclick'); btn.removeAttribute('data-link');
      [btn].concat([].slice.call(btn.querySelectorAll('[id]'))).forEach(function (n) { n.removeAttribute('id'); });
      var spans = [].slice.call(btn.querySelectorAll('span')), label = spans.filter(function (s) { return s.textContent.trim(); }).pop();
      if (label) label.textContent = T('btn'); else btn.textContent = T('btn');
      // Ícono: se reutiliza el span vacío del botón clonado; si no hay, se agrega uno
      var icon = spans.filter(function (s) { return !s.textContent.trim() && !s.querySelector('span'); })[0];
      if (!icon) { icon = document.createElement('span'); btn.insertBefore(icon, btn.firstChild); }
      icon.className = 'fa fa-eye'; icon.setAttribute('aria-hidden', 'true'); icon.innerHTML = '';
      clone.id = BTN_ID;
      host.parentNode.insertBefore(clone, host.nextSibling);
    } else {
      btn = document.createElement('button'); btn.type = 'button'; btn.textContent = T('btn'); btn.id = BTN_ID;
      btn.style.cssText = 'margin:0 6px;cursor:pointer'; bar.appendChild(btn);
    }
    btn.addEventListener('click', function (e) { e.preventDefault(); toggle(); });
  }

  // Apertura desde el ícono de la extensión (background.js dispara este evento)
  window.addEventListener('apex-session-peek-toggle', function () {
    if (window.apex && window.apex.item) toggle();
  });

  // Un clic en la página (fuera del panel) también cierra el menú ☰
  document.addEventListener('mousedown', function (e) {
    var p = document.getElementById(PANEL_ID);
    if (p && !p.contains(e.target)) menu(p, false);
  }, true);

  // Monitor Ajax: desde ya, y cada 2 s para los modales que se abren después
  hookAll();
  var fast = setInterval(hookAll, 250);
  setTimeout(function () { clearInterval(fast); setInterval(hookAll, 2000); }, 15000);

  // La barra puede cargarse tarde: se reintenta durante 60 s
  var t = setInterval(function () { if (ready()) inject(); }, 1000);
  setTimeout(function () { clearInterval(t); }, 60000);
})();
