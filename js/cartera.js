/* cartera.js — propuestas de inversión del asesor (sin dependencias).
   - Lee el bloque de datos que el asesor añade al final de su respuesta y lo normaliza.
   - Comprueba en código las reglas que el asesor debe cumplir (no basta con pedírselo).
   - Pinta la propuesta como tarjetas con un donut del reparto.
   - Consulta precios en Twelve Data (opcional, con la clave gratuita del usuario).
   - Guarda las propuestas para ver más adelante cómo les habría ido.
   Todo el texto que viene del modelo se escapa antes de pintarlo. */
(function () {
  'use strict';

  // ---------- Reglas (las mismas que se le piden al asesor) ----------
  const REGLAS = Object.freeze({
    maxPorAccion: 0.10,     // ninguna empresa suelta por encima del 10 % del total
    maxEnAcciones: 0.40,    // acciones sueltas, como mucho el 40 % del total
    toleranciaEur: 1,       // margen por redondeos al comprobar que el reparto suma la cantidad
    toleranciaPct: 0.005,
  });
  const TIPOS = ['accion', 'etf', 'fondo', 'monetario', 'letra', 'deposito', 'cuenta', 'bono', 'otro'];
  const NOMBRE_TIPO = {
    accion: 'Acción', etf: 'ETF', fondo: 'Fondo', monetario: 'Fondo monetario', letra: 'Letra del Tesoro',
    deposito: 'Depósito', cuenta: 'Cuenta remunerada', bono: 'Bono', otro: 'Otro',
  };
  const TICKER_OK = /^[A-Za-z0-9.\-:]{1,16}$/;
  const CLAVE_CARTERA = 'misfinanzas-cartera';
  const TD_URL = 'https://api.twelvedata.com/quote';
  const TD_TIMEOUT_MS = 10000;
  const TD_MAX_SIMBOLOS = 8; // límite por minuto del plan gratuito de Twelve Data

  let H = null; // ayudantes de la app: { E, esc, donut, colores }
  const iniciar = (ayudantes) => { H = ayudantes; };

  // ---------- Leer la propuesta del texto del asesor ----------
  // Cualquier bloque ```json …``` (o sin etiqueta pero que empiece por "{"), aunque venga roto.
  const BLOQUE = /```(json)?\s*([\s\S]*?)```/gi;

  function numero(v) {
    if (typeof v === 'number') return v;
    if (typeof v !== 'string') return NaN;
    const limpio = v.replace(/[€\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
    return parseFloat(limpio);
  }

  const texto = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

  function normalizarProducto(p) {
    if (!p || typeof p !== 'object') return null;
    const tipo = TIPOS.includes(String(p.tipo || '').toLowerCase()) ? String(p.tipo).toLowerCase() : 'otro';
    const ticker = texto(p.ticker, 16);
    const importe = numero(p.importe);
    const nombre = texto(p.nombre, 80);
    if (!nombre || !(importe > 0)) return null;
    return {
      nombre, tipo, importe: Math.round(importe * 100) / 100,
      ticker: TICKER_OK.test(ticker) ? ticker.toUpperCase() : '',
      isin: texto(p.isin, 12).toUpperCase(),
      mercado: texto(p.mercado, 40),
      motivo: texto(p.motivo, 600),
      riesgo: texto(p.riesgo, 300),
    };
  }

  function normalizar(obj) {
    const raiz = obj && obj.propuesta ? obj.propuesta : obj;
    if (!raiz || !Array.isArray(raiz.productos)) return null;
    const productos = raiz.productos.map(normalizarProducto).filter(Boolean);
    if (!productos.length) return null;
    // El total es siempre la suma real (los porcentajes se calculan sobre él); el que declara el modelo se guarda
    // aparte para avisar si no cuadra.
    const declarado = numero(raiz.total);
    const suma = Math.round(productos.reduce((a, p) => a + p.importe, 0) * 100) / 100;
    return {
      total: suma,
      declarado: declarado > 0 ? Math.round(declarado * 100) / 100 : null,
      modalidad: raiz.modalidad === 'MENSUAL' ? 'MENSUAL' : 'UNICA',
      productos,
    };
  }

  // Devuelve el texto sin el bloque de datos y la propuesta (o null si no hay o no se entiende).
  function extraer(t) {
    const original = String(t || '');
    let ultimo = null, m;
    BLOQUE.lastIndex = 0;
    while ((m = BLOQUE.exec(original))) if (m[1] || m[2].trim().startsWith('{')) ultimo = m;
    if (!ultimo) return { texto: original, propuesta: null, error: null };
    const limpio = (original.slice(0, ultimo.index) + original.slice(ultimo.index + ultimo[0].length)).trim();
    try {
      const propuesta = normalizar(JSON.parse(ultimo[2].trim()));
      return { texto: limpio, propuesta, error: propuesta ? null : 'La propuesta no trae productos válidos.' };
    } catch (e) {
      return { texto: limpio, propuesta: null, error: 'No se pudo leer la propuesta.' };
    }
  }

  // ---------- Reglas comprobadas en código ----------
  // ctx: { cantidad, per, pla } de la petición del usuario. Devuelve los incumplimientos en lenguaje llano.
  function validar(prop, ctx) {
    const fallos = [];
    if (!prop) return fallos;
    const fmt = H ? H.E : (v) => `${v} €`;
    // Cantidad a repartir: la que pidió el usuario o, en preguntas de seguimiento, la que el modelo dice repartir.
    const total = ctx && ctx.cantidad > 0 ? ctx.cantidad : (prop.declarado || prop.total);
    const suma = prop.total;
    if (Math.abs(suma - total) > REGLAS.toleranciaEur) {
      fallos.push(`El reparto suma ${fmt(suma)} y tiene que sumar exactamente ${fmt(total)}.`);
    }
    const acciones = prop.productos.filter((p) => p.tipo === 'accion');
    const prudente = ctx && (ctx.per === 'CONSERVADOR' || ctx.pla === 'CORTO');
    if (prudente && acciones.length) {
      fallos.push(`Con perfil conservador o plazo de menos de 1 año no van acciones sueltas, y la propuesta incluye ${acciones.map((p) => p.nombre).join(', ')}.`);
    }
    acciones.forEach((p) => {
      const peso = p.importe / total;
      if (peso > REGLAS.maxPorAccion + REGLAS.toleranciaPct) {
        fallos.push(`${p.nombre} pesa un ${Math.round(peso * 100)} % y ninguna empresa suelta puede pasar del ${REGLAS.maxPorAccion * 100} %.`);
      }
    });
    const enAcciones = acciones.reduce((a, p) => a + p.importe, 0) / total;
    if (enAcciones > REGLAS.maxEnAcciones + REGLAS.toleranciaPct) {
      fallos.push(`Las acciones sueltas suman un ${Math.round(enAcciones * 100)} % y no pueden pasar del ${REGLAS.maxEnAcciones * 100} %.`);
    }
    return fallos;
  }

  // ---------- Precios (Twelve Data, opcional) ----------
  async function cotizarUno(simbolo, clave) {
    const c = new AbortController();
    const t = setTimeout(() => c.abort(), TD_TIMEOUT_MS);
    try {
      const r = await fetch(`${TD_URL}?symbol=${encodeURIComponent(simbolo)}&apikey=${encodeURIComponent(clave)}`, { signal: c.signal });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.status === 'error') return { error: (j && j.message) || `Error ${r.status}` };
      const precio = parseFloat(j.close);
      if (!(precio > 0)) return { error: 'Sin precio' };
      return { precio, moneda: j.currency || '', fecha: String(j.datetime || '').slice(0, 10), nombre: j.name || '' };
    } catch (e) {
      return { error: 'Sin conexión' };
    } finally {
      clearTimeout(t);
    }
  }

  // Devuelve { TICKER: {precio, moneda, fecha} | {error} } para los productos cotizados (acciones y ETF).
  // El plan gratuito admite 8 consultas por minuto: primero van los productos marcados como comprados.
  async function cotizar(productos, clave) {
    if (!clave) return {};
    const cotizables = productos.filter((p) => p.ticker && (p.tipo === 'accion' || p.tipo === 'etf'));
    const ordenados = cotizables.filter((p) => p.comprado).concat(cotizables.filter((p) => !p.comprado));
    const simbolos = [...new Set(ordenados.map((p) => p.ticker))].slice(0, TD_MAX_SIMBOLOS);
    const res = await Promise.all(simbolos.map((s) => cotizarUno(s, clave)));
    const out = {};
    simbolos.forEach((s, i) => { out[s] = res[i]; });
    return out;
  }

  // ---------- Guardar y seguir propuestas ----------
  function cargar() {
    try { const l = JSON.parse(localStorage.getItem(CLAVE_CARTERA) || '[]'); return Array.isArray(l) ? l : []; }
    catch (e) { return []; }
  }
  function escribir(lista) {
    try { localStorage.setItem(CLAVE_CARTERA, JSON.stringify(lista)); return true; }
    catch (e) { return false; }
  }

  // Fecha local (no UTC), para que una propuesta guardada a las 00:30 en España lleve la fecha de ese día.
  const hoyIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  // Añade precios nuevos a los ya conocidos sin pisar un precio bueno con un error (límite por minuto, sin conexión…).
  function fusionarPrecios(conocidos, nuevos) {
    const out = { ...conocidos };
    Object.entries(nuevos || {}).forEach(([k, q]) => { if (q && (q.precio || !out[k])) out[k] = q; });
    return out;
  }

  function guardarPropuesta(prop, ctx, precios) {
    const entrada = {
      id: Date.now(), fecha: hoyIso(), total: prop.total, modalidad: prop.modalidad,
      perfil: ctx && ctx.per, plazo: ctx && ctx.pla,
      productos: prop.productos.map((p) => {
        const q = precios && p.ticker && precios[p.ticker];
        return { ...p, comprado: false, ...(q && q.precio ? { precioInicial: q.precio, moneda: q.moneda, fechaPrecio: q.fecha } : {}) };
      }),
    };
    return escribir([entrada, ...cargar()]) ? entrada : null;
  }

  function alternarComprado(id, i) {
    const lista = cargar().map((e) => (e.id !== id ? e : {
      ...e, productos: e.productos.map((p, j) => (j === i ? { ...p, comprado: !p.comprado } : p)),
    }));
    escribir(lista);
  }

  function borrarPropuesta(id) { escribir(cargar().filter((e) => e.id !== id)); }

  // Rentabilidad de cada producto desde que se propuso (misma moneda que el precio guardado).
  function evolucion(p, precios) {
    const q = precios && p.ticker && precios[p.ticker];
    if (!p.precioInicial || !q || !q.precio || (q.moneda && p.moneda && q.moneda !== p.moneda)) return null;
    const pct = q.precio / p.precioInicial - 1;
    return { pct, valor: p.importe * (1 + pct), precio: q.precio, moneda: q.moneda, fecha: q.fecha };
  }

  // Resumen para el asesor de lo que el usuario dice haber comprado.
  function resumenComprado(precios) {
    const lineas = [];
    cargar().forEach((e) => e.productos.filter((p) => p.comprado).forEach((p) => {
      const ev = evolucion(p, precios);
      lineas.push(`- ${p.nombre}${p.ticker ? ` (${p.ticker})` : ''}: ${H ? H.E(p.importe) : p.importe} desde ${e.fecha}`
        + (ev ? `, ${ev.pct >= 0 ? '+' : ''}${(ev.pct * 100).toFixed(1)} % desde entonces` : ''));
    }));
    return lineas.join('\n');
  }

  // ---------- Pintar ----------
  const pct = (v) => `${(v * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %`;
  const signo = (v) => (v >= 0 ? '+' : '');
  const precioTxt = (q) => `${q.precio.toLocaleString('es-ES', { maximumFractionDigits: 2 })} ${H.esc(q.moneda)}${q.fecha ? ` (${H.esc(q.fecha.split('-').reverse().join('/'))})` : ''}`;

  function htmlProducto(p, total, color, q) {
    const e = H.esc;
    const id = [p.ticker, p.isin, p.mercado].filter(Boolean).map(e).join(' · ');
    let precio = '';
    if (q && q.precio) precio = `<div class="pr-precio">Precio: ${precioTxt(q)}</div>`;
    else if (q && q.error) precio = '<div class="pr-precio muted">Precio no disponible (el plan gratuito solo cubre EE. UU.)</div>';
    return `<div class="pr-item" style="--c:${color}">
      <div class="pr-cab"><b>${e(p.nombre)}</b><span class="pr-imp">${e(H.E(p.importe))}<small>${pct(p.importe / total)}</small></span></div>
      <div class="pr-meta">${e(NOMBRE_TIPO[p.tipo])}${id ? ` · ${id}` : ''}</div>
      ${p.motivo ? `<p>${e(p.motivo)}</p>` : ''}
      ${p.riesgo ? `<p class="pr-riesgo"><b>Riesgo:</b> ${e(p.riesgo)}</p>` : ''}
      ${precio}
    </div>`;
  }

  // Tarjetas de una propuesta dentro del chat. opts: { precios, avisos, idx, guardada }
  function html(prop, opts) {
    if (!prop || !H) return '';
    const o = opts || {};
    const total = prop.total;
    const colores = H.colores;
    const porciones = prop.productos.map((p) => ({ nombre: p.nombre, importe: p.importe }));
    const avisos = o.avisos && o.avisos.length
      ? `<div class="pr-aviso"><b>Ojo: esta propuesta no cumple tus reglas</b><ul>${o.avisos.map((a) => `<li>${H.esc(a)}</li>`).join('')}</ul></div>` : '';
    return `<div class="propuesta">
      <h3>Tu reparto${prop.modalidad === 'MENSUAL' ? ' cada mes' : ''}</h3>
      ${avisos}
      ${H.donut(porciones, colores, H.E(total), prop.modalidad === 'MENSUAL' ? 'al mes' : 'en total')}
      ${prop.productos.map((p, i) => htmlProducto(p, total, colores[i % colores.length], o.precios && o.precios[p.ticker])).join('')}
      <div class="acts">${o.guardada
        ? '<span class="muted">Guardada en Mis propuestas</span>'
        : `<button class="btn ghost" data-a="guardarProp" data-i="${o.idx}">Guardar para seguirla</button>`}</div>
    </div>`;
  }

  // Lista "Mis propuestas" con su evolución.
  function htmlLista(precios, conClave) {
    const lista = cargar();
    if (!lista.length || !H) return '';
    const e = H.esc;
    const bloques = lista.map((en) => {
      let valorIni = 0, valorHoy = 0, conDato = 0;
      const filas = en.productos.map((p, i) => {
        const ev = evolucion(p, precios);
        if (ev) { valorIni += p.importe; valorHoy += ev.valor; conDato++; }
        const cambio = ev ? `<span class="pr-cambio ${ev.pct >= 0 ? 'sube' : 'baja'}">${signo(ev.pct)}${pct(ev.pct)}</span>` : '';
        return `<div class="pr-fila"><span class="pr-nom">${e(p.nombre)}${p.ticker ? ` <small class="muted">${e(p.ticker)}</small>` : ''}</span>
          <span class="pr-der"><span class="n">${e(H.E(p.importe))}${cambio}</span>
          <button class="pr-check${p.comprado ? ' on' : ''}" data-a="compradoProp" data-id="${en.id}" data-i="${i}" aria-pressed="${p.comprado}" aria-label="${p.comprado ? 'Comprado' : 'Marcar como comprado'}: ${e(p.nombre)}">${p.comprado ? 'Comprado' : 'Lo compré'}</button></span></div>`;
      }).join('');
      const tot = conDato ? `<div class="row tot"><span>Con precio (${conDato} de ${en.productos.length})</span><span class="n">${e(H.E(valorIni))} → ${e(H.E(valorHoy))}</span></div>` : '';
      return `<div class="pr-guardada"><div class="pr-cab"><b>${e(H.E(en.total))}${en.modalidad === 'MENSUAL' ? ' al mes' : ''}</b>
        <span class="muted">${e(en.fecha.split('-').reverse().join('/'))}</span></div>${filas}${tot}
        <div class="acts"><span class="sp"></span><button class="btn danger" data-a="borrarProp" data-id="${en.id}">Borrar</button></div></div>`;
    }).join('');
    const pie = conClave
      ? '<button class="btn ghost" data-a="preciosProp">Actualizar precios</button>'
      : '<p class="muted">Para ver cómo les habría ido, añade en Configurar una clave gratuita de Twelve Data.</p>';
    return `<h2>Mis propuestas</h2>${bloques}<div class="acts">${pie}</div>`;
  }

  window.Cartera = Object.freeze({
    REGLAS, iniciar, extraer, validar, cotizar, fusionarPrecios, html, htmlLista,
    cargar, guardarPropuesta, alternarComprado, borrarPropuesta, evolucion, resumenComprado,
  });
})();
