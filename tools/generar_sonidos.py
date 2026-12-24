"""Si cambias un archivo de assets/sounds, ejecuta:  python tools/generar_sonidos.py
Mete los sonidos dentro de archivos .js para que carguen al instante y en cualquier sitio."""
import base64, pathlib

raiz = pathlib.Path(__file__).resolve().parent.parent
sonidos = raiz / "assets" / "sounds"
EFECTOS = {
    "inicio": "47313572-soft-startup-sound-269291.mp3",
    "carta": "dragon-studio-flipping-book-page-499646.mp3",
    "derrota": "freesound_community-negative_beeps-6008.mp3",
    "nivel": "levelup.mp3",
    "explosion": "minecraft-explode1.mp3",
    "bloque": "minecraft-drop-block-sound-effect.mp3",
    "clic": "u_o8xh7gwsrj-app_interface_click_2-476372.mp3",
    "victoria": "u_o8xh7gwsrj-cute_happy_victory-476376.mp3",
    "comer": "u_scysdwddsp-eating-effect-254996.mp3",
}
b64 = lambda nombre: base64.b64encode((sonidos / nombre).read_bytes()).decode()

datos = ",\n".join(f'  {k}: "{b64(v)}"' for k, v in EFECTOS.items())
(raiz / "js" / "sonidos-datos.js").write_text(
    "/* Generado por tools/generar_sonidos.py */\nwindow.SONIDOS_DATOS = {\n" + datos + "\n};\n", encoding="utf-8")
(raiz / "minijuegos" / "musica-candy.js").write_text(
    "/* Generado por tools/generar_sonidos.py */\nwindow.MUSICA_CANDY = \"" + b64("candy_crush_intro2.ogg") + "\";\n", encoding="utf-8")
print("Listo")
