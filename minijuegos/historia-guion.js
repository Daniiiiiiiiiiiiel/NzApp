/* ==========================================================
   GUION de la Historia. Aquí se cambian diálogos y finales.
   ["n", texto, emoji] habla Nick      ["c", texto] habla Charlie
   ["p", texto] Charlie piensa         ["t", texto] narrador
   ["chat", [[quién, hora, mensaje]]]  mensajes de celular
   { op: [...] } decisión. En cada opción:
       t = lo que haces o dices, h = cariño, f = confianza,
       pon / quita = recuerdos que se usan más adelante, r = reacción
   { si: "recuerdo", entonces: [...] }  solo si pasó eso
   ========================================================== */
window.CAPITULOS = [
{
    titulo: "Cuarenta minutos",
    pasos: [
        ["t", "Viernes, 4:40 p. m. Patio de Truham. Las hojas caen y el celular de Charlie no para."],
        ["chat", [["Nick", "2:05", "Salgo del entreno a las 4. Nos vemos bajo el roble."], ["Nick", "2:06", "Tengo algo que contarte. No es malo. Creo."], ["Nick", "2:07", "Y no se te olvide: hoy toca maratón de Iron Man 😌"], ["Nick", "4:31", "Ok, ya estoy contando hojas 🍂"]]],
        ["p", "(Cuarenta minutos tarde. Y “tengo algo que contarte”. Genial. Respira.)"],
        ["n", "Ahí estás. Ya pensaba que te había secuestrado la batería.", "😊"],
        { op: [
            { t: "Se me fue la hora. Debí avisarte, eso sí fue mi culpa.", h: 1, f: 1, r: [["n", "Gracias por decirlo así, sin mil disculpas. Me gusta.", "💗"]] },
            { t: "En mi defensa, llegar tarde me da misterio.", h: 1, f: 0, r: [["n", "Misterio te sobra. Lo que te falta es un reloj.", "😄"]] },
            { t: "Perdón, perdón, soy lo peor, de verdad perdóname.", h: 0, f: -1, r: [["n", "Oye. Llegaste tarde, no robaste un banco.", "🥺"], ["c", "Perdón."], ["n", "¡Char! Acabas de pedir perdón por pedir perdón.", "😅"]] }
        ] },
        ["n", "Traes las Converse llenas de barro. ¿Viniste corriendo?"],
        ["p", "(Sí. Desde la tienda del centro. Y él no puede saber lo de la tienda. Todavía.)"],
        { op: [
            { t: "Sí. Vengo de un sitio. Luego te cuento, es algo bueno.", h: 0, f: 2, r: [["n", "¿Bueno de verdad? Vale, confío. Pero voy a estar insoportable.", "🤔"]] },
            { t: "Sí, desde el salón de música.", h: 1, f: -2, pon: "mintio", r: [["n", "Qué raro… A las cuatro pasé por el salón y estaba cerrado.", "🤨"], ["p", "(Oh, no.)"], ["n", "Bueno. Si tú lo dices."]] },
            { t: "Corrí para verte antes. Obviamente.", h: 1, f: -1, r: [["n", "Obviamente. Con cuarenta minutos de “antes”.", "😏"]] }
        ] }
    ]
},
{
    titulo: "Bajo el roble",
    pasos: [
        ["t", "Se sientan bajo el roble. Sin preguntar, Nick le envuelve el cuello con su bufanda."],
        ["n", "Hoy es nuestro, ¿sí? A ver si te acuerdas de qué maratón toca."],
        ["p", "(Me lo escribió hoy. Y lo lleva repitiendo toda la semana.)"],
        { op: [
            { t: "Iron Man. Y en orden, porque si no, no hay respeto.", h: 2, f: 0, r: [["n", "Exacto. Cásate conmigo. Es broma. Por ahora.", "😍"]] },
            { t: "Cine francés, largo y muy triste, ¿no?", h: -1, f: 0, r: [["n", "Eso lo pedirías tú. Yo pedí explosiones.", "😒"]] },
            { t: "Moonlight. Otra vez. Y vas a llorar.", h: -1, f: 0, r: [["n", "Voy a llorar, sí. Pero hoy tocaba Iron Man, despistado.", "😤"]] }
        ] },
        ["n", "Llevas toda la semana raro. ¿Todo bien en tu cabeza?"],
        ["p", "(Raro = guardando un secreto. Se me nota muchísimo.)"],
        { op: [
            { t: "Estoy nervioso por algo. Nada malo. ¿Me das un rato?", h: 0, f: 2, r: [["n", "Todo el que quieras. Je suis là. O sea: aquí estoy.", "💗"]] },
            { t: "Todo perfecto. ¿Por qué lo dices?", h: 0, f: -2, r: [["n", "Porque solo dices “perfecto” cuando no lo está.", "😕"]] },
            { t: "Es que Tao me tiene loco con su película.", h: 0, f: -1, r: [["n", "Mm. Tao lleva enfermo desde el lunes, Char.", "🤨"], ["p", "(¿Por qué se acuerda de todo?)"]] }
        ] }
    ]
},
{
    titulo: "El sobre",
    pasos: [
        ["t", "Nick busca sus guantes en el bolsillo. Cae un sobre con un sello: University of Leeds."],
        ["p", "(Leeds. Horas en tren. “Tengo algo que contarte”.)"],
        { tiempo: 12, sinRespuesta: { t: "(Te quedas mirando el sobre sin poder hablar)", h: -1, f: -1, r: [["n", "Charlie. Háblame, por favor. Ese silencio me mata.", "😟"]] }, op: [
            { t: "Se te cayó esto. ¿Quieres contármelo?", h: 1, f: 2, r: [["n", "…Sí. Quiero. Es que no sabía cómo empezar.", "🥹"]] },
            { t: "¡Felicidades! Genial. Súper. Qué bien.", h: 0, f: -2, r: [["n", "Dijiste “súper”. Tú nunca dices “súper”.", "😕"]] },
            { t: "¿Desde cuándo me escondes esto?", h: -2, f: 0, r: [["n", "No te lo escondí. Llevo tres días buscando el momento.", "💢"]] }
        ] },
        { si: "mintio", entonces: [
            ["n", "Y ya que estamos… lo del salón de música no era verdad, ¿o sí?"],
            { op: [
                { t: "No. Te mentí porque estaba preparando algo para ti.", h: 0, f: 3, quita: "mintio", r: [["n", "Vale. Gracias por decírmelo. Prefiero un “no te puedo contar”.", "😌"]] },
                { t: "Sí era verdad. Estaba adentro, con llave.", h: -1, f: -2, r: [["n", "Ok…", "😞"], ["p", "(No me creyó. Ni yo me creí.)"]] },
                { t: "¿Ahora me estás vigilando?", h: -2, f: -1, r: [["n", "No. Fui a buscarte porque te echaba de menos.", "💔"]] }
            ] }
        ] }
    ]
},
{
    titulo: "Tres horas en tren",
    pasos: [
        ["n", "Me aceptaron. Ciencias del Deporte. Y… estoy pensando en no ir."],
        ["p", "(Quiere quedarse por mí. Y una parte de mí está gritando que sí.)"],
        { op: [
            { t: "Quédate. No quiero estar sin ti.", h: 2, f: -1, pon: "quedate", r: [["n", "…Vale. Si me lo pides así, me quedo.", "🫂"], ["p", "(Sonríe. Pero mira el sobre como quien se despide.)"]] },
            { t: "Quiero que vayas. Y quiero seguir contigo.", h: 1, f: 2, r: [["n", "¿Aunque sean horas de tren para vernos?", "🥹"], ["c", "Tengo libros. Tengo audífonos. Tengo paciencia. A ratos."]] },
            { t: "Haz lo que quieras, es tu vida.", h: -2, f: -1, r: [["n", "Ah. Yo pensé que también era un poco nuestra.", "💔"]] }
        ] },
        { si: "quedate", entonces: [
            ["p", "(Todavía estoy a tiempo de decir lo que de verdad pienso.)"],
            { op: [
                { t: "Espera. Eso lo dije por miedo. Tienes que ir.", h: 0, f: 3, quita: "quedate", r: [["n", "Gracias. Necesitaba que fueras tú quien me lo dijera.", "🥹"]] },
                { t: "Prometido entonces: te quedas.", h: 1, f: -1, r: [["n", "Prometido…", "🙂"]] }
            ] }
        ] },
        ["n", "¿Y si allá cambio? ¿Y si te aburres de mí por videollamada?"],
        ["p", "(¿Él tiene miedo? ¿Él?)"],
        { op: [
            { t: "A mí también me asusta. Lo hablamos cada vez que pase.", h: 1, f: 2, r: [["n", "Cada vez. Aunque sea a las dos de la mañana.", "💗"]] },
            { t: "Imposible. Nada va a cambiar nunca.", h: 1, f: -1, r: [["n", "Algo va a cambiar, Char. No me prometas cosas de película.", "😕"]] },
            { t: "Me busco otro jugador de rugby con mejor señal.", h: -1, f: 0, r: [["n", "Suerte encontrando uno que además hornee.", "😤"]] }
        ] }
    ]
},
{
    titulo: "Tori lo arruina",
    pasos: [
        ["t", "El celular de Charlie vibra justo entre los dos. La pantalla queda a la vista."],
        ["chat", [["Tori", "5:12", "Mamá pregunta dónde estás. Dije que en la biblioteca. Me debes una."], ["Tori", "5:12", "¿Ya le diste la pluma?"]]],
        ["n", "¿Qué pluma, Charlie?", "👀"],
        ["p", "(Tori. Te voy a borrar de la familia.)"],
        { op: [
            { t: "Por eso llegué tarde: le estaban grabando tus iniciales.", h: 2, f: 1, r: [["n", "¿Mis… iniciales? Espera. Dame un segundo.", "😭"], ["c", "Es para tu caligrafía. No llores, que me contagias."]] },
            { t: "Una pluma de pájaro. Ahora las colecciono.", h: 0, f: -2, r: [["n", "Claro. El famoso pajarero Charlie Spring.", "🤨"]] },
            { t: "Era una sorpresa y Tori la arruinó, como siempre.", h: 0, f: 0, r: [["n", "No la arruinó. Mira cómo finjo sorpresa: ¡oh!", "😮"]] }
        ] },
        { si: "quedate", entonces: [["n", "Aunque si me quedo, no habrá a quién escribirle cartas…", "😔"]] },
        ["n", "Yo también te traía algo."],
        ["t", "Del bolsillo sale otro sobre: una carta a mano, con la letra más cuidada que Charlie ha visto."],
        ["n", "La practiqué tres semanas. Dime, ¿qué es lo primero que ves?"],
        { op: [
            { t: "Que borraste y volviste a escribir mi nombre.", h: 2, f: 1, r: [["n", "Nadie más se habría fijado en eso.", "🥰"]] },
            { t: "Que hay una falta de ortografía en tu francés.", h: -2, f: 0, r: [["n", "Es MI segundo idioma. Devuélveme la carta.", "💢"]] },
            { t: "Que te tiemblan las manos. Dámelas.", h: 1, f: 1, r: [["n", "Es el frío. Mentira: es por ti.", "💗"]] }
        ] }
    ]
},
{
    titulo: "La última pregunta",
    pasos: [
        ["t", "Empieza a oscurecer. Nick guarda el sobre de Leeds y se pone serio."],
        ["n", "Última pregunta y no vale un chiste: ¿qué quieres tú, Char?"],
        ["p", "(Tenerlo cerca. Que sea feliz. Las dos cosas a la vez.)"],
        { tiempo: 15, sinRespuesta: { t: "Yo… no sé. No sé.", h: -1, f: -1, r: [["n", "Está bien no saber. Pero no te escondas de mí.", "😔"]] }, op: [
            { t: "Que hagas lo tuyo y me escribas. Yo haré lo mío.", h: 1, f: 2, r: [["n", "Trato. Con tinta, sello y todo.", "🥹"]] },
            { t: "Lo que tú quieras está bien para mí.", h: 0, f: -2, r: [["n", "No. Esa no vale. Quiero saber qué quieres tú.", "😕"]] },
            { t: "Que dejes de hablar y me beses.", h: 1, f: -1, r: [["n", "Buen intento, Spring. Primero se contesta.", "😏"]] }
        ] }
    ]
}
];

