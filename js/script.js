"use strict";

/* ==========================================================
   Music - lógica de la interfaz (solo HTML/CSS/JS vanilla)
   Catálogo: Spotify Web API (login PKCE). La reproducción se
   conectará después con Android (ver "Reproductor").
   ========================================================== */

/* ---------- Spotify ----------
   El Client ID NO es secreto. Nunca pongas aquí un Client Secret.
   El REDIRECT_URI debe ser idéntico al que registraste en el dashboard. */
const CLIENT_ID = "d5bbbfd44c8d497e908176daf2f2caf1";
const AUTH_URL = "https://accounts.spotify.com/authorize";
const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API_URL = "https://api.spotify.com/v1";

// Spotify rechaza "localhost": si abres la app así, pasa a 127.0.0.1
if (location.hostname === "localhost") {
    location.replace(location.href.replace("//localhost", "//127.0.0.1"));
}

// Spotify vuelve a esta misma página (index.html), sin rutas intermedias.
// Registra en el dashboard exactamente esta URL (ver consola).
const REDIRECT_URI =
    location.origin + (location.pathname.endsWith("/") ? location.pathname + "index.html" : location.pathname);
console.log("Redirect URI que debe estar en el dashboard de Spotify:", REDIRECT_URI);

/* ---------- Ajustes ---------- */
const PAGE_SIZE = 5;
const MAX_OFFSET = 1000; // límite de la API de Spotify
const STORAGE_KEY = "music.favorites.v2";
const AUTH_KEY = "music.auth.v2"; // v2: incluye permisos de reproducción
const VERIFIER_KEY = "music.verifier";
const QUEUE_KEY = "music.queue.v1"; // fila de reproducción (canciones por sonar a continuación)

const SECTION_TITLES = {
    escritura: "Escritura",
    regalos: "Regalos",
    home: "Música",
    calendario: "Calendario",
    juegos: "Juegos"
};

/* ---------- Iconos (SVG en línea, sin archivos externos) ---------- */
const ICONS = {
    play: '<path fill="currentColor" stroke="none" d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/>',
    pause: '<rect x="6" y="4" width="4.5" height="16" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.2" fill="currentColor" stroke="none"/>',
    next: '<path fill="currentColor" stroke="none" d="M5 5.2v13.6a.8.8 0 0 0 1.25.66l9.5-6.8a.8.8 0 0 0 0-1.3l-9.5-6.8A.8.8 0 0 0 5 5.2z"/><rect x="17" y="5" width="2.6" height="14" rx="1.1" fill="currentColor" stroke="none"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    note: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    queueAdd: '<path d="M4 6h11M4 12h7M4 18h7"/><path d="M17 13v7M13.5 16.5h7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>'
};

function icon(name) {
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        ICONS[name] + "</svg>";
}

/* ---------- Estado ---------- */
const state = {
    section: "home",
    query: "",
    page: 1,
    favorites: loadFavorites(), // lista de canciones completas {id,title,artist,image,uri}
    queue: loadQueue(), // fila: canciones que suenan a continuación (primero las de la fila, luego las favoritas)
    extra: null, // canción sonando que no es favorita (viene de la fila)
    currentId: null, // canción mostrada en la tarjeta principal
    playingId: null, // canción cargada en el reproductor
    isPlaying: false,
    position: 0,
    duration: 180000
};

let playBtn = null; // botón play/pausa de la tarjeta principal

/* ---------- Utilidades ---------- */
const $ = (id) => document.getElementById(id);

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

let toastTimer = null;
function toast(message, ms) {
    const box = $("toast");
    box.textContent = message;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (box.hidden = true), ms || 6000);
}

function normalize(text) {
    return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/* localStorage en WebView: requiere settings.domStorageEnabled = true en Android.
   Si no está disponible, la app sigue funcionando (sin guardar). */
function readStorage(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch (error) {
        return null;
    }
}

function writeStorage(key, value) {
    try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        /* sin almacenamiento: se ignora */
    }
}

function loadFavorites() {
    const list = readStorage(STORAGE_KEY);
    return Array.isArray(list) ? list.filter((song) => song && song.id && song.title) : [];
}

function saveFavorites() {
    writeStorage(STORAGE_KEY, state.favorites);
}

function loadQueue() {
    const list = readStorage(QUEUE_KEY);
    return Array.isArray(list) ? list.filter((song) => song && song.id && song.title) : [];
}

function saveQueue() {
    writeStorage(QUEUE_KEY, state.queue);
}

/* ---------- Carátula ----------
   Usa la imagen real de Spotify; si no hay (o falla), un degradado con nota. */
function makeCover(song, sizeClass) {
    const cover = el("div", "cover " + sizeClass);
    const hue = 195 + (hashCode(song.id) % 30);
    cover.style.background =
        "linear-gradient(135deg, hsl(" + hue + " 75% 86%), hsl(" + (hue + 12) + " 70% 68%))";
    cover.innerHTML = icon("note");

    if (song.image) {
        const img = new Image();
        img.alt = "";
        img.decoding = "async";
        img.onload = () => cover.replaceChildren(img);
        img.src = song.image;
    }
    return cover;
}

function hashCode(text) {
    let hash = 0;
    for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    return hash;
}

/* ---------- Reproductor ----------
   Capa "Player": la interfaz solo usa Player.play / Player.toggle.
   Ahora usa el Web Playback SDK de Spotify (navegador, requiere Premium).
   En Android esta capa se sustituirá por el puente hacia Spotify App Remote,
   por ejemplo window.AndroidBridge.play(song.uri), sin tocar el resto. */
