/* ==========================================================
   Calendario - 10 Regalos (Boceto 1)
   Lazo elegante mejorado (SVG) + Osito polar idéntico al peluche
   ========================================================== */

(function (root) {
    "use strict";

    var STORAGE_KEY = "love_app.advent.v1";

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

    // Por ahora son exactamente 10 regalos
    var DEFAULT_GIFTS = [
        { day: 1, title: "Vale por un abrazo infinito", desc: "Válido por un abrazo apretadito sin límite de tiempo cuando más lo necesites. 🤗", mission: "Misión: Envía un mensajito bonito de buenos días." },
        { day: 2, title: "Café o merienda con amor", desc: "Te preparo tu bebida favorita y un snack rico para disfrutar juntos. ☕🥐", mission: "Misión: Escucha una canción juntos en Música." },
        { day: 3, title: "Carta secreta de amor", desc: "Cinco razones por las que me enamoré de ti desde el primer día. 💌", mission: "Misión: Escribe o lee una nota en Apuntes." },
        { day: 4, title: "Noche de pelis y manta", desc: "Tarde/noche de cine en casa con tus palomitas favoritas y tú eliges la película. 🎬🍿", mission: "Misión: Completa una partida en la sección de Juegos." },
        { day: 5, title: "Sesión de mimos y masaje", desc: "Masaje relajante en los hombros, espalda o pies para consentirte. 💆‍♀️", mission: "Misión: Dedícame una canción especial." },
        { day: 6, title: "DJ oficial del viaje", desc: "Cupón para tener el control total de la música en nuestro próximo paseo. 🎵🚘", mission: "Misión: Visita la sección de Regalos." },
        { day: 7, title: "Un postre sorpresa", desc: "Un dulce o postre especial comprado o preparado solo para ti. 🧁🍓", mission: "Misión: Prueba el mini lienzo de dibujo." },
        { day: 8, title: "Cena romántica hecha en casa", desc: "Cocino tu plato favorito con velitas y una mesa bien bonita. 🍝🕯️", mission: "Misión: Apunta una fecha especial en Calendario." },
        { day: 9, title: "Paseo nocturno bajo las estrellas", desc: "Caminar de la mano hablando de todo y nada con el cielo de fondo. 🌙✨", mission: "Misión: Juega una ronda rápida en Juegos." },
        { day: 10, title: "Pase libre de razón", desc: "Vale oficial para ganar cualquier discusión hoy por decreto de amor. 👑", mission: "Misión: Dibuja un corazón en el mini lienzo." }
    ];

    // Distribución del Bento Grid para 5 regalos:
    // Fila 1: 1, 2, 3
    // Fila 2: 4, 5 (ancho 2 cols para completar la fila)
    var BENTO_SPANS = {
        5: "cal-span-2col"
    };

    var GIFT_IMAGES = {
        1: "assets/images/regalo1.png",
        2: "assets/images/regalo2.png",
        3: "assets/images/regalo3.png",
        4: "assets/images/regalo4.png",
        5: "assets/images/regalo5.png"
    };

    var GIFT_OPEN_IMAGES = {
        1: "assets/images/regalo1-open.png",
        2: "assets/images/regalo2-open.png",
        3: "assets/images/regalo3-open.png",
        4: "assets/images/regalo4-open.png",
        5: "assets/images/regalo5-open.png"
    };

    var Calendar = {
        state: null,
        quoteIdx: 0,
        tapCounts: {},

        init: function () {
            this.loadState();
            this.renderTop();
            this.renderGrid();
            this.renderMascot();
            this.bindEvents();
        },

        enter: function () {
            this.renderTop();
            this.renderGrid();
            this.renderMascot();
        },

        leave: function () {
            this.closeModal();
        },

        loadState: function () {
            try {
                var raw = localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    this.state = JSON.parse(raw);
                }
            } catch (e) { }

            if (!this.state || typeof this.state !== "object") {
                this.state = {
                    currentDay: 4, // Empieza en Día 4 según boceto 1
                    opened: [1, 2, 3], // 1, 2, 3 abiertos
                    missions: [1, 2, 3, 4], // Día 4 listo
                    gifts: DEFAULT_GIFTS,
                    quotes: DEFAULT_QUOTES
                };
                this.saveState();
            }
            // En modo prueba siempre empieza en el día 1
            this.state.currentDay = 1;
        },

        saveState: function () {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
            } catch (e) { }
        },

        renderTop: function () {
            var curDay = Math.min(5, Math.max(1, this.state.currentDay || 4));
            var titleEl = document.getElementById("cal-day-title");
            if (titleEl) titleEl.textContent = "Día " + curDay + " de 5";

            this.updateQuote();
        },

        updateQuote: function () {
            var qEl = document.getElementById("cal-phrase");
            if (!qEl) return;
            var curDay = Math.min(5, Math.max(1, this.state.currentDay || 4));
            var pendingDay = null;
            for (var d = 1; d <= curDay; d++) {
                if (!this.isDayOpened(d)) {
                    pendingDay = d;
                    break;
                }
            }
            if (pendingDay !== null) {
                qEl.textContent = "Regalo " + pendingDay + " a la espera de ser abierto 🎁";
            } else {
                qEl.textContent = "¡Todos los regalos están abiertos! ✨";
            }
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

            var curDay = Math.min(5, Math.max(1, this.state.currentDay || 1));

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

                var isOpened = this.isDayOpened(d);
                var isToday = (d === curDay);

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

                if (isToday && !isOpened) {
                    var tapHint = document.createElement("span");
                    tapHint.className = "cal-tap-hint";
                    tapHint.textContent = "¡Toca para abrir! 👆";
                    card.appendChild(tapHint);
                }

                if (d > curDay) {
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

        /* ---------- LAZO ELEGANTE SVG MEJORADO ---------- */
        renderGiftBowSVG: function () {
            return '<svg class="cal-ribbon-bow-svg" viewBox="0 0 44 26" width="38" height="22" aria-hidden="true">' +
                // Colas suaves de la cinta
                '<path d="M 19 14 C 17 19 12 23 10 25 L 14.5 25 C 17.5 22 20.5 18 21.5 14 Z" fill="#f47293"/>' +
                '<path d="M 25 14 C 27 19 32 23 34 25 L 29.5 25 C 26.5 22 23.5 18 22.5 14 Z" fill="#f47293"/>' +
                // Bucle izquierdo con curva suave y abertura interior
                '<path d="M 21 12 C 14 5 7 7 6 12 C 5 17 13 18 21 13 Z" fill="#ff8da9" stroke="#e05378" stroke-width="1.3" stroke-linejoin="round"/>' +
                '<ellipse cx="12" cy="12" rx="3.5" ry="2" fill="#e05378" opacity="0.3" transform="rotate(-15 12 12)"/>' +
                // Bucle derecho con curva suave y abertura interior
                '<path d="M 23 12 C 30 5 37 7 38 12 C 39 17 31 18 23 13 Z" fill="#ff8da9" stroke="#e05378" stroke-width="1.3" stroke-linejoin="round"/>' +
                '<ellipse cx="32" cy="12" rx="3.5" ry="2" fill="#e05378" opacity="0.3" transform="rotate(15 32 12)"/>' +
                // Nudo central del lazo con brillo
                '<ellipse cx="22" cy="12.5" rx="3.8" ry="3.2" fill="#f47293" stroke="#e05378" stroke-width="1.3"/>' +
                '<ellipse cx="21.5" cy="11.8" rx="1.6" ry="1.2" fill="#ffccd8"/>' +
                '</svg>';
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

            // Mensaje que dice Barto
            var speech = document.getElementById("cal-mascot-speech");
            if (speech) {
                speech.textContent = "¡Hola! Soy Barto, tu osito polar 🐻‍❄️🤍";
                speech.hidden = false;
            }
        },

        /* ---------- Interacciones de tarjetas ---------- */
        onCardClick: function (day) {
            var curDay = Math.min(5, Math.max(1, this.state.currentDay || 1));
            var isOpened = this.isDayOpened(day);

            if (isOpened) {
                this.showOpenedModal(day);
            } else if (day <= curDay) {
                this.handleTapOpen(day);
            } else {
                this.showLockedModal(day);
            }
        },

        handleTapOpen: function (day) {
            var self = this;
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
            if (!this.isDayOpened(day)) {
                this.state.opened.push(day);
                this.saveState();
            }
            this.renderTop();
            this.renderGrid();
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

            var openImg = GIFT_OPEN_IMAGES[day] || GIFT_IMAGES[day];
            if (!openImg) return;

            var self = this;
            modal.innerHTML =
                '<img class="cal-lightbox-img" src="' + openImg + '" alt="Regalo del día ' + day + '">' +
                '<button type="button" class="cal-lightbox-rewrap" id="cal-rewrap-btn">Volver a envolver (prueba)</button>';
            overlay.classList.add("is-lightbox");
            this.openModal();

            document.getElementById("cal-rewrap-btn").addEventListener("click", function (e) {
                e.stopPropagation();
                self.state.opened = (self.state.opened || []).filter(function (d) { return d !== day; });
                self.saveState();
                self.closeModal();
                self.renderTop();
                self.renderGrid();
            });
        },

        showUnwrapModal: function (day) {
            var gift = this.getGift(day);
            var modal = document.getElementById("cal-modal-body");
            if (!modal) return;

            var self = this;
            modal.innerHTML =
                '<h3 class="cal-modal-day">¡Día ' + day + '!</h3>' +
                '<p class="cal-modal-gift-name">¡Tu regalo está listo!</p>' +
                '<p class="cal-modal-gift-detail">Toca el botón para abrir el regalo de hoy.</p>' +
                '<button type="button" class="cal-modal-btn" id="cal-unwrap-btn">Abrir regalo 🎁</button>';

            this.openModal();

            document.getElementById("cal-unwrap-btn").addEventListener("click", function () {
                if (!self.isDayOpened(day)) {
                    self.state.opened.push(day);
                    self.saveState();
                }

                modal.innerHTML =
                    '<h3 class="cal-modal-day">¡Regalo del Día ' + day + '!</h3>' +
                    '<p class="cal-modal-gift-name">' + gift.title + '</p>' +
                    '<p class="cal-modal-gift-detail">' + gift.desc + '</p>' +
                    '<button type="button" class="cal-modal-btn" id="cal-opened-ok">Guardar regalo ❤️</button>';

                document.getElementById("cal-opened-ok").addEventListener("click", function () {
                    self.closeModal();
                    self.renderTop();
                    self.renderGrid();
                    var openedCard = document.querySelector('.cal-gift-card[data-day="' + day + '"]');
                    if (openedCard) {
                        openedCard.classList.add("is-opening");
                        setTimeout(function () {
                            openedCard.classList.remove("is-opening");
                        }, 650);
                    }
                    self.showSpeech("¡Regalo del día " + day + " abierto! 🐻‍❄️✨");
                });
            });
        },

        showMissionModal: function (day) {
            var gift = this.getGift(day);
            var modal = document.getElementById("cal-modal-body");
            if (!modal) return;

            var self = this;
            modal.innerHTML =
                '<h3 class="cal-modal-day">Día ' + day + '</h3>' +
                '<p class="cal-modal-gift-name">Misión de hoy</p>' +
                '<div class="cal-modal-mission-info">' +
                '  <b>Misión necesaria:</b><br>' + (gift.mission || "Completa una partida en Juegos.") +
                '</div>' +
                '<button type="button" class="cal-modal-btn" id="cal-to-games">Ir a Juegos 🎯</button>' +
                '<button type="button" class="cal-modal-btn-sub" id="cal-complete-mission">Completar misión (probar) ✨</button>';

            this.openModal();

            document.getElementById("cal-to-games").addEventListener("click", function () {
                self.closeModal();
                if (typeof window.goTo === "function") window.goTo("juegos");
            });

            document.getElementById("cal-complete-mission").addEventListener("click", function () {
                if (!self.isMissionDone(day)) {
                    self.state.missions.push(day);
                    self.saveState();
                }
                self.showUnwrapModal(day);
            });
        },

        showLockedModal: function (day) {
            var modal = document.getElementById("cal-modal-body");
            if (!modal) return;

            var curDay = Math.min(5, Math.max(1, this.state.currentDay || 1));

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
            var diff = day - curDay;

            modal.innerHTML =
                '<h3 class="cal-modal-day">Día ' + day + '</h3>' +
                '<p class="cal-modal-gift-detail">Faltan ' + diff + (diff === 1 ? ' día' : ' días') + ' para abrir este regalo. ¡Tu osito lo está cuidando! 🐻‍❄️</p>' +
                '<button type="button" class="cal-modal-btn" id="cal-locked-close">Entendido</button>';

            this.openModal();
            document.getElementById("cal-locked-close").addEventListener("click", this.closeModal.bind(this));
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
                    if (e.target === overlay) self.closeModal();
                });
            }

            // Tocar a Barto el osito polar
            var mascot = document.getElementById("cal-mascot");
            if (mascot) {
                mascot.title = "¡Hola! Soy Barto 🐻‍❄️";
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

        isDayOpened: function (day) {
            return (this.state.opened || []).indexOf(day) !== -1;
        },

        isMissionDone: function (day) {
            return (this.state.missions || []).indexOf(day) !== -1;
        },

        getGift: function (day) {
            var list = (this.state.gifts && this.state.gifts.length) ? this.state.gifts : DEFAULT_GIFTS;
            for (var i = 0; i < list.length; i++) {
                if (list[i].day === day) return list[i];
            }
            return { day: day, title: "Sorpresa de amor", desc: "Un detalle muy especial para consentirte.", mission: "Misión: Completa una partida en Juegos." };
        }
    };

    root.Calendar = Calendar;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () { Calendar.init(); });
    } else {
        Calendar.init();
    }

})(window);
