/* Caramelos (match-3): 3 niveles, comodines ganables, animaciones y sonido */
function juegoCaramelos({ tablero, el, svg, CORAZON, marcador, ayuda, ganar }) {
    const N = 6, ARTE = ["corazon-rosa", "chocolate-triangular", "bombon-redondo", "chocolate-cuadrado", "estrella-blanca", "huevo-dorado"];
    const NIVELES = [
        { movs: 16, meta: 900, texto: "Junta 900 puntos", unidad: "pts" },
        { movs: 18, meta: 24, texto: "Recoge 24 corazones rosas", tipo: 0, unidad: "corazones" },
        { movs: 18, meta: 12, texto: "Rompe la gelatina de abajo", gel: true, unidad: "gelatinas" },
        { movs: 20, meta: 10, texto: "Rompe 10 bloques de chocolate combinando a su lado", cajas: 10, unidad: "bloques" },
        { movs: 22, meta: 1500, texto: "Junta 1500 puntos y desactiva las bombas antes de que lleguen a 0", bombas: true, tipos: 6, unidad: "pts" },
        { movs: 24, meta: 16, texto: "Rompe 16 bloques. El chocolate se expande y hay bombas", cajas: 8, crece: true, bombas: true, unidad: "bloques" }
    ];
    const COM = { martillo: ["🔨", "Toca un caramelo para romperlo"], bomba: ["💣", "Toca el centro de la explosión"], mezcla: ["🔀", "Tablero mezclado"], extra: ["+5", "5 movimientos más"] };
    let turnos = 0, rotas = false, nivel = 0, vidas = 3, grid, gel, movs, avance, sel = -1, arma = null, ocupado = false, cargas, audio;

    const GUARDADO = "love_app.caramelos.v1";
    try {
        const g = JSON.parse(localStorage.getItem(GUARDADO));
        if (g && NIVELES[g.nivel] && g.vidas >= 1 && g.vidas <= 3) ({ nivel, vidas } = g);
    } catch (e) {}
    const guardarAvance = () => { try { localStorage.setItem(GUARDADO, JSON.stringify({ nivel, vidas })); } catch (e) {} };
    const borrarAvance = () => { try { localStorage.removeItem(GUARDADO); } catch (e) {} };

    const azarTipo = () => Math.floor(Math.random() * (NIVELES[nivel].tipos || 5));
    const lados = (i) => [i - N, i + N, i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1].filter((j) => j >= 0 && j < N * N);
    const info = el("div", "candy-top"), board = el("div", "candy-board"), barra = el("div", "candy-wild");
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    function sonar(f, dur = 0.14, cuando = 0) {
        if (Sonido.mudo()) return;
        try {
            audio = audioListo();
            audio.resume();
            const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + cuando;
            o.type = "triangle";
            o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + dur);
            g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
            o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
        } catch (e) {}
    }
    /* ---------- Música en bucle ---------- */
    let volumenMusica;
    function musica() {
        const script = el("script", "");
        script.src = "musica-candy.js";
        script.onload = async () => {
            try {
                const c = audioListo(), fuente = c.createBufferSource();
                fuente.buffer = await Sonido.decodificar(window.MUSICA_CANDY);
                fuente.loop = true;
                volumenMusica = c.createGain();
                fuente.connect(volumenMusica).connect(c.destination);
                Sonido.alCambiar((m) => { volumenMusica.gain.value = m ? 0 : 0.28; });
                fuente.start();
            } catch (e) {}
        };
        document.body.append(script);
    }
    /* baja la música mientras suena la victoria o el game over */
    function atenuar(segundos = 3) {
        if (!volumenMusica || Sonido.mudo()) return;
        const g = volumenMusica.gain, t = audioListo().currentTime;
        g.cancelScheduledValues(t);
        g.setValueAtTime(0.06, t);
        g.setValueAtTime(0.06, t + segundos);
        g.linearRampToValueAtTime(0.28, t + segundos + 0.6);
    }
    const melodia = (notas) => notas.forEach((f, k) => sonar(f, 0.18, k * 0.1));

    function pieza(t, i, desde = 0) {
        const b = el("button", "dulce", `<span><img src="candy/${ARTE[t]}.webp" alt="" draggable="false"></span>`);
        b.type = "button";
        b.dataset.sonido = ""; // suena la combinación, no el clic
        b.setAttribute("aria-label", ARTE[t].replace("-", " "));
        const p = { t, b };
        mover(p, i - desde * N);
        board.append(b);
        return p;
    }
    function mover(p, i) {
        const x = ((i % N) + N) % N, y = Math.floor(i / N);
        p.b.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
        if (i >= 0) p.b.dataset.i = i;
    }
    function lineas() {
        const res = [];
        for (const [paso, salto] of [[1, N], [N, 1]]) {
            for (let l = 0; l < N; l++) {
                let run = [];
                for (let k = 0; k <= N; k++) {
                    const i = l * salto + k * paso;
                    if (k < N && run.length && grid[i].t >= 0 && grid[i].t === grid[run[0]].t) run.push(i);
                    else { if (run.length >= 3) res.push(run); run = [i]; }
                }
            }
        }
        return res;
    }
    const cambiar = (a, b) => { [grid[a], grid[b]] = [grid[b], grid[a]]; };
    function hayJugada() {
        for (let i = 0; i < N * N; i++) {
            for (const j of [i % N < N - 1 ? i + 1 : -1, i + N < N * N ? i + N : -1]) {
                if (j < 0 || grid[i].t < 0 || grid[j].t < 0) continue;
                cambiar(i, j);
                const ok = lineas().length > 0;
                cambiar(i, j);
                if (ok) return true;
            }
        }
        return false;
    }
    function llenar() {
        const bloques = (grid || []).flatMap((p, i) => p && p.t < 0 ? [i] : []);
        let intentos = 0;
        do {
            board.querySelectorAll(".dulce").forEach((b) => b.remove());
            grid = [];
            for (let i = 0; i < N * N; i++) {
                let t;
                do { t = azarTipo(); }
                while ((i % N > 1 && grid[i - 1].t === t && grid[i - 2].t === t) || (i >= 2 * N && grid[i - N].t === t && grid[i - 2 * N].t === t));
                grid.push(pieza(t, i));
            }
            bloques.forEach(encajar);
        } while (!hayJugada() && ++intentos < 200);
        return intentos < 200;
    }
    const objetivo = () => ayuda(`Objetivo: ${NIVELES[nivel].texto.toLowerCase()}`);
    function aviso(titulo, texto, boton) {
        return new Promise((listo) => {
            const capa = el("div", "win", `<div role="dialog" aria-modal="true"><h2>${titulo}</h2><p>${texto}</p><button type="button" class="btn">${boton}</button></div>`);
            const b = capa.querySelector("button");
            b.onclick = () => { capa.remove(); listo(); };
            document.body.append(capa);
            b.focus();
        });
    }
    const presentar = () => aviso(`Nivel ${nivel + 1} de ${NIVELES.length}`, `${NIVELES[nivel].texto} en ${NIVELES[nivel].movs} movimientos.`, "Jugar");
    function iniciar() {
        const n = NIVELES[nivel];
        guardarAvance();
        movs = n.movs; avance = 0; sel = -1; arma = null; ocupado = false;
        cargas = { martillo: 1, bomba: 0, mezcla: 1, extra: 1 };
        gel = new Set(n.gel ? Array.from({ length: 12 }, (_, k) => 24 + k) : []);
        board.innerHTML = "";
        for (let i = 0; i < N * N; i++) board.append(el("i", gel.has(i) ? "celda gel" : "celda"));
        grid = []; llenar(); turnos = 0;
        for (let k = 0; k < (n.cajas || 0); k++) encajar(18 + ((k * 5) % 18));
        hud();
        objetivo();
    }
    function encajar(i) { grid[i].t = -1; grid[i].b.classList.add("caja"); delete grid[i].b.dataset.bomba; grid[i].bomba = 0; }
    function hud() {
        const n = NIVELES[nivel];
        marcador(`${Math.min(avance, n.meta)} / ${n.meta} ${n.unidad}`);
        info.innerHTML = `<span>Nivel ${nivel + 1}/${NIVELES.length}</span><span class="${movs <= 5 ? "poco" : ""}">${movs} mov.</span><span class="vidas">${[0, 1, 2].map((k) => `<span class="vida">${svg(CORAZON, k < vidas ? "#ffb6c3" : "none", k < vidas ? "#e8879b" : "#c3d2dc")}</span>`).join("")}</span>`;
        for (const b of barra.children) {
            const id = b.dataset.id;
            b.innerHTML = `${COM[id][0]}<small>${cargas[id]}</small>`;
            b.classList.toggle("gastado", !cargas[id]);
            b.classList.toggle("activo", arma === id);
        }
    }
    async function romper(set, combo) {
        const n = NIVELES[nivel];
        for (const i of [...set]) if (grid[i].t >= 0) for (const j of lados(i)) if (grid[j].t < 0) set.add(j);
        for (const i of set) {
            if (grid[i].t < 0) { rotas = true; if (n.cajas) avance++; }
            if (n.tipo === grid[i].t) avance++;
            if (gel.delete(i)) { board.children[i].classList.remove("gel"); if (n.gel) avance++; }
            grid[i].b.classList.add("pop");
        }
        if (n.unidad === "pts") avance += set.size * 10 * combo;
        Sonido.tocar("bloque", { tono: 1 + Math.min(combo - 1, 5) * 0.12 });
        sonar(330 + Math.min(combo, 6) * 110);
        hud();
        await espera(220);
        set.forEach((i) => { grid[i].b.remove(); grid[i] = null; });
        for (let c = 0; c < N; c++) {
            let destino = N - 1;
            for (let r = N - 1; r >= 0; r--) {
                const p = grid[r * N + c];
                if (!p) continue;
                grid[r * N + c] = null; grid[destino * N + c] = p;
                mover(p, destino-- * N + c);
            }
            for (let r = destino, alto = destino + 1; r >= 0; r--) grid[r * N + c] = pieza(azarTipo(), r * N + c, alto);
        }
        board.offsetWidth; // fija la posición inicial para animar la caída
        grid.forEach(mover);
        await espera(280);
    }
    async function resolver() {
        let combo = 1, l;
        while ((l = lineas()).length) {
            for (const run of l) {
                if (run.length >= 5) cargas.bomba++;
                else if (run.length === 4) cargas.martillo++;
                if (run.length > 3) melodia([660, 880, 1100]);
            }
            await romper(new Set(l.flat()), combo);
            if (++combo > 2) ayuda(`¡Combo x${combo - 1}!`);
        }
    }
    function reglas(n) {
        turnos++;
        let estallo = false;
        for (const p of grid) if (p.bomba) { p.b.dataset.bomba = --p.bomba; if (!p.bomba) estallo = true; }
        if (n.bombas && turnos % 5 === 1) {
            const p = grid[Math.floor(Math.random() * N * N)];
            if (p.t >= 0 && !p.bomba) p.b.dataset.bomba = p.bomba = 8;
        }
        if (n.crece && !rotas) {
            const libres = grid.flatMap((p, i) => p.t < 0 ? lados(i).filter((j) => grid[j].t >= 0) : []);
            const j = libres.length ? libres[Math.floor(Math.random() * libres.length)] : Math.floor(Math.random() * N * N);
            encajar(j);
        }
        rotas = false;
        return estallo;
    }
    async function cerrarTurno(cuenta) {
        const n = NIVELES[nivel];
        if (avance >= n.meta) {
            atenuar();
            if (nivel === NIVELES.length - 1) { ayuda("¡Dulce victoria!"); borrarAvance(); ganar(); return; }
            Sonido.tocar("victoria");
            await espera(400);
            await aviso(`¡Nivel ${nivel + 1} superado!`, `Niveles que faltan: ${NIVELES.length - nivel - 1}.`, "Siguiente nivel");
            nivel++; iniciar(); await presentar(); return;
        }
        if (cuenta && reglas(n)) { ayuda("¡Explotó una bomba!"); await espera(700); perder(); return; }
        if (!hayJugada()) {
            if (!llenar()) { perder(); return; }
            ayuda("Sin jugadas: tablero nuevo");
        }
        ocupado = false; hud(); objetivo();
        if (movs > 0) return;
        if (cargas.extra) ayuda("Sin movimientos. Usa +5, o toca el tablero para reintentar");
        else perder();
    }
    async function perder() {
        ocupado = true; vidas--;
        Sonido.tocar("derrota");
        atenuar(1.4);
        const sinVidas = !vidas;
        if (sinVidas) { nivel = nivel >= 3 ? 3 : 0; vidas = 3; }
        guardarAvance();
        hud();
        await aviso(sinVidas ? "Sin vidas" : "Nivel no superado",
            sinVidas ? `Vuelves al nivel ${nivel + 1} con 3 vidas.` : `${movs ? "Explotó una bomba. " : ""}Te ${vidas === 1 ? "queda 1 vida" : `quedan ${vidas} vidas`}. Repites el nivel ${nivel + 1}.`, "Reintentar");
        iniciar();
    }
    async function jugar(a, b) {
        if (grid[a].t < 0 || grid[b].t < 0) { sonar(160); ayuda("Los bloques no se mueven"); return; }
        ocupado = true; sel = -1; marca();
        const animar = () => { cambiar(a, b); mover(grid[a], a); mover(grid[b], b); };
        animar(); sonar(440, 0.08);
        await espera(220);
        if (!lineas().length) { animar(); sonar(160, 0.15); ayuda("Así no combina"); await espera(220); ocupado = false; return; }
        movs--; hud();
        await resolver(); await cerrarTurno(true);
    }
    function marca() { grid.forEach((p, i) => p.b.classList.toggle("sel", i === sel)); }
    const vecino = (a, b) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1;

    async function tocar(i) {
        if (ocupado) return;
        if (!movs) { perder(); return; }
        if (arma) {
            const id = arma, zona = new Set([i]);
            if (id === "bomba") grid.forEach((_, j) => { if (Math.abs((j % N) - (i % N)) <= 1 && Math.abs(Math.floor(j / N) - Math.floor(i / N)) <= 1) zona.add(j); });
            arma = null; cargas[id]--; ocupado = true; sel = -1; marca();
            sonar(id === "bomba" ? 90 : 200, 0.3);
            await romper(zona, 1); await resolver(); await cerrarTurno();
        } else if (sel >= 0 && vecino(sel, i)) jugar(sel, i);
        else { sel = sel === i ? -1 : i; marca(); sonar(520, 0.05); }
    }
    Object.keys(COM).forEach((id) => {
        const b = el("button", "candy-com");
        b.type = "button"; b.dataset.id = id;
        b.setAttribute("aria-label", COM[id][1]);
        b.onclick = () => {
            if (ocupado || !cargas[id] || (!movs && id !== "extra")) return;
            if (id === "extra") { cargas.extra--; movs += 5; }
            else if (id === "mezcla") { cargas.mezcla--; sel = -1; llenar(); }
            else arma = arma === id ? null : id;
            ayuda(COM[id][1]); hud();
        };
        barra.append(b);
    });
    let inicio = null, deslizado = false;
    board.onpointerdown = (e) => {
        const b = e.target.closest(".dulce");
        deslizado = false;
        inicio = b && { i: +b.dataset.i, x: e.clientX, y: e.clientY };
    };
    board.onpointermove = (e) => {
        if (!inicio || ocupado || arma || !movs) return;
        const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
        const h = Math.abs(dx) > Math.abs(dy), a = inicio.i;
        const b = a + (h ? Math.sign(dx) : Math.sign(dy) * N);
        inicio = null; deslizado = true;
        if (b >= 0 && b < N * N && vecino(a, b)) jugar(a, b);
    };
    board.onclick = (e) => {
        const b = e.target.closest(".dulce");
        if (b && !deslizado) tocar(+b.dataset.i);
        deslizado = false;
    };
    tablero.append(info, board, barra);
    musica();
    iniciar();
    presentar();
}