/* Se elige en este orden: el primero que se cumpla (ver historia.js) */
window.FINALES = {
    cartas: { gana: true, nombre: "Cartas desde Leeds ✨ (final verdadero)", lineas: [["n", "Primera carta: “Char, ya te extraño y todavía no me voy”.", "✍️"], ["p", "(Guardar esta tarde en un lugar donde nunca se pierda.)"], ["n", "Ven acá.", "😘"]] },
    beso: { gana: true, nombre: "Beso bajo el roble", lineas: [["n", "No tenemos todo resuelto. Pero te tengo a ti.", "💗"], ["n", "Cierra los ojos.", "😘"]] },
    quedate: { gana: false, nombre: "Se queda por ti", lineas: [["n", "Ya rompí el formulario. Me quedo. ¿Contento?", "🙂"], ["p", "(Debería estarlo. ¿Por qué parece que los dos perdimos algo?)"]] },
    secretos: { gana: false, nombre: "Lo que no se dijo", lineas: [["n", "Te quiero mucho. Pero siento que me escondes cosas.", "😔"], ["p", "(Sin beso. Tenía que haber sido sincero.)"]] },
    casi: { gana: false, nombre: "Casi, casi", lineas: [["n", "Fue un día raro. ¿Un abrazo y lo seguimos mañana?", "🫂"], ["p", "(Un abrazo está bien. Pero casi fue un beso.)"]] },
    pelea: { gana: false, nombre: "Tormenta en el patio", lineas: [["n", "Hoy no puedo, Charlie. Me voy a casa.", "💔"], ["p", "(Esto salió fatal.)"]] }
};
