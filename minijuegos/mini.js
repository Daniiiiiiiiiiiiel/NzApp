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
    Sonido.tocar("victoria");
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
        if (Sonido.mudo()) return;
        try {
            audio = audioListo();
            const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
            o.frequency.value = f; g.gain.setValueAtTime(0.24, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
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
            if (serie[paso] !== i) { turno = false; Sonido.tocar("derrota"); ayuda("Casi… mira otra vez"); setTimeout(mostrar, 900); return; }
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

const JUEGOS = { memoria: ["Memoria", memoria], caramelos: ["Caramelos", () => juegoCaramelos({ tablero, el, svg, CORAZON, marcador, ayuda, ganar })], corazones: ["Corazones", corazones], secuencia: ["Secuencia", secuencia], puzzle: ["Puzzle", puzzle] };
const [titulo, iniciar] = JUEGOS[new URLSearchParams(location.search).get("juego")] || JUEGOS.memoria;
$("titulo").textContent = titulo;
if (iniciar === JUEGOS.caramelos[1]) document.body.classList.add("caramelos");
$("salir").onclick = () => enviar("salir");
Sonido.boton($("sonido"));
iniciar();
})();