const Player = {
    sdk: null,
    deviceId: null,
    ready: false,

    init() {
        if (this.sdk || !readStorage(AUTH_KEY)) return;
        window.onSpotifyWebPlaybackSDKReady = () => this.create();
        const tag = document.createElement("script");
        tag.src = "https://sdk.scdn.co/spotify-player.js";
        tag.onerror = () => toast("No se pudo cargar el reproductor de Spotify.");
        document.head.append(tag);
    },

    create() {
        if (this.sdk) return;
        const sdk = new window.Spotify.Player({
            name: "Música (navegador)",
            getOAuthToken: (callback) => getToken().then((token) => token && callback(token)),
            volume: 0.8
        });

        sdk.addListener("ready", ({ device_id }) => {
            this.deviceId = device_id;
            this.ready = true;
        });
        sdk.addListener("not_ready", () => (this.ready = false));
        sdk.addListener("initialization_error", ({ message }) => toast("Este navegador no puede reproducir: " + message));
        sdk.addListener("authentication_error", () => {
            writeStorage(AUTH_KEY, null);
            showView();
            toast("La sesión de Spotify venció. Vuelve a conectar.");
        });
        sdk.addListener("account_error", () => toast("Reproducir en el navegador requiere Spotify Premium."));
        sdk.addListener("playback_error", ({ message }) => toast("Error de reproducción: " + message));
        sdk.addListener("player_state_changed", (playerState) => this.onState(playerState));

        sdk.connect();
        this.sdk = sdk;
    },

    onState(playerState) {
        if (!playerState) return;
        const current = playerState.track_window ? playerState.track_window.current_track : null;
        if (!current) return;

        state.playingId = current.id;
        state.isPlaying = !playerState.paused;
        if (playerState.duration) state.duration = playerState.duration;
        if (typeof playerState.position === "number") {
            state.position = playerState.position;
            state.lastSyncPosition = playerState.position;
            state.lastSyncTime = Date.now();
        }

        if (state.isPlaying) {
            startPlaybackTicker();
        } else {
            stopPlaybackTicker();
        }

        updatePlayButton();

        // La canción terminó: pasar a la siguiente de tus favoritas
        const finished =
            playerState.paused &&
            playerState.position === 0 &&
            playerState.track_window &&
            playerState.track_window.previous_tracks &&
            playerState.track_window.previous_tracks.some((track) => track.id === current.id);
        if (finished) {
            autoAdvance();
        }
    },

    /* Debe llamarse directamente desde un clic (política de autoplay del navegador) */
    async play(song) {
        if (!this.ready) {
            toast("El reproductor se está conectando. Intenta de nuevo en unos segundos.");
            return false;
        }
        this.sdk.activateElement();

        const token = await getToken();
        if (!token) {
            toast("Vuelve a conectar con Spotify.");
            return false;
        }
        const res = await fetch(API_URL + "/me/player/play?device_id=" + this.deviceId, {
            method: "PUT",
            headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
            body: JSON.stringify({ uris: [song.uri] })
        });
        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            console.error("Spotify play error", res.status, body);
            toast("No se pudo reproducir: " + ((body.error && body.error.message) || "error " + res.status));
            return false;
        }
        state.playingId = song.id;
        return true;
    },

    toggle() {
        if (this.sdk) this.sdk.togglePlay();
    }
};

function currentSong() {
    return (
        state.favorites.find((song) => song.id === state.currentId) ||
        (state.extra && state.extra.id === state.currentId ? state.extra : null)
    );
}

let playRequest = 0;
function startSong(song) {
    const request = ++playRequest;
    state.isPlaying = true;
    state.position = 0;
    state.lastSyncPosition = 0;
    state.lastSyncTime = Date.now();
    startPlaybackTicker();
    updatePlayButton();
    Player.play(song).catch(() => {
        toast("Sin conexión con Spotify.");
        return false;
    }).then((ok) => {
        if (!ok && request === playRequest) {
            state.isPlaying = false;
            stopPlaybackTicker();
            updatePlayButton();
        }
    });
}

function togglePlay() {
    const song = currentSong();
    if (!song) return;
    if (!state.isPlaying && state.playingId !== song.id) {
        startSong(song); // otra canción: empezar esta
    } else {
        state.isPlaying = !state.isPlaying;
        if (state.isPlaying) {
            state.lastSyncPosition = state.position || 0;
            state.lastSyncTime = Date.now();
            startPlaybackTicker();
        } else {
            stopPlaybackTicker();
        }
        updatePlayButton();
        Player.toggle();
    }
}

