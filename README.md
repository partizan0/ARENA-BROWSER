# Browser Arena — prototipo 1v1

Shooter en primera persona con duelos 1v1 por WebSocket y entrenamiento local.

## Jugar con otra persona

En Windows abre **Jugar-online.cmd** y deja la ventana del servidor abierta mientras juegas. En otro equipo de la misma red abre la misma dirección del juego. Para probar en un solo equipo usa dos pestañas. Cada jugador debe conectarse al mismo servidor.

**Jugar online** entra directamente en cola. Para jugar con alguien concreto, usa **Sala privada → Crear sala privada** y comparte el enlace o el código de siete caracteres. El enlace entra directamente a la sala. Una sala privada no usa la cola pública. Si el enlace comienza por localhost o 127.0.0.1 solo sirve en el mismo equipo.

Al emparejarse, ambos confirman su personaje y su voto de mapa en 90 segundos. Si votan distinto se sortea entre los dos mapas. Haz clic en la arena para capturar el ratón. Se juegan cinco rondas con vida y habilidades restablecidas y lados alternados. Cada ronda termina por eliminación o a los diez minutos. Gana quien tenga más vida, con igualdad no hay punto. Gana la partida quien sume más rondas. Si un jugador sale se cancela el duelo.

Entre rondas hay 7 segundos para cambiar de personaje con un clic o con las teclas 1, 2, 3, 4 y 5. Si no eliges otro, conservas el actual. El mapa y el marcador se mantienen. La forma de gata de Cadete lanza bombas que explotan al tocar al enemigo o el escenario y causan 6 de daño en un radio de 2,5 metros.

Con Esc ajusta las dos sensibilidades por separado. El valor inicial es 100 % en la mira normal y 25 % en la telescópica. Se guardan en el navegador por origen. El reloj online sigue contando. M, F, T y P son controles de entrenamiento.

## Herramientas

- Three.js + TypeScript + Vite para el cliente 3D.
- Node.js + `ws` para el servidor WebSocket.
- GitHub como repositorio.
- Render sirve el cliente y WebSocket desde un único Web Service.

## Probar sin conexión

Abre `Browser-Arena-Offline.html` con doble clic. El archivo incluye Three.js y funciona sin servidor. Haz clic dentro de la arena para controlar la cámara y pulsa Esc para liberar el ratón.

Después de cambiar el código, ejecuta `npm run build:offline` para actualizar el archivo. La compilación completa también lo genera. En una copia nueva del repositorio instala las dependencias con `npm ci` antes de compilar.

## Ejecutar localmente en desarrollo

```powershell
npm install
npm run dev:server
```

En otra terminal:

```powershell
npm run dev:client
```

Abre la URL que indique Vite en el puerto 5173. Para servir la compilación completa en el puerto 10000, ejecuta `npm run build` y después `npm start`.

## Despliegue en Render

El archivo `render.yaml` prepara un servicio con el cliente y el servidor en el mismo dominio. La ruta de WebSocket es `/ws`. Para jugar por Internet comparte la URL pública una vez desplegado. Las salas y la cola viven en memoria de una única instancia. Un reinicio las borra. El servidor calcula resultados y daños, pero confía en las posiciones y la puntería de los clientes. Este prototipo sirve para pruebas entre conocidos.

## Faro 07

Este puerto pixelado de 108 × 72 m cambia de forma cada minuto. La ronda empieza en Puerto neón y pasa por Torres de coral, Circuito polar, Cañón solar y Órbita violeta. Las plataformas avisan con luz cuatro segundos antes de moverse. Cada transición dura diez segundos y mantiene la simetría entre ambos lados.

La pista estéreo de 60 segundos de `src/client/faro07.ogg` se incluye en ambas compilaciones. Suena una vez por sector. En práctica el reloj se detiene al pausar y en los duelos se sincroniza con el servidor.

- Los muelles están a 6,4 m. Sus cabinas y contenedores permiten salir a cubierto.
- La pasarela central está a 5,1 m. Cruza el pórtico por el medio o pasa bajo el puente para cambiar de lado sin exponerte arriba.
- Desde la azotea de turbinas sube al saliente de 4,2 m y salta en diagonal hacia un costado del pórtico. También puedes tomar las escaleras hasta control.
- Las flechas en las 14 bases de lanzamiento indican el destino. Suelta las teclas de dirección para seguir la trayectoria automática.

## La Caldera

La música de La Caldera se reproduce en un bucle estéreo de 3 minutos y 27,5 segundos. El juego online carga la pista del mapa elegido y la versión offline incluye ambas canciones. En Ajustes puedes cambiar el volumen de la música por separado.

Cada minuto, la lava avanza desde los bordes de La Caldera hacia el centro en tres segundos. Cada zona permanece cubierta 20 segundos y luego se despeja en el mismo orden. Cada contacto con la lava quita 5 puntos de vida de inmediato y otros 5 por cada segundo que sigas dentro, sin consumir armadura. Las escaleras y plataformas quedan a salvo y los trampolines se iluminan en turquesa mientras están rodeados de lava.

## Controles

Elige personaje y mapa y pulsa **Entrar a la arena**. Puedes marcar **Entrenar con dron** antes de entrar. M vuelve al selector e iniciar de nuevo restablece la partida. Esc libera el ratón y un clic en la arena lo captura.

WASD para moverte y espacio para saltar. F da un golpe de salmón a un máximo de 2,2 m, inflige 5 de daño y aturde 0,5 s. Recarga en 1 s. En práctica, B reinicia y T alterna entre los puntos de aparición.

Cada clic dispara un cohete sin espera entre disparos. El proyectil conserva su tiempo de vuelo.

### Tocón

