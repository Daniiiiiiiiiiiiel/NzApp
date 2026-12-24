/* ==========================================================
   Calendario de adviento: reglas compartidas por Juegos y Calendario.
   Cada regalo tiene su juego. El juego N se puede jugar cuando:
     1) superaste el juego N-1, y
     2) ya pasó un día (desde que lo superaste, y desde el inicio).
   ========================================================== */
(function (root) {
    "use strict";

    var CONFIG = {
        fechaInicio: "",     // "2026-12-24" = día 1. Vacío = el día que se abre la app por primera vez
        modoPrueba: true    // true = no hay que esperar días (solo para probar)
    };
    var KEY = "love_app.advent.v3"; // subir el número borra el progreso de regalos y juegos
    var PARTIDAS = ["love_app.clicker.v2", "love_app.historia.v2", "love_app.historia.finales", "love_app.caramelos.v1"];
    var TOTAL = 5;

    function dayOf(date) { return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5); }
    function today() { return dayOf(new Date()); }
    function parse(text) {
        var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text || "");
        return m ? Math.floor(Date.UTC(+m[1], m[2] - 1, +m[3]) / 864e5) : null;
    }

    var state = null;
    function load() {
        try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
        if (!state || typeof state !== "object") state = {};
        if (typeof state.start !== "number") {
            // empezar de cero: también las partidas, o un juego ya ganado daría su regalo solo
            try { PARTIDAS.concat("love_app.advent.v2").forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { }
            state.start = today(); save();
        }
        state.won = state.won || {};
        state.opened = Array.isArray(state.opened) ? state.opened : [];
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }
    function changed() { save(); root.dispatchEvent(new Event("advent-change")); }

    function start() { var fixed = parse(CONFIG.fechaInicio); return fixed === null ? state.start : fixed; }
    function availableFrom(n) {
        var from = start() + n - 1;
        if (n > 1 && state.won[n - 1] !== undefined) from = Math.max(from, state.won[n - 1] + 1);
        return from;
    }

    /* abierto | ganado | jugable | espera (falta un día) | cadena (falta el anterior) */
    function status(n) {
        if (state.opened.indexOf(n) !== -1) return "abierto";
        if (state.won[n] !== undefined) return "ganado";
        if (CONFIG.modoPrueba) return "jugable"; // modo prueba: todo disponible, sin esperar días ni el juego anterior
        if (n > 1 && state.won[n - 1] === undefined) return "cadena";
        if (today() < availableFrom(n)) return "espera";
        return "jugable";
    }

    load();
    root.Advent = {
        total: TOTAL,
        status: status,
        currentDay: function () { return Math.min(TOTAL, Math.max(1, today() - start() + 1)); },
        /* texto para un juego en espera: cuánto falta */
        waitText: function (n) {
            var days = availableFrom(n) - today();
            if (days > 1) return "Se abre en " + days + " días";
            var now = new Date(), midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
            var min = Math.max(1, Math.ceil((midnight - now) / 6e4));
            return "Se abre mañana (en " + (min >= 60 ? Math.floor(min / 60) + " h " : "") + (min % 60) + " min)";
        },
        win: function (n) { if (status(n) === "jugable") { state.won[n] = today(); changed(); } },
        open: function (n) { if (status(n) === "ganado") { state.opened.push(n); changed(); } }
    };
})(window);
