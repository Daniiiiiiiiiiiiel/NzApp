"use strict";

/* ==========================================================
   Escritura: libros + editor + borrador + personajes +
   boceto + prologo + exportacion PDF
   Depende de script.js: $, el, icon, ICONS, toast,
   readStorage, normalize, state.
   ========================================================== */

Object.assign(ICONS, {
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    chevRight: '<path d="M9 18l6-6-6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    chevLeft: '<path d="M15 18l-6-6 6-6"/>',
});

/* ── Constantes ── */
const BOOKS_KEY = "music.books.v1";
const BLOCK_PLACEHOLDERS = { title: "Titulo", subtitle: "Subtitulo", paragraph: "Escribe aqui..." };
const BLOCK_LABELS = { title: "Titulo", subtitle: "Subtitulo", paragraph: "Parrafo" };

const DRAFT_SECTIONS = [
    { id: "idea", label: "Idea central", placeholder: "La chispa que inicio todo..." },
    { id: "inicio", label: "Inicio", placeholder: "Asi comienza la historia..." },
    { id: "desarrollo", label: "Desarrollo", placeholder: "Los eventos que construyen la trama..." },
    { id: "climax", label: "Climax", placeholder: "El punto de mayor tension..." },
    { id: "desenlace", label: "Desenlace", placeholder: "Como termina todo..." },
];


/* ══════════════════════════════════════════════════════════
   CARNET DE PERSONAJE (solo frente, horizontal)
   El diseño se dibuja en una hoja de 510 x 321 y se escala con --u
   (ver writing.css), así se ve igual en cualquier ancho de pantalla.
   ══════════════════════════════════════════════════════════ */
const CHAR_ACCENTS = ["#e58aa0", "#e4715f", "#e9a23b", "#8fb573", "#4fb3a5", "#5aa0d6", "#8d7bd6", "#b0665a"];
const CHAR_PAPERS = ["#f4ecdf", "#fbe6ea", "#e8f1e4", "#e4eef8", "#f1e7f6", "#f8efd2", "#ebe4dc"];


/* Iconitos de las esquinas (trazo simple en caja de 40 x 30; toman el color del personaje) */
const EMBLEMS = [
    { id: "bow", label: "Lazo", svg: '<path d="M20 15C14 4 4 3 4 10c0 6 9 7 16 5 7 2 16 1 16-5 0-7-10-6-16 5M20 15c-2 6-5 10-9 13M20 15c2 6 5 10 9 13"/>' },
    { id: "heart", label: "Corazón", svg: '<path d="M20 27C8 19 4 12 8 7c4-4 10-2 12 3 2-5 8-7 12-3 4 5 0 12-12 20z"/>' },
    { id: "star", label: "Estrella", svg: '<path d="M20 3l4.2 8.6 9.3 1.3-6.8 6.5 1.7 9.3L20 24.3l-8.4 4.4 1.7-9.3-6.8-6.5 9.3-1.3z"/>' },
    { id: "flower", label: "Flor", svg: '<circle cx="20" cy="15" r="3"/><circle cx="20" cy="7.5" r="4.6"/><circle cx="27.2" cy="12.7" r="4.6"/><circle cx="24.4" cy="21.3" r="4.6"/><circle cx="15.6" cy="21.3" r="4.6"/><circle cx="12.8" cy="12.7" r="4.6"/>' },
    { id: "moon", label: "Luna", svg: '<path d="M25 4a12 12 0 1 0 0 22 9.6 9.6 0 0 1 0-22z"/>' },
    { id: "butterfly", label: "Mariposa", svg: '<path d="M20 14C24 2 36 3 35 11c-1 6-9 5-15 4 7 2 12 5 9 10-3 4-8-2-9-8zM20 14C16 2 4 3 5 11c1 6 9 5 15 4-7 2-12 5-9 10 3 4 8-2 9-8z"/>' },
    { id: "crown", label: "Corona", svg: '<path d="M6 25L8 9l7 7 5-10 5 10 7-7 2 16z"/>' },
    { id: "sparkle", label: "Brillo", svg: '<path d="M20 3c1 8 3 11 11 12-8 1-10 4-11 12-1-8-3-11-11-12 8-1 10-4 11-12z"/>' },
    { id: "leaf", label: "Hoja", svg: '<path d="M7 25C6 11 16 4 33 5c1 15-7 21-21 20zM7 25l17-14"/>' },
    { id: "paw", label: "Patita", svg: '<ellipse cx="20" cy="21" rx="8" ry="6"/><circle cx="9.5" cy="13" r="3"/><circle cx="15.5" cy="7.5" r="3"/><circle cx="24.5" cy="7.5" r="3"/><circle cx="30.5" cy="13" r="3"/>' },
    { id: "none", label: "Sin iconito", svg: "" }
];

var emblemCache = {};
function emblemUri(id) {
    if (emblemCache[id]) return emblemCache[id];
    var e = EMBLEMS.find(function (x) { return x.id === id; }) || EMBLEMS[0];
    emblemCache[id] = "data:image/svg+xml," + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 30" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
        e.svg + "</svg>");
    return emblemCache[id];
}

/* Firmas predeterminadas (la fuente real depende del teléfono) */
const SIG_STYLES = [
    { id: "0", label: "Cursiva" },
    { id: "1", label: "Casual" },
    { id: "2", label: "Clásica" },
    { id: "3", label: "Iniciales" }
];

function sigText(name, style) {
    var words = (name || "").trim().split(/\s+/).filter(Boolean);
    if (style === "3") return words.map(function (w) { return w.charAt(0).toUpperCase() + "."; }).join(" ");
    return words[0] || "";
}

function hashStr(text) {
    var h = 0;
    for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
    return h;
}

function pad2(n) { return (n < 10 ? "0" : "") + n; }
function fmtDate(d) { return d.getFullYear() + " . " + pad2(d.getMonth() + 1) + " . " + pad2(d.getDate()); }

/* Colores del personaje; si no eligió (personajes viejos) se reparten solos */
function charColors(ch, index) {
    var h = hashStr(ch.id || String(index));
    return {
        accent: ch.accent || CHAR_ACCENTS[h % CHAR_ACCENTS.length],
        paper: ch.paper || CHAR_PAPERS[0]
    };
}

/* Fecha de emisión: la guardada o, en personajes viejos, la de su creación (va dentro del id) */
function charIssued(ch) {
    if (ch.issued) return ch.issued;
    var t = parseInt(String(ch.id || "").slice(0, 8), 36);
    var d = new Date(t);
    return isNaN(t) || d.getFullYear() < 2020 || d.getFullYear() > 2100 ? fmtDate(new Date()) : fmtDate(d);
}

function charCardData(ch, index) {
    var c = charColors(ch, index);
    return {
        id: ch.id || "", name: ch.name || "", role: ch.role || "", birth: ch.birth || "",
        issued: charIssued(ch), accent: c.accent, paper: c.paper, sketch: ch.sketch || "",
        emblem: ch.emblem || "bow", emblemImg: ch.emblemImg || "",
        sigStyle: ch.sigStyle || "0", sigImg: ch.sigImg || ""
    };
}

/* Código de barras decorativo, siempre igual para el mismo personaje */
function barcodeSvg(seed) {
    var h = hashStr(seed || "x"), x = 0, rects = "";
    while (x < 138) {
        h = (h * 1103515245 + 12345) >>> 0;
        var w = 1 + ((h >>> 8) % 3), gap = 1 + ((h >>> 12) % 2);
        rects += '<rect x="' + x + '" y="0" width="' + w + '" height="26"/>';
        x += w + gap;
    }
    return '<svg viewBox="0 0 140 26" preserveAspectRatio="none" aria-hidden="true" fill="#2b2627">' + rects + "</svg>";
}

function buildIdCard(data, bookTitle) {
    var card = el("div", "idcard");
    card.style.setProperty("--accent", data.accent);
    card.style.setProperty("--paper", data.paper);

    var custom = data.emblem === "custom" && data.emblemImg;
    if (data.emblem !== "none") {
        card.style.setProperty("--emb", 'url("' + (custom ? data.emblemImg : emblemUri(data.emblem || "bow")) + '")');
        card.append(el("span", "idc-bow idc-bow-l"), el("span", "idc-bow idc-bow-r" + (custom ? " noflip" : "")));
    }
    card.append(el("p", "idc-top", "- Carnet de personaje -"));

    /* foto */
    var photo = el("div", "idc-photo");
    if (data.sketch) {
        var img = new Image(); img.alt = ""; img.src = data.sketch;
        photo.append(img);
    } else {
        photo.classList.add("empty");
        photo.append(el("span", "idc-photo-letter", (data.name || "?").charAt(0).toUpperCase()));
    }
    card.append(photo);

    /* título: nombre del libro, con la primera letra grande */
    var title = (bookTitle || "Personaje").trim();
    var h = el("h3", "idc-title");
    h.style.setProperty("--tl", String(Math.max(0.5, Math.min(1, 13 / Math.max(title.length, 1)))));
    h.append(el("span", "idc-cap", title.charAt(0)), document.createTextNode(title.slice(1)));
    card.append(h);

    /* datos */
    var fields = el("div", "idc-fields");
    [["Nombre", data.name || "Sin nombre"], ["Rol", data.role || "—"],
    ["Nacimiento", data.birth || "—"], ["Emisión", data.issued]].forEach(function (f) {
        var box = el("div", "idc-f");
        box.append(el("b", "", f[0]), el("span", "", f[1]));
        fields.append(box);
    });
    card.append(fields);

    var note = el("p", "idc-note");
    note.append(document.createTextNode("Este es un carnet de identificación de un personaje de "),
        el("i", "", title), el("br"),
        document.createTextNode("Está estrictamente prohibido usarlo a nombre de otro."));
    card.append(note);

    /* id + código de barras */
    var slug = (data.name || title).normalize("NFD").replace(/[̀-ͯ]/g, "")
        .replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 12) || "PERSONAJE";
    var num = pad2(hashStr((data.id || "") + (data.name || "")) % 100);
    card.append(el("p", "idc-id", "ID: " + slug + "-" + num));
    var bars = el("div", "idc-barcode");
    bars.innerHTML = barcodeSvg(data.id || data.name || title);
    card.append(bars);

    /* firma */
    var sign = el("div", "idc-sign");
    sign.append(el("b", "", "Firma"), el("span", "idc-dots"));
    if (data.sigStyle === "draw" && data.sigImg) {
        var sigBox = el("span", "idc-sig idc-sig-img");
        var sigImg = new Image(); sigImg.alt = "";
        sigImg.src = data.sigImg;
        sigBox.append(sigImg);
        sign.append(sigBox);
    } else {
        sign.append(el("span", "idc-sig s" + (data.sigStyle || "0"), sigText(data.name, data.sigStyle)));
    }
    card.append(sign);

    return card;
}

/* Color del libro (tapa, borde y detalles del libro abierto) */
const BOOK_COLORS = ["#35698b", "#e58aa0", "#8fb573", "#e9a23b", "#8d7bd6", "#4fb3a5", "#b0665a", "#4a4a5e"];
const DEFAULT_BOOK_COLOR = BOOK_COLORS[0];

/* ── Funciones de datos ── */
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function newBlock(type, text) { return { id: uid(), type: type || "paragraph", text: text || "" }; }
function newPage() { return { id: uid(), blocks: [newBlock("paragraph")] }; }
function newDraft() { return { sections: DRAFT_SECTIONS.map(function (s) { return { id: s.id, text: "" }; }) }; }
function newCharacter() { return { id: uid(), name: "", role: "", birth: "", traits: [], sketch: "", accent: "", paper: "", issued: "", emblem: "bow", emblemImg: "", sigStyle: "0", sigImg: "" }; }
function newPrologue() { return { pages: [newPage()] }; }

function loadBooks() {
    var list = readStorage(BOOKS_KEY);
    if (!Array.isArray(list)) return [];
    return list.filter(function (b) { return b && b.id; }).map(function (b) {
        var draft = (function () {
            if (!b.draft || !Array.isArray(b.draft.sections)) return newDraft();
            return {
                sections: DRAFT_SECTIONS.map(function (def) {
                    var found = b.draft.sections.find(function (s) { return s.id === def.id; });
                    return { id: def.id, text: found ? String(found.text || "") : "" };
                })
            };
        })();
        var prologue = (function () {
            if (!b.prologue || !Array.isArray(b.prologue.pages)) return newPrologue();
            var pages = b.prologue.pages.filter(function (p) { return p && p.id; });
            return { pages: pages.length ? pages : [newPage()] };
        })();
        return {
            id: b.id,
            title: String(b.title || ""),
            description: String(b.description || ""),
            cover: b.cover || "",
            background: b.background || "",
            color: /^#[0-9a-f]{6}$/i.test(b.color || "") ? b.color : DEFAULT_BOOK_COLOR,
            notes: Array.isArray(b.notes) ? b.notes : [],
            pages: Array.isArray(b.pages) && b.pages.length ? b.pages : [newPage()],
            draft: draft,
            characters: Array.isArray(b.characters) ? b.characters : [],
            prologue: prologue,
        };
    });
}

/* ── Utilidades de imagen ── */
function loadImage(file) {
    return new Promise(function (resolve, reject) {
        var url = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function () { resolve({ img: img, url: url }); };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("imagen")); };
        img.src = url;
    });
}

async function imageToDataUrl(file, options) {
    var loaded = await loadImage(file);
    try {
        var img = loaded.img;
        var sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
        if (!sw || !sh) throw new Error("imagen vacia");
        if (options.ratio) {
            if (sw / sh > options.ratio) { var nw = sh * options.ratio; sx = (sw - nw) / 2; sw = nw; }
            else { var nh = sw / options.ratio; sy = (sh - nh) / 2; sh = nh; }
        }
        var scale = Math.min(1, options.maxSide / Math.max(sw, sh));
        var canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(sw * scale));
        canvas.height = Math.max(1, Math.round(sh * scale));
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/jpeg", options.quality);
    } finally {
        URL.revokeObjectURL(loaded.url);
    }
}

function cssUrl(u) { return u ? "url(\"" + u + "\")" : "none"; }
function autosize(area) { area.style.height = "auto"; area.style.height = area.scrollHeight + "px"; }