/* Helper de formateo de tiempo (mm:ss) */
function formatTime(ms) {
    const totalSec = Math.floor((ms || 0) / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return min + ":" + (sec < 10 ? "0" : "") + sec;
}

let playbackTimer = null;
let syncCounter = 0;
function startPlaybackTicker() {
    clearInterval(playbackTimer);
    if (!state.lastSyncTime) state.lastSyncTime = Date.now();
    if (state.lastSyncPosition === undefined) state.lastSyncPosition = state.position || 0;

    playbackTimer = setInterval(() => {
        if (!state.isPlaying) {
            clearInterval(playbackTimer);
            return;
        }

        syncCounter++;
        // Sincronizar con el SDK de Spotify periódicamente cada ~1 segundo
        if (syncCounter % 5 === 0 && Player.sdk && typeof Player.sdk.getCurrentState === "function") {
            Player.sdk.getCurrentState().then((s) => {
                if (s && !s.paused) {
                    state.isPlaying = true;
                    if (s.duration) state.duration = s.duration;
                    if (typeof s.position === "number") {
                        state.lastSyncPosition = s.position;
                        state.lastSyncTime = Date.now();
                    }
                }
            }).catch(() => {});
        }

        const elapsed = Date.now() - (state.lastSyncTime || Date.now());
        state.position = Math.min(state.duration || 180000, (state.lastSyncPosition || 0) + elapsed);

        if (state.position >= (state.duration || 180000)) {
            state.position = 0;
            state.lastSyncPosition = 0;
            state.lastSyncTime = Date.now();
            autoAdvance();
            return;
        }
        if (typeof SongDetail !== "undefined" && SongDetail.isOpen) SongDetail.updateProgress();
        if (typeof MiniPlayer !== "undefined") MiniPlayer.updateProgress();
    }, 200);
}

function stopPlaybackTicker() {
    clearInterval(playbackTimer);
    if (state.lastSyncTime) {
        const elapsed = Date.now() - state.lastSyncTime;
        state.position = Math.min(state.duration || 180000, (state.lastSyncPosition || 0) + elapsed);
    }
    state.lastSyncTime = null;
}

let lastAdvance = 0;
/* El cronómetro y Spotify avisan a la vez que terminó: avanzar una sola vez */
function autoAdvance() {
    if (Date.now() - lastAdvance < 3000) return;
    lastAdvance = Date.now();
    playNext();
}

/* Lo que suena después: primero la fila; si está vacía, la siguiente favorita */
function upcomingSong() {
    if (state.queue.length) return state.queue[0];
    const favorites = getFavoriteSongs();
    if (favorites.length < 2 && !(favorites.length === 1 && state.extra)) return null;
    const index = favorites.findIndex((song) => song.id === state.currentId);
    return favorites[(index + 1) % favorites.length];
}

function playNext() {
    const next = upcomingSong();
    if (next) showSong(next, true);
}

function previousSong() {
    const favorites = getFavoriteSongs();
    if (favorites.length < 2 && !(favorites.length === 1 && state.extra)) return null;
    const index = favorites.findIndex((song) => song.id === state.currentId);
    if (index === -1) return favorites[0] || null;
    return favorites[(index - 1 + favorites.length) % favorites.length];
}

function playPrev() {
    const prev = previousSong();
    if (prev) showSong(prev, true);
}

function updatePlayButton() {
    Mood.setPlaying(state.isPlaying);
    updateHeaderColor();
    if (playBtn) {
        playBtn.innerHTML = icon(state.isPlaying ? "pause" : "play");
        playBtn.setAttribute("aria-label", state.isPlaying ? "Pausar" : "Reproducir");
    }
    if (typeof SongDetail !== "undefined") SongDetail.updateState();
    if (typeof MiniPlayer !== "undefined") MiniPlayer.update(currentSong());
}

/* Cambia el color del título a blanco y el app a dark cuando hay mood activo en home */
function updateHeaderColor() {
    const titleEl = document.getElementById("section-title");
    const appEl = document.querySelector(".app");
    if (!titleEl || !appEl) return;
    const hasMood = document.getElementById("mood") &&
        document.getElementById("mood").classList.contains("ready");
    const onHome = state.section === "home";
    const active = onHome && hasMood;
    if (active) {
        titleEl.style.color = "#ffffff";
        titleEl.style.textShadow = "0 1px 10px rgba(0,0,0,0.5)";
        appEl.classList.add("mood-active");
    } else {
        titleEl.style.color = "";
        titleEl.style.textShadow = "";
        appEl.classList.remove("mood-active");
    }
}

/* Muestra una canción en la tarjeta principal (y la reproduce si se pide) */
function showSong(song, shouldPlay) {
    if (state.queue.length && state.queue[0].id === song.id) {
        state.queue.shift(); // ya le tocaba: sale de la fila
        saveQueue();
    }
    state.extra = isFavorite(song.id) ? null : song;
    state.currentId = song.id;
    state.isPlaying = shouldPlay;
    state.position = 0;
    if (typeof MiniPlayer !== "undefined") {
        MiniPlayer.dismissed = false;
        MiniPlayer.setCollapsed(false);
    }
    renderHome();
    if (shouldPlay) startSong(song);
    startPlaybackTicker();
    if (typeof SongDetail !== "undefined" && SongDetail.isOpen) SongDetail.open(song);
    if (typeof MiniPlayer !== "undefined") MiniPlayer.update(song);
    $("main").scrollTo({ top: 0, behavior: "smooth" });
}

function selectSong(id, shouldPlay) {
    const song = state.favorites.find((fav) => fav.id === id);
    if (song) showSong(song, shouldPlay);
}

/* ---------- Fondo con los colores de la canción ----------
   Saca los colores dominantes de la carátula y los mueve despacio detrás de la pantalla;
   se anima mientras suena y se detiene en pausa. (Spotify no entrega el audio ni el ritmo
   a las apps, así que el movimiento acompaña a la música pero no sigue cada golpe.) */
const Mood = {
    id: null,
    token: 0,
    cache: {},

    setPlaying(on) {
        const box = document.getElementById("mood");
        if (box) box.classList.toggle("playing", Boolean(on));
    },

    update(song) {
        const box = document.getElementById("mood");
        if (!box) return;
        if (!song) {
            this.id = null;
            box.classList.remove("ready");
            updateHeaderColor();
            return;
        }
        if (this.id === song.id) return;
        this.id = song.id;
        const mine = ++this.token;

        this.palette(song).then((colors) => {
            if (mine !== this.token) return; // llegó otra canción mientras tanto
            box.classList.remove("ready"); // se desvanece, cambia de color y vuelve
            updateHeaderColor();
            setTimeout(() => {
                if (mine !== this.token) return;
                colors.forEach((color, i) => box.style.setProperty("--m" + (i + 1), color));
                box.classList.add("ready");
                updateHeaderColor();
            }, box.classList.contains("ready") ? 280 : 0);
        });
    },

    async palette(song) {
        if (this.cache[song.id]) return this.cache[song.id];
        let colors = song.image ? await extractPalette(song.image) : null;
        if (!colors) {
            // Sin carátula: colores monocromáticos ricos y oscuros basados en el id
            const hue = hashCode(song.id) % 360;
            colors = [
                "hsl(" + hue + ",75%,28%)",
                "hsl(" + ((hue + 20) % 360) + ",70%,19%)",
                "hsl(" + ((hue - 20 + 360) % 360) + ",80%,34%)"
            ];
        }
        this.cache[song.id] = colors;
        return colors;
    }
};

/* Conversión RGB a HSL para preservar la pureza y saturación del color */
function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

/* Tres colores dominantes de la carátula, vivos y monocromáticos para el fondo dark */
function extractPalette(url) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onerror = () => resolve(null);
        img.onload = () => {
            try {
                const size = 32;
                const canvas = document.createElement("canvas");
                canvas.width = canvas.height = size;
                const ctx = canvas.getContext("2d", { willReadFrequently: true });
                ctx.drawImage(img, 0, 0, size, size);
                const data = ctx.getImageData(0, 0, size, size).data;

                const buckets = {};
                for (let i = 0; i < data.length; i += 4) {
                    if (data[i + 3] < 200) continue;
                    const r = data[i], g = data[i + 1], b = data[i + 2];
                    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
                    const slot = buckets[key] || (buckets[key] = { n: 0, r: 0, g: 0, b: 0 });
                    slot.n++; slot.r += r; slot.g += g; slot.b += b;
                }

                const list = Object.values(buckets).map((slot) => {
                    const r = slot.r / slot.n, g = slot.g / slot.n, b = slot.b / slot.n;
                    const max = Math.max(r, g, b), min = Math.min(r, g, b);
                    const sat = max ? (max - min) / max : 0;
                    const light = (max + min) / 510;
                    // Excluir colores demasiado oscuros o totalmente blancos
                    const penalty = light < 0.08 || light > 0.92 ? 0.1 : 1;
                    return { r, g, b, score: slot.n * (0.3 + sat * 2) * penalty };
                }).sort((a, c) => c.score - a.score);

                const picked = [];
                for (const color of list) {
                    const far = picked.every((p) => Math.hypot(p.r - color.r, p.g - color.g, p.b - color.b) > 50);
                    if (far) picked.push(color);
                    if (picked.length === 3) break;
                }
                if (!picked.length) return resolve(null);
                while (picked.length < 3) picked.push(picked[picked.length - 1]);

                // Generar colores ricos, saturados y oscuros que preservan el matiz monocromático exacto de la portada
                const formatColor = (c, i) => {
                    const [h, s] = rgbToHsl(c.r, c.g, c.b);
                    const sat = Math.max(s, 72); // garantizar tono vivo y notorio
                    const light = i === 0 ? 28 : i === 1 ? 19 : 34; // oscuro pero luminoso, nunca blanco ni negro opaco
                    return "hsl(" + h + "," + sat + "%," + light + "%)";
                };
                resolve(picked.map(formatColor));
            } catch (error) {
                resolve(null); // la carátula no permite leer píxeles (CORS)
            }
        };
        img.src = url;
    });
}

