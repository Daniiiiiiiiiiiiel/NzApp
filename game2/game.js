(() => {
const $ = (id) => document.getElementById(id);
const CLAVE = "love_app.clicker.v2";
const avisarApp = (datos) => { if (parent !== window) parent.postMessage(datos, "*"); };

/* ---------- Estado y guardado ---------- */
const nuevo = () => ({
  monedas: 0, total: 0, vida: CFG.vidaBase, niv: {}, abierto: false,
  toques: 0, criticos: 0, compras: 0, dorados: 0, mejorCombo: 1,
  misiones: {}, sonido: true, visto: Date.now()
});
let E = nuevo();
const caliente = window.claude?.hot?.data;
try { Object.assign(E, JSON.parse(localStorage.getItem(CLAVE)) || {}); } catch (e) {}
if (caliente && caliente.total >= E.total) Object.assign(E, caliente);
function guardar() {
  E.visto = Date.now();
  try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch (e) {}
}
window.claude?.hot?.snapshot?.(() => E);

let S = calcular(E.niv);
const recalcular = () => { S = calcular(E.niv); };

/* ---------- Formatos ---------- */
const miles = (n) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
function corto(n) {
  if (n < 10000) return miles(n);
  const u = ["K", "M", "B", "T", "Qa", "Qi"];
  let i = -1;
  do { n /= 1000; i++; } while (n >= 1000 && i < u.length - 1);
  return (n < 100 ? Math.floor(n * 10) / 10 : Math.floor(n)).toString().replace(".", ",") + " " + u[i];
}
const largo = (n) => (n < 1e10 ? miles(n) : corto(n));
const dec = (n) => n.toFixed(1).replace(".", ",");

/* ---------- Sonido (sintetizado) ---------- */
let audio;
function tono(f, dur = .08, tipo = "triangle", vol = .22, cuando = 0) {
  if (Sonido.mudo()) return;
  try {
    audio = audioListo();
    if (audio.state === "suspended") audio.resume();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + cuando;
    o.type = tipo; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(Math.min(0.45, vol * 3), t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
  } catch (e) {}
}
const melodia = (notas) => notas.forEach((f, i) => tono(f, .18, "triangle", .08, i * .09));

/* ---------- Efectos ---------- */
const fx = $("efectos");
function poner(el, ms) {
  if (fx.childElementCount > 60) fx.firstChild.remove();
  fx.append(el); setTimeout(() => el.remove(), ms);
}
function numero(texto, x, y, clase = "") {
  const d = document.createElement("span");
  d.className = "num " + clase; d.textContent = texto;
  d.style.left = x + "px"; d.style.top = y + "px";
  poner(d, 800);
}
function chispas(x, y, n) {
  for (let i = 0; i < n; i++) {
    const c = document.createElement("i"), a = Math.random() * 6.28, r = 40 + Math.random() * 90;
    c.className = "chispa";
    c.style.cssText = `left:${x}px;top:${y}px;background:${["#ffc899", "#7cc0e0", "#ffb6c3", "#a9cf95", "#ffd66b"][i % 5]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px`;
    poner(c, 700);
  }
}
function aviso(t) {
  fx.querySelector(".aviso")?.remove();
  const d = document.createElement("div");
  d.className = "aviso"; d.textContent = t; poner(d, 2600);
}

/* ---------- Daño y golpes ---------- */
let combo = 1, ultimoToque = 0, frenesi = 0;
const multFrenesi = () => (Date.now() < frenesi ? 3 : 1);

function danar(cantidad) {
  E.monedas += cantidad; E.total += cantidad;
  if (E.abierto) return;
  E.vida = Math.max(0, E.vida - cantidad);
  if (E.vida <= 0) abrir();
}

function golpear(x, y) {
  if (!$("capa").hidden || E.abierto) return;
  const ahora = Date.now();
  combo = ahora - ultimoToque < 600 ? Math.min(S.comboMax, combo + .05) : 1;
  ultimoToque = ahora;
  E.mejorCombo = Math.max(E.mejorCombo, combo);
  const critico = Math.random() < S.crit;
  const d = S.tap * combo * (critico ? S.critX : 1) * multFrenesi();
  E.toques++; if (critico) E.criticos++;
  const r = $("app").getBoundingClientRect();
  numero((critico ? "¡CRÍTICO! " : "+") + corto(d), x - r.left + (Math.random() * 40 - 20), y - r.top - 20, critico ? "critico" : "");
  chispas(x - r.left, y - r.top, critico ? 14 : 4);
  const g = $("regalo");
  g.style.setProperty("--giro", (Math.random() * 8 - 4) + "deg");
  g.classList.remove("golpe"); void g.offsetWidth; g.classList.add("golpe");
  tono(critico ? 880 : 300 + combo * 90, critico ? .16 : .06);
  if (critico) navigator.vibrate?.(25);
  danar(d);
  pintar();
}
$("regalo").addEventListener("pointerdown", (e) => golpear(e.clientX, e.clientY));
$("regalo").addEventListener("click", (e) => { // teclado
  if (e.detail) return;
  const r = e.currentTarget.getBoundingClientRect();
  golpear(r.left + r.width / 2, r.top + r.height / 2);
});

/* ---------- Ventanas ---------- */
function ventana(titulo, cuerpo, botones) {
  $("vTitulo").textContent = titulo;
  $("vCuerpo").replaceChildren(...cuerpo);
  $("vBotones").replaceChildren(...botones.map(([texto, fn, clase]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = texto; b.className = clase || "";
    b.onclick = () => { $("capa").hidden = true; fn?.(); };
    return b;
  }));
  $("capa").hidden = false;
}
const elem = (tag, texto, clase) => Object.assign(document.createElement(tag), { textContent: texto, className: clase || "" });

/* ---------- Abrir el regalo ---------- */
let abiertoEn = 0;
function abrir() {
  E.abierto = true; abiertoEn = Date.now(); guardar();
  avisarApp({ tipo: "juego-superado" });
  Sonido.tocar("victoria");
  const a = $("app");
  for (let i = 0; i < 4; i++) setTimeout(() => chispas(a.clientWidth * (.2 + Math.random() * .6), a.clientHeight * (.2 + Math.random() * .3), 14), i * 180);
  setTimeout(premio, 900);
}
function reiniciar() {
  const sonido = E.sonido;
  E = nuevo(); E.sonido = sonido; combo = 1; frenesi = 0;
  recalcular(); guardar(); pintar();
}
function premio() {
  const regalo = Object.assign(document.createElement("img"), { src: "../assets/images/regalo2.webp", alt: "Tu regalo" });
  ventana("¡Lo lograste!", [regalo, elem("p", "Superaste el juego. Tu regalo ya te espera en el calendario.")], [
    ["Ir al calendario", () => avisarApp({ tipo: "ir-calendario" })],
    ["Volver a Juegos", () => avisarApp({ tipo: "salir" }), "sec"],
    ["Jugar de nuevo", reiniciar, "sec"]
  ]);
}

/* ---------- Iconos ---------- */
const trazo = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONOS = {
  nivel: '<path d="M12 3l7 8h-4v9H9v-9H5z"/>',
  calavera: '<path d="M5 11a7 7 0 0114 0c0 2-1 3-2 4v4H7v-4c-1-1-2-2-2-4z"/><circle cx="9.3" cy="11.5" r="1.3"/><circle cx="14.7" cy="11.5" r="1.3"/><path d="M10.5 19v-2M13.5 19v-2"/>',
  corazon: '<path d="M12 20S3.500 15 3.500 9a4.500 4.500 0 018.500-2 4.500 4.500 0 018.500 2c0 6-8.500 11-8.500 11z"/>',
  trebol: '<circle cx="8.500" cy="8.500" r="3.500"/><circle cx="15.500" cy="8.500" r="3.500"/><circle cx="12" cy="14" r="3.500"/><path d="M12 17v4"/>',
  martillo: '<path d="M4 8l5-5 7 4-4 5-3-1zM12 10l8 10"/>',
  gorro: '<path d="M4 18C7 8 11 4 19 4l-2 4 2 10z"/><path d="M3 20h18"/><circle cx="19.500" cy="4.500" r="1.800"/>',
  llama: '<path d="M12 3c1 5 6 6 6 12a6 6 0 01-12 0c0-3 2-4 2-6 2 1 2 2 2 3 2-2 3-5 2-9z"/>',
  diana: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".8"/>',
  eco: '<circle cx="12" cy="12" r="2"/><path d="M7.500 7.500a6.400 6.400 0 000 9M16.500 7.500a6.400 6.400 0 010 9M4.500 5a10 10 0 000 14M19.500 5a10 10 0 010 14"/>',
  canon: '<path d="M4 12l13-7 3 6-13 5z"/><circle cx="8" cy="18" r="3"/>',
  cohete: '<path d="M12 3c4 3 5 8 3 13H9c-2-5-1-10 3-13zM9 13l-4 5h4M15 13l4 5h-4M12 19v2"/><circle cx="12" cy="9" r="1.500"/>',
  estrella: '<path d="M14 4l2 5 5 .5-4 3.500 1.300 5.500-4.300-3-4.500 3 1.500-5.500-4-3.500 5-.5zM3 20l4-4"/>'
};

/* ---------- Mejoras ---------- */
let cantidad = 1;
const filas = MEJORAS.map((m) => {
  const li = document.createElement("li");
  li.className = "mejora";
  li.innerHTML = `<span class="ico">${trazo(ICONOS[m.icono] || ICONOS.estrella)}</span><div><h3><span></span><em></em></h3><p></p></div><button type="button" class="comprar"><b>+</b><span></span></button>`;
  $("lista").append(li);
  const f = { m, li, nombre: li.querySelector("h3 span"), nivel: li.querySelector("em"), desc: li.querySelector("p"), btn: li.querySelector("button"), precio: li.querySelector("button span") };
  let espera, repite, repitio = false;
  const soltar = () => { clearTimeout(espera); clearInterval(repite); };
  f.btn.addEventListener("pointerdown", () => {
    repitio = false; soltar();
    espera = setTimeout(() => { repite = setInterval(() => { repitio = true; comprar(f); }, 110); }, 400);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => f.btn.addEventListener(ev, soltar));
  f.btn.addEventListener("contextmenu", (e) => e.preventDefault());
  f.btn.addEventListener("click", () => { if (!repitio) comprar(f); repitio = false; });
  return f;
});

function oferta(m) {
  const n = E.niv[m.id] || 0;
  let k = cantidad === "max" ? Math.max(1, maxComprable(m, n, E.monedas)) : cantidad;
  k = Math.min(k, (m.max ?? Infinity) - n);
  return { n, k, costo: k > 0 ? precio(m, n, k) : 0 };
}
function comprar({ m }) {
  if (E.total < (m.req || 0)) return;
  const { n, k, costo } = oferta(m);
  if (k <= 0 || E.monedas < costo) return;
  E.monedas -= costo; E.niv[m.id] = n + k; E.compras += k;
  recalcular();
  if (m.hito && Math.floor((n + k) / m.hito) > Math.floor(n / m.hito)) { aviso(`${m.nombre} nivel ${n + k}: ¡poder x2!`); melodia([659, 880, 1175]); }
  else tono(620, .09, "square", .04);
  pintar(); guardar();
}
$("cantidades").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  cantidad = b.dataset.k === "max" ? "max" : +b.dataset.k;
  [...$("cantidades").children].forEach((x) => x.classList.toggle("activo", x === b));
  pintar();
});

/* ---------- Misiones (se repiten con metas mayores) ---------- */
const MISIONES = [
  { id: "toques",  nombre: "Dedo veloz",       texto: "Toca el regalo",      valor: () => E.toques,     meta: (n) => 50 * Math.pow(3, n) },
  { id: "dano",    nombre: "Demoledor",        texto: "Haz daño en total",   valor: () => E.total,      meta: (n) => 1000 * Math.pow(10, n) },
  { id: "compras", nombre: "De compras",       texto: "Compra mejoras",      valor: () => E.compras,    meta: (n) => 10 + 25 * n },
  { id: "crit",    nombre: "Puntería",         texto: "Logra golpes críticos", valor: () => E.criticos, meta: (n) => 5 * Math.pow(3, n) },
  { id: "combo",   nombre: "Sin parar",        texto: "Alcanza un combo de", valor: () => E.mejorCombo, meta: (n) => 1.5 + .5 * n, tope: 9, fmt: (v) => "x" + dec(v) },
  { id: "dorado",  nombre: "Cazaestrellas",    texto: "Atrapa estrellas doradas", valor: () => E.dorados, meta: (n) => 1 + 2 * n }
];
const recompensa = (n) => Math.ceil(Math.max(100 * Math.pow(3, n), S.auto * 45 + S.tap * 60));
const filasM = MISIONES.map((q) => {
  const li = document.createElement("li");
  li.className = "mision";
  li.innerHTML = `<h3></h3><p></p><div class="barra"><i></i></div><button type="button" class="comprar"><b></b><span></span></button>`;
  $("listaMisiones").append(li);
  const [h, p, , i, btn, b, s] = li.querySelectorAll("*");
  const f = { q, h, p, i, btn, b, s };
  btn.onclick = () => {
    const n = E.misiones[q.id] || 0;
    if ((q.tope && n >= q.tope) || q.valor() < q.meta(n) - 1e-9) return;
    const premioM = recompensa(n);
    E.monedas += premioM; E.misiones[q.id] = n + 1;
    aviso(`+${corto(premioM)} monedas`); melodia([784, 1047]); pintar(); guardar();
  };
  return f;
});
function pintarMisiones() {
  let listas = 0;
  for (const { q, h, p, i, btn, b, s } of filasM) {
    const n = E.misiones[q.id] || 0, fin = q.tope && n >= q.tope;
    const meta = q.meta(fin ? n - 1 : n), v = Math.min(q.valor(), meta), ok = !fin && v >= meta - 1e-9;
    const fmt = q.fmt || corto;
    if (ok) listas++;
    h.textContent = `${q.nombre} ${fin ? "" : "· " + (n + 1)}`;
    p.textContent = `${q.texto} ${fmt(meta)} (${fmt(v)})`;
    i.style.width = (100 * v / meta) + "%";
    btn.setAttribute("aria-disabled", !ok);
    b.textContent = fin ? "✓" : ok ? "Cobrar" : "Premio";
    s.textContent = fin ? "Completa" : corto(recompensa(n));
  }
  $("listas").hidden = !listas; $("listas").textContent = listas;
}

/* ---------- Pintar ---------- */
const texto = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function pintar() {
  const max = CFG.vidaBase;
  texto($("vida"), largo(Math.ceil(E.vida)));
  $("barra").style.width = (100 * E.vida / max) + "%";
  texto($("monedas"), largo(E.monedas));
  texto($("ritmo"), `${corto(S.tap)} por toque, ${corto(S.auto * multFrenesi())} por segundo`);
  texto($("combo"), multFrenesi() > 1 ? `¡Frenesí x3! ${Math.ceil((frenesi - Date.now()) / 1000)} s` : `Combo x${dec(combo)}`);
  let disponibles = 0, pista = false;
  for (const f of filas) {
    const m = f.m, libre = E.total >= (m.req || 0) || E.niv[m.id];
    // se muestran las desbloqueadas y solo la siguiente bloqueada
    f.li.hidden = !libre && pista;
    if (!libre) pista = true;
    f.li.classList.toggle("bloqueada", !libre);
    const { n, k, costo } = oferta(m), lleno = k <= 0;
    const puede = libre && !lleno && E.monedas >= costo;
    if (puede) disponibles++;
    texto(f.nombre, libre ? m.nombre : "Mejora secreta");
    texto(f.nivel, n ? "Nv " + n : "");
    let d = m.desc.replace("{v}", corto(m.valor * multHito(m, n)));
    if (m.hito) d += `. x2 en nivel ${(Math.floor(n / m.hito) + 1) * m.hito}`;
    texto(f.desc, libre ? d : `Haz ${corto(m.req)} de daño para verla`);
    f.btn.setAttribute("aria-disabled", !puede);
    f.btn.setAttribute("aria-label", `Comprar ${libre ? m.nombre : "mejora bloqueada"}`);
    texto(f.precio, !libre ? "🔒" : lleno ? "Máximo" : (k > 1 ? `x${k} · ` : "") + corto(costo));
  }
  $("disponibles").hidden = !disponibles; texto($("disponibles"), String(disponibles));
  pintarMisiones();
}

/* ---------- Estrella dorada ---------- */
let proximoDorado = Date.now() + 25000, finDorado = 0;
$("dorado").addEventListener("pointerdown", atrapar);
$("dorado").addEventListener("click", (e) => { if (!e.detail) atrapar(); });
function atrapar() {
  if ($("dorado").hidden) return;
  $("dorado").hidden = true; E.dorados++; melodia([988, 1319, 1568]);
  if (Math.random() < .5) { frenesi = Date.now() + 15000; aviso("¡Frenesí! Daño x3 por 15 segundos"); }
  else { const extra = Math.ceil(S.auto * 60 + S.tap * 50); E.monedas += extra; aviso(`¡Lluvia de monedas! +${corto(extra)}`); }
  pintar();
}

/* ---------- Ausencia y bucle ---------- */
let antes = Date.now();
function ausencia(seg) {
  const gano = S.auto * Math.min(seg, CFG.offlineMaxSeg) * CFG.offlineRitmo;
  if (gano < 1) return;
  // lejos no se abre el regalo: el último golpe es tuyo
  const dano = E.abierto ? 0 : Math.min(gano, Math.max(0, E.vida - 1));
  E.vida -= dano; E.total += gano; E.monedas += gano;
  aviso(`Mientras no estabas: +${corto(gano)} monedas`);
}
setInterval(() => {
  const ahora = Date.now(), dt = (ahora - antes) / 1000;
  antes = ahora;
  if (dt > 5) ausencia(dt);
  else danar(S.auto * dt * multFrenesi());
  if (ahora - ultimoToque > 900) combo = Math.max(1, combo - dt * 2);
  const d = $("dorado");
  if (d.hidden && ahora > proximoDorado && $("capa").hidden) {
    d.style.left = 8 + Math.random() * 72 + "%";
    d.style.top = 18 + Math.random() * 55 + "%";
    d.hidden = false; finDorado = ahora + 8000;
    proximoDorado = ahora + 50000 + Math.random() * 40000;
  }
  if (!d.hidden && ahora > finDorado) d.hidden = true;
  pintar();
}, 100);
setInterval(guardar, 3000);
addEventListener("pagehide", guardar);
document.addEventListener("visibilitychange", () => { if (document.hidden) guardar(); });

/* ---------- Panel, misiones y gestos ---------- */
function panel(abrirlo) {
  $("app").classList.toggle("abierto", abrirlo);
  $("asa").setAttribute("aria-expanded", abrirlo);
  if (!abrirlo) $("lista").scrollTop = 0;
}
function verMisiones(v) { $("misiones").classList.toggle("ver", v); $("misiones").inert = !v; }
$("btnMisiones").onclick = () => verMisiones(true);
$("cerrarMisiones").onclick = () => verMisiones(false);

function deslizar(el, fn) {
  let x, y, hubo = false;
  el.addEventListener("pointerdown", (e) => { x = e.clientX; y = e.clientY; hubo = false; });
  el.addEventListener("pointerup", (e) => {
    if (x === undefined) return;
    hubo = fn(e.clientX - x, e.clientY - y); x = undefined;
  });
  return () => hubo;
}
const arrastrado = deslizar($("asa"), (dx, dy) => { if (Math.abs(dy) < 25) return false; panel(dy < 0); return true; });
$("asa").onclick = () => { if (!arrastrado()) panel(!$("app").classList.contains("abierto")); };
deslizar($("escena"), (dx, dy) => { if (dx < -70 && Math.abs(dy) < 60) verMisiones(true); });
deslizar($("misiones"), (dx, dy) => { if (dx > 70 && Math.abs(dy) < 60) verMisiones(false); });

/* ---------- Info y salir ---------- */
$("btnInfo").onclick = () => {
  const dl = document.createElement("dl");
  [["Daño por toque", corto(S.tap)], ["Daño por segundo", corto(S.auto)], ["Crítico", `${Math.round(S.crit * 100)}% (x${S.critX})`],
   ["Combo máximo", "x" + dec(S.comboMax)], ["Toques", miles(E.toques)], ["Daño total", corto(E.total)]]
    .forEach(([k, v]) => dl.append(elem("dt", k), elem("dd", v)));
  ventana("Cómo jugar", [
    elem("p", "Toca el regalo hasta dejar su vida en cero para desbloquearlo. Cada punto de daño te da una moneda para comprar mejoras. Toca seguido para subir el combo y atrapa las estrellas doradas."), dl
  ], [
    ["Seguir jugando"],
    [Sonido.mudo() ? "Activar sonido" : "Silenciar sonido", Sonido.alternarMudo, "sec"],
    ["Reiniciar partida", () => ventana("¿Borrar todo tu progreso?", [elem("p", "Perderás monedas, mejoras y misiones.")], [
      ["Conservar mi partida"],
      ["Borrar y empezar de cero", reiniciar, "peligro"]
    ]), "sec"]
  ]);
};
Sonido.boton($("sonido"));
$("btnSalir").onclick = () => { guardar(); avisarApp({ tipo: "salir" }); };

/* ---------- Arranque ---------- */
const fuera = (Date.now() - E.visto) / 1000;
if (fuera > 30) ausencia(fuera);
pintar();
if (E.abierto) avisarApp({ tipo: "juego-superado" });
if (E.abierto) premio();
})();

/* ---------- Música de fondo ---------- */
(() => {
  const bgm = new Audio("u_wf7ekyr6qb-ambiente-minecraft-455107.mp3");
  bgm.loop = true;
  bgm.volume = 0.55;
  const syncBgm = () => {
    if (!E.sonido) { bgm.pause(); return; }
    if (bgm.paused) bgm.play().catch(() => {});
  };
  document.addEventListener("pointerdown", syncBgm);
  document.addEventListener("click", syncBgm);
  setInterval(() => { if (!E.sonido && !bgm.paused) bgm.pause(); }, 500);
})();
