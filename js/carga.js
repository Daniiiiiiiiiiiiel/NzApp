/* ==========================================================
   Pantalla de carga: precarga sonidos, imágenes, letra y juegos.
   Si añades archivos nuevos, agrégalos a las listas de abajo.
   ========================================================== */
(() => {
"use strict";
const pantalla = document.getElementById("carga");
if (!pantalla) return;

const n = (lista, carpeta, ext = "") => lista.map((x) => carpeta + x + ext);
const IMAGENES = [
    ...n(["carta_juego1", "carta_juego2_optimizado", "carta_juego3_optimizado", "carta_mono", "fondo_juegos",
        "fondo_sanrio_optimizado", "icono-nav", "logo_juego1", "logo_juego2_optimizado", "logo_juego3_optimizado",
        "sobre_abierto", "sobre_cerrado"], "assets/images/", ".webp"),
    ...n([1, 2, 3, 4, 5], "assets/images/regalo", ".webp"),
    ...n([1, 2, 3, 4, 5], "assets/images/regalo", "-open.webp"),
    ...n(["bombon-redondo", "chocolate-cuadrado", "chocolate-triangular", "corazon-rosa", "estrella-blanca",
        "huevo-dorado", "patron_candy_rosa_optimizado"], "minijuegos/candy/", ".webp"),
    ...n(["fondo", "pareja", "tu"], "minijuegos/historia/", ".webp"),
    "game2/cielo_nubes_optimizado.webp"
];
const ARCHIVOS = [
    ...n(["index.html", "historia.html", "base.css", "mini.css", "historia.css", "mini.js", "caramelos.js",
        "historia.js", "historia-guion.js", "musica-candy.js"], "minijuegos/"),
    ...n(["index.html", "style.css", "config.js", "game.js"], "game2/")
];

const barra = pantalla.querySelector(".carga-barra i"), boton = pantalla.querySelector("button");
const guardadas = []; // mantiene las imágenes en memoria
const tareas = [
    window.Sonido.precargar(),
    document.fonts ? document.fonts.load("20px 'Baby Cute'") : null,
    ...IMAGENES.map((src) => new Promise((fin) => {
        const img = new Image();
        img.onload = img.onerror = fin;
        img.src = src;
        guardadas.push(img);
    })),
    ...ARCHIVOS.map((url) => fetch(url).then((r) => r.text()))
];

let hechas = 0;
const todo = Promise.all(tareas.map((t) => Promise.resolve(t).catch(() => {}).then(() => {
    barra.style.transform = `scaleX(${++hechas / tareas.length})`;
})));
/* si algo tarda demasiado, se entra igual */
const limite = new Promise((ok) => setTimeout(ok, 8000));

function cerrar() {
    pantalla.classList.add("fuera");
    setTimeout(() => pantalla.remove(), 450);
}
function entrar() {
    window.Sonido.tocar("inicio");
    cerrar();
}

Promise.race([todo, limite]).then(async () => {
    barra.style.transform = "scaleX(1)";
    let ctx = null;
    try {
        ctx = window.audioListo();
        await Promise.race([ctx.resume(), new Promise((ok) => setTimeout(ok, 250))]);
    } catch (e) {}
    /* el navegador solo deja sonar después de un toque */
    if (ctx && ctx.state === "running") return setTimeout(entrar, 300);
    pantalla.classList.add("lista");
    boton.hidden = false;
    pantalla.onclick = () => {
        pantalla.onclick = null;
        const sonar = () => window.Sonido.tocar("inicio");
        try { window.audioListo().resume().then(sonar, sonar); } catch (e) { sonar(); }
        cerrar();
    };
});
})();