- **Clic izquierdo** dispara uno de los tres cañones. Cada disparo lanza nueve perdigones de 1 de daño base. R recarga y al vaciar la escopeta se recarga sola. Los cartuchos de reserva son ilimitados.
- **Clic derecho** te impulsa 3 m en la dirección de movimiento o hacia delante si estás quieto y repone los tres cartuchos de inmediato. Vuelve a estar listo en 3 s.
- **Shift** invoca al cerdito durante 4 s. Vuela hacia la mira, usa WASD para dirigirlo, espacio para subir o Shift para desmontar. Una embestida inflige 5 de daño, aturde durante 1,5 s y termina el vuelo. Recarga en 14 s.
- **Q** extiende el brazo hasta 22 m y trae al objetivo hacia ti. Las paredes interrumpen el alcance y el arrastre. Recarga en 8 s.

### Mauri, mago de la baraja

- Doble salto. La baraja tiene 14 cartas y se baraja con R. Cada clic izquierdo dispara una carta de impacto instantáneo que hace 3 de daño al cuerpo y 5 a la cabeza.
- Shift en el suelo permite deslizarse 8 metros en la dirección de movimiento. Recarga en 10 segundos.
- Con el primer clic derecho marca el suelo a un máximo de 32 metros. Con el segundo apunta al rival para atraerlo al ancla y sujetarlo 2 segundos. El segundo lanzamiento inicia una recarga de 10 segundos, aciertes o falles. Si fallas, el ancla desaparece. Las paredes bloquean el lazo.
- Q carga las siguientes 7 cartas. Cada carta se adhiere al punto de impacto y explota 0,5 segundos después. La explosión hace 5 de daño adicional en un radio de 1,5 metros. Recarga en 30 segundos.

### Javi la hipopótama

- Doble salto y banana automática de 15 balas. Cada impacto hace 3 de daño al cuerpo o 5 a la cabeza.
- Clic derecho para pelar la banana. La cáscara queda en el suelo durante dos minutos, sigue a las plataformas y explota en confeti al caducar o cuando la pisa el rival. Solo la pisada causa 7 de daño. Recarga en 20 segundos.
- Shift para rodar como balón y dirigir cinco rebotes de 7 metros con WASD. Cada aterrizaje causa 5 de daño en un radio de 3 metros. Recarga en 20 segundos.
- Q dispara un rayo desde la boca, con 7 de daño y 5 metros de empuje en sentidos opuestos. Apunta al suelo para impulsarte hacia arriba. Al gastar el tercer rayo comienza una recarga de 30 segundos que devuelve los tres a la vez.

### Anarcogato y Cadete

Shift hace un dash de 7 m en la dirección de movimiento o hacia delante si estás quieto. Un muro puede acortar el recorrido. El dash vuelve a estar listo en 5 s.

Cadete tiene doble salto. Anarcogato añade estas habilidades.

- **Espacio · Doble salto**. Pulsa una vez por cada salto. Mientras C está activa puedes encadenar tres en total. Aterrizar restablece los saltos. Un impulsor cuenta como despegue.
- **C · Trepa**. Durante 5 s, avanza hacia una pared sólida con W para subir. Usa S para bajar, A y D para desplazarte a los lados y espacio para despegarte. Puedes detenerte en la pared. La recarga de 30 s empieza al activar la habilidad. El límite exterior invisible no se puede escalar.
- **Q · Doble zarpazo**. Mira al dron a menos de 5 m. Dos golpes separados por 0,24 s infligen 10 puntos cada uno si conectan. El objetivo queda aturdido hasta el lanzamiento a los 0,64 s del inicio. El impulso lo aleja de ti y respeta los obstáculos. La recarga es de 35 s.

**AK-47 automático.** Mantén el clic izquierdo para disparar a 10 tiros por segundo. El arma retrocede al disparar sin mover la cámara. Las balas van al centro de la mira incluso al saltar o moverte.

**Francotirador.** Un toque derecho activa o desactiva la mira 4×. Si mantienes pulsado el botón derecho, se cierra al soltarlo. La cruz graduada sustituye a la mira verde. Cada clic izquierdo dispara un tiro centrado de 5 de daño al cuerpo o 7 a la cabeza y consume 5 balas. Anarcogato tiene cuatro intentos por cargador. La mira muestra los intentos disponibles y el cuarto tiro activa la recarga automática. Hay 0,95 s de espera tras el disparo. Si quedan menos de 5 balas, al intentar disparar se inicia la recarga y tendrás que volver a apuntar.

**Recarga.** Pulsa R o vacía el cargador. Cada cargador tiene 30 balas y la reserva de cargadores es ilimitada. La recarga tarda 2,05 s y cierra la mira.

Tu vida aparece a la izquierda en turquesa. La del rival aparece a la derecha en rojo. En el modo libre ambas barras permanecen llenas. En la versión offline pulsa P para activar o desactivar un dron de práctica. Empiezas en el muelle con 100 puntos de vida por lado. Cada bala o perdigón resta 1 punto al cuerpo y 5 a la cabeza. La esfera dorada del dron es su cabeza. Los disparos del dron restan 1 punto. Usa los obstáculos como cobertura. La ronda se reinicia dos segundos después de que una barra llegue a cero.

**Combos.** Combina un acierto de habilidad con un disparo en cualquier orden. Encadena aciertos separados por un máximo de 3 segundos. El bono es +2 % en ×2, +4 % en ×3 y +5 % en ×4. Cada descarga o doble zarpazo cuenta una vez. La vida se calcula con centésimas y se muestra redondeada hacia arriba.

### Pruebas

Con Node 24, ejecuta `npm test` desde la raíz del proyecto. Comprueba la simulación de movimiento a 120 Hz, las habilidades, los cargadores, la recarga, las coberturas y el daño de práctica en los dos muelles.
