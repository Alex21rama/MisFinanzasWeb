/* gestos.js — interacciones avanzadas de Mis Finanzas (skill motion-advanced, en JS nativo).
   Usa los tokens y utilidades de motion.js (window.M); aquí no se define ningún tiempo ni curva nuevos.
   - Deslizar una fila a la izquierda para borrarla (con "Deshacer").
   - Deslizar la página a los lados para cambiar de pestaña, siguiendo al dedo.
   - El billete se inclina y brilla bajo el dedo o el ratón.
   - Donut interactivo: tocar un tramo lo destaca y muestra su cifra en el centro.
   - Listas con animación de reordenación (FLIP) y entrada de lo recién añadido.
   - Moneda que gira al pulsar +, onda desde el punto de contacto y cuenta atrás del aviso. */
(function () {
  'use strict';
  const M = window.M;
  const T = M.motionTokens, g = M.gesture, d = T.distance, s = T.scale;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fin = (a) => (a ? a.finished.catch(() => {}) : Promise.resolve());
  const puedeAnimar = () => M.motionConfig.shouldAnimate();

  // Tras un gesto horizontal, el "click" que el navegador pueda disparar al levantar el dedo se ignora.
  let ignorarClickHasta = 0;
  document.addEventListener('click', (e) => {
    if (performance.now() < ignorarClickHasta) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  const tragarClick = () => { ignorarClickHasta = performance.now() + T.duration.normal * 1000; };

  // ---------- Gestos táctiles horizontales: filas y pestañas ----------
  // Un único despachador decide, tras unos píxeles, quién se queda el gesto: la fila, la vista o nadie.
  const NO_VISTA = '.hero,.global,input,textarea,select,.donut,.modal,.pcuentas,.askbar,nav.tabs,.seg,.chips';

  function iniciarTactil(cfg) {
    let st = null;

    // Gesto interrumpido (segundo dedo, aviso del sistema, cambio de app): todo vuelve a su sitio
    // sin borrar ni cambiar de pestaña.
    const cancelar = () => {
      if (st && st.modo && st.modo !== 'nada') {
        tragarClick();
        if (st.modo === 'fila') volverFila(st.el);
        else volverVista(st.el);
      }
      st = null;
    };

    document.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { cancelar(); return; }
      st = null;
      if (borrando) return;
      const t = e.touches[0];
      st = { x0: t.clientX, y0: t.clientY, xPrev: t.clientX, tPrev: e.timeStamp, dx: 0, vel: 0, modo: null, target: e.target };
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!st || st.modo === 'nada') return;
      const t = e.touches[0];
      const dx = t.clientX - st.x0, dy = t.clientY - st.y0;
      if (!st.modo) {
        if (Math.hypot(dx, dy) < g.swipeStart) return;
        st.modo = decidir(st.target, dx, dy, cfg);
        if (st.modo === 'nada') return;
        empezar(st, cfg);
      }
      if (e.cancelable) e.preventDefault();
      const dt = e.timeStamp - st.tPrev;
      if (dt > 0) st.vel = (t.clientX - st.xPrev) / dt;
      st.xPrev = t.clientX; st.tPrev = e.timeStamp; st.dx = dx;
      if (st.modo === 'fila') moverFila(st);
      else moverVista(st);
    }, { passive: false });

    const soltar = () => {
      if (!st || !st.modo || st.modo === 'nada') { st = null; return; }
      tragarClick();
      if (st.modo === 'fila') soltarFila(st, cfg);
      else soltarVista(st, cfg);
      st = null;
    };
    document.addEventListener('touchend', soltar);
    document.addEventListener('touchcancel', cancelar);
  }

  function decidir(target, dx, dy, cfg) {
    if (Math.abs(dx) <= Math.abs(dy)) return 'nada';
    const fila = target.closest('.item[data-g],.item[data-c]');
    if (fila && dx < 0 && cfg.puedeBorrar()) return 'fila';
    if (target.closest(NO_VISTA) || !cfg.puedeCambiarVista()) return 'nada';
    return 'vista';
  }

  function empezar(st, cfg) {
    if (st.modo === 'fila') {
      st.el = st.target.closest('.item');
      st.el.getAnimations().forEach((a) => a.cancel());
      st.el.classList.add('desliza');
    } else {
      st.el = cfg.vistaActual();
      st.el.getAnimations().forEach((a) => a.cancel());
    }
  }

  // --- Fila: deslizar a la izquierda para borrar ---
  function moverFila(st) {
    const x = st.dx < 0 ? st.dx : st.dx * g.rubber;
    st.el.style.transform = `translateX(${x}px)`;
    st.el.style.setProperty('--sw', String(clamp(-x / (st.el.offsetWidth * g.deleteFraction), 0, 1)));
  }

  // Mientras una fila sale de la pantalla no se acepta otro gesto: evita borrar dos veces
  // o pisar el "Deshacer" del borrado anterior.
  let borrando = false;

  function soltarFila(st, cfg) {
    const el = st.el, ancho = el.offsetWidth;
    const lejos = -st.dx > ancho * g.deleteFraction;
    const golpe = st.vel < -g.dismissVelocity && -st.dx > g.flickMin;
    if (lejos || golpe) {
      borrando = true;
      el.style.setProperty('--sw', '1');
      const a = M.animar(el, [{ transform: `translateX(${-ancho}px)`, opacity: 0 }], { duration: 'normal', easing: 'sharp' }, { fill: 'forwards', essential: true });
      const clave = el.dataset.g != null ? 'g' : 'c', id = el.dataset.g != null ? el.dataset.g : el.dataset.c;
      fin(a).then(() => {
        borrando = false;
        if (el.isConnected) cfg.borrar(clave, id);
      });
      return;
    }
    volverFila(el);
  }

  function volverFila(el) {
    const vuelta = M.animar(el, [{ transform: 'none' }], 'release', { essential: true });
    fin(vuelta).then(() => {
      if (el.getAnimations().length > 1) return;
      el.style.transform = '';
      el.style.removeProperty('--sw');
      el.classList.remove('desliza');
    });
  }

  // --- Vista: deslizar a los lados para cambiar de pestaña ---
  function moverVista(st) {
    st.el.style.transform = `translateX(${st.dx * g.viewDamping}px)`;
  }

  function soltarVista(st, cfg) {
    const el = st.el;
    const dir = st.dx < 0 ? 1 : -1;
    const lejos = Math.abs(st.dx) > g.viewSwipe;
    const golpe = Math.abs(st.vel) > g.dismissVelocity && Math.abs(st.dx) > g.flickMin;
    if ((lejos || golpe) && cfg.cambiarVista(dir)) {
      el.style.transform = '';
      return;
    }
    volverVista(el);
  }

  function volverVista(el) {
    const vuelta = M.animar(el, [{ transform: 'none' }], 'release', { essential: true });
    fin(vuelta).then(() => { el.style.transform = ''; });
  }

  // La vista nueva entra desde el lado hacia el que se navega.
  function entrarLado(el, dir) {
    if (!el || !dir || !puedeAnimar()) return;
    M.animar(el, [{ opacity: 0, transform: `translateX(${dir * d.xl}px)` }, { opacity: 1, transform: 'none' }], 'gentle');
  }

  // ---------- Billete que se inclina y brilla ----------
  const BILLETE = '#hero,.cuentaitem.global';

  function iniciarBillete() {
    const { max, perspective } = T.tilt;
    let el = null, raf = 0, px = 0, py = 0, tactil = false;

    const aplicar = () => {
      raf = 0;
      if (!el) return;
      el.style.transform = `perspective(${perspective}px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg)`;
      el.style.setProperty('--hx', `${((px + 1) * 50).toFixed(1)}%`);
      el.style.setProperty('--hy', `${((py + 1) * 50).toFixed(1)}%`);
    };
    const seguir = (e) => {
      const r = el.getBoundingClientRect();
      px = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      py = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      if (!raf) raf = requestAnimationFrame(aplicar);
    };
    const soltar = () => {
      if (!el) return;
      el.classList.remove('inclina');
      el.style.transform = '';
      el = null; tactil = false;
    };
    const agarrar = (nuevo, e) => {
      if (el && el !== nuevo) soltar();
      if (!nuevo || !puedeAnimar() || nuevo.classList.contains('neg')) return;
      el = nuevo;
      el.classList.add('inclina');
      seguir(e);
    };

    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      const h = e.target.closest(BILLETE);
      if (h) { tactil = true; agarrar(h, e); }
    }, { passive: true });
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        const h = e.target.closest(BILLETE);
        if (h !== el) { if (h) agarrar(h, e); else soltar(); return; }
      } else if (!tactil) return;
      if (el) seguir(e);
    }, { passive: true });
    document.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') soltar(); }, { passive: true });
    document.addEventListener('pointercancel', soltar, { passive: true });
  }

  // ---------- Donut interactivo ----------
  function iniciarDonut() {
    let fijo = null; // tramo elegido con un toque (en táctil no hay "hover")

    const partes = (cont) => ({
      arcos: [...cont.querySelectorAll('.donut circle')],
      ley: [...cont.querySelectorAll('.ley')],
      centro: cont.querySelector('.donut .c'),
    });

    function resaltar(cont, i) {
      const { arcos, ley, centro } = partes(cont);
      if (!centro) return;
      const b = centro.querySelector('b'), sub = centro.querySelector('.muted');
      if (b.dataset.total == null) { b.dataset.total = b.textContent; sub.dataset.total = sub.textContent; }
      const actual = centro.dataset.sel == null ? null : +centro.dataset.sel;
      if (actual === i) return;
      arcos.forEach((c, j) => { c.classList.toggle('activo', j === i); c.classList.toggle('apagado', i != null && j !== i); });
      ley.forEach((l, j) => l.classList.toggle('activo', j === i));
      if (i == null || !ley[i]) {
        delete centro.dataset.sel;
        b.textContent = b.dataset.total; sub.textContent = sub.dataset.total;
      } else {
        centro.dataset.sel = String(i);
        b.textContent = ley[i].querySelector('.n').textContent;
        sub.textContent = ley[i].querySelector('.t').textContent.replace('›', '').trim();
      }
      M.animar(centro, [{ opacity: 0, transform: `scale(${s.subtle})`, filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'none' }], 'snappy');
    }

    document.addEventListener('click', (e) => {
      const c = e.target.closest('.donut circle');
      const cont = e.target.closest('.card');
      if (c && cont) {
        const i = [...cont.querySelectorAll('.donut circle')].indexOf(c);
        fijo = fijo === i ? null : i;
        resaltar(cont, fijo);
      } else if (fijo != null && cont && cont.querySelector('.donut') && !e.target.closest('.ley,.chip')) {
        fijo = null;
        resaltar(cont, null);
      }
    });
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse') return;
      const cont = e.target.closest('.card');
      if (!cont || !cont.querySelector('.donut')) return;
      const c = e.target.closest('.donut circle'), l = e.target.closest('.ley');
      if (c) resaltar(cont, [...cont.querySelectorAll('.donut circle')].indexOf(c));
      else if (l) resaltar(cont, [...cont.querySelectorAll('.ley')].indexOf(l));
      else resaltar(cont, fijo);
    });
    // Un render nuevo trae un donut nuevo: la selección anterior ya no aplica.
    return () => { fijo = null; };
  }

  // ---------- Listas: reordenación FLIP y entrada de lo nuevo ----------
  const FILAS = '.item[data-g],.item[data-c]';
  const claveFila = (el) => (el.dataset.g != null ? `g${el.dataset.g}` : `c${el.dataset.c}`);
  const NUEVO_MS = T.duration.crawl * 1000;

  function flip(fn) {
    const antes = new Map();
    document.querySelectorAll(FILAS).forEach((el) => {
      if (el.getClientRects().length) antes.set(claveFila(el), el.getBoundingClientRect().top);
    });
    fn();
    if (!antes.size || !puedeAnimar()) return;
    document.querySelectorAll(FILAS).forEach((el) => {
      if (!el.getClientRects().length) return;
      const k = claveFila(el), top = el.getBoundingClientRect().top;
      if (antes.has(k)) {
        const dy = antes.get(k) - top;
        if (Math.abs(dy) > 0.5) M.animar(el, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], 'gentle');
        return;
      }
      M.animar(el, [{ opacity: 0, transform: `translateY(-${d.sm}px) scale(${s.subtle})` }, { opacity: 1, transform: 'none' }], 'bouncy');
      el.classList.add('nuevo');
      setTimeout(() => el.classList.remove('nuevo'), NUEVO_MS);
    });
  }

  // ---------- Pequeños detalles ----------
  // Moneda: gira sobre sí misma al pulsar +.
  function iniciarMoneda(fab) {
    fab.addEventListener('click', () => {
      M.animar(fab, [{ transform: 'rotateY(0)' }, { transform: `rotateY(180deg) scale(${s.subtle})` }, { transform: 'rotateY(360deg)' }],
        { duration: 'normal', easing: 'smooth' });
    });
  }

  // Onda que nace donde se toca (botones, chips y tarjetas de banco).
  const CON_ONDA = '.btn,.chip,.cuentaitem';
  function iniciarOndas() {
    document.addEventListener('pointerdown', (e) => {
      const el = e.target.closest(CON_ONDA);
      if (!el || el.disabled || !puedeAnimar()) return;
      const r = el.getBoundingClientRect(), lado = Math.max(r.width, r.height) * 2;
      const o = document.createElement('span');
      o.className = 'onda';
      o.setAttribute('aria-hidden', 'true');
      o.style.width = o.style.height = `${lado}px`;
      o.style.left = `${e.clientX - r.left - lado / 2}px`;
      o.style.top = `${e.clientY - r.top - lado / 2}px`;
      el.appendChild(o);
      const a = M.animar(o, [{ transform: 'scale(0)', opacity: 0.3 }, { transform: 'scale(1)', opacity: 0 }], { duration: 'slow', easing: 'smooth' });
      fin(a).then(() => o.remove());
    }, { passive: true });
  }

  // Barra que se vacía mientras el aviso sigue visible (cuánto queda para poder deshacer).
  let cuentaAnim = null;
  function cuentaAtras(barra, ms) {
    if (!barra) return;
    if (cuentaAnim) cuentaAnim.cancel();
    cuentaAnim = M.motionConfig.prefersReduced() ? null
      : barra.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, easing: 'linear', fill: 'forwards' });
  }

  // Pulso de una cifra que acaba de cambiar (el % del objetivo de ahorro).
  function pulso(el) {
    M.animar(el, [{ transform: `scale(${s.pop * s.pop})` }, { transform: 'none' }], 'bouncy');
  }

  let reiniciarDonut = () => {};
  function iniciar(cfg) {
    iniciarTactil(cfg);
    iniciarBillete();
    reiniciarDonut = iniciarDonut();
    iniciarMoneda(cfg.fab);
    iniciarOndas();
  }

  window.G = Object.freeze({
    iniciar, flip, entrarLado, cuentaAtras, pulso,
    donutNuevo: () => reiniciarDonut(),
  });
})();