function hexToRgb(hex) {
    if (!hex) return [124, 191, 222];
    hex = String(hex).replace("#", "");
    if (hex.length === 3) hex = hex.split("").map(function (c) { return c + c; }).join("");
    var num = parseInt(hex, 16);
    if (isNaN(num)) return [124, 191, 222];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var l = (max + min) / 2, h = 0, s = 0;
    if (max !== min) {
        var d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
            case g: h = ((b - r) / d + 2) / 6; break;
            case b: h = ((r - g) / d + 4) / 6; break;
        }
    }
    return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

/* Extraer paleta pastel de la portada del libro: limpio, sólido, sin degradado ni movimiento */
function extractPastelPalette(url, fallbackHex) {
    return new Promise(function (resolve) {
        var fbRgb = hexToRgb(fallbackHex || "#7cbfde");
        var fbHsl = rgbToHsl(fbRgb[0], fbRgb[1], fbRgb[2]);
        var fh = fbHsl[0], fs = fbHsl[1];
        var makePalette = function (h, s) {
            var satP = Math.min(Math.max(s, 38), 60);
            return {
                primary: "hsl(" + h + ", " + satP + "%, 58%)",
                secondary: "hsl(" + ((h + 24) % 360) + ", " + Math.min(satP, 46) + "%, 76%)",
                bg: "hsl(" + h + ", 32%, 97%)",
                card: "hsl(" + h + ", 42%, 93%)",
                header: "hsl(" + h + ", 28%, 98%)",
                line: "hsla(" + h + ", 40%, 60%, 0.16)"
            };
        };

        if (!url) return resolve(makePalette(fh, fs));

        var img = new Image();
        img.crossOrigin = "anonymous";
        img.onerror = function () { resolve(makePalette(fh, fs)); };
        img.onload = function () {
            try {
                var size = 32;
                var canvas = document.createElement("canvas");
                canvas.width = canvas.height = size;
                var ctx = canvas.getContext("2d", { willReadFrequently: true });
                ctx.drawImage(img, 0, 0, size, size);
                var data = ctx.getImageData(0, 0, size, size).data;

                var buckets = {};
                for (var i = 0; i < data.length; i += 4) {
                    if (data[i + 3] < 180) continue;
                    var r = data[i], g = data[i + 1], b = data[i + 2];
                    var key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
                    var slot = buckets[key] || (buckets[key] = { n: 0, r: 0, g: 0, b: 0 });
                    slot.n++; slot.r += r; slot.g += g; slot.b += b;
                }

                var list = Object.values(buckets).map(function (slot) {
                    var r = slot.r / slot.n, g = slot.g / slot.n, b = slot.b / slot.n;
                    var max = Math.max(r, g, b), min = Math.min(r, g, b);
                    var sat = max ? (max - min) / max : 0;
                    var light = (max + min) / 510;
                    var penalty = (light < 0.12 || light > 0.88) ? 0.25 : 1;
                    return { r: r, g: g, b: b, score: slot.n * (0.35 + sat * 2) * penalty };
                }).sort(function (a, c) { return c.score - a.score; });

                if (!list.length) return resolve(makePalette(fh, fs));

                var top1 = list[0];
                var hsl1 = rgbToHsl(top1.r, top1.g, top1.b);
                var h1 = hsl1[0], s1 = hsl1[1];

                var top2 = list.find(function (c) {
                    var h2 = rgbToHsl(c.r, c.g, c.b)[0];
                    return Math.abs(h2 - h1) > 20 && Math.abs(h2 - h1) < 340;
                });
                var h2 = top2 ? rgbToHsl(top2.r, top2.g, top2.b)[0] : (h1 + 25) % 360;

                var satP = Math.min(Math.max(s1, 38), 60);
                resolve({
                    primary: "hsl(" + h1 + ", " + satP + "%, 58%)",
                    secondary: "hsl(" + h2 + ", " + Math.min(satP, 46) + "%, 76%)",
                    bg: "hsl(" + h1 + ", 32%, 97%)",
                    card: "hsl(" + h1 + ", 42%, 93%)",
                    header: "hsl(" + h1 + ", 28%, 98%)",
                    line: "hsla(" + h1 + ", 40%, 60%, 0.16)"
                });
            } catch (e) {
                resolve(makePalette(fh, fs));
            }
        };
        img.src = url;
    });
}

function confirmDialog(message, yesLabel) {
    return new Promise(function (resolve) {
        var overlay = $("confirm-overlay");
        $("confirm-text").textContent = message;
        $("confirm-yes").textContent = yesLabel || "Borrar";
        overlay.classList.remove("closing");
        overlay.hidden = false;
        var finish = function (answer) {
            overlay.classList.add("closing");
            setTimeout(function () {
                overlay.hidden = true;
                overlay.classList.remove("closing");
                $("confirm-yes").onclick = null;
                $("confirm-no").onclick = null;
                overlay.onclick = null;
                resolve(answer);
            }, 200);
        };
        $("confirm-yes").onclick = function () { finish(true); };
        $("confirm-no").onclick = function () { finish(false); };
        overlay.onclick = function (e) { if (e.target === overlay) finish(false); };
    });
}

