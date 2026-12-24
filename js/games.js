/* ==========================================================
   Sección Juegos: un juego por regalo
   Cada juego es una página aparte que avisa con postMessage:
     {tipo: "juego-superado"} | {tipo: "salir"} | {tipo: "ir-calendario"}
   ========================================================== */
(function (root) {
    "use strict";

    var GAMES = [
        { name: "Caramelos", hint: "Combina 3 o más caramelos iguales", url: "minijuegos/index.html?juego=caramelos", icon: "candy", cardImg: "assets/images/carta_juego1.webp", logoImg: "assets/images/logo_juego1.webp" },
        { name: "Regalo clicker", hint: "Toca el regalo hasta abrirlo", url: "game2/index.html", icon: "tap", cardImg: "assets/images/carta_juego2_optimizado.webp", logoImg: "assets/images/logo_juego2_optimizado.webp" },
        { name: "Historia", hint: "Logra terminar con un beso", url: "minijuegos/historia.html", icon: "story", cardImg: "assets/images/carta_juego3_optimizado.webp", logoImg: "assets/images/logo_juego3_optimizado.webp" },
        { name: "Secuencia", hint: "Repite el orden de las luces", url: "minijuegos/index.html?juego=secuencia", icon: "lights" },
        { name: "Rompecabezas", hint: "Arma el último regalo", url: "minijuegos/index.html?juego=puzzle", icon: "puzzle" }
    ];

    /* Ilustraciones de las cartas (mismo trazo que los regalos) */
    var heart = "M0 14C-22 0-16-18 0-7C16-18 22 0 0 14Z";
    var ART = {
        cards: '<g transform="rotate(-10 70 105)"><rect x="34" y="55" width="72" height="100" rx="12" class="paper"/><path transform="translate(70 105)" d="' + heart + '" class="rose"/></g>' +
            '<g transform="rotate(9 132 108)"><rect x="96" y="60" width="72" height="100" rx="12" class="peach"/><path transform="translate(132 110)" d="' + heart + '" class="paper"/></g>',
        tap: '<rect x="52" y="90" width="96" height="78" rx="10" class="paper"/><rect x="44" y="72" width="112" height="26" rx="8" class="paper"/><rect x="90" y="72" width="20" height="96" class="peach"/>' +
            '<path d="M100 72C76 68 56 50 68 40S98 46 100 72C102 46 120 30 132 40S124 68 100 72Z" class="peach"/><path d="M28 60l16 10M172 60l-16 10M24 112h20M176 112h-20" class="line"/>',
        heart: '<path transform="translate(100 112) scale(2.6)" d="' + heart + '" class="rose thin"/><path transform="translate(46 56) scale(.9)" d="' + heart + '" class="peach"/>' +
            '<path transform="translate(158 64) scale(1.1)" d="' + heart + '" class="paper"/><path d="M62 172q38 18 76 0" class="line"/>',
        lights: '<circle cx="68" cy="72" r="30" class="rose"/><circle cx="134" cy="72" r="30" class="blue"/><circle cx="68" cy="138" r="30" class="peach"/><circle cx="134" cy="138" r="30" class="mint"/>',
        puzzle: '<path d="M45 55h45c-8-18 28-18 20 0h45v42c18-8 18 28 0 20v43h-45c8-18-28-18-20 0H45v-43c18 8 18-28 0-20z" class="paper"/><path transform="translate(100 108) scale(1.3)" d="' + heart + '" class="rose"/>',
        candy: '<circle cx="66" cy="82" r="30" class="rose"/><path d="M122 48l28 48h-56z" class="peach"/><path d="M150 118l26 26-26 26-26-26z" class="blue"/>',
        story: '<path d="M30 58q0-26 26-26h88q26 0 26 26v32q0 26-26 26H98l-32 28v-28H56q-26 0-26-26z" class="paper"/><path transform="translate(102 92) scale(1.25)" d="' + heart + '" class="rose"/>'
    };
    function art(icon) { return '<svg viewBox="0 0 200 200" aria-hidden="true">' + ART[icon] + "</svg>"; }

    var LABEL = { jugable: "Disponible", ganado: "¡Superado!", abierto: "Regalo abierto", espera: "Mañana", cadena: "Bloqueado" };

    var idx = null, playing = 0, timer = null;
    var $ = function (id) { return document.getElementById(id); };
    var locked = function (s) { return s === "espera" || s === "cadena"; };

    function build() {
        var viewJuegos = $("view-juegos"), appRoot = document.querySelector(".app");
        if (viewJuegos && appRoot && !$("games-bg")) {
            var bg = document.createElement("div");
            bg.id = "games-bg";
            bg.className = "games-bg";
            appRoot.insertBefore(bg, appRoot.firstChild);
            var syncBg = function () { bg.hidden = viewJuegos.hidden; };
            syncBg();
            new MutationObserver(syncBg).observe(viewJuegos, { attributes: true, attributeFilter: ["hidden"] });
        }
        $("games-root").innerHTML =
            '<div class="game-head"><div class="game-logo" id="game-logo"></div><h2 id="game-name"></h2><p id="game-hint" aria-live="polite"></p></div>' +
            '<div class="game-stage-row">' +
            '<button type="button" class="game-arrow" id="game-prev" aria-label="Juego anterior"><svg class="icon" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
            '<div class="game-track" id="game-track">' + GAMES.map(function (g, i) {
                if (g.cardImg) {
                    return '<div class="game-slide"><button type="button" class="game-card has-cover" data-i="' + i + '">' +
                        '<img class="game-card-cover" src="' + g.cardImg + '" alt="' + g.name + '"></button></div>';
                }
                return '<div class="game-slide"><button type="button" class="game-card" data-i="' + i + '">' +
                    '<span class="game-num">Día ' + (i + 1) + "</span>" + art(g.icon) + '<span class="game-state"></span></button></div>';
            }).join("") + "</div>" +
            '<button type="button" class="game-arrow" id="game-next" aria-label="Juego siguiente"><svg class="icon" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' +
            "</div>" +
            '<div class="game-dots" id="game-dots">' + GAMES.map(function () { return "<i></i>"; }).join("") + "</div>" +
            '<button type="button" class="game-play" id="game-play"></button>';

        $("game-prev").onclick = function () { scrollToGame(idx - 1, true); };
        $("game-next").onclick = function () { scrollToGame(idx + 1, true); };
        $("game-play").onclick = function () { play(idx); };
        $("game-track").addEventListener("click", function (e) {
            var card = e.target.closest(".game-card");
            if (card) play(+card.dataset.i);
        });
        $("game-track").addEventListener("scroll", function () {
            var w = this.clientWidth;
            if (!w) return;
            var i = Math.max(0, Math.min(GAMES.length - 1, Math.round(this.scrollLeft / w)));
            if (i !== idx) { idx = i; paint(); }
        }, { passive: true });
    }

    function scrollToGame(i, smooth) {
        var track = $("game-track");
        i = Math.max(0, Math.min(GAMES.length - 1, i));
        track.scrollTo({ left: i * track.clientWidth, behavior: smooth ? "smooth" : "auto" });
        if (!smooth) { idx = i; paint(); }
    }

    function paint() {
        if (idx === null) return;
        var g = GAMES[idx], n = idx + 1, s = Advent.status(n);
        $("game-logo").innerHTML = g.logoImg ? '<img class="game-logo-img" src="' + g.logoImg + '" alt="">' : art(g.icon);
        $("game-name").textContent = g.name;
        $("game-hint").textContent = s === "espera" ? Advent.waitText(n)
            : s === "cadena" ? "Primero supera el juego del día " + (n - 1)
                : s === "ganado" ? "Tu regalo te espera en el calendario"
                    : g.hint;
        var btn = $("game-play");
        btn.disabled = locked(s);
        btn.textContent = locked(s) ? "Bloqueado" : s === "jugable" ? "Jugar" : "Jugar otra vez";
        $("game-prev").disabled = idx === 0;
        $("game-next").disabled = idx === GAMES.length - 1;
        Array.prototype.forEach.call($("game-dots").children, function (d, i) { d.classList.toggle("on", i === idx); });
        Array.prototype.forEach.call(document.querySelectorAll(".game-card"), function (card, i) {
            var st = Advent.status(i + 1);
            card.dataset.state = st;
            var stateEl = card.querySelector(".game-state");
            if (stateEl) stateEl.textContent = (locked(st) ? "🔒 " : "") + LABEL[st];
        });
    }

    function play(i) {
        if (locked(Advent.status(i + 1))) return;
        playing = i + 1;
        var stage = $("games-stage");
        stage.innerHTML = '<iframe class="games-iframe" id="games-iframe" title="' + GAMES[i].name + '" src="' + GAMES[i].url + '"></iframe>';
        stage.hidden = false;
    }

    function closeStage() {
        playing = 0;
        var stage = $("games-stage");
        stage.hidden = true;
        stage.innerHTML = "";
        paint();
    }

    root.addEventListener("message", function (e) {
        var frame = $("games-iframe");
        if (!frame || e.source !== frame.contentWindow || !e.data) return;
        if (e.data.tipo === "juego-superado") Advent.win(playing);
        else if (e.data.tipo === "salir") closeStage();
        else if (e.data.tipo === "ir-calendario") { closeStage(); root.goTo("calendario"); }
    });
    root.addEventListener("advent-change", paint);

    root.Games = {
        enter: function () {
            scrollToGame(0, false);
            clearInterval(timer);
            timer = setInterval(paint, 30000); // cuenta regresiva
        },
        leave: function () { clearInterval(timer); }
    };
    build();
})(window);