/* ---------- Home ---------- */
function getFavoriteSongs() {
    return state.favorites;
}

function renderHome() {
    const favorites = getFavoriteSongs();

    // Sin favoritas pero con la fila llena: empieza por la primera de la fila
    if (!favorites.length && !currentSong() && state.queue.length) {
        state.extra = state.queue.shift();
        state.currentId = state.extra.id;
        saveQueue();
    }

    const hasContent = favorites.length > 0 || Boolean(currentSong());
    $("home-content").hidden = !hasContent;
    $("empty-home").hidden = hasContent;

    if (!hasContent) {
        state.currentId = null;
        state.isPlaying = false;
        playBtn = null;
        Mood.update(null);
        return;
    }

    if (!currentSong()) {
        state.currentId = favorites[0].id;
        state.isPlaying = false;
    }

    const current = currentSong();
    renderFeatured(current, upcomingSong());
    renderQueue();
    renderCollection(favorites.filter((song) => song.id !== current.id));
    Mood.update(current);
}

function renderFeatured(current, next) {
    const track = $("featured");
    track.replaceChildren();
    track.classList.toggle("solo", !next);

    const card = el("article", "featured-card");
    const info = el("div", "card-info");
    info.style.cursor = "pointer";
    info.append(el("h3", "song-title", current.title), el("p", "song-artist", current.artist));
    info.addEventListener("click", () => {
        if (typeof SongDetail !== "undefined") SongDetail.open(current);
    });

    const controls = el("div", "card-controls");
    playBtn = el("button", "play-btn");
    playBtn.type = "button";
    playBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        togglePlay();
    });
    controls.append(playBtn);

    if (next) {
        const nextBtn = el("button", "icon-btn");
        nextBtn.type = "button";
        nextBtn.setAttribute("aria-label", "Siguiente canción");
        nextBtn.innerHTML = icon("next");
        nextBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            showSong(next, state.isPlaying);
        });
        controls.append(nextBtn);
    }

    // Contenedor de portada con botón para ver en grande
    const coverWrap = el("div", "featured-cover-wrap");
    coverWrap.setAttribute("title", "Toca para ver en grande");
    coverWrap.append(makeCover(current, "cover-lg"));
    const expandBtn = el("button", "featured-expand-btn");
    expandBtn.type = "button";
    expandBtn.setAttribute("aria-label", "Ver canción en grande");
    expandBtn.innerHTML = '<svg class="icon" viewBox="0 0 24 24"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
    expandBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (typeof SongDetail !== "undefined") SongDetail.open(current);
    });
    coverWrap.append(expandBtn);
    coverWrap.addEventListener("click", () => {
        if (typeof SongDetail !== "undefined") SongDetail.open(current);
    });

    card.append(coverWrap, info, controls);
    track.append(card);

    if (next) {
        const peek = el("button", "peek-card");
        peek.type = "button";
        peek.setAttribute("aria-label", "Siguiente: " + next.title);
        peek.append(makeCover(next, "cover-lg"), el("p", "song-title", next.title));
        peek.addEventListener("click", () => showSong(next, state.isPlaying));
        track.append(peek);
    }

    updatePlayButton();
}

function renderCollection(songs) {
    const list = $("collection");
    list.replaceChildren();
    songs.forEach((song, i) => {
        const row = songRow(song, { onSelect: () => selectSong(song.id, true), action: queueButton(song) });
        row.style.setProperty("--i", Math.min(i, 8)); // escalona la entrada
        list.append(row);
    });
}

/* La fila: canciones que suenan a continuación (se pueden quitar o tocar para oírlas ya) */
function renderQueue() {
    const list = $("queue-list");
    list.replaceChildren();
    $("queue-row").hidden = state.queue.length === 0;
    state.queue.forEach((song, i) => {
        const remove = el("button", "fav-btn queue-remove");
        remove.type = "button";
        remove.setAttribute("aria-label", "Quitar de la lista: " + song.title);
        remove.innerHTML = icon("x");
        let row;
        remove.addEventListener("click", () => {
            if (!row || row.classList.contains("row-removing")) return;
            row.classList.add("row-removing");
            setTimeout(() => {
                const at = state.queue.indexOf(song);
                if (at !== -1) removeFromQueue(at);
            }, 220);
        });
        row = songRow(song, { onSelect: () => showSong(song, true), action: remove });
        row.style.setProperty("--i", Math.min(i, 8));
        list.append(row);
    });
}

function addToQueue(song) {
    state.queue.push(song);
    saveQueue();
    renderHome();
    toast("Añadida para sonar a continuación: " + song.title, 2200);
}

function removeFromQueue(index) {
    state.queue.splice(index, 1);
    saveQueue();
    renderHome();
}

function queueButton(song) {
    const btn = el("button", "fav-btn queue-btn");
    btn.type = "button";
    btn.setAttribute("aria-label", "Poner a sonar a continuación: " + song.title);
    btn.innerHTML = icon("queueAdd");
    btn.addEventListener("click", () => addToQueue(song));
    return btn;
}

/* Fila reutilizable: carátula + título/artista (+ botón opcional a la derecha) */
function songRow(song, options) {
    const row = el("li", "song-row");
    const main = options.onSelect ? el("button", "song-main") : el("div", "song-main");

    if (options.onSelect) {
        main.type = "button";
        main.addEventListener("click", options.onSelect);
    }

    const text = el("div", "song-text");
    text.append(el("p", "song-title", song.title), el("p", "song-artist", song.artist));
    main.append(makeCover(song, "cover-sm"), text);
    row.append(main);

    if (options.action) row.append(options.action);
    return row;
}

/* ---------- Favoritos ---------- */
function isFavorite(id) {
    return state.favorites.some((song) => song.id === id);
}

function toggleFavorite(song) {
    if (isFavorite(song.id)) {
        if (song.id === state.currentId) state.extra = song; // sigue visible mientras suena
        state.favorites = state.favorites.filter((fav) => fav.id !== song.id);
    } else {
        state.favorites.push(song);
    }
    saveFavorites();
    renderHome();
    if (typeof SongDetail !== "undefined" && SongDetail.isOpen) {
        SongDetail.updateState();
    }
}

function favoriteButton(song) {
    const btn = el("button", "fav-btn");
    btn.type = "button";

    const refresh = () => {
        const fav = isFavorite(song.id);
        btn.setAttribute("aria-pressed", String(fav));
        btn.setAttribute("aria-label", (fav ? "Quitar de favoritas: " : "Agregar a favoritas: ") + song.title);
        btn.innerHTML = icon(fav ? "check" : "plus");
    };

    btn.addEventListener("click", () => {
        toggleFavorite(song);
        refresh();
    });

    refresh();
    return btn;
}

