/* motion.js — sistema de movimiento de Mis Finanzas (sin dependencias).
   Equivalente en JavaScript nativo de las skills motion-foundations, motion-patterns y motion-advanced:
   la app es un único HTML sin React ni compilación, así que en lugar de motion/react se usa la
   Web Animations API. Todas las duraciones, curvas, distancias y muelles viven AQUÍ; styles.css los
   recibe como variables CSS (--m-*) y el resto del código solo llama a las funciones de window.M.
   Reglas: solo se animan transform y opacity (salvo el trazo SVG del donut), "Reducir movimiento"
   lo anula todo salvo fundidos de opacidad de 0,18 s, y cada aparición tiene su salida. */
(function () {
  'use strict';

  // ---------- Tokens ----------
  const motionTokens = Object.freeze({
    duration: { instant: 0.08, fast: 0.18, normal: 0.35, slow: 0.6, crawl: 1.0 },
    easing: {
      smooth: [0.22, 1, 0.36, 1],
      sharp: [0.4, 0, 0.2, 1],
      bounce: [0.34, 1.56, 0.64, 1],
      linear: [0, 0, 1, 1],
    },
    distance: { xs: 4, sm: 8, md: 16, lg: 24, xl: 48 },
    scale: { enter: 0.5, subtle: 0.98, press: 0.95, pop: 1.04 },
    rotate: { coin: -90 },
    stagger: { interval: 0.06, max: 8 },
    tilt: { max: 8, perspective: 800 },
    dim: 0.28,
  });

  const springs = Object.freeze({
    snappy: { stiffness: 300, damping: 30 },
    gentle: { stiffness: 120, damping: 14 },
    bouncy: { stiffness: 400, damping: 10 },
    instant: { stiffness: 600, damping: 35 },
    release: { stiffness: 200, damping: 20 },
  });

  // Gestos: distancia mínima para empezar a arrastrar, y umbrales (distancia O velocidad) para cerrar.
  // flickMin: distancia mínima para que un gesto rápido cierre (evita cerrar con un toque que resbala).
  // swipeStart: movimiento mínimo antes de decidir si el gesto es horizontal o vertical.
  // deleteFraction: parte del ancho de una fila que hay que arrastrar para borrarla.
  // viewSwipe / viewDamping: distancia para cambiar de pestaña y cuánto sigue la vista al dedo.
  // rubber: resistencia al tirar hacia el lado que no hace nada.
  const gesture = Object.freeze({
    dragStart: 8, dismissOffset: 120, dismissVelocity: 0.5, flickMin: 40,
    swipeStart: 10, deleteFraction: 0.4, viewSwipe: 70, viewDamping: 0.35, rubber: 0.25,
  });

  // ---------- Muelles físicos → curvas CSS linear() ----------
  const SIM_STEP = 1 / 240;
  const SIM_MAX = 2;
  const SIM_REST = 0.001;
  const SAMPLES = 48;

  function simularMuelle({ stiffness, damping, mass = 1 }) {
    const xs = [0];
    let x = 0, v = 0, t = 0;
    while (t < SIM_MAX) {
      const a = (-stiffness * (x - 1) - damping * v) / mass;
      v += a * SIM_STEP;
      x += v * SIM_STEP;
      t += SIM_STEP;
      xs.push(x);
      if (Math.abs(1 - x) < SIM_REST && Math.abs(v) < SIM_REST * 10) break;
    }
    const puntos = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const pos = (i / SAMPLES) * (xs.length - 1);
      const j = Math.floor(pos), f = pos - j;
      const val = j + 1 < xs.length ? xs[j] + (xs[j + 1] - xs[j]) * f : xs[j];
      puntos.push(+val.toFixed(4));
    }
    puntos[puntos.length - 1] = 1;
    return { easing: `linear(${puntos.join(', ')})`, duration: +t.toFixed(3) };
  }

  const bezier = (c) => `cubic-bezier(${c.join(', ')})`;
  const linearOk = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)');
  const SPR = {};
  for (const [nombre, cfg] of Object.entries(springs)) {
    SPR[nombre] = linearOk
      ? simularMuelle(cfg)
      : { easing: bezier(nombre === 'bouncy' ? motionTokens.easing.bounce : motionTokens.easing.smooth), duration: motionTokens.duration.normal };
  }

  // ---------- Banderas (accesibilidad y dispositivo) ----------
  const mqReducir = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  // Safari limita hardwareConcurrency, así que solo se considera "lento" un equipo de 2 núcleos o menos.
  const LOW_END_CORES = 2;
  const motionConfig = {
    prefersReduced() { return !!(mqReducir && mqReducir.matches); },
    isLowEnd() {
      return typeof navigator !== 'undefined' && navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= LOW_END_CORES;
    },
    shouldAnimate({ essential = false } = {}) {
      if (this.prefersReduced()) return false;
      if (!essential && this.isLowEnd()) return false;
      return true;
    },
  };

  // ---------- Tokens → variables CSS ----------
  function exportarCSS() {
    if (typeof document === 'undefined') return;
    const r = document.documentElement.style;
    for (const [k, v] of Object.entries(motionTokens.duration)) r.setProperty(`--m-dur-${k}`, `${v}s`);
    for (const [k, v] of Object.entries(motionTokens.easing)) r.setProperty(`--m-ease-${k}`, bezier(v));
    for (const [k, v] of Object.entries(motionTokens.scale)) r.setProperty(`--m-scale-${k}`, String(v));
    for (const [k, v] of Object.entries(motionTokens.distance)) r.setProperty(`--m-dist-${k}`, `${v}px`);
    r.setProperty('--m-dim', String(motionTokens.dim));
    for (const [k, s] of Object.entries(SPR)) {
      r.setProperty(`--m-spring-${k}`, s.easing);
      r.setProperty(`--m-spring-${k}-dur`, `${s.duration}s`);
    }
  }

  // ---------- Núcleo ----------
  // spec: nombre de muelle ('gentle') o { duration: 'fast', easing: 'sharp' }
  function timing(spec) {
    if (typeof spec === 'string') return { duration: SPR[spec].duration * 1000, easing: SPR[spec].easing };
    return { duration: motionTokens.duration[spec.duration] * 1000, easing: bezier(motionTokens.easing[spec.easing || 'smooth']) };
  }

  function animar(el, frames, spec, { delay = 0, fill = 'none', essential = false } = {}) {
    if (!el || !el.animate) return null;
    if (!motionConfig.shouldAnimate({ essential })) {
      if (!motionConfig.prefersReduced() || !frames.some((f) => 'opacity' in f)) return null;
      const soloOpacidad = frames.map((f) => ({ opacity: 'opacity' in f ? f.opacity : 1 }));
      return el.animate(soloOpacidad, { duration: motionTokens.duration.fast * 1000, easing: 'linear', fill });
    }
    return el.animate(frames, { ...timing(spec), delay: delay * 1000, fill });
  }

  const fin = (a) => (a ? a.finished.catch(() => {}) : Promise.resolve());

  // Congela una animación donde esté, para que la siguiente arranque desde ahí (interrupción suave).
  // Incluye las ya terminadas con fill 'forwards' cuya limpieza aún no ha corrido: si no se cancelan,
  // siguen imponiendo su estado final por encima de la animación nueva.
  function congelar(a) {
    if (!a || a.playState === 'idle') return false;
    try { a.commitStyles(); } catch (e) { /* elemento ya oculto: no hay estilo que fijar */ }
    a.cancel();
    return true;
  }

  // ---------- Presencia (equivalente a AnimatePresence) ----------
  const estados = new WeakMap();
  const limpiar = (el) => { el.style.transform = ''; el.style.opacity = ''; };

  function presencia(el, visible, preset) {
    if (!el) return Promise.resolve();
    const cls = preset.cls || 'on';
    const st = estados.get(el) || { token: 0, anim: null, saliendo: false };
    estados.set(el, st);
    const mostrado = el.classList.contains(cls) && !st.saliendo;
    if (visible === mostrado) return Promise.resolve();
    const token = ++st.token;
    const interrumpida = congelar(st.anim);

    if (visible) {
      st.saliendo = false;
      el.classList.add(cls);
      const frames = interrumpida ? [preset.enter[preset.enter.length - 1]] : preset.enter;
      st.anim = animar(el, frames, preset.enterSpec);
      return fin(st.anim).then(() => { if (st.token === token) limpiar(el); });
    }
    if (!el.classList.contains(cls)) return Promise.resolve();
    st.saliendo = true;
    st.anim = animar(el, preset.exit, preset.exitSpec, { fill: 'forwards' });
    return fin(st.anim).then(() => {
      if (st.token !== token) return;
      st.saliendo = false;
      el.classList.remove(cls);
      if (st.anim) st.anim.cancel();
      limpiar(el);
    });
  }

  const d = motionTokens.distance, s = motionTokens.scale;
  const SALIDA = { duration: 'fast', easing: 'sharp' };
  const presets = Object.freeze({
    toast: {
      enter: [{ opacity: 0, transform: `translateY(${d.md}px) scale(${s.subtle})` }, { opacity: 1, transform: 'none' }],
      exit: [{ opacity: 0, transform: `translateY(${d.md}px) scale(${s.subtle})` }],
      enterSpec: 'snappy', exitSpec: SALIDA,
    },
    moneda: {
      enter: [{ opacity: 0, transform: `scale(${s.enter}) rotate(${motionTokens.rotate.coin}deg)` }, { opacity: 1, transform: 'none' }],
      exit: [{ opacity: 0, transform: `scale(${s.enter})` }],
      enterSpec: 'bouncy', exitSpec: SALIDA,
    },
  });

  // ---------- Entrada escalonada + revelado al hacer scroll ----------
  let observador = null;
  const pendientes = new Set();
  let rafScroll = 0;

  function soltarPendiente(el) {
    pendientes.delete(el);
    observador.unobserve(el);
    el.classList.remove('m-pre');
    if (!pendientes.size) window.removeEventListener('scroll', vigilarSaltos);
  }

  // Un scroll brusco puede dejar una tarjeta por encima de la pantalla sin haberla cruzado
  // (IntersectionObserver no avisa de ese salto): se muestra sin animar. Un cálculo por fotograma.
  // Los nodos que render() sustituyó ya no están en la página: se olvidan.
  function podarDesconectados() {
    pendientes.forEach((el) => { if (!el.isConnected) soltarPendiente(el); });
  }

  function vigilarSaltos() {
    if (rafScroll) return;
    rafScroll = requestAnimationFrame(() => {
      rafScroll = 0;
      podarDesconectados();
      pendientes.forEach((el) => { if (el.getBoundingClientRect().bottom < 0) soltarPendiente(el); });
    });
  }

  function revelar(el) {
    if (typeof IntersectionObserver === 'undefined') return;
    observador = observador || new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        soltarPendiente(e.target);
        animar(e.target, [{ opacity: 0, transform: `translateY(${d.lg}px)` }, { opacity: 1, transform: 'none' }], { duration: 'slow', easing: 'smooth' });
      });
    }, { rootMargin: `0px 0px -${d.xl}px 0px` });
    if (!pendientes.size) window.addEventListener('scroll', vigilarSaltos, { passive: true });
    pendientes.add(el);
    el.classList.add('m-pre');
    observador.observe(el);
  }

  function entrar(contenedor, selector) {
    if (!contenedor || !motionConfig.shouldAnimate()) return;
    if (observador) podarDesconectados();
    const alto = window.innerHeight;
    let i = 0;
    contenedor.querySelectorAll(selector).forEach((el) => {
      if (!el.getClientRects().length) return;
      if (el.getBoundingClientRect().top < alto) {
        if (i < motionTokens.stagger.max) {
          animar(el, [{ opacity: 0, transform: `translateY(${d.md}px)` }, { opacity: 1, transform: 'none' }], 'gentle',
            { delay: i * motionTokens.stagger.interval, fill: 'backwards' });
        }
        i++;
      } else {
        revelar(el);
      }
    });
  }

  // ---------- Cifras, barras y donut (cambian desde el valor anterior) ----------
  const ultimos = new Map();
  const contadores = new WeakMap();

  // cubic-bezier evaluado en JS para el contador (Newton-Raphson)
  function curva([x1, y1, x2, y2]) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const fx = (t) => ((ax * t + bx) * t + cx) * t;
    const dfx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (p) => {
      let t = p;
      for (let k = 0; k < 6; k++) { const e = fx(t) - p, dv = dfx(t); if (Math.abs(e) < 1e-5 || !dv) break; t -= e / dv; }
      return ((ay * t + by) * t + cy) * t;
    };
  }
  const suave = curva(motionTokens.easing.smooth);

  function contar(el, valor, formato, clave) {
    if (!el) return;
    const st = ultimos.get(clave) || { actual: 0 };
    const desde = st.actual;
    ultimos.set(clave, st);
    cancelAnimationFrame(contadores.get(st) || 0);
    if (desde === valor || !motionConfig.shouldAnimate()) { st.actual = valor; el.textContent = formato(valor); return; }
    const dur = motionTokens.duration.slow * 1000;
    let t0 = null;
    const paso = (ahora) => {
      if (t0 === null) t0 = ahora;
      const p = Math.min(1, (ahora - t0) / dur);
      st.actual = desde + (valor - desde) * suave(p);
      el.textContent = formato(p === 1 ? valor : st.actual);
      if (p < 1) contadores.set(st, requestAnimationFrame(paso));
      else st.actual = valor;
    };
    el.textContent = formato(desde);
    contadores.set(st, requestAnimationFrame(paso));
  }

  const PCT_MAX = 100;
  const desplazar = (p) => `translateX(${Math.min(PCT_MAX, Math.max(0, p)) - PCT_MAX}%)`;
  function barra(el, clave) {
    if (!el) return;
    const p = parseFloat(el.style.getPropertyValue('--p')) || 0;
    const desde = ultimos.has(clave) ? ultimos.get(clave) : 0;
    ultimos.set(clave, p);
    if (desde !== p) animar(el, [{ transform: desplazar(desde) }, { transform: desplazar(p) }], 'gentle');
  }

  function dibujarDonut(contenedor) {
    const donut = contenedor && contenedor.querySelector('.donut');
    if (!donut) return;
    const clave = donut.getAttribute('aria-label');
    if (ultimos.get('donut') === clave) return;
    ultimos.set('donut', clave);
    const total = motionTokens.duration.slow;
    donut.querySelectorAll('circle').forEach((c) => {
      const [largo, circ] = (c.getAttribute('stroke-dasharray') || '').split(/\s+/).map(Number);
      if (!circ) return;
      const inicio = Math.abs(Number(c.getAttribute('stroke-dashoffset')) || 0) / circ;
      animar(c, [{ strokeDasharray: `0 ${circ}` }, { strokeDasharray: `${largo} ${circ}` }], { duration: 'slow', easing: 'smooth' },
        { delay: inicio * total, fill: 'backwards' });
    });
  }

  // ---------- Indicador deslizante (equivalente a layoutId) ----------
  function indicador(contenedor, indice) {
    if (contenedor && indice >= 0) contenedor.style.setProperty('--i', String(indice));
  }

  // ---------- Hoja inferior: entrada, salida, foco y arrastre ----------
  const hoja = { token: 0, cerrando: false, foco: null, animS: null, animM: null };
  const FOCUSABLE = 'button:not([disabled]),[href],input:not([disabled]):not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])';

  function abrirHoja(modal, sheet) {
    const visible = modal.classList.contains('on');
    if (visible && !hoja.cerrando) {
      // Contenido nuevo en una hoja ya abierta: arriba del todo y foco dentro (el anterior se destruyó).
      sheet.scrollTop = 0;
      sheet.focus({ preventScroll: true });
      return;
    }
    hoja.token++;
    const interrumpida = congelar(hoja.animS);
    congelar(hoja.animM);
    hoja.cerrando = false;
    modal.style.pointerEvents = '';
    if (!visible) {
      hoja.foco = document.activeElement;
      sheet.scrollTop = 0;
    }
    modal.classList.add('on');
    document.documentElement.classList.add('m-bloqueo');
    modal.style.removeProperty('--velo');
    hoja.animM = animar(modal, interrumpida ? [{ opacity: 1 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 'fast', easing: 'smooth' });
    hoja.animS = animar(sheet, interrumpida ? [{ transform: 'none' }] : [{ transform: 'translateY(100%)' }, { transform: 'none' }], 'gentle');
    const t = hoja.token;
    Promise.all([fin(hoja.animM), fin(hoja.animS)]).then(() => { if (t === hoja.token) { limpiar(sheet); limpiar(modal); } });
    sheet.focus({ preventScroll: true });
  }

  function cerrarHoja(modal, sheet) {
    if (!modal.classList.contains('on') || hoja.cerrando) return;
    hoja.cerrando = true;
    // Mientras se va, la hoja no acepta toques (un segundo "Guardar" con el formulario ya cerrado fallaría).
    modal.style.pointerEvents = 'none';
    const t = ++hoja.token;
    congelar(hoja.animS);
    congelar(hoja.animM);
    hoja.animM = animar(modal, [{ opacity: 0 }], { duration: 'normal', easing: 'sharp' }, { fill: 'forwards' });
    hoja.animS = animar(sheet, [{ transform: 'translateY(100%)' }], { duration: 'normal', easing: 'sharp' }, { fill: 'forwards' });
    Promise.all([fin(hoja.animM), fin(hoja.animS)]).then(() => {
      if (t !== hoja.token) return;
      hoja.cerrando = false;
      modal.classList.remove('on');
      [hoja.animM, hoja.animS].forEach((a) => a && a.cancel());
      limpiar(sheet); limpiar(modal);
      modal.style.removeProperty('--velo');
      modal.style.pointerEvents = '';
      document.documentElement.classList.remove('m-bloqueo');
      if (hoja.foco && hoja.foco.isConnected && hoja.foco.focus) hoja.foco.focus({ preventScroll: true });
      hoja.foco = null;
    });
  }

  // Tab no sale de la hoja abierta (trampa de foco).
  function atraparFoco(modal, sheet) {
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !modal.classList.contains('on')) return;
      const items = [...sheet.querySelectorAll(FOCUSABLE)].filter((x) => x.getClientRects().length);
      if (!items.length) { e.preventDefault(); sheet.focus(); return; }
      const primero = items[0], ultimo = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === primero || document.activeElement === sheet)) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    });
  }

  // Arrastrar la hoja hacia abajo para cerrarla (táctil). Cierra por distancia O por velocidad.
  function activarArrastre(modal, sheet, cerrarFn) {
    let y0 = 0, dy = 0, activo = false, posible = false, yPrev = 0, tPrev = 0, vel = 0;
    const desplazamiento = () => Math.max(0, dy - gesture.dragStart);
    sheet.addEventListener('touchstart', (e) => {
      posible = e.touches.length === 1 && sheet.scrollTop <= 0 && !e.target.closest('input[type=range],textarea,select');
      activo = false; dy = 0; vel = 0;
      if (posible) { y0 = yPrev = e.touches[0].clientY; tPrev = e.timeStamp; }
    }, { passive: true });
    sheet.addEventListener('touchmove', (e) => {
      if (!posible) return;
      const y = e.touches[0].clientY;
      dy = y - y0;
      if (!activo) {
        if (dy < 0) { posible = false; return; }
        // iOS decide en el primer movimiento si hace scroll/rebote: hay que frenarlo ya, no tras el umbral.
        if (e.cancelable) e.preventDefault();
        if (dy <= gesture.dragStart) return;
        activo = true;
        hoja.token++; // invalida la limpieza pendiente de la apertura para que no borre el arrastre
        congelar(hoja.animS);
      }
      if (e.cancelable) e.preventDefault();
      const dt = e.timeStamp - tPrev;
      if (dt > 0) vel = (y - yPrev) / dt;
      yPrev = y; tPrev = e.timeStamp;
      sheet.style.transform = `translateY(${desplazamiento()}px)`;
      modal.style.setProperty('--velo', String(Math.max(0, 1 - desplazamiento() / sheet.offsetHeight)));
    }, { passive: false });
    const soltar = () => {
      if (!activo) { posible = false; return; }
      activo = posible = false;
      const lejos = desplazamiento() > gesture.dismissOffset;
      const golpe = vel > gesture.dismissVelocity && desplazamiento() > gesture.flickMin;
      if (lejos || golpe) { cerrarFn(); return; }
      modal.style.removeProperty('--velo');
      const vuelta = animar(sheet, [{ transform: 'none' }], 'release', { essential: true });
      hoja.animS = vuelta;
      // Solo limpia si nadie ha empezado otra animación de la hoja entretanto.
      fin(vuelta).then(() => { if (hoja.animS === vuelta) sheet.style.transform = ''; });
    };
    sheet.addEventListener('touchend', soltar);
    sheet.addEventListener('touchcancel', soltar);
  }

  // Las animaciones infinitas (spinner) se pausan con la pestaña oculta.
  function pausarOculto() {
    document.addEventListener('visibilitychange', () => {
      document.documentElement.classList.toggle('m-oculto', document.visibilityState === 'hidden');
    });
  }

  function iniciarHoja(modal, sheet, cerrarFn) {
    atraparFoco(modal, sheet);
    activarArrastre(modal, sheet, cerrarFn);
  }

  exportarCSS();
  if (typeof document !== 'undefined') pausarOculto();

  window.M = Object.freeze({
    motionTokens, springs, gesture, presets, motionConfig,
    animar, presencia, entrar, revelar, contar, barra, dibujarDonut, indicador,
    abrirHoja, cerrarHoja, iniciarHoja,
  });
})();