/* ── Writing ── */
const Writing = {
    books: loadBooks(),
    filter: "",
    index: 0,
    layer: 0,
    backdropUrl: "",
    formBook: null,
    draft: { cover: "", background: "" },
    editing: null,
    editingMode: "pages",
    editorFrom: "home",
    pageIdx: 0,
    lastBlockId: null,
    pending: null,
    viewportW: 0,
    viewportH: 0,
    resizeTimer: null,
    saveTimer: null,
    scrollFrame: 0,

    sectionsBook: null,
    sectionsTab: "libro",

    charEditing: null,
    charDraft: null,
    charBook: null,

    sketchCtx: null,
    sketchDrawing: false,
    sketchHistory: [],
    sketchColor: "#1a1a1a",
    sketchSize: 2,
    sketchZoom: 1.0,
    sketchPanX: 0,
    sketchPanY: 0,
    sketchPinching: false,
    sketchStartDist: 0,
    sketchStartZoom: 1.0,
    sketchStartPanX: 0,
    sketchStartPanY: 0,
    sketchStartMidX: 0,
    sketchStartMidY: 0,
    sketchSuppressUntil: 0,
    recentColors: [],
    sketchPresets: [
        "#1a1a1a", "#5c3d2e", "#e09f7d", "#d9453d",
        "#e67e22", "#f1c40f", "#27ae60", "#2980b9",
        "#8e44ad", "#ffffff"
    ],

    /* ── Paginas activas (pages o prologue) ── */
    epages: function () {
        if (this.editingMode === "prologue") return this.editing.prologue.pages;
        return this.editing.pages;
    },

    /* ── Guardado ── */
    saveBooks: function () {
        try {
            localStorage.setItem(BOOKS_KEY, JSON.stringify(this.books));
            return true;
        } catch (e) {
            toast("No hay espacio para guardar. Usa imagenes mas pequenas o borra algun libro.", 8000);
            return false;
        }
    },
    scheduleSave: function () {
        var self = this;
        clearTimeout(this.saveTimer);
        this.saveTimer = setTimeout(function () { self.saveTimer = null; self.saveBooks(); }, 500);
    },
    flush: function () {
        if (!this.saveTimer) return;
        clearTimeout(this.saveTimer);
        this.saveTimer = null;
        this.saveBooks();
    },

    /* ── Seccion ── */
    enter: function () { this.filter = ""; this.renderHome(); },
    leave: function () { this.setBackdrop(""); },
    setFilter: function (text) { this.filter = text; this.index = 0; this.renderHome(); },
    visible: function () {
        var q = normalize(this.filter);
        if (!q) return this.books;
        return this.books.filter(function (b) { return normalize(b.title + " " + b.description).includes(q); });
    },
    currentBook: function () { return this.visible()[this.index] || null; },

    /* ── Fondo ── */
    setBackdrop: function (url) {
        if (this.backdropUrl === url) return;
        this.backdropUrl = url;
        var layers = [$("backdrop-a"), $("backdrop-b")];
        this.layer ^= 1;
        var on = layers[this.layer], off = layers[this.layer ^ 1];
        if (url) { on.style.backgroundImage = cssUrl(url); on.classList.add("show"); }
        else on.classList.remove("show");
        off.classList.remove("show");
    },

    /* ── Inicio de Escritura ── */
    renderHome: function () {
        var list = this.visible();
        var empty = $("writing-empty"), content = $("writing-content");
        if (!this.books.length) empty.innerHTML = "Aun no tienes libros.<br>Toca + para crear el primero.";
        else empty.textContent = "Sin resultados";
        empty.hidden = list.length > 0;
        content.hidden = list.length === 0;
        if (!list.length) { this.setBackdrop(""); return; }
        this.index = Math.min(this.index, list.length - 1);
        var pager = $("book-pager");
        var self = this;
        pager.replaceChildren.apply(pager, list.map(function (b) { return self.slideEl(b); }));
        requestAnimationFrame(function () { pager.scrollLeft = self.index * pager.clientWidth; });
        this.renderDots(); this.renderNotes();
        this.setBackdrop(list[this.index].background);
    },

    coverEl: function (book) {
        var self = this;
        var cover = el("div", "book-cover");
        cover.setAttribute("role", "button");
        cover.setAttribute("tabindex", "0");
        cover.setAttribute("aria-label", "Abrir " + (book.title || "libro"));
        if (book.cover) {
            var img = new Image();
            img.alt = "";
            img.src = book.cover;
            cover.append(img);
        } else {
            cover.classList.add("no-cover");
            cover.innerHTML = icon("book");
        }
        cover.addEventListener("click", function () { self.openBookSections(book.id); });
        cover.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                self.openBookSections(book.id);
            }
        });
        return cover;
    },

    slideEl: function (book) {
        var self = this;
        var slide = el("article", "book-slide");
        var card = el("div", "book-card");
        if (book.color) {
            card.style.setProperty("--bk-accent", book.color);
        }

        /* Cubierta con lomo realista y relieve editorial */
        var cover = this.coverEl(book);

        /* Información estructurada del libro */
        var info = el("div", "book-info");

        /* Fila superior: badge contextual y botón de ajustes integrado */
        var top = el("div", "book-info-top");
        var pageCount = (book.pages && book.pages.length) ? book.pages.length : 1;
        var badge = el("div", "book-badge");
        var badgeText = pageCount + (pageCount === 1 ? " hoja" : " hojas");
        if (book.characters && book.characters.length) {
            badgeText += " · " + book.characters.length + (book.characters.length === 1 ? " pers." : " pers.");
        }
        badge.innerHTML = '<svg class="icon badge-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg><span>' + badgeText + '</span>';

        var settingsBtn = el("button", "book-settings-btn");
        settingsBtn.type = "button";
        settingsBtn.setAttribute("aria-label", "Ajustes de " + (book.title || "libro"));
        settingsBtn.innerHTML = icon("settings");
        settingsBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            self.openForm(book);
        });
        top.append(badge, settingsBtn);

        /* Título del libro */
        var title = el("h2", "book-title", book.title || "Sin título");

        /* Descripción */
        var desc = el("p", "book-desc");
        if (book.description && book.description.trim()) {
            desc.textContent = book.description;
        } else {
            desc.classList.add("empty-desc");
            desc.textContent = "Sin descripción todavía...";
        }

        /* Botón de editar principal dentro de la tarjeta */
        var footer = el("div", "book-info-footer");
        var editBtn = el("button", "book-edit-btn");
        editBtn.type = "button";
        editBtn.setAttribute("aria-label", "Editar libro " + (book.title || ""));
        editBtn.innerHTML = '<svg class="icon edit-btn-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg><span>Editar</span>';
        editBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            self.openBookSections(book.id);
        });
        footer.append(editBtn);

        info.append(top, title, desc, footer);
        card.append(cover, info);
        slide.append(card);
        return slide;
    },

    renderDots: function () {
        var box = $("book-dots");
        box.replaceChildren();
        var total = this.visible().length;
        if (total < 2) return;
        if (total > 9) { box.append(el("span", "dots-count", this.index + 1 + " / " + total)); return; }
        var self = this;
        for (var i = 0; i < total; i++) {
            (function (i) {
                var dot = el("button", "dot");
                dot.type = "button";
                dot.setAttribute("aria-label", "Libro " + (i + 1));
                if (i === self.index) dot.setAttribute("aria-current", "true");
                dot.addEventListener("click", function () {
                    var p = $("book-pager");
                    p.scrollTo({ left: i * p.clientWidth, behavior: "smooth" });
                });
                box.append(dot);
            })(i);
        }
    },

    onPagerScroll: function () {
        var self = this;
        cancelAnimationFrame(this.scrollFrame);
        this.scrollFrame = requestAnimationFrame(function () {
            var pager = $("book-pager"), width = pager.clientWidth, list = self.visible();
            if (!width || !list.length) return;
            var i = Math.max(0, Math.min(list.length - 1, Math.round(pager.scrollLeft / width)));
            if (i === self.index) return;
            self.index = i; self.renderDots(); self.renderNotes();
            self.setBackdrop(list[i].background);
        });
    },

    /* ── Apuntes ── */
    renderNotes: function () {
        var list = $("note-list");
        list.replaceChildren();
        var book = this.currentBook();
        if (!book) return;
        var self = this;
        book.notes.forEach(function (note) {
            var item = el("li", "note-item");
            item.classList.toggle("done", !!note.done);
            var check = el("button", "note-check");
            check.type = "button";
            check.setAttribute("aria-pressed", String(!!note.done));
            check.setAttribute("aria-label", "Marcar apunte");
            check.innerHTML = icon("check");
            check.addEventListener("click", function () { note.done = !note.done; self.saveBooks(); self.renderNotes(); });
            var remove = el("button", "note-remove");
            remove.type = "button";
            remove.setAttribute("aria-label", "Borrar apunte");
            remove.innerHTML = icon("close");
            remove.addEventListener("click", function () {
                item.classList.add("removing");
                setTimeout(function () {
                    book.notes = book.notes.filter(function (o) { return o.id !== note.id; });
                    self.saveBooks();
                    self.renderNotes();
                }, 220);
            });
            item.append(check, el("span", "note-text", note.text), remove);
            list.append(item);
        });
    },

    addNote: function (text) {
        var book = this.currentBook();
        if (!book || !text) return;
        book.notes.push({ id: uid(), text: text, done: false });
        this.saveBooks(); this.renderNotes();
    },

    /* ── Formulario del libro ── */
    openForm: function (book) {
        this.formBook = book || null;
        this.draft = {
            cover: book ? book.cover : "", background: book ? book.background : "",
            color: book ? book.color : DEFAULT_BOOK_COLOR
        };
        $("book-form-title").textContent = book ? "Editar libro" : "Nuevo libro";
        $("book-title").value = book ? book.title : "";
        $("book-desc").value = book ? book.description : "";
        $("book-delete").hidden = !book;
        this.paintPickers();
        this.renderBookColors();
        $("book-overlay").hidden = false;
        if (!book) setTimeout(function () { $("book-title").focus(); }, 60);
    },
    renderBookColors: function () {
        var d = this.draft, box = $("book-color-swatches");
        box.replaceChildren();
        var buttons = [];
        var custom = el("label", "cswatch cswatch-custom");
        var input = document.createElement("input");
        input.type = "color";
        input.setAttribute("aria-label", "Elegir otro color");
        var mark = function () {
            var cur = d.color.toLowerCase(), isPreset = false;
            buttons.forEach(function (b) {
                var on = b.dataset.color === cur;
                if (on) isPreset = true;
                b.setAttribute("aria-pressed", String(on));
            });
            custom.classList.toggle("on", !isPreset);
            custom.style.setProperty("--c", isPreset ? "transparent" : cur);
            input.value = cur;
        };
        BOOK_COLORS.forEach(function (hex) {
            var b = el("button", "cswatch");
            b.type = "button";
            b.dataset.color = hex;
            b.style.setProperty("--c", hex);
            b.setAttribute("aria-label", "Color " + hex);
            b.addEventListener("click", function () { d.color = hex; mark(); });
            buttons.push(b);
            box.append(b);
        });
        input.addEventListener("input", function () { d.color = input.value; mark(); });
        custom.append(input);
        box.append(custom);
        mark();
    },
    closeForm: function () {
        var el = $("book-overlay");
        if (!el || el.hidden) return;
        el.classList.add("closing");
        var self = this;
        setTimeout(function () {
            el.hidden = true;
            el.classList.remove("closing");
            self.formBook = null;
        }, 220);
    },
    paintPickers: function () {
        var self = this;
        [["cover-picker", "cover-clear", self.draft.cover],
        ["bg-picker", "bg-clear", self.draft.background]].forEach(function (arr) {
            var pid = arr[0], cid = arr[1], url = arr[2];
            var picker = $(pid);
            picker.style.backgroundImage = url ? cssUrl(url) : "";
            picker.classList.toggle("has-image", !!url);
            $(cid).hidden = !url;
        });
    },
    pickImage: async function (input, key, options) {
        var file = input.files && input.files[0];
        input.value = "";
        if (!file) return;
        try { this.draft[key] = await imageToDataUrl(file, options); this.paintPickers(); }
        catch (e) { toast("No se pudo leer esa imagen. Prueba con otra (JPG o PNG)."); }
    },
    submitForm: function () {
        var title = $("book-title").value.trim();
        if (!title) { $("book-title").focus(); return; }
        var description = $("book-desc").value.trim();
        var book = this.formBook, before = book && Object.assign({}, book);
        if (book) {
            Object.assign(book, { title: title, description: description, cover: this.draft.cover, background: this.draft.background, color: this.draft.color });
        } else {
            this.books.push({
                id: uid(), title: title, description: description,
                cover: this.draft.cover, background: this.draft.background, color: this.draft.color,
                notes: [], pages: [newPage()], draft: newDraft(), characters: [], prologue: newPrologue()
            });
            this.filter = ""; $("search-input").value = ""; this.index = this.books.length - 1;
        }
        if (!this.saveBooks()) {
            if (book) Object.assign(book, before); else this.books.pop();
            return;
        }
        this.closeForm(); this.renderHome();
    },
    deleteFormBook: async function () {
        var book = this.formBook;
        if (!book) return;
        if (!(await confirmDialog("Borrar este libro y todas sus hojas?"))) return;
        this.books = this.books.filter(function (o) { return o.id !== book.id; });
        this.index = Math.max(0, Math.min(this.index, this.visible().length - 1));
        this.saveBooks(); this.closeForm(); this.renderHome();
    },

    /* ══════════════════════════════════════════════════════════
       PANTALLA DE SECCIONES DEL LIBRO
       ══════════════════════════════════════════════════════════ */
    applyBookPalette: async function (book) {
        var el = $("book-sections");
        if (!el || !book) return;

        var palette = await extractPastelPalette(book.color ? null : book.cover, book.color);
        if (this.sectionsBook && this.sectionsBook.id === book.id) {
            el.style.setProperty("--bsec-primary", palette.primary);
            el.style.setProperty("--bsec-secondary", palette.secondary);
            el.style.setProperty("--bsec-bg", palette.bg);
            el.style.setProperty("--bsec-card", palette.card);
            el.style.setProperty("--bsec-header", palette.header);
            el.style.setProperty("--bsec-line", palette.line);
            el.style.setProperty("--bk", palette.primary);
            var view = el.querySelector(".bk-view");
            if (view) view.style.setProperty("--bk", palette.primary);
        }
    },

    openBookSections: function (bookId) {
        var book = this.books.find(function (b) { return b.id === bookId; });
        if (!book) return;
        this.sectionsBook = book;
        this.bookSpread[book.id] = 0;               /* el libro se ve cerrado, con su portada */
        $("bsec-title").textContent = book.title;
        $("book-sections").classList.remove("closing");
        $("book-sections").hidden = false;
        this.applyBookPalette(book);
        this.renderBsecTabs();
        this.renderBsecContent();
    },

    closeBookSections: function () {
        var el = $("book-sections");
        if (!el || el.hidden) return;
        el.classList.add("closing");
        var self = this;
        setTimeout(function () {
            el.hidden = true;
            el.classList.remove("closing");
            el.style.removeProperty("--bsec-primary");
            el.style.removeProperty("--bsec-secondary");
            el.style.removeProperty("--bsec-bg");
            el.style.removeProperty("--bsec-card");
            el.style.removeProperty("--bsec-header");
            el.style.removeProperty("--bsec-line");
            el.style.removeProperty("--bk");
            self.sectionsBook = null;
            self.renderHome();
        }, 240);
    },

    renderBsecTabs: function () {
        var self = this;
        ["libro", "borrador", "personajes", "prologo"].forEach(function (tab) {
            var btn = $("bsec-tab-" + tab);
            if (btn) btn.setAttribute("aria-selected", tab === self.sectionsTab ? "true" : "false");
        });
    },

    switchBsecTab: function (tab) {
        this.sectionsTab = tab;
        this.renderBsecTabs();
        this.renderBsecContent();
    },

    renderBsecContent: function () {
        var content = $("bsec-content");
        content.replaceChildren();
        var book = this.sectionsBook;
        if (!book) return;
        switch (this.sectionsTab) {
            case "libro": this.renderLibroContent(content, book); break;
            case "borrador": this.renderBorradorContent(content, book); break;
            case "personajes": this.renderPersonajesContent(content, book); break;
            case "prologo": this.renderPrologoContent(content, book); break;
        }
    },

    /* ══════════════════════════════════════════════════════════
       LIBRO ABIERTO: hojas que se pasan en 3D (solo lectura)
       Las hojas se dibujan al mismo ancho que en el editor y se
       reducen, así el texto cae en los mismos renglones.
       ══════════════════════════════════════════════════════════ */
    bookSpread: {},   /* hoja en la que va cada libro (id -> nº de hojas pasadas) */

    renderLibroContent: function (container, book) {
        var self = this;
        var pages = book.pages;
        var leaves = 2 + Math.ceil(pages.length / 2);          /* portada + hojas de a dos caras + contraportada */

        /* tamaño de una página (igual al del editor) y escala para que quepan dos en pantalla */
        var We = Math.min(window.innerWidth, 480) * 0.88;
        var He = Math.max(320, window.innerHeight - 134);
        var availW = Math.min(container.clientWidth - 44, 440);
        var availH = (container.clientHeight || window.innerHeight) - 32 - 170;
        /* página más ancha que la del editor (proporción 0.62): el contenido se reduce para
           entrar completo a lo alto y queda centrado, como el margen de un libro real */
        var ph = Math.min(availW / 2 * 0.9 / 0.62, availH);
        ph = Math.max(ph, 150);
        var pw = ph * 0.62;
        var k = ph / He;
        var ox = Math.max(0, (pw - We * k) / 2);

        var view = el("div", "bk-view");
        var activePrimary = $("book-sections") ? $("book-sections").style.getPropertyValue("--bsec-primary") : "";
        view.style.setProperty("--bk", activePrimary || book.color || DEFAULT_BOOK_COLOR);
        var shift = el("div", "bk-shift");
        var stage = el("div", "bk-stage");
        shift.style.width = stage.style.width = 2 * pw + "px";
        shift.style.height = stage.style.height = ph + "px";
        stage.style.setProperty("--k", String(k));
        stage.style.setProperty("--ox", ox + "px");
        stage.style.setProperty("--rw", We + "px");
        stage.style.setProperty("--rh", He + "px");

        var plateL = el("div", "bk-plate bk-plate-l"), plateR = el("div", "bk-plate bk-plate-r");
        stage.append(plateL, plateR);

        /* contenido de una página (solo lectura) */
        var pageContent = function (page, number) {
            var box = el("div", "rd-scale");
            var body = el("div", "rd-body");
            ((page && page.blocks) || []).forEach(function (bl) {
                body.append(el("div", "rd-b " + bl.type, bl.text || " "));
            });
            box.append(body, el("div", "rd-num", page ? String(number) : ""));
            return box;
        };

        var leafEls = [];
        for (var i = 0; i < leaves; i++) {
            var leaf = el("div", "bk-leaf");
            var front = el("div", "bk-face bk-front");
            var back = el("div", "bk-face bk-back");
            if (i === leaves - 1) {                     /* contraportada: por fuera solo el color */
                front.classList.add("bk-endpaper");
                back.classList.add("bk-backcover");
                leaf.dataset.filled = "1";
            } else if (i === 0) {
                front.classList.add("bk-cover");
                if (book.cover) { var ci = new Image(); ci.alt = ""; ci.src = book.cover; front.append(ci); }
                else { front.classList.add("no-cover"); front.append(el("span", "bk-cover-title", book.title)); }
                back.classList.add("bk-endpaper");
                leaf.dataset.filled = "1";
            }
            leaf.append(front, back);
            stage.append(leaf);
            leafEls.push(leaf);
        }
        shift.append(stage);

        var fill = function (i) {
            var leaf = leafEls[i];
            if (!leaf || leaf.dataset.filled) return;
            leaf.dataset.filled = "1";
            var fi = 2 * (i - 1), bi = fi + 1;
            leaf.children[0].append(pageContent(pages[fi], fi + 1));
            leaf.children[1].append(pageContent(pages[bi], bi + 1));
        };

        /* controles y datos debajo del libro */
        var nav = el("div", "bk-nav");
        var prev = el("button", "bk-nav-btn"); prev.type = "button"; prev.setAttribute("aria-label", "Hoja anterior"); prev.innerHTML = icon("chevLeft");
        var next = el("button", "bk-nav-btn"); next.type = "button"; next.setAttribute("aria-label", "Hoja siguiente"); next.innerHTML = icon("chevRight");
        var label = el("span", "bk-label");
        nav.append(prev, label, next);

        var wordCount = pages.reduce(function (acc, p) {
            return acc + p.blocks.reduce(function (a, b) { return a + (b.text.split(/\s+/).filter(Boolean).length); }, 0);
        }, 0);
        var info = el("div", "bk-info");
        info.append(el("p", "bsec-stat", pages.length + (pages.length === 1 ? " hoja" : " hojas") + " · " + wordCount + " palabras aprox."));
        var openBtn = el("button", "bsec-open-btn", "Abrir editor");
        openBtn.type = "button";
        openBtn.addEventListener("click", function () { self.openEditor(book.id, "pages"); });
        info.append(openBtn);

        view.append(shift, nav, info);
        container.append(view);

        /* estado: cuántas hojas están pasadas (0 = cerrado, leaves = cerrado por detrás) */
        var s = Math.max(0, Math.min(leaves, this.bookSpread[book.id] || 0));
        var active = -1;

        var layout = function () {
            self.bookSpread[book.id] = s;
            leafEls.forEach(function (leaf, i) {
                var done = i < s;
                leaf.style.transform = "rotateY(" + (done ? -180 : 0) + "deg)";
                leaf.style.zIndex = i === active ? leaves + 5 : (done ? i + 1 : leaves - i);
                leaf.classList.toggle("turning", i === active);
            });
            shift.style.transform = "translateX(" + (s === 0 ? -pw / 2 : s === leaves ? pw / 2 : 0) + "px)";
            /* la tapa de un lado solo existe mientras ese lado tiene hojas */
            plateL.style.opacity = s === 0 ? "0" : "1";
            plateR.style.opacity = s === leaves ? "0" : "1";
            for (var d = -2; d <= 2; d++) fill(s + d);
            var leftN = s >= 2 ? 2 * (s - 1) : 0;
            var rightN = s >= 1 && 2 * s - 1 <= pages.length ? 2 * s - 1 : 0;
            var nums = [];
            if (leftN && leftN <= pages.length) nums.push(leftN);
            if (rightN) nums.push(rightN);
            label.textContent = s === 0 ? "Portada"
                : s === leaves ? "Contraportada"
                    : nums.length ? nums.join(" – ") + " / " + pages.length : "Fin";
            prev.disabled = s === 0;
            next.disabled = s === leaves;
        };

        var go = function (to) {
            to = Math.max(0, Math.min(leaves, to));
            if (to === s) { active = -1; layout(); return; }
            active = to > s ? s : s - 1;           /* la hoja que gira pasa por encima */
            s = to;
            layout();
            setTimeout(function () { active = -1; leafEls.forEach(function (lf, i) { lf.style.zIndex = i < s ? i + 1 : leaves - i; lf.classList.remove("turning"); }); }, 760);
        };

        prev.addEventListener("click", function () { go(s - 1); });
        next.addEventListener("click", function () { go(s + 1); });

        /* arrastrar o tocar para pasar la hoja */
        var drag = null;
        shift.addEventListener("pointerdown", function (e) {
            var rect = shift.getBoundingClientRect();
            var right = e.clientX >= rect.left + rect.width / 2;
            if ((right && s >= leaves) || (!right && s <= 0)) return;
            drag = { x0: e.clientX, right: right, idx: right ? s : s - 1, p: 0, moved: false };
            shift.setPointerCapture(e.pointerId);
        });
        shift.addEventListener("pointermove", function (e) {
            if (!drag) return;
            var dx = e.clientX - drag.x0;
            if (Math.abs(dx) > 6) drag.moved = true;
            if (!drag.moved) return;
            var p = Math.max(0, Math.min(1, (drag.right ? -dx : dx) / pw));
            drag.p = p;
            var lf = leafEls[drag.idx];
            lf.style.transition = "none";
            lf.style.zIndex = leaves + 5;
            lf.classList.add("turning");
            lf.style.transform = "rotateY(" + (drag.right ? -180 * p : -180 + 180 * p) + "deg)";
        });
        var endDrag = function () {
            if (!drag) return;
            var d = drag; drag = null;
            var lf = leafEls[d.idx];
            lf.style.transition = "";
            if (!d.moved) { go(d.right ? s + 1 : s - 1); return; }     /* toque */
            if (d.p > 0.28) {
                active = d.idx; s = d.right ? d.idx + 1 : d.idx; layout();
                setTimeout(function () { active = -1; layout(); }, 760);
            }
            else { active = d.idx; layout(); setTimeout(function () { active = -1; layout(); }, 760); }
        };
        shift.addEventListener("pointerup", endDrag);
        shift.addEventListener("pointercancel", endDrag);

        /* primera vez: sin animación */
        stage.classList.add("instant");
        shift.classList.add("instant");
        layout();
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                stage.classList.remove("instant"); shift.classList.remove("instant");
            });
        });
    },

    renderBorradorContent: function (container, book) {
        var self = this;
        var totalWords = book.draft.sections.reduce(function (acc, s) { return acc + self._countWords(s.text); }, 0);

        var banner = el("div", "draft-folio-header");
        var totalBadge = el("span", "draft-total-badge", totalWords + " pal.");
        banner.append(
            el("h4", "draft-folio-title", "Plan de trama"),
            totalBadge
        );
        container.append(banner);

        var wrap = el("div", "draft-sections");
        var SUB_HINTS = {
            idea: "Premisa y motivación",
            inicio: "Punto de partida y llamado",
            desarrollo: "Eventos y conflicto",
            climax: "Punto de máxima tensión",
            desenlace: "Resolución y cierre"
        };
        var ROMAN_STEPS = ["01", "02", "03", "04", "05"];
        DRAFT_SECTIONS.forEach(function (def, i) {
            var section = book.draft.sections.find(function (s) { return s.id === def.id; });
            var text = section ? section.text : "";
            var card = el("div", "draft-section");

            var header = el("div", "draft-section-header");
            var leftGroup = el("div", "draft-header-left");
            var stepNum = el("span", "draft-step-num", ROMAN_STEPS[i] || ("0" + (i + 1)));
            var labelBox = el("div", "draft-label-box");
            var label = el("span", "draft-section-label", def.label);
            var hint = el("span", "draft-section-hint", SUB_HINTS[def.id] || "Estructura");
            labelBox.append(label, hint);
            leftGroup.append(stepNum, labelBox);

            var wc = el("span", "draft-word-count", self._countWords(text) + " pal.");
            header.append(leftGroup, wc);

            var body = el("div", "draft-section-body");
            var area = el("textarea");
            area.value = text;
            area.setAttribute("aria-label", def.label);
            area.addEventListener("input", function () {
                if (section) section.text = area.value;
                wc.textContent = self._countWords(area.value) + " pal.";
                var curTotal = book.draft.sections.reduce(function (acc, s) { return acc + self._countWords(s.text); }, 0);
                totalBadge.textContent = curTotal + " pal.";
                autosize(area);
                self.scheduleSave();
            });
            area.addEventListener("focus", function () {
                autosize(area);
                card.classList.add("focused");
            });
            area.addEventListener("blur", function () {
                card.classList.remove("focused");
            });
            body.append(area);
            card.append(header, body);
            wrap.append(card);
            setTimeout(function () { autosize(area); }, 0);
        });
        container.append(wrap);
    },

    renderPersonajesContent: function (container, book) {
        var self = this;
        var totalChars = book.characters ? book.characters.length : 0;

        var header = el("div", "char-dossier-bar");
        var titleGroup = el("div", "char-dossier-info");
        titleGroup.append(
            el("h4", "char-dossier-title", "Elenco"),
            el("p", "char-dossier-sub", totalChars === 0 ? "Sin personajes" : totalChars + (totalChars === 1 ? " personaje" : " personajes"))
        );
        var addBtn = el("button", "char-add-btn");
        addBtn.type = "button";
        addBtn.innerHTML = icon("plus") + '<span>Nuevo</span>';
        addBtn.addEventListener("click", function () { self.openCharacterDetail(null, book); });
        header.append(titleGroup, addBtn);
        container.append(header);

        if (!totalChars) {
            var empty = el("div", "char-empty-folio");
            var stamp = el("div", "char-empty-stamp");
            stamp.innerHTML = '<svg viewBox="0 0 48 48" class="char-empty-svg" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="24" cy="18" r="9"/><path d="M8 40c0-8.8 7.2-16 16-16s16 7.2 16 16"/><path d="M34 10l6 6M40 10l-6 6" stroke-width="2"/></svg>';
            empty.append(stamp);
            var createFirstBtn = el("button", "char-empty-create-btn", "Crear personaje");
            createFirstBtn.type = "button";
            createFirstBtn.addEventListener("click", function () { self.openCharacterDetail(null, book); });
            empty.append(createFirstBtn);
            container.append(empty);
            return;
        }

        var list = el("div", "idcard-list");
        book.characters.forEach(function (ch, i) {
            var data = charCardData(ch, i);
            var slot = el("div", "idcard-slot");
            slot.style.setProperty("--accent", data.accent);
            slot.tabIndex = 0;
            slot.setAttribute("role", "button");
            slot.setAttribute("aria-label", "Editar personaje " + (ch.name || "sin nombre"));

            var clip = el("div", "idcard-slot-clip");
            var badge = el("div", "idcard-slot-badge");
            badge.append(
                el("span", "idcard-slot-num", "#" + (i < 9 ? "0" + (i + 1) : (i + 1))),
                el("span", "idcard-slot-role", ch.role || "Personaje")
            );
            slot.append(clip, badge, buildIdCard(data, book.title));
            var open = function () { self.openCharacterDetail(ch, book); };
            slot.addEventListener("click", open);
            slot.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
            list.append(slot);
        });
        container.append(list);
    },

    renderPrologoContent: function (container, book) {
        var self = this;
        var pages = book.prologue ? book.prologue.pages : [];
        var hasContent = pages.some(function (p) { return p.blocks.some(function (b) { return b.text.trim(); }); });

        var wordCount = pages.reduce(function (acc, p) {
            return acc + p.blocks.reduce(function (a, b) { return a + (b.text.split(/\s+/).filter(Boolean).length); }, 0);
        }, 0);

        var allTexts = [];
        for (var pIdx = 0; pIdx < pages.length; pIdx++) {
            for (var bIdx = 0; bIdx < pages[pIdx].blocks.length; bIdx++) {
                var t = pages[pIdx].blocks[bIdx].text.trim();
                if (t) allTexts.push(t);
            }
        }
        var fullText = allTexts.join(" ");
        var words = fullText.split(/\s+/).filter(Boolean);
        var lastText = words.length > 100 ? "… " + words.slice(-100).join(" ") : fullText;

        var wrap = el("div", "prologue-folio-showcase");

        /* Cabecera limpia */
        var header = el("div", "prologue-folio-header");
        var title = el("h3", "prologue-book-title", book.title || "Sin título");
        var metaLine = el("p", "prologue-meta-line",
            (pages.length || 1) + (pages.length === 1 ? " hoja" : " hojas") +
            " · " + wordCount + " pal." +
            " · " + (hasContent ? "En redacción" : "En blanco")
        );
        header.append(title, metaLine);

        /* Vista previa del prólogo */
        var excerptPlate = el("div", "prologue-excerpt-plate");
        if (hasContent && lastText) {
            var excerptBody = el("p", "prologue-excerpt-text", lastText);
            excerptPlate.append(excerptBody);
        } else {
            var emptyPlate = el("div", "prologue-empty-notice");
            emptyPlate.innerHTML = '<svg viewBox="0 0 48 48" class="char-empty-svg" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 10h24v28H12z"/><path d="M18 18h12M18 24h12M18 30h8"/></svg>';
            excerptPlate.append(emptyPlate);
        }

        /* Botón de acción principal */
        var actions = el("div", "prologue-action-row");
        var openBtn = el("button", "prologue-launch-btn");
        openBtn.type = "button";
        openBtn.innerHTML = '<span class="prologue-btn-icon">' + icon("pencil") + '</span><span>' + (hasContent ? "Continuar escribiendo prólogo" : "Abrir editor de prólogo") + '</span>';
        openBtn.addEventListener("click", function () { self.openEditor(book.id, "prologue"); });
        actions.append(openBtn);

        wrap.append(header, excerptPlate, actions);
        container.append(wrap);
    },

    _countWords: function (text) {
        return text.trim() ? text.trim().split(/\s+/).length : 0;
    },

    /* ══════════════════════════════════════════════════════════
       PERSONAJES & TARJETA DE PRESENTACIÓN
       ══════════════════════════════════════════════════════════ */
    openCharacterDetail: function (ch, book) {
        this.charEditing = ch || null;
        this.charBook = book;
        var idx = ch ? book.characters.indexOf(ch) : book.characters.length;
        var col = charColors(ch || { id: "" }, idx);
        if (!ch) col.accent = CHAR_ACCENTS[idx % CHAR_ACCENTS.length];
        this.charDraft = ch
            ? {
                id: ch.id, name: ch.name, role: ch.role, birth: ch.birth || "",
                traits: (ch.traits || []).map(function (t) { return { id: t.id, text: t.text }; }),
                sketch: ch.sketch || "", accent: col.accent, paper: col.paper,
                emblem: ch.emblem || "bow", emblemImg: ch.emblemImg || "", sigStyle: ch.sigStyle || "0", sigImg: ch.sigImg || ""
            }
            : {
                id: uid(), name: "", role: "", birth: "", traits: [], sketch: "", accent: col.accent, paper: col.paper,
                emblem: "bow", emblemImg: "", sigStyle: "0", sigImg: ""
            };
        $("char-name").value = this.charDraft.name;
        $("char-role").value = this.charDraft.role;
        $("char-birth").value = this.charDraft.birth;
        $("char-delete").hidden = !ch;
        $("char-trait").value = "";
        this.renderTraits();
        this.renderCharPreview();
        this.renderSwatches();
        this.renderCharOptions();
        this.renderCharLive();
        $("char-overlay").hidden = false;
        setTimeout(function () { $("char-name").focus(); }, 60);
    },

    /* Colores del carnet: fila de muestras + color libre */
    renderSwatches: function () {
        var self = this, d = this.charDraft;
        if (!d) return;
        [["char-accent-swatches", CHAR_ACCENTS, "accent"], ["char-paper-swatches", CHAR_PAPERS, "paper"]].forEach(function (cfg) {
            var box = $(cfg[0]), list = cfg[1], key = cfg[2];
            box.replaceChildren();
            var buttons = [];
            var custom = el("label", "cswatch cswatch-custom");
            var input = document.createElement("input");
            input.type = "color";
            input.setAttribute("aria-label", "Elegir otro color");

            var mark = function () {
                var cur = d[key].toLowerCase(), isPreset = false;
                buttons.forEach(function (b) {
                    var on = b.dataset.color === cur;
                    if (on) isPreset = true;
                    b.setAttribute("aria-pressed", String(on));
                });
                custom.classList.toggle("on", !isPreset);
                custom.style.setProperty("--c", isPreset ? "transparent" : cur);
                input.value = /^#[0-9a-f]{6}$/i.test(cur) ? cur : "#ffffff";
            };

            list.forEach(function (hex) {
                var b = el("button", "cswatch");
                b.type = "button";
                b.dataset.color = hex;
                b.style.setProperty("--c", hex);
                b.setAttribute("aria-label", "Color " + hex);
                b.addEventListener("click", function () { d[key] = hex; mark(); self.renderCharLive(); });
                buttons.push(b);
                box.append(b);
            });
            input.addEventListener("input", function () { d[key] = input.value; mark(); self.renderCharLive(); });
            custom.append(input);
            box.append(custom);
            mark();
        });
    },

    /* Filas de iconitos y firmas */
    renderCharOptions: function () {
        var self = this, d = this.charDraft;
        if (!d) return;

        var emb = $("char-emblems");
        emb.replaceChildren();
        var pick = function (btn, on, fn) {
            btn.type = "button";
            btn.setAttribute("aria-pressed", String(on));
            btn.addEventListener("click", function () { fn(); self.renderCharOptions(); self.renderCharLive(); });
            return btn;
        };
        EMBLEMS.forEach(function (e) {
            var b = el("button", "opt-btn opt-emb");
            b.setAttribute("aria-label", e.label);
            if (e.id === "none") { b.classList.add("opt-none"); b.append(el("b", "", "Sin")); }
            else {
                var ico = el("i", "emb-ico");
                ico.style.setProperty("--emb", 'url("' + emblemUri(e.id) + '")');
                b.append(ico);
            }
            emb.append(pick(b, d.emblem === e.id, function () { d.emblem = e.id; }));
        });
        if (d.emblemImg) {
            var cb = el("button", "opt-btn opt-emb");
            cb.setAttribute("aria-label", "Mi dibujo");
            var cico = el("i", "emb-ico");
            cico.style.setProperty("--emb", 'url("' + d.emblemImg + '")');
            cb.append(cico);
            emb.append(pick(cb, d.emblem === "custom", function () { d.emblem = "custom"; }));
        }
        var eDraw = el("button", "opt-btn opt-draw");
        eDraw.type = "button";
        eDraw.innerHTML = icon("pencil") + "<b>Dibujar</b>";
        eDraw.addEventListener("click", function () { self.openMini("emblem"); });
        emb.append(eDraw);

        var sig = $("char-sigs");
        sig.replaceChildren();
        SIG_STYLES.forEach(function (st) {
            var b = el("button", "opt-btn opt-sig");
            b.setAttribute("aria-label", "Firma " + st.label);
            b.append(el("b", "sig-sample s" + st.id, sigText(d.name || $("char-name").value || "Firma", st.id) || "Firma"));
            sig.append(pick(b, d.sigStyle === st.id, function () { d.sigStyle = st.id; }));
        });
        if (d.sigImg) {
            var sb = el("button", "opt-btn opt-sig");
            sb.setAttribute("aria-label", "Mi firma dibujada");
            var simg = new Image(); simg.alt = ""; simg.src = d.sigImg;
            sb.append(simg);
            sig.append(pick(sb, d.sigStyle === "draw", function () { d.sigStyle = "draw"; }));
        }
        var sDraw = el("button", "opt-btn opt-draw");
        sDraw.type = "button";
        sDraw.innerHTML = icon("pencil") + "<b>Dibujar</b>";
        sDraw.addEventListener("click", function () { self.openMini("sig"); });
        sig.append(sDraw);
    },

    /* Mini lienzo para dibujar el iconito o la firma (fondo transparente) */
    mini: null,

    openMini: function (kind) {
        var cv = $("mini-canvas"), emblem = kind === "emblem";
        cv.width = emblem ? 320 : 480;
        cv.height = emblem ? 240 : 160;
        cv.className = "mini-canvas " + kind;
        var ctx = cv.getContext("2d");
        ctx.clearRect(0, 0, cv.width, cv.height);
        this.mini = { kind: kind, ctx: ctx, hist: [ctx.getImageData(0, 0, cv.width, cv.height)], drawing: false, size: 1, last: null };
        $("mini-title").textContent = emblem ? "Dibuja tu iconito" : "Dibuja tu firma";
        $("mini-hint").textContent = emblem
            ? "Hazlo simple y con trazo grueso: se verá pequeño y toma el color del personaje."
            : "Firma con el dedo dentro del recuadro.";
        this.markMiniSize();
        $("mini-overlay").hidden = false;
    },

    markMiniSize: function () {
        var m = this.mini;
        document.querySelectorAll(".mini-size").forEach(function (b) {
            b.setAttribute("aria-pressed", String(m && Number(b.dataset.size) === m.size));
        });
    },

    miniWidth: function () {
        var t = this.mini.kind === "emblem" ? [10, 16, 24] : [4, 7, 11];
        return t[this.mini.size];
    },

    miniPos: function (e) {
        var cv = $("mini-canvas"), r = cv.getBoundingClientRect();
        return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
    },

    miniUndo: function () {
        var m = this.mini;
        if (!m || m.hist.length <= 1) return;
        m.hist.pop();
        m.ctx.putImageData(m.hist[m.hist.length - 1], 0, 0);
    },

    miniClear: function () {
        var m = this.mini, cv = $("mini-canvas");
        if (!m) return;
        m.ctx.clearRect(0, 0, cv.width, cv.height);
        m.hist.push(m.ctx.getImageData(0, 0, cv.width, cv.height));
    },

    closeMini: function (save) {
        var m = this.mini, cv = $("mini-canvas");
        if (!m) return;
        if (save) {
            var w = cv.width, h = cv.height, px = m.ctx.getImageData(0, 0, w, h).data;
            var x0 = w, y0 = h, x1 = -1, y1 = -1;
            for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
                if (px[(y * w + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
            }
            if (x1 < 0) { toast("Dibuja algo primero."); return; }
            var sx = Math.max(0, x0 - 4), sy = Math.max(0, y0 - 4);
            var ow = Math.min(w, x1 + 5) - sx, oh = Math.min(h, y1 + 5) - sy;
            var out = document.createElement("canvas");
            out.width = ow; out.height = oh;
            out.getContext("2d").drawImage(cv, sx, sy, ow, oh, 0, 0, ow, oh);
            var url = out.toDataURL("image/png");
            if (this.charDraft) {
                if (m.kind === "emblem") { this.charDraft.emblemImg = url; this.charDraft.emblem = "custom"; }
                else { this.charDraft.sigImg = url; this.charDraft.sigStyle = "draw"; }
                this.renderCharOptions();
                this.renderCharLive();
            }
        }
        this.mini = null;
        var el = $("mini-overlay");
        if (el) {
            el.classList.add("closing");
            setTimeout(function () {
                el.hidden = true;
                el.classList.remove("closing");
            }, 200);
        }
    },

    /* Vista previa del carnet dentro del formulario */
    renderCharLive: function () {
        var box = $("char-live"), d = this.charDraft;
        if (!box || !d) return;
        var data = {
            id: d.id || "",
            name: $("char-name").value.trim(), role: $("char-role").value.trim(), birth: $("char-birth").value.trim(),
            issued: this.charEditing ? charIssued(this.charEditing) : fmtDate(new Date()),
            accent: d.accent, paper: d.paper, sketch: d.sketch,
            emblem: d.emblem, emblemImg: d.emblemImg, sigStyle: d.sigStyle, sigImg: d.sigImg
        };
        box.style.setProperty("--accent", d.accent);
        $("char-emblems").style.setProperty("--accent", d.accent);
        box.replaceChildren(buildIdCard(data, this.charBook ? this.charBook.title : ""));
    },

    closeCharacterDetail: function () {
        var el = $("char-overlay");
        if (!el || el.hidden) return;
        el.classList.add("closing");
        var self = this;
        setTimeout(function () {
            el.hidden = true;
            el.classList.remove("closing");
            self.charEditing = null;
            self.charDraft = null;
            self.charBook = null;
        }, 220);
    },

    saveCharacterDetail: function () {
        var name = $("char-name").value.trim();
        var role = $("char-role").value.trim();
        var birth = $("char-birth").value.trim();
        if (!name && !role && !this.charDraft.traits.length && !this.charDraft.sketch) {
            toast("Escribe al menos el nombre o algun dato del personaje.");
            return;
        }
        var book = this.charBook;
        if (!book) return;
        if (!Array.isArray(book.characters)) book.characters = [];
        var target = this.charEditing, previous = target && Object.assign({}, target);
        if (this.charEditing) {
            Object.assign(this.charEditing, {
                name: name, role: role, birth: birth, traits: this.charDraft.traits, sketch: this.charDraft.sketch,
                accent: this.charDraft.accent, paper: this.charDraft.paper, issued: charIssued(this.charEditing),
                emblem: this.charDraft.emblem, emblemImg: this.charDraft.emblemImg,
                sigStyle: this.charDraft.sigStyle, sigImg: this.charDraft.sigImg
            });
        } else {
            var newChar = {
                id: this.charDraft.id || uid(), name: name, role: role, birth: birth, traits: this.charDraft.traits, sketch: this.charDraft.sketch,
                accent: this.charDraft.accent, paper: this.charDraft.paper, issued: fmtDate(new Date()),
                emblem: this.charDraft.emblem, emblemImg: this.charDraft.emblemImg,
                sigStyle: this.charDraft.sigStyle, sigImg: this.charDraft.sigImg
            };
            book.characters.push(newChar);
            this.charEditing = newChar;
        }
        if (!this.saveBooks()) { // se deja el formulario abierto con los datos
            if (target) Object.assign(target, previous);
            else { book.characters.pop(); this.charEditing = null; }
            return;
        }
        this.closeCharacterDetail();
        this.renderBsecContent();
        toast("Personaje guardado");
    },

    deleteCharacter: async function () {
        var ch = this.charEditing;
        var book = this.charBook;
        if (!ch || !book) return;
        if (!(await confirmDialog("Eliminar al personaje " + (ch.name || "Sin nombre") + "?"))) return;
        book.characters = book.characters.filter(function (c) { return c.id !== ch.id; });
        this.saveBooks();
        this.closeCharacterDetail();
        this.renderBsecContent();
    },

    addTrait: function () {
        var input = $("char-trait");
        var text = input.value.trim();
        if (!text) return;
        if (this.charDraft) this.charDraft.traits.push({ id: uid(), text: text });
        input.value = "";
        this.renderTraits();
        input.focus();
    },

    removeTrait: function (traitId) {
        if (this.charDraft) this.charDraft.traits = this.charDraft.traits.filter(function (t) { return t.id !== traitId; });
        this.renderTraits();
    },

    renderTraits: function () {
        var list = $("traits-list");
        list.replaceChildren();
        if (!this.charDraft) return;
        var self = this;
        this.charDraft.traits.forEach(function (trait) {
            var chip = el("span", "trait-chip");
            chip.textContent = trait.text;
            var del = el("button", "trait-del");
            del.type = "button";
            del.setAttribute("aria-label", "Quitar rasgo");
            del.innerHTML = "&times;";
            del.addEventListener("click", function () { self.removeTrait(trait.id); });
            chip.append(del);
            list.append(chip);
        });
    },

    renderCharPreview: function () {
        var preview = $("char-preview");
        var clearBtn = $("char-clear-img");
        preview.replaceChildren();
        if (!this.charDraft) return;
        if (this.charDraft.sketch) {
            var img = new Image(); img.alt = "Boceto"; img.src = this.charDraft.sketch;
            preview.append(img);
            preview.classList.add("has-sketch");
            if (clearBtn) clearBtn.hidden = false;
        } else {
            preview.classList.remove("has-sketch");
            preview.append(el("span", "char-preview-empty", "Sin boceto"));
            if (clearBtn) clearBtn.hidden = true;
        }
    },

    /* ══════════════════════════════════════════════════════════
       BOCETO (SKETCH) - PALETA, RECIENTES, ZOOM & PAN
       ══════════════════════════════════════════════════════════ */
    loadRecentColors: function () {
        var stored = readStorage("music.sketch.recent_colors");
        if (Array.isArray(stored) && stored.length) {
            this.recentColors = stored.filter(function (c) {
                return typeof c === "string" && /^#[0-9a-f]{3,8}$/i.test(c);
            }).slice(0, 7);
        } else {
            this.recentColors = ["#1a1a1a", "#e09f7d", "#d9453d", "#2980b9"];
        }
    },

    addRecentColor: function (color) {
        if (!color || typeof color !== "string") return;
        color = color.toLowerCase();
        if (color === "#ffffff") return;
        this.recentColors = this.recentColors.filter(function (c) { return c.toLowerCase() !== color; });
        this.recentColors.unshift(color);
        if (this.recentColors.length > 7) this.recentColors.length = 7;
        try { localStorage.setItem("music.sketch.recent_colors", JSON.stringify(this.recentColors)); } catch (e) { }
        this.renderSketchColors();
    },

    renderSketchColors: function () {
        var self = this;
        var recCont = $("scolors-recent");
        var preCont = $("scolors-presets");
        var emptyRecent = $("scolors-recent-empty");
        var dot = $("sketch-active-dot");
        if (dot) dot.style.setProperty("--c", this.sketchColor);

        if (recCont) {
            recCont.replaceChildren();
            if (this.recentColors.length) {
                if (emptyRecent) emptyRecent.hidden = true;
                this.recentColors.forEach(function (hex) {
                    var btn = el("button", "scolor");
                    btn.type = "button";
                    btn.setAttribute("aria-label", "Reciente " + hex);
                    btn.style.setProperty("--c", hex);
                    if (hex.toLowerCase() === self.sketchColor.toLowerCase()) btn.classList.add("active");
                    btn.addEventListener("click", function () { self.selectSketchColor(hex); });
                    recCont.append(btn);
                });
            } else {
                if (emptyRecent) emptyRecent.hidden = false;
            }
        }

        if (preCont) {
            preCont.replaceChildren();
            this.sketchPresets.forEach(function (hex) {
                var btn = el("button", "scolor");
                btn.type = "button";
                btn.setAttribute("aria-label", "Color " + hex);
                btn.style.setProperty("--c", hex);
                if (hex === "#ffffff") {
                    btn.style.outline = "1.5px solid rgba(255,255,255,0.45)";
                    btn.title = "Borrador";
                }
                if (hex.toLowerCase() === self.sketchColor.toLowerCase()) btn.classList.add("active");
                btn.addEventListener("click", function () { self.selectSketchColor(hex); });
                preCont.append(btn);
            });
        }
    },

    selectSketchColor: function (hex) {
        this.sketchColor = hex;
        this.addRecentColor(hex);
        this.renderSketchColors();
        var input = $("sketch-color-input");
        if (input && hex !== "#ffffff") input.value = hex;
        var dot = $("sketch-active-dot");
        if (dot) dot.style.setProperty("--c", hex);
    },

    applyCanvasTransform: function () {
        var canvas = $("sketch-canvas");
        if (!canvas) return;
        if (this.sketchZoom <= 1.02) {
            this.sketchZoom = 1.0;
            this.sketchPanX = 0;
            this.sketchPanY = 0;
        }
        canvas.style.transform = "translate(" + this.sketchPanX + "px, " + this.sketchPanY + "px) scale(" + this.sketchZoom + ")";
        var badge = $("sketch-zoom-btn");
        if (badge) {
            if (this.sketchZoom > 1.05) {
                badge.hidden = false;
                badge.textContent = Math.round(this.sketchZoom * 100) + "% · Reset";
            } else {
                badge.hidden = true;
            }
        }
    },

    resetZoom: function () {
        this.sketchZoom = 1.0;
        this.sketchPanX = 0;
        this.sketchPanY = 0;
        this.applyCanvasTransform();
    },

    openSketch: function () {
        var overlay = $("sketch-overlay");
        overlay.hidden = false;
        this.sketchHistory = [];
        this.resetZoom();
        this.loadRecentColors();
        this.renderSketchColors();
        if ($("sketch-panel")) $("sketch-panel").hidden = true;
        if ($("sketch-tools-toggle")) $("sketch-tools-toggle").classList.remove("is-open");

        var self = this;
        requestAnimationFrame(function () {
            var canvas = $("sketch-canvas");
            var wrap = $("sketch-canvas-wrap");
            var maxW = wrap.clientWidth - 16;
            var maxH = wrap.clientHeight - 16;
            var size = Math.min(maxW, maxH, 480);
            if (size < 260) size = 260;
            canvas.width = size;
            canvas.height = size;
            self.sketchCtx = canvas.getContext("2d");
            self.sketchCtx.fillStyle = "#ffffff";
            self.sketchCtx.fillRect(0, 0, size, size);

            if (self.charDraft && self.charDraft.sketch) {
                var img = new Image();
                img.onload = function () {
                    self.sketchCtx.drawImage(img, 0, 0, size, size);
                    self.sketchHistory = [self.sketchCtx.getImageData(0, 0, size, size)];
                };
                img.src = self.charDraft.sketch;
            } else {
                self.sketchHistory = [self.sketchCtx.getImageData(0, 0, size, size)];
            }
        });

        document.querySelectorAll(".ssize").forEach(function (btn) {
            btn.classList.toggle("active", Number(btn.dataset.size) === self.sketchSize);
        });
    },

    closeSketch: function (save) {
        if (save && this.sketchCtx && this.charDraft) {
            var canvas = $("sketch-canvas");
            this.charDraft.sketch = canvas.toDataURL("image/jpeg", 0.72);
            this.renderCharPreview();
            var saved = true;
            if (this.charEditing && this.charBook) {
                var previous = this.charEditing.sketch;
                this.charEditing.sketch = this.charDraft.sketch;
                saved = this.saveBooks();
                if (saved) this.renderBsecContent(); else this.charEditing.sketch = previous;
            }
            this.renderCharLive();
            if (saved) toast("Boceto guardado");
        }
        this.resetZoom();
        var el = $("sketch-overlay");
        if (el) {
            el.classList.add("closing");
            setTimeout(function () {
                el.hidden = true;
                el.classList.remove("closing");
            }, 200);
        }
    },

    sketchSaveHistory: function () {
        var canvas = $("sketch-canvas");
        if (!canvas || !this.sketchCtx) return;
        if (this.sketchHistory.length >= 20) this.sketchHistory.shift();
        this.sketchHistory.push(this.sketchCtx.getImageData(0, 0, canvas.width, canvas.height));
    },

    sketchUndo: function () {
        if (this.sketchHistory.length <= 1) return;
        this.sketchHistory.pop();
        var state = this.sketchHistory[this.sketchHistory.length - 1];
        if (state) this.sketchCtx.putImageData(state, 0, 0);
    },

    sketchClear: function () {
        var canvas = $("sketch-canvas");
        if (!canvas || !this.sketchCtx) return;
        this.sketchCtx.fillStyle = "#ffffff";
        this.sketchCtx.fillRect(0, 0, canvas.width, canvas.height);
        this.sketchSaveHistory();
    },

    getCanvasCoords: function (event) {
        var canvas = $("sketch-canvas");
        var rect = canvas.getBoundingClientRect();
        var scaleX = canvas.width / rect.width;
        var scaleY = canvas.height / rect.height;
        return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
    },

    sketchStart: function (event) {
        this.sketchDrawing = true;
        var ctx = this.sketchCtx, pos = this.getCanvasCoords(event);
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        ctx.strokeStyle = this.sketchColor;
        ctx.lineWidth = this.sketchSize;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
    },

    sketchMove: function (event) {
        if (!this.sketchDrawing || !this.sketchCtx) return;
        var pos = this.getCanvasCoords(event);
        this.sketchCtx.lineTo(pos.x, pos.y);
        this.sketchCtx.stroke();
    },

    sketchEnd: function () {
        if (!this.sketchDrawing) return;
        this.sketchDrawing = false;
        this.sketchCtx.closePath();
        this.sketchSaveHistory();
    },

    /* ══════════════════════════════════════════════════════════
       EDITOR DE HOJAS
       ══════════════════════════════════════════════════════════ */
    openEditor: function (bookId, mode) {
        var book = this.books.find(function (b) { return b.id === bookId; });
        if (!book) return;
        this.editing = book;
        this.editingMode = mode || "pages";
        this.editorFrom = $("book-sections").hidden ? "home" : "sections";
        this.pageIdx = 0;
        this.lastBlockId = null;
        this.pending = null;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        var editor = $("editor");
        editor.style.setProperty("--book-bg", cssUrl(book.background));
        editor.hidden = false;
        var lbl = $("editor-mode-label");
        if (this.editingMode === "prologue") { lbl.hidden = false; lbl.textContent = "Prologo"; }
        else lbl.hidden = true;
        this.renderPages(); this.updateCount();
        var self = this;
        requestAnimationFrame(function () {
            $("pages").scrollLeft = 0;
            self.freezePageHeight();
            self.autosizeAll();
            self.reflowAll();
        });
    },

    closeEditor: function () {
        if (!this.editing) return;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        clearTimeout(this.saveTimer); this.saveTimer = null;
        this.saveBooks();
        this.editing = null;
        $("editor").hidden = true;
        if (this.editorFrom === "sections" && this.sectionsBook) {
            this.renderBsecContent();
        } else {
            this.renderHome();
        }
    },

    freezePageHeight: function () {
        var pages = $("pages"), style = getComputedStyle(pages);
        var h = Math.floor(pages.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom));
        pages.style.setProperty("--page-h", h + "px");
        this.viewportW = window.innerWidth; this.viewportH = window.innerHeight;
    },

    renderPages: function () {
        var pages = $("pages"), self = this;
        pages.replaceChildren.apply(pages, this.epages().map(function (p) { return self.sheetEl(p); }));
        this.renumber();
    },

    renumber: function () {
        document.querySelectorAll("#pages .sheet-num").forEach(function (num, i) { num.textContent = String(i + 1); });
    },

    autosizeAll: function () { document.querySelectorAll("#pages textarea").forEach(autosize); },

    sheetEl: function (page) {
        var sheet = el("section", "sheet");
        sheet.dataset.id = page.id;
        sheet.append(this.bodyEl(page), el("div", "sheet-num"));
        return sheet;
    },

    bodyEl: function (page) {
        var body = el("div", "sheet-body");
        var self = this;
        page.blocks.forEach(function (block) { body.append(self.blockEl(block)); });
        body.addEventListener("click", function (event) {
            if (event.target !== body) return;
            var areas = body.querySelectorAll("textarea");
            var last = areas[areas.length - 1];
            if (last) { last.focus(); last.setSelectionRange(last.value.length, last.value.length); }
        });
        return body;
    },

    pageOf: function (block) {
        var self = this;
        return this.editing ? this.epages().find(function (page) { return page.blocks.includes(block); }) : null;
    },

    blockEl: function (block) {
        var self = this;
        var wrap = el("div", "block");
        wrap.dataset.id = block.id;
        wrap.dataset.type = block.type;
        var area = el("textarea");
        area.rows = 1;
        area.value = block.text;
        area.placeholder = BLOCK_PLACEHOLDERS[block.type];
        area.setAttribute("aria-label", BLOCK_LABELS[block.type]);
        area.addEventListener("input", function () {
            block.text = area.value;
            autosize(area);
            self.settle(self.pageOf(block), { blockId: block.id, pos: area.selectionStart });
        });
        area.addEventListener("keydown", function (e) { self.onKeyDown(e, block, area); });
        area.addEventListener("beforeinput", function (e) { self.onBeforeInput(e, block); });
        var tools = el("div", "block-tools");
        ["title", "subtitle", "paragraph"].forEach(function (type) {
            var btn = el("button", "mini");
            btn.type = "button"; btn.dataset.kind = type;
            btn.setAttribute("aria-label", "Convertir en " + BLOCK_LABELS[type].toLowerCase());
            btn.innerHTML = type === "paragraph" ? "&#182;" : "<span>T</span>";
            btn.addEventListener("click", function () {
                block.type = type; block.cont = false;
                wrap.dataset.type = type;
                area.placeholder = BLOCK_PLACEHOLDERS[type];
                area.setAttribute("aria-label", BLOCK_LABELS[type]);
                autosize(area);
                self.settle(self.pageOf(block), { blockId: block.id, pos: area.selectionStart });
            });
            tools.append(btn);
        });
        var rem = el("button", "mini mini-remove");
        rem.type = "button"; rem.setAttribute("aria-label", "Borrar bloque");
        rem.innerHTML = icon("trash");
        rem.addEventListener("click", function () { self.removeBlock(self.pageOf(block), block); });
        tools.append(rem);
        tools.addEventListener("mousedown", function (e) { e.preventDefault(); });
        wrap.append(area, tools);
        return wrap;
    },

    onKeyDown: function (event, block, area) {
        if (event.isComposing) return;
        var page = this.pageOf(block);
        if (!page) return;
        if (event.key === "Enter" && !event.shiftKey && block.type !== "paragraph") {
            event.preventDefault();
            this.insertBlock(page, page.blocks.indexOf(block) + 1, "paragraph");
        } else if (event.key === "Backspace" && area.value === "" && page.blocks.length > 1) {
            event.preventDefault();
            this.removeBlock(page, block);
        }
    },

    onBeforeInput: function (event, block) {
        var page = this.pageOf(block);
        if (page && block.type !== "paragraph" && event.inputType === "insertLineBreak") {
            event.preventDefault();
            this.insertBlock(page, page.blocks.indexOf(block) + 1, "paragraph");
        }
    },

    sheetFor: function (page) { return document.querySelector("#pages .sheet[data-id=\"" + page.id + "\"]"); },
    wrapFor: function (block) { return document.querySelector("#pages .block[data-id=\"" + block.id + "\"]"); },

    refreshSheet: function (page) {
        var sheet = this.sheetFor(page);
        if (!sheet) return;
        sheet.replaceChild(this.bodyEl(page), sheet.querySelector(".sheet-body"));
        sheet.querySelectorAll("textarea").forEach(autosize);
    },

    focusBlock: function (page, block, atEnd) {
        var wrap = this.wrapFor(block);
        var area = wrap && wrap.querySelector("textarea");
        if (!area) return;
        area.focus({ preventScroll: true });
        var pos = atEnd ? area.value.length : 0;
        area.setSelectionRange(pos, pos);
    },

    insertBlock: function (page, at, type) {
        var block = newBlock(type);
        page.blocks.splice(at, 0, block);
        this.refreshSheet(page);
        this.settle(page, { blockId: block.id, pos: 0 });
    },

    removeBlock: function (page, block) {
        if (!page) return;
        var at = page.blocks.indexOf(block);
        if (at < 0) return;
        page.blocks.splice(at, 1);
        if (!page.blocks.length) page.blocks.push(newBlock("paragraph"));
        this.refreshSheet(page);
        var target = page.blocks[Math.max(0, at - 1)];
        this.settle(page, { blockId: target.id, pos: target.text.length });
    },

    currentPage: function () { return this.editing ? this.epages()[this.pageIdx] : null; },

    addBlockOfType: function (type) {
        var page = this.currentPage();
        if (!page) return;
        var found = page.blocks.findIndex(function (b) { return b.id === this.lastBlockId; }.bind(this));
        var target = found >= 0 ? page.blocks[found] : page.blocks.length === 1 ? page.blocks[0] : null;
        if (target && !target.text) {
            target.type = type; target.cont = false;
            this.refreshSheet(page);
            this.settle(page, { blockId: target.id, pos: 0 });
            return;
        }
        this.insertBlock(page, found >= 0 ? found + 1 : page.blocks.length, type);
    },

    addPage: function () {
        if (!this.editing) return;
        var pages = this.epages(), page = newPage();
        pages.splice(this.pageIdx + 1, 0, page);
        var sheets = document.querySelectorAll("#pages .sheet");
        var sheet = this.sheetEl(page);
        sheets[this.pageIdx].after(sheet);
        sheet.querySelectorAll("textarea").forEach(autosize);
        this.renumber();
        this.pageIdx += 1; this.updateCount();
        sheet.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        var self = this;
        setTimeout(function () { self.focusBlock(page, page.blocks[0], false); }, 350);
        this.scheduleSave();
    },

    deletePage: async function () {
        if (!this.editing || this.epages().length < 2) return;
        if (!(await confirmDialog("Borrar la hoja " + (this.pageIdx + 1) + " y todo lo que tiene escrito?"))) return;
        var page = this.currentPage();
        this.epages().splice(this.pageIdx, 1);
        var sheet = this.sheetFor(page);
        if (sheet) sheet.remove();
        this.pageIdx = Math.min(this.pageIdx, this.epages().length - 1);
        this.renumber(); this.updateCount();
        var target = $("pages").querySelectorAll(".sheet")[this.pageIdx];
        if (target) target.scrollIntoView({ inline: "center", block: "nearest" });
        this.saveBooks();
    },

    updateCount: function () {
        if (!this.editing) return;
        var total = this.epages().length;
        $("page-count").textContent = this.pageIdx + 1 + " / " + total;
        $("delete-page").disabled = total < 2;
    },

    onPagesScroll: function () {
        var self = this;
        cancelAnimationFrame(this.scrollFrame);
        this.scrollFrame = requestAnimationFrame(function () {
            var container = $("pages");
            var center = container.scrollLeft + container.clientWidth / 2;
            var best = 0, bestDist = Infinity;
            container.querySelectorAll(".sheet").forEach(function (sheet, i) {
                var d = Math.abs(sheet.offsetLeft + sheet.offsetWidth / 2 - center);
                if (d < bestDist) { bestDist = d; best = i; }
            });
            if (best !== self.pageIdx) { self.pageIdx = best; self.updateCount(); }
        });
    },

    /* ── Reparto de texto entre hojas ── */
    overflows: function (body) {
        var wraps = body.querySelectorAll(".block");
        if (!wraps.length) return false;
        var padding = parseFloat(getComputedStyle(body).paddingBottom) || 0;
        var limit = body.getBoundingClientRect().bottom - padding;
        return wraps[wraps.length - 1].getBoundingClientRect().bottom > limit + 0.5;
    },

    bodyOf: function (page) {
        var sheet = this.sheetFor(page);
        return sheet ? sheet.querySelector(".sheet-body") : null;
    },

    fitPage: function (i) {
        var pages = this.epages(), page = pages[i], body = page && this.bodyOf(page);
        if (!body) return false;
        var moved = false, guard = 0, self = this;
        while (this.overflows(body) && guard++ < 300) {
            var last = page.blocks[page.blocks.length - 1];
            if (last.type === "paragraph" && last.text.trim() && this.splitLast(i, last, body)) { moved = true; continue; }
            if (page.blocks.length > 1) { this.moveLastBlock(i, last); moved = true; continue; }
            break;
        }
        body.scrollTop = 0;
        return moved;
    },

    splitLast: function (i, block, body) {
        var wrap = this.wrapFor(block), area = wrap && wrap.querySelector("textarea");
        if (!area) return false;
        var full = block.text;
        var low = 0, high = full.length;
        while (low < high) {
            var mid = (low + high + 1) >> 1;
            area.value = full.slice(0, mid); autosize(area);
            if (this.overflows(body)) high = mid - 1; else low = mid;
        }
        var cut = low, sepLength = 0;
        if (low < full.length) {
            var w = low;
            while (w > 0 && !/\s/.test(full[w])) w--;
            if (w > 0) { cut = w; sepLength = 1; }
        }
        if (cut <= 0) { area.value = full; autosize(area); return false; }
        var sep = sepLength ? full[cut] : "";
        var rest = full.slice(cut + sepLength).replace(/^ +/, "");
        var consumed = full.length - rest.length;
        block.text = full.slice(0, cut); area.value = block.text; autosize(area);
        if (!rest) return true;
        var target = this.prependRest(i, rest, sep);
        var pending = this.pending;
        if (pending && pending.blockId === block.id && pending.pos > cut) {
            this.pending = { blockId: target.id, pos: Math.max(0, pending.pos - consumed) };
        }
        return true;
    },

    prependRest: function (i, rest, sep) {
        var pages = this.epages(), next = pages[i + 1], first = next && next.blocks[0];
        if (first && first.cont && first.type === "paragraph") {
            var oldSep = first.sep === undefined ? " " : first.sep;
            first.text = rest + oldSep + first.text; first.sep = sep;
            var area = this.wrapFor(first).querySelector("textarea");
            area.value = first.text; autosize(area);
            return first;
        }
        var block = { id: uid(), type: "paragraph", text: rest, cont: true, sep: sep };
        this.insertAtStart(i + 1, block, null, i);
        return block;
    },

    insertAtStart: function (index, block, wrap, afterIndex) {
        var pages = this.epages(), page = pages[index];
        if (!page) {
            page = { id: uid(), blocks: [block] };
            pages.splice(index, 0, page);
            var previous = this.sheetFor(pages[afterIndex]);
            var sheet = this.sheetEl(page);
            previous.after(sheet);
            sheet.querySelectorAll("textarea").forEach(autosize);
            this.renumber(); return;
        }
        if (page.blocks[0] && page.blocks[0].cont) page.blocks[0].cont = false;
        page.blocks.unshift(block);
        var body = this.bodyOf(page);
        var element = wrap || this.blockEl(block);
        body.prepend(element);
        element.querySelector("textarea").value = block.text;
        autosize(element.querySelector("textarea"));
    },

    moveLastBlock: function (i, block) {
        var pages = this.epages(), wrap = this.wrapFor(block);
        pages[i].blocks.pop(); block.cont = false;
        if (pages[i + 1]) this.insertAtStart(i + 1, block, wrap, i);
        else { this.insertAtStart(i + 1, block, null, i); if (wrap) wrap.remove(); }
    },

    pullBack: function (i) {
        var pages = this.epages(), changed = false, guard = 0, self = this;
        while (i + 1 < pages.length && guard++ < 60) {
            var page = pages[i], next = pages[i + 1];
            var first = next.blocks[0], last = page.blocks[page.blocks.length - 1];
            if (!first || !first.cont || first.type !== "paragraph") break;
            if (!last || last.type !== "paragraph" || !last.text) break;
            var body = this.bodyOf(page), lastWrap = this.wrapFor(last);
            if (!body || !lastWrap) break;
            var area = lastWrap.querySelector("textarea");
            var sep = first.sep === undefined ? " " : first.sep;
            var base = last.text + sep, source = first.text;

            var removeFirst = function () {
                next.blocks.shift();
                var fw = self.wrapFor(first);
                if (fw) fw.remove();
                if (!next.blocks.length) {
                    pages.splice(i + 1, 1);
                    var sh = self.sheetFor(next);
                    if (sh) sh.remove();
                    self.renumber();
                }
            };

            if (!source) { removeFirst(); changed = true; continue; }

            var fits = function (count) { area.value = base + source.slice(0, count); autosize(area); return !self.overflows(body); };

            var count = 0;
            if (fits(source.length)) {
                count = source.length;
            } else {
                var low = 0, high = source.length - 1;
                while (low < high) {
                    var mid = (low + high + 1) >> 1;
                    if (fits(mid)) low = mid; else high = mid - 1;
                }
                var ww = low;
                while (ww > 0 && !/\s/.test(source[ww])) ww--;
                count = ww;
            }

            if (count <= 0) { area.value = last.text; autosize(area); break; }

            var pending = this.pending;
            if (count === source.length) {
                last.text = base + source; area.value = last.text; autosize(area);
                if (pending && pending.blockId === first.id) this.pending = { blockId: last.id, pos: base.length + pending.pos };
                removeFirst(); changed = true; continue;
            }
            var taken = source.slice(0, count), newSep = source[count];
            var remaining = source.slice(count + 1).replace(/^ +/, ""), consumed = source.length - remaining.length;
            last.text = base + taken; area.value = last.text; autosize(area);
            first.text = remaining; first.sep = newSep;
            var fa = this.wrapFor(first).querySelector("textarea");
            fa.value = remaining; autosize(fa);
            if (pending && pending.blockId === first.id) {
                this.pending = pending.pos < consumed
                    ? { blockId: last.id, pos: base.length + Math.min(pending.pos, taken.length) }
                    : { blockId: first.id, pos: pending.pos - consumed };
            }
            changed = true; break;
        }
        return changed;
    },

    settle: function (page, pending) {
        if (!page || !this.editing) return;
        var pages = this.epages(), start = pages.indexOf(page);
        this.pending = pending || null;
        for (var i = start; i < pages.length; i++)     if (!this.fitPage(i)) break;
        for (var j = start; j < pages.length - 1; j++) if (!this.pullBack(j)) break;
        this.applyPending(); this.updateCount(); this.scheduleSave();
    },

    applyPending: function () {
        var pending = this.pending; this.pending = null;
        if (!pending) return;
        var wrap = document.querySelector("#pages .block[data-id=\"" + pending.blockId + "\"]");
        var area = wrap && wrap.querySelector("textarea");
        if (!area) return;
        if (document.activeElement !== area) area.focus({ preventScroll: true });
        var pos = Math.min(pending.pos, area.value.length);
        area.setSelectionRange(pos, pos);
        var sheet = wrap.closest(".sheet");
        var at = this.epages().findIndex(function (p) { return p.id === sheet.dataset.id; });
        if (at >= 0 && at !== this.pageIdx) {
            this.pageIdx = at; this.updateCount();
            sheet.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
    },

    reflowAll: function () {
        if (!this.editing) return;
        var pages = this.epages();
        for (var i = 0; i < pages.length; i++) this.fitPage(i);
        for (var j = 0; j < pages.length - 1; j++) this.pullBack(j);
        this.renumber(); this.updateCount(); this.scheduleSave();
    },

    /* ══════════════════════════════════════════════════════════
       EXPORTAR PDF
       ══════════════════════════════════════════════════════════ */
    exportPDF: async function (book) {
        if (!window.jspdf) {
            toast("Preparando el PDF...");
            try {
                await new Promise(function (ok, fail) {
                    var tag = document.createElement("script");
                    tag.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
                    tag.onload = ok;
                    tag.onerror = function () { tag.remove(); fail(); };
                    document.head.append(tag);
                });
            } catch (e) {
                toast("Para exportar a PDF necesitas conexion a internet.");
                return;
            }
        }
        toast("Generando libro en PDF...");
        await new Promise(function (r) { setTimeout(r, 60); });

        var jsPDF = window.jspdf.jsPDF;
        var doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
        var W = 210, H = 297, mL = 24, mR = 24, mT = 28, mB = 25, cW = W - mL - mR;

        /* ════════════════════════════════════════════════════════
           PÁGINA 1: PORTADA ("cubriendo toda la página y ya")
           ════════════════════════════════════════════════════════ */
        if (book.cover) {
            try {
                doc.addImage(book.cover, "JPEG", 0, 0, W, H, undefined, "FAST");
            } catch (e) {
                this._renderFallbackCover(doc, book, W, H);
            }
        } else {
            this._renderFallbackCover(doc, book, W, H);
        }

        /* ════════════════════════════════════════════════════════
           PÁGINA 2: PRÓLOGO ENTERO
           ════════════════════════════════════════════════════════ */
        var prologPages = (book.prologue && Array.isArray(book.prologue.pages)) ? book.prologue.pages : [];
        var prologHasText = prologPages.some(function (p) {
            return p && p.blocks && p.blocks.some(function (b) { return b && b.text && b.text.trim(); });
        });

        if (prologHasText) {
            doc.addPage();
            this._renderProloguePDF(doc, prologPages, W, H, mL, mR, mT, mB, cW);
        }

        /* ════════════════════════════════════════════════════════
           SIGUIENTES PÁGINAS: CONTENIDO DEL LIBRO
           ════════════════════════════════════════════════════════ */
        var mainPages = Array.isArray(book.pages) ? book.pages : [];
        var self = this;
        var contentPageNum = 1;

        mainPages.forEach(function (page) {
            doc.addPage();
            self._renderContentPDFPage(doc, page, contentPageNum++, W, H, mL, mR, mT, mB, cW);
        });

        var filename = (book.title || "libro").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "_").slice(0, 50) || "libro";
        doc.save(filename + ".pdf");
        toast("PDF descargado: " + filename + ".pdf");
    },

    _renderFallbackCover: function (doc, book, W, H) {
        doc.setFillColor(24, 38, 52);
        doc.rect(0, 0, W, H, "F");

        doc.setDrawColor(212, 175, 55);
        doc.setLineWidth(1.2);
        doc.rect(14, 14, W - 28, H - 28);
        doc.setLineWidth(0.4);
        doc.rect(17, 17, W - 34, H - 34);

        var y = H * 0.38;
        doc.setFont("times", "bold");
        doc.setFontSize(26);
        doc.setTextColor(255, 255, 255);
        var titleLines = doc.splitTextToSize(book.title || "Sin título", W - 50);
        doc.text(titleLines, W / 2, y, { align: "center" });
        y += titleLines.length * 10 + 6;

        doc.setDrawColor(212, 175, 55);
        doc.setLineWidth(0.6);
        doc.line(W / 2 - 25, y, W / 2 + 25, y);
        y += 12;

        if (book.description) {
            doc.setFont("times", "italic");
            doc.setFontSize(11);
            doc.setTextColor(190, 210, 225);
            var descLines = doc.splitTextToSize(book.description, W - 60);
            doc.text(descLines, W / 2, y, { align: "center" });
        }
    },

    _renderProloguePDF: function (doc, pages, W, H, mL, mR, mT, mB, cW) {
        doc.setFillColor(255, 254, 250);
        doc.rect(0, 0, W, H, "F");

        var y = mT + 4;
        doc.setFont("times", "bold");
        doc.setFontSize(19);
        doc.setTextColor(30, 42, 54);
        doc.text("PRÓLOGO", W / 2, y, { align: "center" });
        y += 7;

        doc.setDrawColor(180, 195, 205);
        doc.setLineWidth(0.4);
        doc.line(W / 2 - 18, y, W / 2 + 18, y);
        y += 16;

        pages.forEach(function (page) {
            if (!page || !Array.isArray(page.blocks)) return;
            page.blocks.forEach(function (block) {
                if (!block || !block.text || !block.text.trim()) return;
                var lines, lineH;
                if (block.type === "title") {
                    doc.setFont("times", "bold");
                    doc.setFontSize(14);
                    doc.setTextColor(30, 42, 54);
                    lines = doc.splitTextToSize(block.text, cW);
                    lineH = 6.2;
                    if (y + lines.length * lineH > H - mB) {
                        doc.addPage();
                        doc.setFillColor(255, 254, 250);
                        doc.rect(0, 0, W, H, "F");
                        y = mT;
                    }
                    doc.text(lines, W / 2, y, { align: "center" });
                    y += lines.length * lineH + 5;
                } else if (block.type === "subtitle") {
                    doc.setFont("times", "italic");
                    doc.setFontSize(11);
                    doc.setTextColor(59, 111, 143);
                    lines = doc.splitTextToSize(block.text, cW);
                    lineH = 5.2;
                    if (y + lines.length * lineH > H - mB) {
                        doc.addPage();
                        doc.setFillColor(255, 254, 250);
                        doc.rect(0, 0, W, H, "F");
                        y = mT;
                    }
                    doc.text(lines, mL, y);
                    y += lines.length * lineH + 4;
                } else {
                    doc.setFont("times", "normal");
                    doc.setFontSize(10.5);
                    doc.setTextColor(35, 45, 55);
                    lines = doc.splitTextToSize(block.text, cW);
                    lineH = 5.2;
                    for (var i = 0; i < lines.length; i++) {
                        if (y + lineH > H - mB) {
                            doc.addPage();
                            doc.setFillColor(255, 254, 250);
                            doc.rect(0, 0, W, H, "F");
                            y = mT;
                            doc.setFont("times", "normal");
                            doc.setFontSize(10.5);
                            doc.setTextColor(35, 45, 55);
                        }
                        doc.text(lines[i], mL, y);
                        y += lineH;
                    }
                    y += 3.5;
                }
            });
        });
    },

    _renderContentPDFPage: function (doc, page, num, W, H, mL, mR, mT, mB, cW) {
        var paint = function () {
            doc.setFillColor(255, 254, 250);
            doc.rect(0, 0, W, H, "F");
        };
        var footer = function () {
            doc.setFont("times", "normal");
            doc.setFontSize(9);
            doc.setTextColor(140, 155, 165);
            doc.text(String(num), W / 2, H - 12, { align: "center" });
        };
        var styles = {
            title: { font: "bold", size: 16, color: [30, 42, 54], line: 7, before: 4, after: 6, center: true },
            subtitle: { font: "italic", size: 11.5, color: [59, 111, 143], line: 5.2, before: 0, after: 4 },
            paragraph: { font: "normal", size: 10.5, color: [35, 45, 55], line: 5.1, before: 0, after: 3.5 }
        };
        var y = mT;
        paint();
        ((page && page.blocks) || []).forEach(function (block) {
            if (!block || !block.text || !block.text.trim()) return;
            var st = styles[block.type] || styles.paragraph;
            var apply = function () {
                doc.setFont("times", st.font);
                doc.setFontSize(st.size);
                doc.setTextColor(st.color[0], st.color[1], st.color[2]);
            };
            apply();
            var lines = doc.splitTextToSize(block.text, cW);
            y += st.before;
            lines.forEach(function (line) {
                if (y + st.line > H - mB - 10) {
                    footer();
                    doc.addPage();
                    paint();
                    y = mT;
                    apply();
                }
                if (st.center) doc.text(line, W / 2, y, { align: "center" });
                else doc.text(line, mL, y);
                y += st.line;
            });
            y += st.after;
        });
        footer();
    },

    /* ── Inicializacion ── */
    init: function () {
        var self = this;

        $("book-pager").addEventListener("scroll", function () { self.onPagerScroll(); }, { passive: true });
        $("add-book-btn").addEventListener("click", function () { self.openForm(null); });

        $("note-form").addEventListener("submit", function (e) {
            e.preventDefault();
            var input = $("note-input");
            self.addNote(input.value.trim()); input.value = "";
        });

        /* Formulario del libro */
        $("book-form").addEventListener("submit", function (e) { e.preventDefault(); self.submitForm(); });
        $("book-cancel").addEventListener("click", function () { self.closeForm(); });
        $("book-delete").addEventListener("click", function () { self.deleteFormBook(); });
        $("book-overlay").addEventListener("click", function (e) { if (e.target === $("book-overlay")) self.closeForm(); });
        $("cover-picker").addEventListener("click", function () { $("cover-file").click(); });
        $("bg-picker").addEventListener("click", function () { $("bg-file").click(); });
        $("cover-file").addEventListener("change", function (e) { self.pickImage(e.target, "cover", { ratio: 3 / 4, maxSide: 480, quality: 0.82 }); });
        $("bg-file").addEventListener("change", function (e) { self.pickImage(e.target, "background", { maxSide: 1024, quality: 0.68 }); });
        $("cover-clear").addEventListener("click", function () { self.draft.cover = ""; self.paintPickers(); });
        $("bg-clear").addEventListener("click", function () { self.draft.background = ""; self.paintPickers(); });

        /* Book sections */
        $("bsec-back").addEventListener("click", function () { self.closeBookSections(); });
        $("bsec-export").addEventListener("click", function () { if (self.sectionsBook) self.exportPDF(self.sectionsBook); });
        ["libro", "borrador", "personajes", "prologo"].forEach(function (tab) {
            $("bsec-tab-" + tab).addEventListener("click", function () { self.switchBsecTab(tab); });
        });

        /* Editor */
        $("editor-back").addEventListener("click", function () { self.closeEditor(); });
        $("pages").addEventListener("scroll", function () { self.onPagesScroll(); }, { passive: true });
        $("pages").addEventListener("focusin", function (e) {
            var wrap = e.target.closest && e.target.closest(".block");
            if (wrap) self.lastBlockId = wrap.dataset.id;
            var sheet = e.target.closest && e.target.closest(".sheet");
            if (sheet && self.editing) {
                var at = self.epages().findIndex(function (p) { return p.id === sheet.dataset.id; });
                if (at >= 0 && at !== self.pageIdx) { self.pageIdx = at; self.updateCount(); }
            }
        });
        $("add-title").addEventListener("click", function () { self.addBlockOfType("title"); });
        $("add-subtitle").addEventListener("click", function () { self.addBlockOfType("subtitle"); });
        $("add-paragraph").addEventListener("click", function () { self.addBlockOfType("paragraph"); });
        $("add-page").addEventListener("click", function () { self.addPage(); });
        $("delete-page").addEventListener("click", function () { self.deletePage(); });
        $("editor-bar").addEventListener("mousedown", function (e) { e.preventDefault(); });

        /* Personaje */
        $("char-save").addEventListener("click", function () { self.saveCharacterDetail(); });
        $("char-cancel").addEventListener("click", function () { self.closeCharacterDetail(); });
        $("char-delete").addEventListener("click", function () { self.deleteCharacter(); });
        $("char-overlay").addEventListener("click", function (e) { if (e.target === $("char-overlay")) self.closeCharacterDetail(); });
        $("char-trait-add").addEventListener("click", function () { self.addTrait(); });
        $("char-trait").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); self.addTrait(); } });
        $("char-sketch-btn").addEventListener("click", function () { self.openSketch(); });

        $("char-upload-btn").addEventListener("click", function () { $("char-file").click(); });
        $("char-file").addEventListener("change", async function (e) {
            var file = e.target.files && e.target.files[0];
            if (!file) return;
            try {
                var dataUrl = await imageToDataUrl(file, { maxSide: 480, quality: 0.72 });
                var saved = true;
                if (self.charDraft) {
                    self.charDraft.sketch = dataUrl;
                    self.renderCharPreview();
                    self.renderCharLive();
                    if (self.charEditing && self.charBook) {
                        var previous = self.charEditing.sketch;
                        self.charEditing.sketch = dataUrl;
                        saved = self.saveBooks();
                        if (saved) self.renderBsecContent(); else self.charEditing.sketch = previous;
                    }
                }
                if (saved) toast("Imagen cargada");
            } catch (err) {
                toast("No se pudo cargar la imagen");
            }
            e.target.value = "";
        });

        $("char-clear-img").addEventListener("click", async function () {
            if (self.charDraft && await confirmDialog("Quitar la imagen del personaje?", "Quitar")) {
                self.charDraft.sketch = "";
                self.renderCharPreview();
                self.renderCharLive();
                if (self.charEditing && self.charBook) {
                    self.charEditing.sketch = "";
                    self.saveBooks();
                    self.renderBsecContent();
                }
            }
        });

        /* El carnet de la vista previa se actualiza mientras se escribe */
        ["char-name", "char-role", "char-birth"].forEach(function (id) {
            $(id).addEventListener("input", function () {
                self.renderCharLive();
                if (id === "char-name") self.renderCharOptions();
            });
        });

        /* Mini lienzo: iconito y firma */
        var mcv = $("mini-canvas");
        mcv.addEventListener("pointerdown", function (e) {
            var m = self.mini;
            if (!m) return;
            e.preventDefault();
            mcv.setPointerCapture(e.pointerId);
            var p = self.miniPos(e), ctx = m.ctx;
            ctx.strokeStyle = ctx.fillStyle = m.kind === "emblem" ? "#000000" : "#2b2627";
            ctx.lineWidth = self.miniWidth();
            ctx.lineCap = "round"; ctx.lineJoin = "round";
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 0.01, p.y); ctx.stroke();
            m.drawing = true; m.last = p;
        });
        mcv.addEventListener("pointermove", function (e) {
            var m = self.mini;
            if (!m || !m.drawing) return;
            var p = self.miniPos(e);
            m.ctx.beginPath(); m.ctx.moveTo(m.last.x, m.last.y); m.ctx.lineTo(p.x, p.y); m.ctx.stroke();
            m.last = p;
        });
        var miniEnd = function () {
            var m = self.mini;
            if (!m || !m.drawing) return;
            m.drawing = false;
            if (m.hist.length >= 20) m.hist.shift();
            m.hist.push(m.ctx.getImageData(0, 0, mcv.width, mcv.height));
        };
        mcv.addEventListener("pointerup", miniEnd);
        mcv.addEventListener("pointercancel", miniEnd);
        $("mini-cancel").addEventListener("click", function () { self.closeMini(false); });
        $("mini-save").addEventListener("click", function () { self.closeMini(true); });
        $("mini-undo").addEventListener("click", function () { self.miniUndo(); });
        $("mini-clear").addEventListener("click", function () { self.miniClear(); });
        document.querySelectorAll(".mini-size").forEach(function (b) {
            b.addEventListener("click", function () { if (self.mini) { self.mini.size = Number(b.dataset.size); self.markMiniSize(); } });
        });

        /* Boceto */
        $("sketch-cancel").addEventListener("click", function () { self.closeSketch(false); });
        $("sketch-save-btn").addEventListener("click", function () { self.closeSketch(true); });
        $("sketch-undo").addEventListener("click", function () { self.sketchUndo(); });
        $("sketch-clear").addEventListener("click", function () { self.sketchClear(); });
        $("sketch-zoom-btn").addEventListener("click", function () { self.resetZoom(); });

        $("sketch-tools-toggle").addEventListener("click", function () {
            var panel = $("sketch-panel");
            var isOpen = !panel.hidden;
            panel.hidden = isOpen;
            this.classList.toggle("is-open", !isOpen);
        });

        $("sketch-panel-close").addEventListener("click", function () {
            $("sketch-panel").hidden = true;
            $("sketch-tools-toggle").classList.remove("is-open");
        });

        $("sketch-picker-btn").addEventListener("click", function () {
            $("sketch-color-input").click();
        });
        $("sketch-color-input").addEventListener("input", function (e) {
            self.selectSketchColor(e.target.value);
        });
        $("sketch-color-input").addEventListener("change", function (e) {
            self.selectSketchColor(e.target.value);
        });

        $("sketch-upload-btn").addEventListener("click", function () {
            $("sketch-upload-file").click();
        });
        $("sketch-upload-file").addEventListener("change", async function (e) {
            var file = e.target.files && e.target.files[0];
            if (!file) return;
            try {
                var dataUrl = await imageToDataUrl(file, { maxSide: 480, quality: 0.72 });
                var canvas = $("sketch-canvas");
                var img = new Image();
                img.onload = function () {
                    self.sketchCtx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    self.sketchSaveHistory();
                };
                img.src = dataUrl;
                toast("Imagen colocada en el lienzo");
            } catch (err) {
                toast("No se pudo cargar la imagen");
            }
            e.target.value = "";
        });

        document.querySelectorAll(".ssize").forEach(function (btn) {
            btn.addEventListener("click", function () {
                self.sketchSize = Number(btn.dataset.size);
                document.querySelectorAll(".ssize").forEach(function (b) { b.classList.remove("active"); });
                btn.classList.add("active");
            });
        });

        var wrap = $("sketch-canvas-wrap");
        var canvas = $("sketch-canvas");

        /* Pinch zoom y dibujo táctil (soporte 2 dedos y 1 dedo) */
        wrap.addEventListener("touchstart", function (e) {
            if (!$("sketch-panel").hidden) {
                $("sketch-panel").hidden = true;
                $("sketch-tools-toggle").classList.remove("is-open");
            }
            if (e.touches.length >= 2) {
                e.preventDefault();
                self.sketchDrawing = false;
                self.sketchPinching = true;
                self.sketchStartDist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                self.sketchStartZoom = self.sketchZoom;
                self.sketchStartPanX = self.sketchPanX;
                self.sketchStartPanY = self.sketchPanY;
                self.sketchStartMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
                self.sketchStartMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            } else if (e.touches.length === 1) {
                if (Date.now() < self.sketchSuppressUntil || self.sketchPinching) return;
                var t = e.touches[0];
                var rect = canvas.getBoundingClientRect();
                if (t.clientX >= rect.left && t.clientX <= rect.right &&
                    t.clientY >= rect.top && t.clientY <= rect.bottom) {
                    e.preventDefault();
                    self.sketchStart(t);
                }
            }
        }, { passive: false });

        wrap.addEventListener("touchmove", function (e) {
            if (e.touches.length >= 2 && self.sketchPinching) {
                e.preventDefault();
                var curDist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                var factor = curDist / (self.sketchStartDist || 1);
                self.sketchZoom = Math.min(Math.max(self.sketchStartZoom * factor, 1.0), 5.0);
                var curMidX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
                var curMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
                self.sketchPanX = self.sketchStartPanX + (curMidX - self.sketchStartMidX);
                self.sketchPanY = self.sketchStartPanY + (curMidY - self.sketchStartMidY);
                self.applyCanvasTransform();
            } else if (e.touches.length === 1 && self.sketchDrawing) {
                e.preventDefault();
                self.sketchMove(e.touches[0]);
            }
        }, { passive: false });

        wrap.addEventListener("touchend", function (e) {
            if (self.sketchPinching && e.touches.length < 2) {
                self.sketchPinching = false;
                self.sketchSuppressUntil = Date.now() + 250;
                self.applyCanvasTransform();
            }
            if (self.sketchDrawing && e.touches.length === 0) {
                self.sketchEnd();
            }
        }, { passive: false });

        wrap.addEventListener("touchcancel", function () {
            self.sketchPinching = false;
            if (self.sketchDrawing) self.sketchEnd();
        });

        /* Mouse para PC / Laptop */
        canvas.addEventListener("mousedown", function (e) {
            if (e.button !== 0) return;
            if (!$("sketch-panel").hidden) {
                $("sketch-panel").hidden = true;
                $("sketch-tools-toggle").classList.remove("is-open");
            }
            self.sketchStart(e);
        });
        window.addEventListener("mousemove", function (e) {
            if (self.sketchDrawing) self.sketchMove(e);
        });
        window.addEventListener("mouseup", function () {
            if (self.sketchDrawing) self.sketchEnd();
        });

        /* Zoom con rueda de ratón */
        wrap.addEventListener("wheel", function (e) {
            e.preventDefault();
            var factor = e.deltaY < 0 ? 1.15 : 0.87;
            self.sketchZoom = Math.min(Math.max(self.sketchZoom * factor, 1.0), 5.0);
            self.applyCanvasTransform();
        }, { passive: false });

        /* Escape */
        document.addEventListener("keydown", function (e) {
            if (e.key !== "Escape") return;
            if (!$("sketch-panel").hidden) { $("sketch-panel").hidden = true; $("sketch-tools-toggle").classList.remove("is-open"); return; }
            if (!$("mini-overlay").hidden) { self.closeMini(false); return; }
            if (!$("sketch-overlay").hidden) { self.closeSketch(false); return; }
            if (!$("char-overlay").hidden) { self.closeCharacterDetail(); return; }
            if (!$("confirm-overlay").hidden) { $("confirm-no").click(); return; }
            if (!$("book-overlay").hidden) { self.closeForm(); return; }
            if (!$("book-sections").hidden && !$("editor").hidden) { self.closeEditor(); return; }
            if (!$("book-sections").hidden) { self.closeBookSections(); return; }
            if (self.editing) { self.closeEditor(); }
        });

        window.addEventListener("resize", function () {
            if (!self.editing && !$("book-sections").hidden && self.sectionsTab === "libro") {
                clearTimeout(self.bkResize);
                self.bkResize = setTimeout(function () { self.renderBsecContent(); }, 250);
                return;
            }
            if (!self.editing) return;
            clearTimeout(self.resizeTimer);
            self.resizeTimer = setTimeout(function () {
                if (window.innerWidth !== self.viewportW || window.innerHeight > self.viewportH) {
                    self.freezePageHeight(); self.autosizeAll(); self.reflowAll();
                }
            }, 300);
        });

        window.addEventListener("pagehide", function () { self.flush(); });
        document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") self.flush(); });
    }
};

Writing.init();