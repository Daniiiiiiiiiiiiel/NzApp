/* Sección Regalos: se guardan en este dispositivo (IndexedDB) */
(() => {
const raiz = document.getElementById("view-regalos");
const archivo = (nombre, texto) => `<label class="rg-subir"><input name="${nombre}" type="file" accept="image/*"><img alt="" hidden><span>${texto}</span></label>`;
raiz.innerHTML = `<div class="rg-fondo"></div><div class="rg-fondo"></div>
<header class="rg-top"><input type="search" placeholder="Buscar un regalo" aria-label="Buscar regalo"><button type="button" class="rg-mas" aria-label="Agregar regalo"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg></button></header>
<div class="rg-carrusel"></div><div class="rg-info"></div><div class="rg-carta" aria-live="polite"></div>
<dialog class="rg-form"><form><h3></h3>
${archivo("foto", "Foto del regalo")}
${archivo("cartaFoto", "Foto de lo escrito")}
<label class="rg-check"><input name="sinCarta" type="checkbox"> No traía nada escrito</label>
${archivo("fondoFoto", "Imagen de fondo (opcional)")}
<label class="rg-check"><input name="sinFondo" type="checkbox"> Sin imagen de fondo</label>
<input name="nombre" placeholder="Nombre del regalo (opcional)" aria-label="Nombre" maxlength="60"><input name="fecha" type="date" aria-label="Fecha" required>
<p role="alert"></p><div class="rg-botones"><button type="button" data-cerrar>Cancelar</button><button class="rg-guardar">Guardar</button></div></form></dialog>`;
const q = (s) => raiz.querySelector(s);
const [carrusel, info, carta, dlg, form] = [".rg-carrusel", ".rg-info", ".rg-carta", "dialog", "form"].map(q);
const topBar = q(".rg-top"), buscar = topBar.querySelector("input[type=search]"), btnMas = topBar.querySelector(".rg-mas");
const appHeader = document.getElementById("app-header");
if (appHeader) {
    appHeader.appendChild(topBar);
    const syncTop = () => { topBar.hidden = raiz.hidden; };
    syncTop();
    new MutationObserver(syncTop).observe(raiz, { attributes: true, attributeFilter: ["hidden"] });
}
const capas = raiz.querySelectorAll(".rg-fondo"), urlFondo = [];
const appRoot = document.querySelector(".app");
if (appRoot) {
    capas.forEach((c) => appRoot.insertBefore(c, appRoot.firstChild));
    const syncBg = () => { capas.forEach((c) => { c.hidden = raiz.hidden; }); };
    syncBg();
    new MutationObserver(syncBg).observe(raiz, { attributes: true, attributeFilter: ["hidden"] });
}
let db, todos = [], i = 0, capa = 0, editando = null, urls = [], reloj;

const abrir = () => db || (db = new Promise((ok, mal) => {
    const r = indexedDB.open("love-regalos", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("r", { keyPath: "id" });
    r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; mal(r.error); };
}));
async function tienda(modo, fn) {
    const t = (await abrir()).transaction("r", modo), r = fn(t.objectStore("r"));
    return new Promise((ok, mal) => { t.oncomplete = () => ok(r.result); t.onabort = t.onerror = () => mal(t.error); });
}
const url = (blob) => { const u = URL.createObjectURL(blob); urls.push(u); return u; };
const nuevo = (tag, props) => Object.assign(document.createElement(tag), props);
const visibles = () => todos.filter((g) => (g.nombre || "").toLowerCase().includes(buscar.value.trim().toLowerCase()));

function escrito(g) {
    const sobre = nuevo("button", { type: "button", className: "sobre", innerHTML: '<img src="assets/images/sobre_cerrado.webp" alt=""><span>Toca para abrir lo que venía escrito</span>' });
    const escena = nuevo("div", { className: "escena", hidden: true, innerHTML: '<img src="assets/images/sobre_abierto.webp" alt=""><i></i><img class="frente" src="assets/images/sobre_abierto.webp" alt="">' });
    const hoja = nuevo("div", { className: "hoja", hidden: true });
    if (g.carta) hoja.append(nuevo("p", { textContent: g.carta })); // texto de regalos guardados antes
    if (g.cartaFoto) hoja.append(nuevo("img", { src: url(g.cartaFoto), alt: "Lo escrito" }));
    const cerrar = nuevo("button", { type: "button", className: "rg-cerrar", textContent: "Guardar en el sobre", hidden: true });
    sobre.dataset.sonido = "carta";
    sobre.onclick = () => {
        if (sobre.classList.contains("abriendo")) return;
        sobre.classList.add("abriendo");
        reloj = setTimeout(() => {
            sobre.hidden = true; escena.hidden = false;
            reloj = setTimeout(() => {
                escena.hidden = true; hoja.hidden = cerrar.hidden = false;
                hoja.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }, 1500);
        }, 450);
    };
    cerrar.onclick = () => { hoja.hidden = cerrar.hidden = true; sobre.hidden = false; sobre.classList.remove("abriendo"); };
    carta.append(sobre, escena, hoja, cerrar);
}
function pintar(dir = 0) {
    const lista = visibles(), g = lista[i = Math.max(0, Math.min(i, lista.length - 1))];
    clearTimeout(reloj);
    urls.forEach(URL.revokeObjectURL); urls = [];
    carrusel.textContent = info.textContent = carta.textContent = "";
    capa ^= 1;
    if (urlFondo[capa]) URL.revokeObjectURL(urlFondo[capa]);
    urlFondo[capa] = g?.fondoFoto ? URL.createObjectURL(g.fondoFoto) : null;
    capas[capa].style.background = urlFondo[capa] ? `linear-gradient(#0003,#0005), url("${urlFondo[capa]}") center/cover` : "#fbe4e8";
    capas[capa].classList.add("on"); capas[capa ^ 1].classList.remove("on");
    raiz.classList.toggle("oscuro", !!urlFondo[capa]);
    if (!g) {
        carrusel.append(nuevo("p", { textContent: todos.length ? "Ningún regalo con ese nombre." : "Toca + para guardar tu primer regalo." }));
        return;
    }
    for (const d of [-1, 0, 1]) {
        const x = lista[i + d], b = nuevo("button", { type: "button", className: d ? "rg-lado" : "rg-centro", disabled: !x });
        if (x) {
            b.append(nuevo("img", { src: url(x.foto), alt: x.nombre || "Regalo" }));
            b.onclick = () => d ? mover(d) : b.classList.toggle("zoom");
        }
        carrusel.append(b);
    }
    carrusel.style.setProperty("--dir", dir);
    info.append(nuevo("h3", { textContent: g.nombre || "" }), nuevo("time", { textContent: new Date(g.fecha + "T12:00").toLocaleDateString("es", { dateStyle: "long" }) }));
    if (g.cartaFoto || g.carta) escrito(g);
    const editar = nuevo("button", { type: "button", textContent: "Editar", onclick: () => formulario(g) });
    const borrar = nuevo("button", { type: "button", textContent: "Eliminar" });
    borrar.onclick = async () => {
        if (borrar.textContent === "Eliminar") { borrar.textContent = "Toca otra vez para eliminar"; return; }
        await tienda("readwrite", (s) => s.delete(g.id)); cargar();
    };
    const fila = nuevo("div", { className: "rg-botones rg-acciones-top" });
    fila.append(editar, borrar); info.append(fila);
}
function mover(d) { if (visibles()[i + d]) { i += d; pintar(d); } }
async function cargar(id) {
    try { todos = (await tienda("readonly", (s) => s.getAll())).sort((a, b) => b.fecha.localeCompare(a.fecha)); }
    catch (e) { carrusel.textContent = "No se pudieron leer tus regalos en este navegador."; return; }
    if (id) i = visibles().findIndex((g) => g.id === id);
    pintar();
}
async function reducir(file) {
    const img = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = nuevo("canvas", { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return new Promise((ok) => c.toBlob(ok, "image/webp", 0.88));
}
function vista(input, blob) {
    const img = input.nextElementSibling;
    if (img.src) URL.revokeObjectURL(img.src);
    img.hidden = !blob;
    if (blob) img.src = URL.createObjectURL(blob); else img.removeAttribute("src");
}
function formulario(g) {
    editando = g; form.reset(); q("p[role=alert]").textContent = "";
    q("form h3").textContent = g ? "Editar regalo" : "Nuevo regalo";
    const f = form.elements;
    f.nombre.value = g?.nombre || "";
    f.fecha.value = g?.fecha || new Date().toLocaleDateString("sv");
    f.sinCarta.checked = !!g && !g.cartaFoto;
    for (const k of ["foto", "cartaFoto", "fondoFoto"]) vista(f[k], g?.[k]);
    dlg.showModal();
}
form.onchange = (e) => {
    const t = e.target, f = form.elements;
    if (t.type === "file") {
        vista(t, t.files[0]);
        if (t.name === "cartaFoto") f.sinCarta.checked = false;
        if (t.name === "fondoFoto") f.sinFondo.checked = false;
    } else if (t.checked) {
        const otro = t.name === "sinCarta" ? f.cartaFoto : f.fondoFoto;
        otro.value = ""; vista(otro, null);
    }
};
form.onsubmit = async (e) => {
    e.preventDefault();
    const f = form.elements, aviso = q("p[role=alert]"), boton = q(".rg-guardar");
    if (!editando && !f.foto.files[0]) { aviso.textContent = "Agrega la foto del regalo."; return; }
    if (!f.sinCarta.checked && !f.cartaFoto.files[0] && !editando?.cartaFoto) { aviso.textContent = "Agrega la foto de lo escrito o marca que no traía nada."; return; }
    boton.disabled = true;
    const imagen = async (k, quitar) => quitar ? null : f[k].files[0] ? reducir(f[k].files[0]) : editando?.[k] || null;
    try {
        const g = { ...editando, id: editando ? editando.id : Date.now(), nombre: f.nombre.value.trim(), fecha: f.fecha.value };
        g.foto = await imagen("foto");
        g.cartaFoto = await imagen("cartaFoto", f.sinCarta.checked);
        g.fondoFoto = await imagen("fondoFoto", f.sinFondo.checked);
        if (f.sinCarta.checked) g.carta = "";
        await tienda("readwrite", (s) => s.put(g));
        dlg.close(); buscar.value = ""; cargar(g.id);
    } catch (err) { aviso.textContent = "No se pudo guardar. Prueba con una foto JPG o PNG."; }
    boton.disabled = false;
};
btnMas.onclick = () => formulario(null);
q("[data-cerrar]").onclick = () => dlg.close();
buscar.oninput = () => { i = 0; pintar(); };
let x0 = null;
carrusel.onpointerdown = (e) => { x0 = e.clientX; };
carrusel.onpointerup = (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) mover(e.clientX < x0 ? 1 : -1); x0 = null; };
window.Regalos = { enter: () => cargar() };
})();
