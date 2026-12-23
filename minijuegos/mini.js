(() => {
"use strict";
const $ = (id) => document.getElementById(id);
const enviar = (tipo) => parent.postMessage({ tipo }, "*");
const tablero = $("tablero");
const marcador = (t) => { $("marcador").textContent = t; };
const ayuda = (t) => { $("ayuda").textContent = t; };
const el = (tag, clase, html = "") => Object.assign(document.createElement(tag), { className: clase, innerHTML: html });
const azar = (lista) => { for (let i = lista.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [lista[i], lista[j]] = [lista[j], lista[i]]; } return lista; };
const svg = (d, fill, stroke) => `<svg viewBox="0 0 40 40" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const CORAZON = '<path d="M20 34C2 23 3 8 12 7c4 0 7 2 8 6 1-4 4-6 8-6 9 1 10 16-8 27z"/>';

function ganar() {
    enviar("juego-superado");
    setTimeout(() => {
        const capa = el("div", "win", `<div role="dialog" aria-modal="true"><h2>¡Lo lograste!</h2>
            <p>Superaste el juego. Tu regalo ya te espera en el calendario.</p>
            <button type="button" class="btn">Ir al calendario</button>
            <button type="button" class="btn alt">Volver a Juegos</button></div>`);
        const [ir, volver] = capa.querySelectorAll("button");
        ir.onclick = () => enviar("ir-calendario");
        volver.onclick = () => enviar("salir");
        document.body.append(capa);
    }, 700);
}

/* ---------- 1. Memoria ---------- */
function memoria() {
    const figuras = [
        svg(CORAZON, "#ffb6c3", "#e8879b"),
        svg('<path d="M20 4l5 10 11 2-8 8 2 12-10-6-10 6 2-12-8-8 11-2z"/>', "#ffd66b", "#e8a93a"),
        svg('<rect x="7" y="18" width="26" height="18" rx="3"/><rect x="5" y="12" width="30" height="7" rx="2"/><path d="M20 12v24M20 12C10 12 9 3 15 4s5 8 5 8 1-9 6-8 3 8-6 8"/>', "#ffc899", "#c9895a"),
        svg('<ellipse cx="14" cy="11" rx="4" ry="10"/><ellipse cx="26" cy="11" rx="4" ry="10"/><circle cx="20" cy="26" r="12"/><path d="M15 25h.1M25 25h.1M18 30q2 2 4 0"/>', "#fff", "#5a96b8"),
        svg('<path d="M29 6a16 16 0 1 0 6 25A13 13 0 0 1 29 6z"/>', "#a8d8ef", "#5a96b8"),
        svg('<circle cx="20" cy="8" r="6"/><circle cx="31" cy="16" r="6"/><circle cx="27" cy="29" r="6"/><circle cx="13" cy="29" r="6"/><circle cx="9" cy="16" r="6"/><circle cx="20" cy="20" r="6" fill="#ffd66b"/>', "#e3d6fa", "#9a85c9"),
        svg('<path d="M8 17h20v9a10 10 0 0 1-20 0zM28 19h3a4 4 0 0 1 0 9h-4M13 5q4 3 0 7M21 5q4 3 0 7"/>', "#cfe8c4", "#6f9a55"),
        svg('<path d="M10 29a8 8 0 0 1 1-16 11 11 0 0 1 20 2 7 7 0 0 1 0 14z"/>', "#cce9f7", "#5a96b8")
    ];
    ayuda("Encuentra las 8 parejas");
    const rejilla = el("div", "memoria");
    let abiertas = [], parejas = 0, turnos = 0;
    marcador("0 / 8");
    azar([...figuras.keys(), ...figuras.keys()]).forEach((f, i) => {
        const c = el("button", "carta", `<span class="dorso"></span><span class="cara">${figuras[f]}</span>`);
        c.type = "button";
        c.setAttribute("aria-label", "Carta " + (i + 1));
        c.onclick = () => {
            if (abiertas.length === 2 || c.classList.contains("vista")) return;
            c.classList.add("vista");
            abiertas.push({ c, f });
            if (abiertas.length < 2) return;
            turnos++;
            const [a, b] = abiertas;
            if (a.f === b.f) {
                a.c.classList.add("lista"); b.c.classList.add("lista");
                abiertas = [];
                marcador(++parejas + " / 8");
                if (parejas === 8) { ayuda(`¡Completo en ${turnos} turnos!`); ganar(); }
            } else {
                setTimeout(() => { a.c.classList.remove("vista"); b.c.classList.remove("vista"); abiertas = []; }, 800);
            }
        };
        rejilla.append(c);
    });
    tablero.append(rejilla);
}

/* ---------- 3. Lluvia de corazones ---------- */
function corazones() {
    const META = 25, cosas = new Set();
    let puntos = 0, antes = performance.now(), proxima = 0, fin = false;
    tablero.classList.add("cielo");
    ayuda("Toca los corazones. Las nubes grises quitan 3");
    marcador("0 / " + META);
    function crear() {
        const nube = Math.random() < 0.2;
        const b = el("button", "cae", nube
            ? svg('<path d="M10 29a8 8 0 0 1 1-16 11 11 0 0 1 20 2 7 7 0 0 1 0 14z"/>', "#9fb2bf", "#6d8494")
            : svg(CORAZON, "#ffb6c3", "#e8879b"));
        b.type = "button";
        b.setAttribute("aria-label", nube ? "Nube" : "Corazón");
        const cosa = { b, x: Math.random() * (tablero.clientWidth - 62), y: -62, v: 100 + Math.random() * 70 + puntos * 3 };
        b.style.transform = `translate(${cosa.x}px,-62px)`;
        b.onpointerdown = b.onclick = () => {
            if (fin || !cosas.delete(cosa)) return;
            b.remove();
            puntos = Math.max(0, puntos + (nube ? -3 : 1));
            marcador(puntos + " / " + META);
            if (puntos >= META) { fin = true; cosas.forEach((o) => o.b.remove()); ayuda("¡Los atrapaste!"); ganar(); }
        };
        cosas.add(cosa);
        tablero.append(b);
    }
    (function paso(t) {
        if (fin) return;
        const dt = Math.min(0.05, (t - antes) / 1000);
        antes = t;
        if (t > proxima) { crear(); proxima = t + 520; }
        for (const c of cosas) {
            c.y += c.v * dt;
            if (c.y > tablero.clientHeight) { c.b.remove(); cosas.delete(c); }
            else c.b.style.transform = `translate(${c.x}px,${c.y}px)`;
        }
        requestAnimationFrame(paso);
    })(antes);
}

/* ---------- 4. Secuencia ---------- */
function secuencia() {
    const RONDAS = 6, serie = [];
    const colores = [["#ffb6c3", 392], ["#7cbfde", 494], ["#ffc899", 587], ["#a9cf95", 784]];
    const rejilla = el("div", "luces");
    const empezar = el("button", "btn", "Empezar");
    empezar.type = "button";
    empezar.style.maxWidth = "220px";
    let paso = 0, turno = false, audio;
    marcador("0 / " + RONDAS);
    ayuda("Mira el orden de las luces y repítelo");
    function sonar(f) {
        try {
            audio = audio || new (window.AudioContext || window.webkitAudioContext)();
            const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
            o.frequency.value = f; g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
            o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.3);
        } catch (e) {}
    }
    function encender(i) {
        sonar(colores[i][1]);
        botones[i].classList.add("on");
        setTimeout(() => botones[i].classList.remove("on"), 320);
    }
    function mostrar() {
        turno = false; paso = 0; ayuda("Mira…");
        serie.forEach((i, n) => setTimeout(() => encender(i), 500 + n * 560));
        setTimeout(() => { turno = true; ayuda("¡Tu turno!"); }, 500 + serie.length * 560);
    }
    const botones = colores.map(([color], i) => {
        const b = el("button", "luz");
        b.type = "button";
        b.style.background = color;
        b.setAttribute("aria-label", "Luz " + (i + 1));
        b.onclick = () => {
            if (!turno) return;
            encender(i);
            if (serie[paso] !== i) { turno = false; ayuda("Casi… mira otra vez"); setTimeout(mostrar, 900); return; }
            if (++paso < serie.length) return;
            turno = false;
            marcador(serie.length + " / " + RONDAS);
            if (serie.length === RONDAS) { ayuda("¡Memoria perfecta!"); ganar(); return; }
            serie.push(Math.floor(Math.random() * 4));
            setTimeout(mostrar, 700);
        };
        rejilla.append(b);
        return b;
    });
    empezar.onclick = () => {
        empezar.style.visibility = "hidden";
        serie.push(Math.floor(Math.random() * 4), Math.floor(Math.random() * 4));
        mostrar();
    };
    tablero.append(rejilla, empezar);
}

/* ---------- 1'. Caramelos (match-3) ---------- */
function caramelos() {
    const COLS = 6, ROWS = 6, META = 90;
    const FORMAS = [
        svg('<circle cx="20" cy="20" r="15"/>', "#ffb6c3", "#e8879b"),
        svg('<path d="M20 5l15 27H5z"/>', "#ffc899", "#c9895a"),
        svg('<path d="M20 3l17 17-17 17L3 20z"/>', "#a8d8ef", "#5a96b8"),
        svg('<rect x="6" y="6" width="28" height="28" rx="7"/>', "#cfe8c4", "#6f9a55"),
        svg('<circle cx="20" cy="8" r="6"/><circle cx="31" cy="16" r="6"/><circle cx="27" cy="29" r="6"/><circle cx="13" cy="29" r="6"/><circle cx="9" cy="16" r="6"/>', "#e3d6fa", "#9a85c9")
    ];
    const CORAZON_LLENO = svg(CORAZON, "#ffb6c3", "#e8879b");
    const CORAZON_VACIO = svg(CORAZON, "none", "#c3d2dc");
    const COMODINES = [
        { id: "bomba", texto: "Toca un caramelo: explota el área", icon: svg('<circle cx="19" cy="22" r="13"/><path d="M26 11l4-5M28 5l3 2M30 3l2 3"/>', "#2d5068", "#2d5068") },
        { id: "martillo", texto: "Toca un caramelo: lo elimina", icon: svg('<path d="M9 31l10-10M15 13l12 12-6 6-12-12zM26 8l6 6"/>', "#c9895a", "#2d5068") },
        { id: "estrella", texto: "¡Tablero revuelto!", icon: svg('<path d="M20 4l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/>', "#ffd66b", "#e8a93a") },
        { id: "calavera", texto: "Resuelve una combinación por ti", icon: svg('<circle cx="20" cy="18" r="13"/><circle cx="14" cy="17" r="3" fill="#2d5068"/><circle cx="26" cy="17" r="3" fill="#2d5068"/><path d="M15 28h10M17 24v6M23 24v6"/>', "#fff", "#5a96b8") }
    ];

    let grid = [], vidas = 3, score = 0, sel = -1, comodin = null, bloqueado = false;
    const usados = {};

    const panel = el("div", "candy-top");
    const vidasEl = el("div", "vidas");
    panel.append(vidasEl);
    const tableroInterno = el("div", "candy-board");
    tableroInterno.style.setProperty("--cols", COLS);
    const wild = el("div", "candy-wild");

    const azarTipo = () => Math.floor(Math.random() * FORMAS.length);
    function crear() {
        grid = [];
        for (let i = 0; i < ROWS * COLS; i++) {
            let t;
            do { t = azarTipo(); } while (
                (i % COLS >= 2 && grid[i - 1] === t && grid[i - 2] === t) ||
                (i >= COLS * 2 && grid[i - COLS] === t && grid[i - COLS * 2] === t)
            );
            grid.push(t);
        }
    }
    const vecino = (a, b) => {
        const ra = (a / COLS) | 0, ca = a % COLS, rb = (b / COLS) | 0, cb = b % COLS;
        return Math.abs(ra - rb) + Math.abs(ca - cb) === 1;
    };
    function lineasEn(g) {
        const marcadas = new Set();
        for (let r = 0; r < ROWS; r++) {
            let corrida = 1;
            for (let c = 1; c <= COLS; c++) {
                const actual = c < COLS ? g[r * COLS + c] : -1;
                const anterior = g[r * COLS + c - 1];
                if (actual === anterior && actual !== null) corrida++;
                else { if (corrida >= 3) for (let k = c - corrida; k < c; k++) marcadas.add(r * COLS + k); corrida = 1; }
            }
        }
        for (let c = 0; c < COLS; c++) {
            let corrida = 1;
            for (let r = 1; r <= ROWS; r++) {
                const actual = r < ROWS ? g[r * COLS + c] : -1;
                const anterior = g[(r - 1) * COLS + c];
                if (actual === anterior && actual !== null) corrida++;
                else { if (corrida >= 3) for (let k = r - corrida; k < r; k++) marcadas.add(k * COLS + c); corrida = 1; }
            }
        }
        return marcadas;
    }
    function colapsar() {
        for (let c = 0; c < COLS; c++) {
            let libres = [];
            for (let r = ROWS - 1; r >= 0; r--) {
                const i = r * COLS + c;
                if (grid[i] === null) libres.push(i);
                else if (libres.length) { const destino = libres.shift(); grid[destino] = grid[i]; grid[i] = null; libres.push(i); }
            }
            libres.forEach((i) => { grid[i] = azarTipo(); });
        }
    }
    function pintar() {
        tableroInterno.innerHTML = "";
        grid.forEach((t, i) => {
            const b = el("button", "dulce" + (i === sel ? " sel" : ""), FORMAS[t]);
            b.type = "button";
            b.dataset.i = i;
            b.setAttribute("aria-label", "Caramelo");
            tableroInterno.append(b);
        });
    }
    function refrescarVidas() {
        vidasEl.innerHTML = "";
        for (let i = 0; i < 3; i++) vidasEl.insertAdjacentHTML("beforeend", '<span class="vida">' + (i < vidas ? CORAZON_LLENO : CORAZON_VACIO) + "</span>");
    }
    const refrescarMarcador = () => marcador(score + " / " + META);

    function cascada() {
        const marcadas = lineasEn(grid);
        if (!marcadas.size) {
            bloqueado = false;
            if (score >= META) { ayuda("¡Dulce victoria!"); ganar(); }
            return;
        }
        score += marcadas.size * 10;
        refrescarMarcador();
        marcadas.forEach((i) => { grid[i] = null; });
        pintar();
        setTimeout(() => { colapsar(); pintar(); setTimeout(cascada, 260); }, 200);
    }
    function intentar(a, b) {
        [grid[a], grid[b]] = [grid[b], grid[a]];
        if (lineasEn(grid).size > 0) {
            bloqueado = true; sel = -1; pintar();
            ayuda("¡Buena combinación!");
            setTimeout(cascada, 180);
        } else {
            [grid[a], grid[b]] = [grid[b], grid[a]];
            sel = -1; pintar();
            vidas = Math.max(0, vidas - 1);
            refrescarVidas();
            if (vidas === 0) {
                ayuda("Sin intentos… ¡tablero nuevo!");
                setTimeout(() => { crear(); vidas = 3; refrescarVidas(); pintar(); }, 500);
            } else {
                ayuda("Sin combinación. Intenta otra vez");
            }
        }
    }
    function resolverDesde(i, j) {
        [grid[i], grid[j]] = [grid[j], grid[i]];
        bloqueado = true; sel = -1; pintar();
        ayuda("¡Buena combinación!");
        setTimeout(cascada, 180);
    }
    function usarComodin(id, i) {
        bloqueado = true;
        if (id === "bomba") {
            const r = (i / COLS) | 0, c = i % COLS;
            for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
                const rr = r + dr, cc = c + dc;
                if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) grid[rr * COLS + cc] = null;
            }
            score += 45;
        } else {
            grid[i] = null;
            score += 10;
        }
        refrescarMarcador();
        pintar();
        setTimeout(() => { colapsar(); pintar(); setTimeout(cascada, 260); }, 200);
    }

    COMODINES.forEach((cw) => {
        const b = el("button", "candy-com", cw.icon);
        b.type = "button";
        b.setAttribute("aria-label", cw.id);
        b.onclick = () => {
            if (usados[cw.id] || bloqueado) return;
            usados[cw.id] = true; b.classList.add("gastado");
            if (cw.id === "estrella") { crear(); sel = -1; pintar(); ayuda(cw.texto); return; }
            if (cw.id === "calavera") {
                for (let i = 0; i < grid.length; i++) {
                    const vecinos = [i + 1, i + COLS].filter((j) => j < grid.length && !(j === i + 1 && j % COLS === 0));
                    for (const j of vecinos) {
                        [grid[i], grid[j]] = [grid[j], grid[i]];
                        const ok = lineasEn(grid).size > 0;
                        [grid[i], grid[j]] = [grid[j], grid[i]];
                        if (ok) { resolverDesde(i, j); return; }
                    }
                }
                ayuda("No encontré ninguna combinación");
                return;
            }
            ayuda(cw.texto);
            comodin = cw.id;
        };
        wild.append(b);
    });

    ayuda("Combina 3 o más iguales. Si te atoras, usa un comodín");
    refrescarMarcador();
    crear();
    refrescarVidas();
    pintar();

    tableroInterno.addEventListener("click", (e) => {
        const btn = e.target.closest(".dulce");
        if (!btn || bloqueado) return;
        const i = +btn.dataset.i;
        if (comodin) { usarComodin(comodin, i); comodin = null; return; }
        if (sel === -1) { sel = i; pintar(); return; }
        if (sel === i) { sel = -1; pintar(); return; }
        if (vecino(sel, i)) intentar(sel, i);
        else { sel = i; pintar(); }
    });

    tablero.append(panel, tableroInterno, wild);
}

/* ---------- 3'. Historia (elige tu respuesta) ---------- */
function historia() {
    /* Pon aquí tus propias imágenes (ver carpeta assets/historia/).
       Si un archivo no existe todavía, se usa un dibujo de reemplazo. */
    const RUTAS = {
        fondo: "../assets/historia/fondo.webp",
        tu: "../assets/historia/tu.webp",
        pareja: "../assets/historia/pareja.webp"
    };
    const FIGURA_TU = svg('<circle cx="20" cy="12" r="8"/><path d="M4 38c0-12 7-18 16-18s16 6 16 18"/>', "#a8d8ef", "#5a96b8");
    const FIGURA_PAREJA = svg('<circle cx="20" cy="12" r="8"/><path d="M4 38c0-12 7-18 16-18s16 6 16 18"/><path d="M9 8q4-9 11-7M31 8q-4-9-11-7M7 14q-3 7 1 12M33 14q3 7-1 12"/>', "#ffc899", "#c9895a");
    const ICONOS = [
        svg('<path d="M20 4l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/>', "#ffd66b", "#e8a93a"),
        svg(CORAZON, "#ffb6c3", "#e8879b"),
        svg('<circle cx="20" cy="20" r="16"/><path d="M14 15a6 6 0 0 1 11-3c1 3 0 4-3 6s-2 4-2 6M20 29h.1"/>', "#a8d8ef", "#5a96b8")
    ];
    const NODOS = {
        inicio: {
            quien: "pareja", texto: "Hoy pasó algo… no llegaste a nuestra cita y no contestaste los mensajes.",
            opciones: [
                { texto: "Perdón, se me fue el tiempo. ¿Te invito algo ahora?", ir: "calma" },
                { texto: "Lo siento mucho, de verdad. ¿Puedo compensarlo?", ir: "calma" },
                { texto: "¿Y qué esperabas, que esté pegado al teléfono?", ir: "tension" }
            ]
        },
        tension: {
            quien: "pareja", texto: "¿\u201Cpegado al teléfono\u201D? Entonces olvídalo, no importa.",
            opciones: [
                { texto: "Espera, no quise decir eso. Hablemos con calma.", ir: "calma" },
                { texto: "Tienes razón, la regué. Perdóname de verdad.", ir: "calma" },
                { texto: "Bueno, si te vas a enojar por esto…", ir: "pelea" }
            ]
        },
        calma: {
            quien: "pareja", texto: "Está bien… pero la próxima avísame, ¿sí?",
            opciones: [
                { texto: "Prometido. Eres lo más importante para mí.", ir: "beso" },
                { texto: "Sí, perdón. Te quiero muchísimo.", ir: "beso" },
                { texto: "Ok, ok, tampoco es para tanto.", ir: "tension" }
            ]
        }
    };
    let actual = "inicio";

    document.body.classList.add("modo-historia");
    document.getElementById("ayuda").hidden = true;

    const fondo = el("div", "historia-fondo");
    fondo.style.backgroundImage = 'url("' + RUTAS.fondo + '")';
    const cargaFondo = new Image();
    cargaFondo.onerror = () => { fondo.style.backgroundImage = "none"; fondo.classList.add("sin-imagen"); };
    cargaFondo.src = RUTAS.fondo;

    function figura(clase, respaldo, src) {
        const div = el("div", "historia-fig " + clase, respaldo);
        const prueba = new Image();
        prueba.onload = () => { div.innerHTML = ""; const img = document.createElement("img"); img.alt = ""; img.src = src; div.append(img); };
        prueba.onerror = () => { /* se queda el dibujo de respaldo */ };
        prueba.src = src;
        return div;
    }
    const figTu = figura("historia-fig-tu", FIGURA_TU, RUTAS.tu);
    const figPareja = figura("historia-fig-pareja", FIGURA_PAREJA, RUTAS.pareja);

    const bocadillo = el("div", "historia-bocadillo");
    const opcionesEl = el("div", "historia-opciones");

    const info = document.getElementById("marcador");
    info.textContent = "!";
    info.classList.add("pill-info");
    info.onclick = () => { $("ayuda").hidden = false; ayuda("Elige con cuidado: busca terminar con un beso, no con una pelea."); setTimeout(() => { $("ayuda").hidden = true; }, 3200); };

    function pintar() {
        const n = NODOS[actual];
        var quien = n.quien === "tu" ? "X" : "Y";
        bocadillo.innerHTML = "<strong>" + quien + ":</strong> " + n.texto;
        bocadillo.classList.toggle("bocadillo-tu", n.quien === "tu");
        bocadillo.classList.toggle("bocadillo-pareja", n.quien !== "tu");
        figTu.classList.toggle("habla", n.quien === "tu");
        figPareja.classList.toggle("habla", n.quien !== "tu");
        opcionesEl.innerHTML = "";
        n.opciones.forEach((op, i) => {
            const fila = el("div", "historia-op-row");
            const etiqueta = el("span", "op-label", "Opc " + (i + 1));
            const b = el("button", "historia-op", "<span>" + op.texto + "</span>" + ICONOS[i % ICONOS.length]);
            b.type = "button";
            b.onclick = () => elegir(op.ir);
            fila.append(etiqueta, b);
            opcionesEl.append(fila);
        });
    }
    function elegir(ir) {
        if (ir === "beso" || ir === "pelea") { final(ir === "beso"); return; }
        actual = ir;
        pintar();
    }
    function final(bien) {
        opcionesEl.innerHTML = "";
        if (bien) {
            bocadillo.innerHTML = "Terminaron haciendo las paces… con un beso 💗";
            ganar();
        } else {
            bocadillo.innerHTML = "Esta vez terminaron discutiendo. A veces solo hace falta más calma.";
            const reintentar = el("button", "btn", "Reintentar");
            reintentar.type = "button";
            reintentar.onclick = () => { actual = "inicio"; pintar(); };
            opcionesEl.append(reintentar);
        }
    }
    pintar();
    tablero.append(fondo, figTu, figPareja, bocadillo, opcionesEl);
}

/* ---------- 5. Rompecabezas ---------- */
function puzzle() {
    const dibujo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
<defs><linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a8d8ef"/><stop offset="1" stop-color="#ffe3ea"/></linearGradient></defs>
<rect width="300" height="300" fill="url(#c)"/>
<circle cx="245" cy="52" r="30" fill="#ffd66b"/>
<path d="M30 58a18 18 0 0 1 3-34 25 25 0 0 1 46 5 15 15 0 0 1 0 29z" fill="#fff"/>
<path d="M0 232q80-46 160-8t140-18v94H0z" fill="#cfe8c4"/>
<g stroke="#5a96b8" stroke-width="4" fill="#fff"><ellipse cx="118" cy="90" rx="17" ry="48" transform="rotate(-10 118 90)"/><ellipse cx="174" cy="90" rx="17" ry="48" transform="rotate(10 174 90)"/><circle cx="146" cy="170" r="62"/></g>
<ellipse cx="117" cy="92" rx="7" ry="30" fill="#ffb6c3" transform="rotate(-10 117 92)"/><ellipse cx="175" cy="92" rx="7" ry="30" fill="#ffb6c3" transform="rotate(10 175 92)"/>
<circle cx="124" cy="160" r="6" fill="#2d5068"/><circle cx="168" cy="160" r="6" fill="#2d5068"/><path d="M136 178q10 10 20 0" fill="none" stroke="#2d5068" stroke-width="4"/>
<circle cx="107" cy="183" r="10" fill="#ffb6c3"/><circle cx="185" cy="183" r="10" fill="#ffb6c3"/>
<g stroke="#c9895a" stroke-width="3"><rect x="212" y="214" width="66" height="58" rx="6" fill="#ffc899"/><path d="M245 214v58M245 214c-26-4-24-30-8-22s8 22 8 22 0-14 14-22 16 18-14 22" fill="none"/></g>
<path d="M46 282C10 258 22 232 40 240q5 2 6 10 1-8 8-10c18-6 28 20-8 42z" fill="#ff8da9"/>
</svg>`;
    const url = `url("data:image/svg+xml,${encodeURIComponent(dibujo)}")`;
    const pos = (n) => `${(n % 3) * 50}% ${Math.floor(n / 3) * 50}%`;
    let orden, elegida = -1, cambios = 0, fin = false;
    do { orden = azar([0, 1, 2, 3, 4, 5, 6, 7, 8]); } while (orden.filter((v, i) => v === i).length > 2);
    const marco = el("div", "puzzle");
    const ver = el("button", "pill", "Ver dibujo");
    ver.type = "button";
    ver.onclick = () => { marco.classList.add("ver"); setTimeout(() => marco.classList.remove("ver"), 1500); };
    ayuda("Toca dos piezas para cambiarlas de lugar");
    marcador("0 cambios");
    const piezas = orden.map((_, i) => {
        const p = el("button", "pieza");
        p.type = "button";
        p.style.backgroundImage = url;
        p.style.setProperty("--meta", pos(i));
        p.setAttribute("aria-label", "Pieza " + (i + 1));
        p.onclick = () => {
            if (fin) return;
            if (elegida === -1) { elegida = i; p.classList.add("sel"); return; }
            piezas[elegida].classList.remove("sel");
            if (elegida !== i) {
                [orden[i], orden[elegida]] = [orden[elegida], orden[i]];
                marcador(++cambios + " cambios");
                pintar();
            }
            elegida = -1;
            if (orden.every((v, n) => v === n)) { fin = true; ayuda("¡Armado!"); ganar(); }
        };
        marco.append(p);
        return p;
    });
    const pintar = () => piezas.forEach((p, i) => { p.style.backgroundPosition = pos(orden[i]); });
    pintar();
    tablero.append(marco, ver);
}

const JUEGOS = { memoria: ["Memoria", memoria], caramelos: ["Caramelos", caramelos], corazones: ["Corazones", corazones], historia: ["Historia", historia], secuencia: ["Secuencia", secuencia], puzzle: ["Puzzle", puzzle] };
const [titulo, iniciar] = JUEGOS[new URLSearchParams(location.search).get("juego")] || JUEGOS.memoria;
$("titulo").textContent = titulo;
$("salir").onclick = () => enviar("salir");
iniciar();
})();
