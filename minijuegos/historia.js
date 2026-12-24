/* ==========================================================
   Historia: motor del juego. Los diálogos están en historia-guion.js
   ("y" es Nick, "x" es Charlie)
   ========================================================== */
(() => {
"use strict";

const INICIO = 3, MAXIMO = 12, GUARDADO = "love_app.historia.v2";
const $ = (id) => document.getElementById(id);
const enviar = (tipo) => parent.postMessage({ tipo }, "*");
const crear = (tag, clase, html = "") => Object.assign(document.createElement(tag), { className: clase, innerHTML: html });
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

const ICONOS = [
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C-4 11 4-1 12 6c8-7 16 5 0 15z"/></svg>',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8c0-7 11-7 11 0 0 4-4 4-4.500 8h-3c0-5 4-5 4-8 0-3-4-3-4 0zM12 18a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 1 1 0-4.400z"/></svg>'
];

/* ---------- Sonido: voces "blabla" sintetizadas ---------- */
let audio = null, mudo = leer("love_app.historia.mudo", false);
function activarAudio() {
    try {
        audio = audio || new (window.AudioContext || window.webkitAudioContext)();
        if (audio.state === "suspended") audio.resume();
    } catch (e) {}
}
function tono(freq, dura, { tipo = "square", vol = 0.05, fin = freq, cuando = 0, filtro = 0 } = {}) {
    if (mudo || !audio) return;
    const t = audio.currentTime + cuando, o = audio.createOscillator(), g = audio.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(fin, t + dura);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.min(0.45, vol * 3.2), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    let salida = o;
    if (filtro) {
        const f = audio.createBiquadFilter();
        f.type = "bandpass"; f.frequency.value = filtro; f.Q.value = 2.5;
        o.connect(f); salida = f;
    }
    salida.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + dura + 0.02);
}
const VOCALES = { a: 900, e: 1500, i: 2100, o: 650, u: 450 };
function silaba(letra, quien) {
    const base = quien === "y" ? 225 : 310;
    const freq = base * (0.88 + Math.random() * 0.3);
    const vocal = VOCALES[letra.toLowerCase().normalize("NFD")[0]] || 1100;
    tono(freq, 0.075, { tipo: "sawtooth", vol: 0.16, fin: freq * (Math.random() < 0.5 ? 0.86 : 1.14), filtro: vocal });
}
const jingle = (notas, tipo = "triangle") => notas.forEach((n, i) => tono(n, 0.16, { tipo, vol: 0.09, cuando: i * 0.11 }));

/* ---------- Texto letra por letra ---------- */
let escribiendo = null;
function decir(quien, texto, alTerminar, pensando = false) {
    terminarTexto(false);
    const globo = $("globo-" + quien), p = globo.querySelector("p");
    const actor = $("actor-" + quien), otro = $("actor-" + (quien === "x" ? "y" : "x"));
    globo.hidden = false;
    globo.classList.remove("listo");
    globo.classList.toggle("pensando", pensando);
    if (!pensando) { actor.classList.add("habla"); actor.classList.remove("callado"); otro.classList.add("callado"); }
    const pintar = (n) => {
        p.textContent = texto.slice(0, n);
        p.append(crear("span", "resto"));
        p.lastChild.textContent = texto.slice(n);
    };
    let n = 0;
    pintar(0);
    const fin = () => {
        clearInterval(reloj);
        escribiendo = null;
        pintar(texto.length);
        actor.classList.remove("habla");
    };
    const reloj = setInterval(() => {
        const letra = texto[n++];
        pintar(n);
        if (!pensando && n % 2 === 0 && /\p{L}/u.test(letra)) silaba(letra, quien);
        if (n >= texto.length) { fin(); alTerminar && alTerminar(); }
    }, 34);
    escribiendo = { fin, alTerminar };
}
function terminarTexto(avisar = true) {
    if (!escribiendo) return;
    const { fin, alTerminar } = escribiendo;
    fin();
    if (avisar && alTerminar) alTerminar();
}

/* ---------- Efectos ---------- */
let estado, cola = [], siguiente = null, reloj = null;

function medidor(dh = 0, df = 0) {
    const fila = (icono, v, d, nombre) => `<div class="barra ${d > 0 ? "sube" : d < 0 ? "baja" : ""}" title="${nombre}">
        <span>${icono}</span><i><b style="width:${v / MAXIMO * 100}%"></b></i></div>`;
    $("medidor").innerHTML = fila("♥", estado.h, dh, "Cariño") + fila("🤝", estado.f, df, "Confianza");
    $("medidor").setAttribute("aria-label", `Cariño ${estado.h} y confianza ${estado.f}, de ${MAXIMO}`);
}
function emocion(quien, simbolo) {
    const e = crear("span", "emocion", simbolo);
    Object.assign(e.style, quien === "y" ? { right: "4%", top: "24%" } : { left: "36%", top: "36%" });
    $("actores").append(e);
    setTimeout(() => e.remove(), 1300);
}
function animar(quien, clase) {
    const a = $("actor-" + quien);
    a.classList.remove("feliz", "enojo");
    void a.offsetWidth;
    a.classList.add(clase);
    setTimeout(() => a.classList.remove(clase), 600);
}
function corazones(n) {
    for (let i = 0; i < n; i++) {
        const c = crear("span", "corazon", "♥");
        Object.assign(c.style, { left: 10 + Math.random() * 80 + "%", top: 45 + Math.random() * 35 + "%", fontSize: 16 + Math.random() * 26 + "px", animationDelay: Math.random() * 0.9 + "s", opacity: 0 });
        $("escena").append(c);
        setTimeout(() => c.remove(), 3300);
    }
}

/* ---------- Motor de la historia ---------- */
const opciones = $("opciones");
function boton(texto, accion) {
    const b = crear("button", "seguir", texto);
    b.type = "button";
    b.onclick = accion;
    opciones.append(b);
}
function ocultar(quien) {
    const g = $("globo-" + quien);
    g.hidden = false;
    g.style.visibility = "hidden";
}
function esperar(accion) {
    opciones.innerHTML = "";
    siguiente = () => { siguiente = null; opciones.innerHTML = ""; accion(); };
    boton("Continuar ▸", () => siguiente && siguiente());
}
const cumple = (flag) => !!estado.flags[flag];

function avanzar() {
    $("narrador")?.remove();
    opciones.innerHTML = "";
    if (!cola.length) return finDeCapitulo();
    const paso = cola.shift();

    if (paso.efecto) { paso.efecto(); return avanzar(); }
    if (paso.final) return terminar(paso.final);
    if (paso.hacer) return paso.hacer();

    if (paso.si) { if (cumple(paso.si)) cola.unshift(...paso.entonces); return avanzar(); }
    if (paso.op) return decidir(paso);

    const [tipo, texto, gesto] = paso;
    if (tipo === "t" || tipo === "chat") {
        ocultar("x"); ocultar("y");
        const n = crear("div", tipo === "t" ? "narra" : "narra chat");
        n.id = "narrador";
        if (tipo === "t") n.textContent = texto;
        else texto.forEach(([quien, hora, msg]) => n.append(crear("p", "", `<small>${quien} · ${hora} p. m.</small>${msg}`)));
        $("actores").append(n);
        tono(tipo === "t" ? 520 : 880, 0.12, { tipo: "triangle", vol: 0.07 });
        return esperar(avanzar);
    }

    const quien = tipo === "n" ? "y" : "x";
    if (quien === "y") ocultar("x");
    $("globo-" + quien).style.visibility = "";
    if (gesto) emocion(quien, gesto);
    const luego = () => {
        if (cola[0] && cola[0].op) return avanzar(); // la decisión aparece sola
        $("globo-" + quien).classList.add("listo");
        esperar(avanzar);
    };
    decir(quien, texto, luego, tipo === "p");
}

function decidir(paso) {
    const lista = [...paso.op].sort(() => Math.random() - 0.5);
    lista.forEach((op, i) => {
        const fila = crear("div", "fila", `<span class="num">Opc ${i + 1}</span>`);
        const b = crear("button", "opcion", `<span></span>${ICONOS[i]}`);
        b.type = "button";
        b.firstChild.textContent = op.t;
        b.onclick = () => elegir(op);
        fila.append(b);
        opciones.append(fila);
    });
    if (!paso.tiempo) return;
    const barra = crear("div", "tiempo", "<b></b>");
    barra.firstChild.style.animationDuration = paso.tiempo + "s";
    opciones.prepend(barra);
    let queda = paso.tiempo;
    reloj = setInterval(() => {
        if (document.hidden || $("ayuda")) return; // en pausa
        queda -= 0.25;
        if (queda <= 3 && queda % 1 === 0) tono(990, 0.08, { vol: 0.04 });
        if (queda <= 0) elegir(paso.sinRespuesta);
    }, 250);
}

function elegir(op) {
    clearInterval(reloj);
    activarAudio();
    opciones.innerHTML = "";
    const antes = { h: estado.h, f: estado.f };
    estado.h = Math.max(0, Math.min(MAXIMO, estado.h + op.h));
    estado.f = Math.max(0, Math.min(MAXIMO, estado.f + op.f));
    if (op.pon) estado.flags[op.pon] = true;
    if (op.quita) delete estado.flags[op.quita];

    const efecto = () => {
        medidor(estado.h - antes.h, estado.f - antes.f);
        const total = op.h + op.f;
        if (total > 0) { jingle([523, 659, 784]); animar("y", "feliz"); corazones(total * 2); }
        else if (total < 0) { jingle([220, 165], "sawtooth"); animar("y", "enojo"); }
    };
    cola.unshift([op.t.startsWith("(") ? "p" : "c", op.t], { efecto }, ...op.r);
    if (estado.h === 0) cola = [...cola.slice(0, 2 + op.r.length), { final: "pelea" }];
    avanzar();
}

function jugarCapitulo() {
    const cap = window.CAPITULOS[estado.cap];
    guardar(GUARDADO, estado); // punto de guardado al inicio del capítulo
    cola = [...cap.pasos];
    medidor();
    ocultar("x"); ocultar("y");
    const capa = crear("div", "velo capitulo", `<div><small>Capítulo ${estado.cap + 1} de ${window.CAPITULOS.length}</small><h2>${cap.titulo}</h2></div>`);
    $("escena").append(capa);
    jingle([392, 523, 659]);
    let abierto = true;
    const cerrarTarjeta = () => { if (!abierto) return; abierto = false; capa.remove(); avanzar(); };
    capa.onclick = cerrarTarjeta;
    opciones.innerHTML = "";
    setTimeout(cerrarTarjeta, 1700);
}

function decidirFinal() {
    const { h, f, flags } = estado;
    if (flags.quedate) return "quedate";
    if (flags.mintio || f < 7) return "secretos";
    if (h >= 11 && f >= 11) return "cartas";
    if (h >= 8 && f >= 9) return "beso";
    return "casi";
}
function finDeCapitulo() {
    if (estado.cap < window.CAPITULOS.length - 1) { estado.cap++; return jugarCapitulo(); }
    terminar(decidirFinal());
}

function terminar(clave) {
    const fin = window.FINALES[clave];
    const vistos = new Set(leer("love_app.historia.finales", []).filter((k) => window.FINALES[k]));
    vistos.add(clave);
    guardar("love_app.historia.finales", [...vistos]);
    ocultar("x"); ocultar("y");
    if (fin.gana) { enviar("juego-superado"); guardar(GUARDADO, null); }
    const ultimo = () => {
        if (fin.gana) {
            $("escena").classList.add("beso");
            corazones(34);
            jingle([523, 659, 784, 1047, 988, 1047]);
        }
        setTimeout(() => cerrar(fin, vistos.size), fin.gana ? 2400 : 300);
    };
    cola = [...fin.lineas, { hacer: ultimo }];
    avanzar();
}

function cerrar(fin, vistos) {
    const capa = crear("div", "velo", `<div class="tarjeta" role="dialog" aria-modal="true">
        <h2>${fin.gana ? "¡Lo lograste! 💋" : "Sin beso… todavía"}</h2>
        <p>Final: <b>${fin.nombre}</b></p>
        <p class="pista">Finales descubiertos: ${vistos} de ${Object.keys(window.FINALES).length}</p>
        ${fin.gana ? '<button type="button" class="btn" data-a="cal">Ir al calendario</button>'
            : '<button type="button" class="btn" data-a="cap">Repetir este capítulo</button>'}
        <button type="button" class="btn alt" data-a="inicio">${fin.gana ? "Buscar otros finales" : "Empezar de nuevo"}</button>
        <button type="button" class="btn alt" data-a="salir">Volver a Juegos</button></div>`);
    capa.onclick = (ev) => {
        const a = ev.target.dataset.a;
        if (a === "cal") enviar("ir-calendario");
        else if (a === "salir") enviar("salir");
        else if (a === "inicio" || a === "cap") {
            capa.remove();
            $("escena").classList.remove("beso");
            const g = a === "cap" && leer(GUARDADO, null);
            if (g) { estado = g; jugarCapitulo(); } else nuevaPartida();
        }
    };
    $("escena").append(capa);
}

function nuevaPartida() {
    estado = { cap: 0, h: INICIO, f: INICIO, flags: {} };
    jugarCapitulo();
}

/* ---------- Controles ---------- */
const icono = () => { $("sonido").textContent = mudo ? "🔇" : "🔊"; $("sonido").setAttribute("aria-pressed", String(!mudo)); };
$("sonido").onclick = () => { mudo = !mudo; guardar("love_app.historia.mudo", mudo); activarAudio(); icono(); };
$("salir").onclick = () => enviar("salir");
$("info").onclick = () => {
    if ($("ayuda")) return;
    const capa = crear("div", "velo", `<div class="tarjeta" role="dialog" aria-modal="true"><h2>Cómo jugar</h2>
        <p>Cuidas dos cosas: <b>♥ cariño</b> y <b>🤝 confianza</b>.</p>
        <p>Lo más tierno no siempre es lo mejor. Sé sincero, recuerda los detalles y responde como lo haría Charlie.</p>
        <p class="pista">Toca para avanzar. El progreso se guarda por capítulo.</p>
        <button type="button" class="btn">Entendido</button></div>`);
    capa.id = "ayuda";
    capa.querySelector("button").onclick = () => capa.remove();
    $("escena").append(capa);
};
$("escena").addEventListener("click", (ev) => {
    if (ev.target.closest("button, .velo, header")) return;
    if (escribiendo) terminarTexto();
    else if (siguiente) siguiente();
});

const previo = leer(GUARDADO, null);
const hayPartida = previo && previo.cap > 0 && window.CAPITULOS[previo.cap];
if (hayPartida) {
    $("empezar").textContent = `Continuar (capítulo ${previo.cap + 1})`;
    const otra = crear("button", "btn alt", "Empezar de nuevo");
    otra.type = "button";
    otra.onclick = () => { activarAudio(); $("portada").remove(); nuevaPartida(); };
    $("empezar").after(otra);
}
$("empezar").onclick = () => {
    activarAudio();
    $("portada").remove();
    if (hayPartida) { estado = previo; jugarCapitulo(); } else nuevaPartida();
};
estado = hayPartida ? { ...previo } : { cap: 0, h: INICIO, f: INICIO, flags: {} };
icono();
medidor();
})();
