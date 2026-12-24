/* ==========================================================
   Audio de toda la app.
   Los efectos van dentro de sonidos-datos.js, se decodifican una vez
   y suenan desde memoria. Las páginas de los juegos (iframes) reutilizan
   los de la app.

   Sonido.tocar("victoria")            suena un efecto
   <button data-sonido="carta">        cambia el sonido de ese elemento
   <button data-sonido="">             elemento sin sonido
   Sonido.alternarMudo()               silencia / activa los juegos
   ========================================================== */
(() => {
    "use strict";
    /* nombre: volumen */
    const EFECTOS = {
        inicio: 0.7, carta: 0.8, derrota: 0.6, nivel: 0.7, explosion: 0.55,
        bloque: 1.1, clic: 0.5, victoria: 0.65, comer: 0.9
    };

    /* Contexto propio de esta página (también lo usan los sonidos sintetizados) */
    let ctx;
    function listo() {
        if (!ctx || ctx.state === "closed") {
            ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
            /* Ruido inaudible en bucle: si la salida de audio se duerme, el
               teléfono se come los sonidos cortos o los suelta tarde */
            const ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = ruido.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = (Math.random() - 0.5) * 0.0008;
            const fondo = ctx.createBufferSource();
            fondo.buffer = ruido; fondo.loop = true;
            fondo.connect(ctx.destination); fondo.start();
        }
        if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {});
        return ctx;
    }
    const despertar = () => { try { listo(); } catch (e) {} };
    for (const ev of ["pointerdown", "pointerup", "touchend", "keydown", "focus", "pageshow"])
        addEventListener(ev, despertar, { capture: true, passive: true });
    document.addEventListener("visibilitychange", () => {
        if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
    });
    window.audioListo = listo;
    despertar();

    /* ---------- Efectos ---------- */
    const listos = {}, cargando = {};
    const bytes = (base64) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer;
    const decodificar = (base64) => new Promise((ok, mal) => listo().decodeAudioData(bytes(base64), ok, mal));
    function cargar(nombre) {
        if (!cargando[nombre]) {
            cargando[nombre] = decodificar(window.SONIDOS_DATOS[nombre])
                .then((buffer) => {
                    /* salta el silencio inicial que añade el formato mp3 */
                    const d = buffer.getChannelData(0);
                    let i = 0;
                    while (i < d.length && Math.abs(d[i]) < 0.01) i++;
                    listos[nombre] = { buffer, desde: i < d.length ? Math.max(0, i / buffer.sampleRate - 0.002) : 0 };
                })
                .catch(() => { delete cargando[nombre]; });
        }
        return cargando[nombre];
    }
    function reproducir(nombre, volumen, tono) {
        try {
            const c = listo(), s = listos[nombre], fuente = c.createBufferSource(), g = c.createGain();
            fuente.buffer = s.buffer;
            fuente.playbackRate.value = tono;
            g.gain.value = EFECTOS[nombre] * volumen;
            fuente.connect(g).connect(c.destination);
            fuente.start(0, s.desde);
        } catch (e) {}
    }
    function tocar(nombre, { volumen = 1, tono = 1 } = {}) {
        if (!(nombre in EFECTOS) || document.hidden) return;
        if (listos[nombre]) reproducir(nombre, volumen, tono);
        else cargar(nombre).then(() => listos[nombre] && reproducir(nombre, volumen, tono));
    }

    /* Dentro de un juego se usan los efectos ya cargados por la app: así no
       hay espera y el sonido no se corta al cerrar el juego. */
    const enJuego = parent !== window || /\/(game2|minijuegos)\//.test(location.pathname);
    let compartido = null;
    try { if (parent !== window) compartido = parent.Sonido || null; } catch (e) {}
    const base = compartido || {
        tocar,
        precargar: () => Promise.all(Object.keys(EFECTOS).map(cargar))
    };
    if (!compartido && enJuego) base.precargar();

    /* ---------- Silencio de los juegos (se recuerda) ---------- */
    const CLAVE_MUDO = "love_app.juegos.mudo";
    let mudo = false;
    try { mudo = localStorage.getItem(CLAVE_MUDO) === "1"; } catch (e) {}
    const avisos = [];
    function alternarMudo() {
        mudo = !mudo;
        try { localStorage.setItem(CLAVE_MUDO, mudo ? "1" : "0"); } catch (e) {}
        avisos.forEach((f) => f(mudo));
    }

    window.Sonido = !enJuego ? base : {
        tocar: (nombre, opciones) => { if (!mudo) base.tocar(nombre, opciones); },
        precargar: base.precargar,
        decodificar,
        mudo: () => mudo,
        alternarMudo,
        /* llama a f(mudo) ahora y cada vez que cambie */
        alCambiar: (f) => { avisos.push(f); f(mudo); },
        boton: (b) => {
            b.dataset.boton = "sonido";
            b.addEventListener("click", alternarMudo);
            window.Sonido.alCambiar((m) => {
                b.textContent = m ? "🔇" : "🔊";
                b.setAttribute("aria-label", m ? "Activar sonido" : "Silenciar");
                b.setAttribute("aria-pressed", String(m));
            });
        }
    };

    /* ---------- Sonido al tocar ---------- */
    const TOCABLES = "[data-sonido], button, [role='button'], summary, .cal-gift-card, #cal-mascot, #cal-phrase, .rg-subir, input[type='checkbox']";
    const tocable = (e) => {
        const el = e.target.closest && e.target.closest(TOCABLES);
        return el && !el.disabled ? el : null;
    };
    const sonarEn = (el) => {
        const nombre = el.dataset.sonido !== undefined ? el.dataset.sonido : "clic";
        if (nombre) window.Sonido.tocar(nombre);
    };
    /* en una lista que se desliza hay que esperar a saber si fue un toque */
    const deslizable = (el) => {
        for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
            if (n.scrollHeight <= n.clientHeight + 2 && n.scrollWidth <= n.clientWidth + 2) continue;
            const estilo = getComputedStyle(n);
            if (/auto|scroll/.test(estilo.overflowY + estilo.overflowX)) return true;
        }
        return false;
    };
    let yaSono = null;
    document.addEventListener("pointerdown", (e) => {
        const el = e.button ? null : tocable(e);
        yaSono = el && !deslizable(el) ? el : null;
        if (yaSono) sonarEn(el); // suena al apoyar el dedo, sin esperar a soltarlo
    }, true);
    document.addEventListener("click", (e) => {
        const el = tocable(e);
        const repetido = el && el === yaSono && e.detail !== 0;
        yaSono = null;
        if (el && !repetido) sonarEn(el);
    }, true);
})();
