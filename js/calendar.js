/* ==========================================================
   Calendario - 10 Regalos (Boceto 1)
   Lazo elegante mejorado (SVG) + Osito polar idéntico al peluche
   ========================================================== */

(function (root) {
    "use strict";

    var DEFAULT_QUOTES = [
        "Cada día a tu lado es una nueva sorpresa bonita.",
        "Cuento los días para verte y celebrar todo juntos.",
        "Eres mi rincón favorito de todo el universo.",
        "Si tuviera que elegir un regalo en cada vida, te elegiría a ti.",
        "Hoy es un día perfecto para recordarte lo mucho que te quiero.",
        "Tu sonrisa es mi parte favorita de todos los días.",
        "Gracias por hacer que cada pequeño momento se sienta mágico.",
        "Cada día contigo es una página que no quiero que termine jamás.",
        "Eres el mejor regalo que la vida me pudo dar.",
        "Todo es más divertido y bonito si es contigo."
    ];

    // Distribución del Bento Grid para 5 regalos:
    // Fila 1: 1, 2, 3
    // Fila 2: 4, 5 (ancho 2 cols para completar la fila)
    var BENTO_SPANS = {
        5: "cal-span-2col"
    };

    var GIFT_IMAGES = {
        1: "assets/images/regalo1.webp",
        2: "assets/images/regalo2.webp",
        3: "assets/images/regalo3.webp",
        4: "assets/images/regalo4.webp",
        5: "assets/images/regalo5.webp"
    };

    var GIFT_OPEN_IMAGES = {
        1: "assets/images/regalo1-open.webp",
        2: "assets/images/regalo2-open.webp",
        3: "assets/images/regalo3-open.webp",
        4: "assets/images/regalo4-open.webp",
        5: "assets/images/regalo5-open.webp"
    };

    var Calendar = {
        quoteIdx: -1,
        tapCounts: {},

        init: function () {
            var viewCal = document.getElementById("view-calendar"), appRoot = document.querySelector(".app");
            if (viewCal && appRoot && !document.getElementById("cal-bg")) {
                var bg = document.createElement("div");
                bg.id = "cal-bg";
                bg.className = "cal-bg";
                appRoot.insertBefore(bg, appRoot.firstChild);
                var syncBg = function () { bg.hidden = viewCal.hidden; };
                syncBg();
                new MutationObserver(syncBg).observe(viewCal, { attributes: true, attributeFilter: ["hidden"] });
            }
            var self = this;
            this.renderMascot();
            this.bindEvents();
            this.refresh();
            root.addEventListener("advent-change", function () { self.refresh(); });
            // si la app queda abierta de un día para otro
            document.addEventListener("visibilitychange", function () { if (!document.hidden) self.refresh(); });
        },

        enter: function () {
            this.quoteIdx = -1;
            this.refresh();
            this.showSpeech("¡Hola! Soy Barto 🐻‍❄️🤍");
        },

        leave: function () {
            this.closeModal();
        },

        refresh: function () {
            this.renderTop();
            this.renderGrid();
        },

        renderTop: function () {
            var titleEl = document.getElementById("cal-day-title");
            if (titleEl) titleEl.textContent = "Día " + Advent.currentDay() + " de " + Advent.total;
            this.updateQuote();
        },

        /* Estado del calendario; al tocar la frase se ven las frases bonitas */
        updateQuote: function () {
            var qEl = document.getElementById("cal-phrase");
            if (!qEl) return;
            if (this.quoteIdx >= 0) {
                qEl.textContent = DEFAULT_QUOTES[this.quoteIdx % DEFAULT_QUOTES.length];
                return;
            }
            var text = "¡Todos los regalos están abiertos! ✨";
            for (var d = 1; d <= Advent.total; d++) {
                var s = Advent.status(d);
                if (s === "abierto") continue;
                text = s === "ganado" ? "¡El regalo " + d + " ya se puede abrir! 🎁"
                    : s === "jugable" ? "Supera el juego " + d + " para abrir tu regalo 🎮"
                        : "Regalo " + d + ": " + Advent.waitText(d).toLowerCase() + " ⏳";
                break;
            }
            qEl.textContent = text;
        },

        nextQuote: function () {
            this.quoteIdx++;
            this.updateQuote();
        },

        /* ---------- Render de la Bento Grid (10 Regalos) ---------- */
        renderGrid: function () {
            var grid = document.getElementById("cal-grid");
            if (!grid) return;
            grid.innerHTML = "";

            // Camino punteado SVG conectando los 5 regalos (1 -> 2 -> 3 -> 4 -> 5)
            var pathSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            pathSvg.setAttribute("class", "cal-path-svg");
            pathSvg.setAttribute("viewBox", "0 0 320 420");
            pathSvg.setAttribute("preserveAspectRatio", "none");
            pathSvg.setAttribute("aria-hidden", "true");
            pathSvg.innerHTML =
                '<path d="M 80 65 Q 160 55 240 75 Q 275 145 160 205 Q 45 250 65 340 Q 130 375 235 350" ' +
                'fill="none" stroke="rgba(90, 150, 184, 0.35)" stroke-width="2.5" stroke-dasharray="6 7" stroke-linecap="round"/>';
            grid.appendChild(pathSvg);

            for (var d = 1; d <= 5; d++) {
                var card = document.createElement("article");
                card.className = "cal-gift-card";
                card.dataset.day = d;

                if (BENTO_SPANS[d]) {
                    card.classList.add(BENTO_SPANS[d]);
                }

                var status = Advent.status(d);
                var isOpened = status === "abierto";
                var isToday = status === "jugable" || status === "ganado";

                // regalos 1 y 4 ya abiertos: suena a comer
                if (isOpened && (d === 1 || d === 4)) card.dataset.sonido = "comer";

                if (isToday) card.classList.add("is-today");
                if (isOpened) card.classList.add("is-opened");

                var giftImgSrc = (isOpened && GIFT_OPEN_IMAGES[d]) ? GIFT_OPEN_IMAGES[d] : GIFT_IMAGES[d];

                // 4. Cuerpo de la caja de regalo
                var boxBody = document.createElement("div");
                boxBody.className = "cal-box-body";

                if (giftImgSrc) {
                    boxBody.classList.add("has-gift-img");
                    var giftImg = document.createElement("img");
                    giftImg.className = "cal-gift-img";
                    giftImg.src = giftImgSrc;
                    giftImg.alt = "Regalo del día " + d;
                    giftImg.decoding = "async";
                    boxBody.appendChild(giftImg);
                } else {
                    boxBody.classList.add("is-unwrapped");
                }

                // Número del día centrado
                var numBadge = document.createElement("span");
                numBadge.className = "cal-num-badge";
                numBadge.textContent = d;
                boxBody.appendChild(numBadge);

                card.appendChild(boxBody);

                if (isToday) {
                    var tapHint = document.createElement("span");
                    tapHint.className = "cal-tap-hint";
                    tapHint.textContent = status === "ganado" ? "¡Toca para abrir! 👆" : "¡Juega para abrirlo! 🎮";
                    card.appendChild(tapHint);
                }

                if (status === "espera" || status === "cadena") {
                    card.classList.add("is-locked");
                    var lockBadge = document.createElement("span");
                    lockBadge.className = "cal-lock-badge";
                    lockBadge.textContent = "🔒";
                    card.appendChild(lockBadge);
                }

                // Click handler
                (function (self, dayNum) {
                    card.addEventListener("click", function () {
                        self.onCardClick(dayNum);
                    });
                })(this, d);

                grid.appendChild(card);
            }
        },

        /* ---------- OSITO POLAR BARTOLOMEO / BARTO (FOTO Y DIBUJO) ---------- */
        renderMascot: function () {
            var bearWrap = document.getElementById("cal-mascot-bear");
            if (!bearWrap) return;

            bearWrap.innerHTML =
                '<svg class="cal-polar-bear-svg" viewBox="0 0 100 96" width="66" height="64" aria-label="Barto el osito polar">' +
                // Sombra suave redondeada debajo
                '<ellipse cx="50" cy="91" rx="35" ry="4.5" fill="rgba(60, 100, 130, 0.16)"/>' +
                // Patitas inferiores / pies rechonchos
                '<ellipse cx="36" cy="87.5" rx="7.5" ry="4.5" fill="#ffffff" stroke="#2b475d" stroke-width="2"/>' +
                '<ellipse cx="64" cy="87.5" rx="7.5" ry="4.5" fill="#ffffff" stroke="#2b475d" stroke-width="2"/>' +
                // Orejas redondeadas
                '<ellipse cx="25" cy="19" rx="7.5" ry="7" fill="#ffffff" stroke="#2b475d" stroke-width="2"/>' +
                '<ellipse cx="25" cy="19" rx="4" ry="3.5" fill="#f0f4f8"/>' +
                '<ellipse cx="75" cy="19" rx="7.5" ry="7" fill="#ffffff" stroke="#2b475d" stroke-width="2"/>' +
                '<ellipse cx="75" cy="19" rx="4" ry="3.5" fill="#f0f4f8"/>' +
                // Cuerpo ultra redondito y rechoncho (bolita de peluche como en la foto!)
                '<path d="M 13 54 C 11 27 26 13 50 13 C 74 13 89 27 87 54 C 89 79 77 91 50 91 C 23 91 11 79 13 54 Z" fill="#ffffff" stroke="#2b475d" stroke-width="2.3"/>' +
                // Costura horizontal de peluche en el pecho (como en la foto!)
                '<path d="M 14 53 Q 50 56 86 53" fill="none" stroke="#e2e8f0" stroke-width="1.6" stroke-dasharray="1 2"/>' +
                // Las 3 flores en la oreja derecha (azul celeste, amarillo pastel, naranja suave)
                // Flor 1: Celeste
                '<g transform="translate(69, 14)">' +
                '  <circle cx="-3" cy="0" r="2.5" fill="#7dc4e8"/>' +
                '  <circle cx="3" cy="0" r="2.5" fill="#7dc4e8"/>' +
                '  <circle cx="0" cy="-3" r="2.5" fill="#7dc4e8"/>' +
                '  <circle cx="0" cy="3" r="2.5" fill="#7dc4e8"/>' +
                '  <circle cx="0" cy="0" r="1.6" fill="#ffffff"/>' +
                '</g>' +
                // Flor 2: Amarillo
                '<g transform="translate(76, 18)">' +
                '  <circle cx="-3" cy="0" r="2.6" fill="#ffd166"/>' +
                '  <circle cx="3" cy="0" r="2.6" fill="#ffd166"/>' +
                '  <circle cx="0" cy="-3" r="2.6" fill="#ffd166"/>' +
                '  <circle cx="0" cy="3" r="2.6" fill="#ffd166"/>' +
                '  <circle cx="0" cy="0" r="1.6" fill="#ffffff"/>' +
                '</g>' +
                // Flor 3: Naranja
                '<g transform="translate(82, 23)">' +
                '  <circle cx="-2.8" cy="0" r="2.5" fill="#ff9f68"/>' +
                '  <circle cx="2.8" cy="0" r="2.5" fill="#ff9f68"/>' +
                '  <circle cx="0" cy="-2.8" r="2.5" fill="#ff9f68"/>' +
                '  <circle cx="0" cy="2.8" r="2.5" fill="#ff9f68"/>' +
                '  <circle cx="0" cy="0" r="1.6" fill="#ffffff"/>' +
                '</g>' +
                // Ojos negros de bolita con brillo
                '<circle cx="41" cy="32" r="2.4" fill="#1a1a1a"/>' +
                '<circle cx="40.3" cy="31.2" r="0.7" fill="#ffffff"/>' +
                '<circle cx="59" cy="32" r="2.4" fill="#1a1a1a"/>' +
                '<circle cx="58.3" cy="31.2" r="0.7" fill="#ffffff"/>' +
                // Hocico abultado ovalado (como en la foto!)
                '<ellipse cx="50" cy="39.5" rx="14" ry="9.5" fill="#ffffff" stroke="#2b475d" stroke-width="1.8"/>' +
                // Nariz negra redondeada horizontal
                '<ellipse cx="50" cy="35" rx="5.6" ry="3.2" fill="#1a1a1a"/>' +
                // Sonrisita pícara hacia la derecha (como en la foto!)
                '<path d="M 49 38.5 Q 53.5 43 58.5 39" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-linecap="round"/>' +
                // Patitas delanteras apoyadas en la barriga (D D del dibujo!)
                '<path d="M 32 55 C 24 55 24 67 32 67 C 37 67 38 55 32 55 Z" fill="#ffffff" stroke="#2b475d" stroke-width="2"/>' +
                '<path d="M 68 55 C 62 55 63 67 68 67 C 76 67 76 55 68 55 Z" fill="#ffffff" stroke="#2b475d" stroke-width="2"/>' +
                '</svg>';
        },

        /* ---------- Interacciones de tarjetas ---------- */
        onCardClick: function (day) {
            var status = Advent.status(day);
            if (status === "abierto") this.showOpenedModal(day);
            else if (status === "ganado") this.handleTapOpen(day);
            else this.showInfoModal(day, status);
        },

        /* Tres toques para romper la envoltura */
        handleTapOpen: function (day) {
            var card = document.querySelector('.cal-gift-card[data-day="' + day + '"]');
            this.tapCounts[day] = (this.tapCounts[day] || 0) + 1;

            if (this.tapCounts[day] < 3) {
                if (card) {
                    card.classList.remove("is-tapping");
                    void card.offsetWidth;
                    card.classList.add("is-tapping");
                    setTimeout(function () { card.classList.remove("is-tapping"); }, 320);
                }
                return;
            }

            delete this.tapCounts[day];
            Advent.open(day); // vuelve a dibujar el calendario
            Sonido.tocar("nivel");
            Sonido.tocar("explosion");
            var openedCard = document.querySelector('.cal-gift-card[data-day="' + day + '"]');
            if (openedCard) {
                openedCard.classList.add("is-opening");
                setTimeout(function () { openedCard.classList.remove("is-opening"); }, 650);
            }
            this.showSpeech("¡Qué bonito momento! 🐻‍❄️✨");
            this.showOpenedModal(day);
        },

        showOpenedModal: function (day) {
            var modal = document.getElementById("cal-modal-body");
            var overlay = document.getElementById("cal-overlay");
            if (!modal || !overlay) return;
            modal.innerHTML =
                '<img class="cal-lightbox-img" src="' + GIFT_OPEN_IMAGES[day] + '" alt="Regalo del día ' + day + '">';
            overlay.classList.add("is-lightbox");
            this.openModal();
        },

        /* Regalo aún sin desbloquear */
        showInfoModal: function (day, status) {
            var self = this;
            var modal = document.getElementById("cal-modal-body");
            if (!modal) return;
            var text = status === "jugable" ? "Supera el juego de este día y el regalo será tuyo."
                : status === "espera" ? Advent.waitText(day) + ". ¡Tu osito lo está cuidando! 🐻‍❄️"
                    : "Primero hay que superar el juego del día " + (day - 1) + ".";
            modal.innerHTML =
                '<h3 class="cal-modal-day">Día ' + day + '</h3>' +
                '<p class="cal-modal-gift-detail">' + text + '</p>' +
                '<button type="button" class="cal-modal-btn" id="cal-info-ok">' +
                (status === "jugable" ? "Ir a jugar 🎮" : "Entendido") + '</button>';
            this.openModal();
            document.getElementById("cal-info-ok").addEventListener("click", function () {
                self.closeModal();
                if (status === "jugable") root.goTo("juegos");
            });
        },

        openModal: function () {
            var overlay = document.getElementById("cal-overlay");
            if (overlay) overlay.hidden = false;
        },

        closeModal: function () {
            var overlay = document.getElementById("cal-overlay");
            if (overlay) {
                overlay.hidden = true;
                overlay.classList.remove("is-lightbox");
            }
        },

        showSpeech: function (text) {
            var speech = document.getElementById("cal-mascot-speech");
            if (!speech) return;
            speech.textContent = text;
            speech.hidden = false;
            if (this._timer) clearTimeout(this._timer);
            this._timer = setTimeout(function () {
                speech.hidden = true;
            }, 4500);
        },

        bindEvents: function () {
            var self = this;

            var phraseEl = document.getElementById("cal-phrase");
            if (phraseEl) {
                phraseEl.addEventListener("click", function () {
                    self.nextQuote();
                });
            }

            var closeBtn = document.getElementById("cal-modal-close");
            if (closeBtn) {
                closeBtn.addEventListener("click", function () {
                    self.closeModal();
                });
            }

            var overlay = document.getElementById("cal-overlay");
            if (overlay) {
                overlay.addEventListener("click", function (e) {
                    if (e.target === overlay || e.target.classList.contains("cal-lightbox-img")) self.closeModal();
                });
            }

            // Tocar a Barto el osito polar
            var mascot = document.getElementById("cal-mascot");
            if (mascot) {
                mascot.addEventListener("click", function () {
                    var msgs = [
                        "¡Hola! Me llamo Bartolomeo, pero dime Barto 🐻‍❄️🤍",
                        "Barto dice: ¡Eres la persona más especial del mundo! ❄️",
                        "¡Un abrazo pachoncito y suavecito de Barto para ti! 💕",
                        "Cada día contigo es más bonito 🐾"
                    ];
                    self.showSpeech(msgs[Math.floor(Math.random() * msgs.length)]);
                });
            }

        },

    };

    root.Calendar = Calendar;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () { Calendar.init(); });
    } else {
        Calendar.init();
    }

})(window);
