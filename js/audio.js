/* Audio compartido: se despierta al primer toque y no deja dormir la salida */
(() => {
    let ctx;
    function listo() {
        if (!ctx || ctx.state === "closed") {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.frequency.value = 30; g.gain.value = 0.001; // inaudible
            o.connect(g).connect(ctx.destination); o.start();
        }
        if (ctx.state !== "running") ctx.resume().catch(() => {});
        return ctx;
    }
    for (const ev of ["pointerdown", "touchend", "keydown"])
        addEventListener(ev, () => { try { listo(); } catch (e) {} }, { capture: true, passive: true });
    document.addEventListener("visibilitychange", () => {
        if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
    });
    window.audioListo = listo;
})();