/* ---------- Autenticación (Authorization Code + PKCE, sin Client Secret) ---------- */
function randomString(length) {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
    const values = crypto.getRandomValues(new Uint8Array(length));
    return Array.from(values, (v) => chars[v % chars.length]).join("");
}

function sha256FallbackBytes(str) {
    const bytes = new TextEncoder().encode(str);
    const K = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;

    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);

    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let i = 0; i < paddedLen; i += 64) {
        for (let t = 0; t < 16; t++) w[t] = view.getUint32(i + t * 4, false);
        for (let t = 16; t < 64; t++) {
            const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
            const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
            w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
        }
        let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
        for (let t = 0; t < 64; t++) {
            const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
            const ch = (e & f) ^ (~e & g);
            const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
            const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) >>> 0;
            h = g; g = f; f = e; e = (d + temp1) >>> 0;
            d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
        }
        h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    [h0, h1, h2, h3, h4, h5, h6, h7].forEach((val, idx) => outView.setUint32(idx * 4, val, false));
    return out;
}

async function sha256Base64Url(text) {
    let bytes;
    if (window.crypto && crypto.subtle) {
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
        bytes = new Uint8Array(digest);
    } else {
        bytes = sha256FallbackBytes(text);
    }
    let binary = "";
    bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function login() {
    const verifier = randomString(64);
    writeStorage(VERIFIER_KEY, verifier);
    const params = new URLSearchParams({
        client_id: CLIENT_ID,
        response_type: "code",
        redirect_uri: REDIRECT_URI,
        code_challenge_method: "S256",
        code_challenge: await sha256Base64Url(verifier),
        scope: "streaming user-read-email user-read-private user-modify-playback-state"
    });
    location.assign(AUTH_URL + "?" + params);
}

function saveTokens(data) {
    const previous = readStorage(AUTH_KEY) || {};
    writeStorage(AUTH_KEY, {
        access_token: data.access_token,
        refresh_token: data.refresh_token || previous.refresh_token,
        expires_at: Date.now() + data.expires_in * 1000
    });
}

async function requestToken(body) {
    const res = await fetch(TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: CLIENT_ID, ...body })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        console.error("Spotify token error", res.status, data);
        const error = new Error(data.error_description || data.error || "error " + res.status);
        error.code = data.error;
        throw error;
    }
    saveTokens(data);
}

/* Si la URL trae ?code=..., Spotify acaba de devolvernos al usuario */
async function handleAuthRedirect() {
    const params = new URLSearchParams(location.search);
    if (!params.has("code") && !params.has("error")) return null;

    const code = params.get("code");
    history.replaceState(null, "", location.pathname); // limpia la URL

    if (!code) return "Spotify canceló el inicio de sesión (" + (params.get("error") || "sin código") + ").";
    try {
        await requestToken({
            grant_type: "authorization_code",
            code,
            redirect_uri: REDIRECT_URI,
            code_verifier: readStorage(VERIFIER_KEY) || ""
        });
        writeStorage(VERIFIER_KEY, null);
        toast("Conectado con Spotify ✓", 3500);
        return null;
    } catch (error) {
        return "No se pudo conectar con Spotify: " + error.message + " (Redirect URI usado: " + REDIRECT_URI + ")";
    }
}

let refreshing = null;
async function getToken() {
    const auth = readStorage(AUTH_KEY);
    if (!auth) return null;
    if (auth.expires_at - 60000 > Date.now()) return auth.access_token;
    if (!auth.refresh_token) return null;
    if (!refreshing) {
        refreshing = requestToken({ grant_type: "refresh_token", refresh_token: auth.refresh_token })
            .then(() => (readStorage(AUTH_KEY) || {}).access_token || null)
            .catch((error) => {
                // solo se borra la sesión si Spotify la rechaza
                if (error.code === "invalid_grant") writeStorage(AUTH_KEY, null);
                return null;
            })
            .finally(() => (refreshing = null));
    }
    return refreshing;
}

/* ---------- Búsqueda en Spotify con paginación ---------- */
function toSong(track) {
    const images = (track.album && track.album.images) || [];
    return {
        id: track.id,
        title: track.name,
        artist: track.artists.map((artist) => artist.name).join(", "),
        image: (images[1] || images[0] || {}).url || "",
        uri: track.uri
    };
}

async function spotifySearch(query, page) {
    const token = await getToken();
    if (!token) throw new Error("NO_AUTH");

    const params = new URLSearchParams({
        q: query,
        type: "track",
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE
    });
    const res = await fetch(API_URL + "/search?" + params, {
        headers: { Authorization: "Bearer " + token }
    });

    if (res.status === 401) {
        writeStorage(AUTH_KEY, null);
        throw new Error("NO_AUTH");
    }
    if (res.status === 429) throw new Error("Demasiadas búsquedas seguidas. Espera un momento.");
    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        console.error("Spotify search error", res.status, body);
        const detail = body.error && body.error.message ? ": " + body.error.message : "";
        throw new Error("Spotify respondió con error " + res.status + detail);
    }

    const data = await res.json();
    const items = data.tracks.items.filter(Boolean).map(toSong);
    return {
        items,
        total: typeof data.tracks.total === "number" ? data.tracks.total : null,
        hasNext: Boolean(data.tracks.next)
    };
}

let searchTimer = null;
let searchRequest = 0; // descarta respuestas viejas si el usuario sigue escribiendo

function scheduleSearch() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderSearch, 400);
}

async function renderSearch() {
    const requestId = ++searchRequest;
    const summary = $("search-summary");
    const list = $("search-results");
    const loginBox = $("login-box");

    const showMessage = (text) => {
        summary.textContent = text;
        list.replaceChildren();
        $("pager").hidden = true;
    };

    if (!readStorage(AUTH_KEY)) {
        loginBox.hidden = false;
        showMessage("");
        return;
    }
    loginBox.hidden = true;
    showMessage("Buscando...");

    try {
        const { items, total, hasNext } = await spotifySearch(state.query, state.page);
        if (requestId !== searchRequest) return;

        const maxPages = Math.floor(MAX_OFFSET / PAGE_SIZE);
        const totalPages = total === null ? null : Math.max(1, Math.min(Math.ceil(total / PAGE_SIZE), maxPages));
        const canGoNext = state.page < maxPages && (totalPages === null ? hasNext : state.page < totalPages);

        summary.textContent = !items.length
            ? "Sin resultados"
            : total === null
                ? "Resultados"
                : total.toLocaleString("es") + (total === 1 ? " resultado" : " resultados");

        list.replaceChildren();
        items.forEach((song, i) => {
            const actions = el("div", "row-actions");
            actions.append(queueButton(song), favoriteButton(song));
            const row = songRow(song, { action: actions });
            row.style.setProperty("--i", Math.min(i, 10));
            list.append(row);
        });

        $("pager").hidden = state.page === 1 && !canGoNext;
        $("page-label").textContent = totalPages === null ? "Página " + state.page : state.page + " / " + totalPages;
        $("prev-page").disabled = state.page <= 1;
        $("next-page").disabled = !canGoNext;
    } catch (error) {
        if (requestId !== searchRequest) return;
        if (error.message === "NO_AUTH") {
            loginBox.hidden = false;
            showMessage("");
        } else {
            showMessage(error.message === "Failed to fetch" ? "Sin conexión con Spotify." : error.message);
        }
    }
}

