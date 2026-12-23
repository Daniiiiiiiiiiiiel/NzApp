/* ===== Balance ===== */
const CFG = {
  vidaBase: 3000000,
  offlineMaxSeg: 2 * 3600,
  offlineRitmo: 0.5
};

/* Para añadir una mejora basta con agregar un objeto a esta lista.
   tipo: tap (daño por toque) | auto (daño por segundo) | amor (% daño total)
         crit (probabilidad) | fuerza (daño crítico) | combo | eco (toque suma % del auto)
   req: daño total necesario para desbloquearla. */
const MEJORAS = [
  { id:"nivel",   icono:"nivel",   nombre:"Subir nivel",     tipo:"tap",    valor:1,    base:15,     crece:1.168, hito:25, desc:"+{v} daño por toque" },
  { id:"calavera",icono:"calavera",nombre:"Calaverita",      tipo:"auto",   valor:2,    base:50,     crece:1.180, hito:25, desc:"+{v} daño por segundo" },
  { id:"corazon", icono:"corazon", nombre:"Corazón",         tipo:"amor",   valor:0.10, base:400,    crece:1.660, desc:"+10% a todo el daño" },
  { id:"suerte",  icono:"trebol",  nombre:"Suerte",          tipo:"crit",   valor:0.02, base:2500,    crece:1.45, max:20, req:500,     desc:"+2% de golpe crítico" },
  { id:"martillo",icono:"martillo",nombre:"Martillo",        tipo:"tap",    valor:15,   base:15000,   crece:1.180, hito:25, req:2500,   desc:"+{v} daño por toque" },
  { id:"duende",  icono:"gorro",   nombre:"Duendes",         tipo:"auto",   valor:18,   base:20000,   crece:1.180, hito:25, req:5000,   desc:"+{v} daño por segundo" },
  { id:"racha",   icono:"llama",   nombre:"Racha",           tipo:"combo",  valor:0.25, base:30000,   crece:1.9,  max:12, req:10000,   desc:"+0,25 al combo máximo" },
  { id:"punteria",icono:"diana",   nombre:"Golpe certero",   tipo:"fuerza", valor:1,    base:60000,   crece:1.8,  max:15, req:20000,   desc:"+1x al daño crítico" },
  { id:"eco",     icono:"eco",     nombre:"Eco mágico",      tipo:"eco",    valor:0.01, base:120000,  crece:1.7,  max:15, req:50000,   desc:"Cada toque suma 1% del auto" },
  { id:"canon",   icono:"canon",   nombre:"Cañón de nieve",  tipo:"auto",   valor:160,  base:250000,  crece:1.180, hito:25, req:100000, desc:"+{v} daño por segundo" },
  { id:"cohete",  icono:"cohete",  nombre:"Cohete",          tipo:"auto",   valor:1400, base:3000000, crece:1.180, hito:25, req:1000000,desc:"+{v} daño por segundo" },
  { id:"cometa",  icono:"estrella",nombre:"Estrella fugaz",  tipo:"auto",   valor:12000,base:40000000,crece:1.180, hito:25, req:12000000,desc:"+{v} daño por segundo" }
];

/* ===== Economía (cálculos puros) ===== */
const multHito = (m, n) => m.hito ? Math.pow(2, Math.floor(n / m.hito)) : 1;
function calcular(niv) {
  let tap = 1, auto = 0, amor = 1, crit = 0.03, critX = 3, comboMax = 2, eco = 0;
  for (const m of MEJORAS) {
    const n = niv[m.id] || 0;
    if (!n) continue;
    const v = m.valor * n;
    if (m.tipo === "tap") tap += v * multHito(m, n);
    else if (m.tipo === "auto") auto += v * multHito(m, n);
    else if (m.tipo === "amor") amor += v;
    else if (m.tipo === "crit") crit += v;
    else if (m.tipo === "fuerza") critX += v;
    else if (m.tipo === "combo") comboMax += v;
    else if (m.tipo === "eco") eco += v;
  }
  const mult = amor;
  auto *= mult;
  return { tap: tap * mult + auto * eco, auto, mult, crit, critX, comboMax };
}
/* Precio de comprar k niveles seguidos desde el nivel n */
const precio = (m, n, k = 1) => Math.ceil(m.base * Math.pow(m.crece, n) * (Math.pow(m.crece, k) - 1) / (m.crece - 1));
const maxComprable = (m, n, monedas) => {
  const k = Math.floor(Math.log(monedas * (m.crece - 1) / (m.base * Math.pow(m.crece, n)) + 1) / Math.log(m.crece));
  return Math.max(0, Math.min(k, (m.max ?? Infinity) - n));
};