function changePage(delta) {
    state.page += delta;
    renderSearch();
    $("main").scrollTop = 0;
}

/* ---------- Vistas y navegación ---------- */
function showView() {
    const onHome = state.section === "home";
    const onWriting = state.section === "escritura";
    const onCalendar = state.section === "calendario";
    const searching = onHome && state.query !== "";

    $("view-home").hidden = !onHome || searching;
    $("view-search").hidden = !searching;
    $("view-writing").hidden = !onWriting;
    const onJuegos = state.section === "juegos";
    if ($("view-calendar")) $("view-calendar").hidden = !onCalendar;
    if ($("view-juegos")) $("view-juegos").hidden = !onJuegos;
    $("view-regalos").hidden = state.section !== "regalos";
    $("view-soon").hidden = state.section === "regalos" || onHome || onWriting || onCalendar || onJuegos;
    $("search-form").hidden = !(onHome || onWriting);
    $("add-book-btn").hidden = !onWriting;
    $("home-login").hidden = !!readStorage(AUTH_KEY);
    $("mood").hidden = !onHome;

    if (searching) scheduleSearch();
    else {
        clearTimeout(searchTimer); // no buscar con el texto ya borrado
        searchRequest++;
    }
    $("main").scrollTop = 0;
}

function goTo(section) {
    const previous = state.section;
    state.section = section;
    $("section-title").textContent = SECTION_TITLES[section] || "Música";

    // El buscador se comparte: cada sección lo usa a su manera
    $("search-input").value = "";
    $("search-input").placeholder = section === "escritura" ? "Buscar libro" : "Canción o artista";
    state.query = "";
    state.page = 1;

    if (typeof Writing !== "undefined") {
        if (section === "escritura") Writing.enter();
        else if (previous === "escritura") Writing.leave();
    }

    if (typeof Calendar !== "undefined") {
        if (section === "calendario") Calendar.enter();
        else if (previous === "calendario") Calendar.leave();
    }

    document.querySelectorAll(".nav-btn").forEach((btn) => {
        if (btn.dataset.section === section) {
            btn.setAttribute("aria-current", "page");
        } else {
            btn.removeAttribute("aria-current");
        }
    });

    updateHeaderColor();
    showView();
    if (section === "regalos") window.Regalos.enter();
    if (window.Games) {
        if (section === "juegos") window.Games.enter();
        else if (previous === "juegos") window.Games.leave();
    }

    if (typeof MiniPlayer !== "undefined") MiniPlayer.update(currentSong());
}
window.goTo = goTo;

/* ---------- Eventos ---------- */
document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => goTo(btn.dataset.section));
});

$("search-input").addEventListener("input", (event) => {
    if (state.section === "escritura") {
        Writing.setFilter(event.target.value.trim());
        return;
    }
    state.query = event.target.value.trim();
    state.page = 1;
    showView();
});

$("search-form").addEventListener("submit", (event) => {
    event.preventDefault();
    $("search-input").blur(); // cierra el teclado
});

$("login-btn").addEventListener("click", login);
$("home-login-btn").addEventListener("click", login);
$("prev-page").addEventListener("click", () => changePage(-1));
$("next-page").addEventListener("click", () => changePage(1));

/* ==========================================================
   Panel de Detalle de Canción (SongDetail - modal estilo referencia)
   ========================================================== */
const SongDetail = {
    isOpen: false,
    showingQueue: false,

    open(song) {
        if (!song) song = currentSong();
        if (!song) return;
        this.isOpen = true;
        this.showingQueue = false;

        const modal = $("song-detail");
        if (!modal) return;
        modal.hidden = false;

        $("sd-body-main").hidden = false;
        $("sd-body-queue").hidden = true;
        $("sd-header-title").textContent = "Reproduciendo";

        // Título y artista
        $("sd-title").textContent = song.title;
        $("sd-artist-text").textContent = song.artist;

        // Portada
        const img = $("sd-arch-img");
        const fallback = $("sd-arch-fallback");
        if (song.image) {
            img.src = song.image;
            img.style.display = "block";
            fallback.style.display = "none";
        } else {
            img.style.display = "none";
            fallback.style.display = "grid";
        }

        // Ambient glow en el modal según la carátula
        Mood.palette(song).then((colors) => {
            const bg = $("sd-bg");
            if (bg && colors && song.id === state.currentId) {
                bg.style.setProperty("--sd-c1", colors[0]);
                bg.style.setProperty("--sd-c2", colors[1]);
                bg.style.setProperty("--sd-c3", colors[2]);
            }
        });

        this.updateState();
    },

    close() {
        this.isOpen = false;
        const modal = $("song-detail");
        if (modal) modal.hidden = true;
    },

    toggleQueue() {
        this.showingQueue = !this.showingQueue;
        $("sd-body-main").hidden = this.showingQueue;
        $("sd-body-queue").hidden = !this.showingQueue;
        $("sd-header-title").textContent = this.showingQueue ? "A continuación" : "Reproduciendo";
        if (this.showingQueue) this.renderQueueView();
    },

    renderQueueView() {
        const container = $("sd-queue-items");
        if (!container) return;
        container.replaceChildren();

        const allSongs = [...state.queue, ...state.favorites];
        const unique = [];
        const seen = new Set();
        allSongs.forEach((s) => {
            if (!seen.has(s.id)) {
                seen.add(s.id);
                unique.push(s);
            }
        });

        if (!unique.length) {
            container.append(el("p", "empty", "No hay canciones agregadas."));
            return;
        }

        unique.forEach((s) => {
            const row = el("div", "sd-queue-row" + (s.id === state.currentId ? " active" : ""));
            row.append(makeCover(s, "cover-sm"));
            const meta = el("div", "sd-queue-meta");
            meta.append(el("p", "q-title", s.title), el("p", "q-artist", s.artist));
            row.append(meta);
            row.addEventListener("click", () => {
                showSong(s, true);
                this.showingQueue = false;
                $("sd-body-main").hidden = false;
                $("sd-body-queue").hidden = true;
                $("sd-header-title").textContent = "Reproduciendo";
            });
            container.append(row);
        });
    },

    updateState() {
        if (!this.isOpen) return;
        const song = currentSong();
        if (!song) return;

        $("sd-title").textContent = song.title;
        $("sd-artist-text").textContent = song.artist;

        const img = $("sd-arch-img");
        const fallback = $("sd-arch-fallback");
        if (song.image) {
            img.src = song.image;
            img.style.display = "block";
            fallback.style.display = "none";
        } else {
            img.style.display = "none";
            fallback.style.display = "grid";
        }

        const playBtnEl = $("sd-play");
        if (playBtnEl) {
            playBtnEl.innerHTML = icon(state.isPlaying ? "pause" : "play");
            playBtnEl.setAttribute("aria-label", state.isPlaying ? "Pausar" : "Reproducir");
        }

        this.updateProgress();
    },

    updateProgress() {
        if (!this.isOpen) return;
        const pos = state.position || 0;
        const dur = state.duration || 180000;
        const ratio = Math.min(1, Math.max(0, pos / dur));

        const timeText = $("sd-current-time");
        if (timeText) timeText.textContent = formatTime(pos);

        const meter = $("sd-arc-meter");
        if (meter) {
            const total = 465;
            const offset = total - (ratio * total);
            meter.style.strokeDashoffset = offset;
        }

        const knob = $("sd-arc-knob");
        if (knob) {
            // Curva semicircular que va desde (14, 10) hacia abajo hasta (160, 156) y sube a (306, 10)
            const angle = ratio * Math.PI;
            const cx = 160 - 146 * Math.cos(angle);
            const cy = 10 + 146 * Math.sin(angle);
            knob.setAttribute("cx", cx.toFixed(1));
            knob.setAttribute("cy", cy.toFixed(1));
        }
    }
};

/* ==========================================================
   Mini Reproductor Flotante y Arrastrable (MiniPlayer)
   ========================================================== */
const MiniPlayer = {
    collapsed: false,
    dismissed: false,

    setCollapsed(val) {
        this.collapsed = Boolean(val);
        const el = $("mini-player");
        if (!el) return;
        el.classList.toggle("collapsed", this.collapsed);

        if (!this.collapsed) {
            // Restaurar posición y tamaño predeterminados de la píldora sobre el navbar
            el.style.left = "14px";
            el.style.right = "14px";
            el.style.top = "auto";
            el.style.bottom = "calc(108px + env(safe-area-inset-bottom))";
            el.style.width = "auto";
            el.style.height = "auto";
            el.style.transform = "";
            el.style.opacity = "";
        } else {
            el.style.width = "56px";
            el.style.height = "56px";
        }
    },

    dismiss() {
        this.dismissed = true;
        const el = $("mini-player");
        if (el) {
            el.style.transition = "transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease";
            el.style.transform = "translateY(16px) scale(0.75)";
            el.style.opacity = "0";
            setTimeout(() => {
                el.hidden = true;
                el.style.transform = "";
                el.style.opacity = "";
                el.style.transition = "";
            }, 290);
        }
        if (navigator.vibrate) {
            try { navigator.vibrate(30); } catch (_) {}
        }
    },

    dismissIntoTrash(trashEl) {
        this.dismissed = true;
        const el = $("mini-player");
        if (!el) return;

        if (trashEl) {
            trashEl.classList.add("trash-hover", "active");
        }

        const app = document.querySelector(".app") || document.body;
        const appRect = app.getBoundingClientRect();
        let targetX = appRect.width / 2;
        let targetY = appRect.height - 70;

        if (trashEl) {
            const tr = trashEl.getBoundingClientRect();
            targetX = tr.left + tr.width / 2 - appRect.left;
            targetY = tr.top + tr.height / 2 - appRect.top;
        }

        const elW = el.offsetWidth || 56;
        const elH = el.offsetHeight || 56;
        const destLeft = targetX - elW / 2;
        const destTop = targetY - elH / 2;

        el.style.transition = "left 0.34s cubic-bezier(0.16, 1, 0.3, 1), top 0.34s cubic-bezier(0.16, 1, 0.3, 1), transform 0.34s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease";
        el.style.left = destLeft + "px";
        el.style.top = destTop + "px";
        el.style.transform = "scale(0.06) rotate(240deg)";
        el.style.opacity = "0";

        if (trashEl) {
            const circle = trashEl.querySelector(".trash-icon-circle");
            if (circle) {
                circle.style.transition = "transform 0.18s cubic-bezier(0.16, 1, 0.3, 1)";
                circle.style.transform = "scale(1.35)";
                setTimeout(() => {
                    circle.style.transform = "scale(0.92)";
                }, 180);
            }
        }

        if (navigator.vibrate) {
            try { navigator.vibrate([30, 45, 30]); } catch (_) {}
        }

        setTimeout(() => {
            el.hidden = true;
            el.style.transform = "";
            el.style.opacity = "";
            el.style.transition = "";
            el.classList.remove("sucked-to-trash", "dragging");
            if (trashEl) {
                trashEl.classList.remove("trash-hover");
                const circle = trashEl.querySelector(".trash-icon-circle");
                if (circle) circle.style.transform = "";
                setTimeout(() => {
                    trashEl.classList.remove("active");
                }, 100);
            }
        }, 350);
    },

    update(song) {
        const playerEl = $("mini-player");
        if (!playerEl) return;

        if (this.dismissed || !song) {
            playerEl.hidden = true;
            return;
        }

        playerEl.hidden = false;
        playerEl.classList.toggle("playing", Boolean(state.isPlaying));
        playerEl.classList.toggle("collapsed", this.collapsed);

        const titleEl = $("mini-song-title");
        const artistEl = $("mini-song-artist");
        if (titleEl) titleEl.textContent = song.title;
        if (artistEl) artistEl.textContent = song.artist;

        // Portada en el disco de la píldora y en el disco de la burbuja colapsada
        const discImg = $("mini-disc-img");
        const discFallback = $("mini-disc-fallback");
        const bubbleImg = $("mini-bubble-img");
        const bubbleFallback = $("mini-bubble-fallback");

        if (song.image) {
            if (discImg) { discImg.src = song.image; discImg.style.display = "block"; }
            if (discFallback) discFallback.style.display = "none";
            if (bubbleImg) { bubbleImg.src = song.image; bubbleImg.style.display = "block"; }
            if (bubbleFallback) bubbleFallback.style.display = "none";
        } else {
            if (discImg) discImg.style.display = "none";
            if (discFallback) discFallback.style.display = "block";
            if (bubbleImg) bubbleImg.style.display = "none";
            if (bubbleFallback) bubbleFallback.style.display = "block";
        }

        const toggleBtn = $("mini-toggle");
        if (toggleBtn) {
            toggleBtn.innerHTML = icon(state.isPlaying ? "pause" : "play");
            toggleBtn.setAttribute("aria-label", state.isPlaying ? "Pausar" : "Reproducir");
        }

        this.updateProgress();
        this.initDraggable();
    },

    updateProgress() {
        const bar = $("mini-progress-bar");
        if (!bar) return;
        const pos = state.position || 0;
        const dur = state.duration || 180000;
        const ratio = Math.min(1, Math.max(0, pos / dur));
        bar.style.width = (ratio * 100) + "%";
    },

    initDraggable() {
        const el = $("mini-player");
        if (!el || el.dataset.draggableInit) return;
        el.dataset.draggableInit = "true";

        const trashEl = $("drag-trash-bin");
        let isDragging = false;
        let hasMoved = false;
        let isOverTrash = false;
        let startX = 0, startY = 0;
        let origLeft = 0, origTop = 0;

        el.addEventListener("pointerdown", (e) => {
            // No iniciar arrastre si se tocó un botón interactivo
            hasMoved = false;
            if (e.target.closest("button")) return;

            isDragging = true;
            isOverTrash = false;
            startX = e.clientX;
            startY = e.clientY;

            const rect = el.getBoundingClientRect();
            origLeft = rect.left;
            origTop = rect.top;


        });

        el.addEventListener("pointermove", (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;

            if (!hasMoved && Math.hypot(dx, dy) > 6) {
                hasMoved = true;
                try { el.setPointerCapture(e.pointerId); } catch (_) {}
                el.classList.add("dragging");
                if (trashEl) trashEl.classList.add("active");
            }

            if (hasMoved) {
                const app = document.querySelector(".app") || document.body;
                const appRect = app.getBoundingClientRect();
                const elRect = el.getBoundingClientRect();

                let newLeft = origLeft + dx - appRect.left;
                let newTop = origTop + dy - appRect.top;

                // Contener dentro de la pantalla
                const minLeft = 10;
                const maxLeft = appRect.width - elRect.width - 10;
                const minTop = 50;
                const maxTop = appRect.height - elRect.height - 20;

                newLeft = Math.max(minLeft, Math.min(newLeft, maxLeft));
                newTop = Math.max(minTop, Math.min(newTop, maxTop));

                el.style.left = newLeft + "px";
                el.style.top = newTop + "px";
                el.style.right = "auto";
                el.style.bottom = "auto";

                // Detección de cercanía con el basurero
                if (trashEl) {
                    const trashRect = trashEl.getBoundingClientRect();
                    const trashCenterX = trashRect.left + trashRect.width / 2;
                    const trashCenterY = trashRect.top + trashRect.height / 2;
                    const currentElRect = el.getBoundingClientRect();
                    const elCenterX = currentElRect.left + currentElRect.width / 2;
                    const elCenterY = currentElRect.top + currentElRect.height / 2;
                    const dist = Math.hypot(elCenterX - trashCenterX, elCenterY - trashCenterY);

                    if (dist < 75 || (currentElRect.bottom >= trashRect.top - 10 && Math.abs(elCenterX - trashCenterX) < 65)) {
                        isOverTrash = true;
                        trashEl.classList.add("trash-hover");
                        el.classList.add("sucked-to-trash");
                    } else {
                        isOverTrash = false;
                        trashEl.classList.remove("trash-hover");
                        el.classList.remove("sucked-to-trash");
                    }
                }
            }
        });

        const stopDrag = (e) => {
            if (!isDragging) return;
            isDragging = false;
            el.classList.remove("dragging");
            try { el.releasePointerCapture(e.pointerId); } catch (_) {}

            if (isOverTrash) {
                isOverTrash = false;
                MiniPlayer.dismissIntoTrash(trashEl);
                return;
            }

            if (trashEl) {
                trashEl.classList.remove("active", "trash-hover");
            }
            el.classList.remove("sucked-to-trash");

            // Si estaba colapsado y solo hizo tap (sin arrastrar), expandir de nuevo
            if (!hasMoved && MiniPlayer.collapsed) {
                MiniPlayer.setCollapsed(false);
            }
        };

        el.addEventListener("pointerup", stopDrag);
        el.addEventListener("pointercancel", stopDrag);

        // Prevenir clics accidentales si el usuario arrastró
        el.addEventListener("click", (e) => {
            if (hasMoved) {
                e.stopPropagation();
                e.preventDefault();
                hasMoved = false;
            }
        }, true);
    }
};

/* Listeners de SongDetail */
$("sd-back").addEventListener("click", () => SongDetail.close());
$("sd-queue-toggle").addEventListener("click", () => SongDetail.toggleQueue());
$("sd-queue-inline").addEventListener("click", () => SongDetail.toggleQueue());
$("sd-prev").addEventListener("click", playPrev);
$("sd-play").addEventListener("click", togglePlay);
$("sd-next").addEventListener("click", playNext);
$("sd-shuffle").addEventListener("click", () => {
    if (state.favorites.length > 1) {
        const current = currentSong();
        const others = state.favorites.filter((s) => s.id !== (current ? current.id : null));
        if (others.length) {
            const randomSong = others[Math.floor(Math.random() * others.length)];
            showSong(randomSong, true);
        }
    }
});

/* Listeners de MiniPlayer */
$("mini-disc-tap").addEventListener("click", () => SongDetail.open(currentSong()));
$("mini-meta-tap").addEventListener("click", () => SongDetail.open(currentSong()));
$("mini-bubble").addEventListener("click", (e) => {
    e.stopPropagation();
    MiniPlayer.setCollapsed(false);
});
$("mini-bubble").addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        MiniPlayer.setCollapsed(false);
    }
});
$("mini-prev").addEventListener("click", (e) => {
    e.stopPropagation();
    playPrev();
});
$("mini-toggle").addEventListener("click", (e) => {
    e.stopPropagation();
    togglePlay();
});
$("mini-next").addEventListener("click", (e) => {
    e.stopPropagation();
    playNext();
});
$("mini-x").addEventListener("click", (e) => {
    e.stopPropagation();
    MiniPlayer.setCollapsed(true);
});

/* ---------- Inicio ---------- */
renderHome();
showView();
if (typeof MiniPlayer !== "undefined") MiniPlayer.update(currentSong());

handleAuthRedirect().then((problem) => {
    if (problem) {
        toast(problem, 12000);
    }
    showView(); // actualiza el aviso de conexión
    Player.init();
});
