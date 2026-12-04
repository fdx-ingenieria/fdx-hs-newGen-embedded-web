# Operación diaria {#daily-operation}

## Estados de funcionamiento {#operating-states}

El indicador de modo en la barra superior de la aplicación web muestra el estado actual del HS.

| Estado | Indicación | Comportamiento del HS |
|--------|------------|-----------------------|
| **Manual mode** (operación normal) | Ícono de marcador | Lee solo los sensores configurados, evalúa las alarmas, controla los relés y publica por Modbus. Es el estado normal de operación del equipo. |
| **Discovery mode** | Ícono de lupa | Lista todos los tags al alcance para la configuración de sensores nuevos. Se inicia con **Discovery** en Sensors y finaliza al presionar **Stop discovery**, al cerrar la vista o al finalizar la sesión Wi-Fi. Mientras está en curso, los relés mantienen su estado. |
| **Reader hot** | Temperatura del lector en ámbar o rojo en la barra superior, y un aviso en todas las vistas | Operación normal, con intervalos de descanso más largos entre lecturas para enfriar el lector: las mediciones son 2 o 4 veces menos frecuentes (consulte [Potencia de lectura y temperatura](#read-power-and-heat)). |
| Falla del lector | Banner rojo en todas las vistas, relé **System** en **Fault** | El lector o sus antenas no responden: el HS no está midiendo. |

Un equipo nuevo sin sensores configurados arranca en modo de descubrimiento en forma automática.

## LEDs del panel frontal {#leds}

Los LEDs muestran el estado del equipo sin necesidad de conectarse. La identificación de cada LED en
el gabinete se indica en el Manual de Usuario del FDX-HS-CM (FDX-HS-UM-002).

| LED | Estado | Significado |
|-----|--------|-------------|
| System | Encendido fijo | El equipo está midiendo y se leen todos los sensores configurados. |
| | Encendido, con un breve apagado cada 2 segundos | El equipo está midiendo, pero al menos un sensor no se lee. El relé **System** está en **Fault**. |
| | Parpadeo rápido (dos veces por segundo) | El equipo no puede medir: el lector no responde o no se encontró ninguna antena. |
| | Apagado | La aplicación del HS no está en ejecución (arrancando, detenida o sin alimentación). |
| Lectura | Encendido durante cada ráfaga de lectura | El lector está transmitiendo. Se enciende unos 2 segundos cada pocos segundos; el intervalo es mayor cuando el lector está caliente. Apagado en forma permanente: el lector no responde. |
| Actividad Modbus | Parpadeo | Se reciben datos por la línea RS-485, del maestro o de otros dispositivos del mismo bus. Apagado en forma permanente: no hay tráfico; verifique el cableado y el maestro. |
| Alarma 1, Alarma 2 | Encendido | El **Relay 1** o el **Relay 2** está accionado: una de sus alarmas está activa. |
| WIFI | Encendido | El punto de acceso Wi-Fi está encendido y la aplicación web está disponible. |

## El ciclo de medición {#measurement-cycle}

Al final de cada **período de medición** (2 minutos por defecto) el HS procesa las lecturas
recogidas durante el período en una temperatura por sensor y luego, en este orden, califica la
calidad de lectura, evalúa cada alarma, controla los relés y actualiza Modbus. La página Trends
registra el resultado una vez por minuto.

Consecuencias prácticas:

| Acción | Efecto |
|--------|--------|
| Configurar un sensor nuevo | Su primera temperatura se publica en la próxima medición. Hasta entonces no muestra lectura. |
| Modificar una alarma (set point, función, ubicaciones, relé) | La alarma se evalúa con los nuevos valores en la próxima medición. |
| Modificar **Out-of-service sensors** | Se aplica en la próxima medición. |
| Modificar la **Read power** | Se aplica al lector de inmediato; las calidades lo reflejan a partir de la próxima medición completa. |
| Encender o reiniciar el HS | Los relés permanecen liberados (**Waiting**) hasta la primera medición, durante un período de medición como máximo. |

Cuando el lector está caliente, el período de medición es 2 o 4 veces más largo, y también todos los
tiempos de espera anteriores.

![Sensores en vista de lista: temperatura, calidad con nivel de señal, lecturas y antigüedad](../../images/overview-list.png)

## Calidad de lectura {#read-quality}

Cada sensor muestra una calidad junto a su temperatura. La calidad indica **el grado de confianza de
esa temperatura**. Se calcula en cada período de medición a partir de dos factores: la cantidad de
lecturas válidas del sensor respecto de la cantidad que podría haber aportado, y la intensidad de su
señal en el lector.

| Calidad | Significado | Acción recomendada |
|---------|-------------|--------------------|
| **Excellent** | Señal intensa, leído en casi todas las rondas. | Ninguna. |
| **Good** | Lecturas válidas suficientes. | Ninguna. |
| **Regular** | Menos lecturas de las esperadas. El valor es utilizable. | Si la calidad persiste, revise la posición del sensor. |
| **Bad** | Solo una o dos lecturas: el valor no puede validarse y responde lentamente (consulte [más abajo](#processing-delay)). También se muestra mientras se mantiene el valor anterior durante un período. | Revise la posición del tag y su entorno. |
| **Out of service** | Ninguna lectura utilizable en el período. No se muestra la temperatura y el sensor no puede disparar una alarma. | Consulte [Un sensor está fuera de servicio](04-troubleshooting.md#sensor-out-of-service). |

Dos reglas adicionales ajustan el nivel:

- si las lecturas del período se dispersan más de 2 °C, la calidad baja un nivel;
- un sensor cuyas lecturas quedan todas fuera del rango del sensor mantiene su temperatura anterior
  durante un período con calidad **Bad**; si la situación se repite, pasa a **Out of service**. Un
  sensor que no se lee en absoluto pasa a **Out of service** de inmediato.

Cualquier sensor en **Out of service** libera el relé **System** (**Fault**, motivo
**N sensors down**) hasta que vuelva a leerse.

### Por qué la temperatura no se muestra al instante {#processing-delay}

Los sensores de temperatura son dispositivos inalámbricos pasivos: cada sensor realiza la medición
únicamente mientras es energizado por el campo de RF del lector, y transmite el resultado por el
mismo enlace de radio. Si bien la gran mayoría de las lecturas son correctas, una lectura individual
puede resultar errónea, típicamente cuando la señal de RF en el sensor es débil o está sujeta a
interferencias. Mostrar las lecturas crudas en forma directa produciría fluctuaciones espurias de
temperatura y podría disparar falsas alarmas. Por este motivo, el HS valida cada lectura contra las
demás lecturas del mismo período antes de utilizarla. Por diseño, el HS prioriza la confiabilidad de
la temperatura publicada por sobre su inmediatez.

**Etapas de procesamiento.** En cada período de medición el HS adquiere varias lecturas de cada
sensor y las procesa en dos etapas:

1. **Filtro de mediana:** se descartan las lecturas que se apartan de la mediana del período. Con
   tres lecturas o más, una lectura errónea aislada siempre es rechazada. Con una o dos lecturas no
   es posible la validación cruzada.
2. **Media móvil exponencial (EMA):** el resultado de cada período se combina con el valor publicado
   anteriormente. El peso asignado a cada período es proporcional a su cantidad de lecturas válidas,
   de modo que un período que no pudo validarse tiene un efecto limitado sobre la temperatura
   publicada.

**Tiempo de respuesta.** Dado que el peso de cada período depende de su cantidad de lecturas
válidas, el tiempo de respuesta depende de la calidad del sensor. Un sensor en **Excellent** o
**Good** aporta la cantidad completa de lecturas esperadas en el período; en **Regular**, tres o más
pero menos de las esperadas; en **Bad**, dos o menos. Las lecturas de un sensor en **Bad** no
pueden validarse entre sí, por lo que el HS las filtra con mayor intensidad: una lectura errónea
aislada tiene un efecto reducido sobre la temperatura publicada, lo que disminuye en gran medida el
riesgo de una falsa alarma, a costa de una respuesta más lenta ante cambios reales. Las
siguientes tablas indican el tiempo de respuesta para cada calidad, ante cambios bruscos y
graduales de temperatura, con el período de medición estándar de 2 minutos.

**Cambios bruscos.** La tabla indica la cantidad de períodos de medición necesarios para que el valor
publicado se estabilice a menos de 1 °C de la nueva temperatura, ante un cambio en escalón de la
magnitud indicada producido dentro de un mismo período de medición. Los cambios de 1 °C o menos se
reflejan dentro del primer período de medición.

| Calidad | Cambio de 5 °C | Cambio de 10 °C | Cambio de 20 °C |
|---------|----------------|-----------------|-----------------|
| **Excellent**, **Good** | 3 | 4 | 5 |
| **Regular** | 4 | 5 | 7 |
| **Bad** | 6 a 13 | 9 a 18 | 11 a 23 |

**Cambios graduales.** La tabla indica la velocidad máxima de cambio del proceso para la cual cada
valor publicado se mantiene a menos de 1 °C de la temperatura real (sin considerar la exactitud del
sensor).

| Calidad | Velocidad máxima de cambio |
|---------|----------------------------|
| **Excellent**, **Good** | 30 °C/h |
| **Regular** | 18 °C/h |
| **Bad** | 4 °C/h |

> **NOTE:** Estos valores corresponden al lector en su temperatura normal de operación. Cuando el
> lector está caliente, el HS mide con menor frecuencia para protegerlo (consulte
> [Potencia de lectura y temperatura](#read-power-and-heat)), y los tiempos de respuesta son mayores.

El HS se configura de fábrica para equipos con constantes de tiempo térmicas de decenas de minutos o
mayores, caso típico en el monitoreo de puntos calientes. En estas condiciones, el retardo del
procesamiento no tiene impacto práctico, siempre que todos los sensores operen con calidad
**Regular** o superior.

**Ensayos con cambios rápidos de temperatura.** Los ensayos realizados con pistola de calor o
recipientes con líquido caliente imponen velocidades de cambio de varios grados por minuto, muy por
encima de la dinámica para la cual el HS está configurado. En estos ensayos la temperatura publicada
aumenta a lo largo de varios períodos de medición y no en forma instantánea, y los sensores con
menor cantidad de lecturas responden más lentamente. Este es el comportamiento esperado y no indica
una falla del sensor. Para estos ensayos, verifique que todos los sensores operen con calidad
**Good** o superior y espere al menos 5 períodos de medición antes de evaluar el resultado.

**Calidad mínima recomendada.** Todos los sensores deben operar con calidad **Regular** o superior.
Un sensor que permanece en **Bad** responde lentamente y es el más expuesto a lecturas erróneas;
durante la instalación deben corregirse su posición, su orientación o la potencia de lectura. Para
aplicaciones con constantes de tiempo térmicas menores a 15 minutos, o que requieran una respuesta
más rápida, contacte a FDX para evaluar la configuración adecuada.

## Potencia de lectura y temperatura {#read-power-and-heat}

La **Read power** (Configuration > RFID Config) define la potencia de transmisión del lector, de 1.0
a 30.0 dBm. Se aplica de inmediato, sin reiniciar.

**La potencia de lectura determina la temperatura del lector.** La temperatura del chip del lector
se muestra en la barra superior. Una mayor potencia eleva la temperatura del lector, y esta evoluciona
lentamente: después de un cambio tarda aproximadamente **una hora** en estabilizarse. Para proteger
el lector, el HS alarga su período de medición cuando la temperatura del lector es elevada. En
instalaciones con temperatura ambiente alta, utilice la menor potencia que lea todos los sensores en
forma confiable, de modo que el lector no entre en este modo:

| Temperatura del lector | Barra superior | Comportamiento del HS | Vuelve a la normalidad a |
|------------------------|----------------|-----------------------|--------------------------|
| Menos de 65 °C | Normal | Mide con el período configurado. | |
| 65 °C o más | Ámbar, aviso **Reader hot** | Duplica el intervalo de descanso del lector; una medición cada 2 períodos (cada 4 min en lugar de 2). | 60 °C |
| 75 °C o más | Rojo, aviso **Reader hot** | Cuadruplica el intervalo de descanso del lector; una medición cada 4 períodos (cada 8 min en lugar de 2). | 70 °C |

Mientras el lector está caliente, las temperaturas, las alarmas, los relés y Modbus se actualizan con
menor frecuencia; la exactitud de cada medición no se ve afectada.

![Tarjeta Read power en RFID Config](../../images/rfid-config-user.png)

**Una mayor potencia no necesariamente mejora la lectura.** En un gabinete compacto, con muchos
sensores o con metal alrededor, una potencia excesiva puede degradar la respuesta de los tags.
Utilice la menor potencia que lea todos los sensores en forma confiable:

1. Registre la calidad de cada sensor con la potencia actual.
2. Reduzca la potencia entre 1 y 2 dBm, presione **Apply** y espere **dos mediciones**.
3. Repita mientras ningún sensor empeore. Cuando un sensor baje un nivel o pase a
   **Out of service**, restablezca el valor anterior.
4. En instalaciones con temperatura ambiente alta, verifique la temperatura del lector una hora
   después, en la barra superior o en Trends. Si aún alcanza 65 °C, contacte a FDX: puede ser
   necesario sombrear o ventilar el equipo, o prolongar el intervalo de descanso entre lecturas.

## Alarmas cuando un sensor deja de responder {#alarm-hold}

Un sensor expuesto a un sobrecalentamiento puede dañarse, o degradarse su enlace de señal, y dejar
de responder. El HS nunca interpreta la pérdida de un sensor como un retorno de la temperatura a la
normalidad:

| Situación | Comportamiento de la alarma |
|-----------|-----------------------------|
| El sensor que disparó la alarma deja de responder | La alarma permanece activa (**retención**) hasta que ese sensor vuelva a leerse, o durante el tiempo límite seleccionado (ver abajo). |
| Un sensor que **no** estaba en alarma deja de responder | La alarma lo ignora; el relé System lo informa. |
| Todos los sensores de la alarma dejan de responder (falla de antena, cable o lector) | La alarma permanece activa hasta que alguno de ellos vuelva a leerse, cualquiera sea el ajuste. |
| El sensor vuelve a leerse | Se evalúa normalmente: la alarma se borra si la temperatura está por debajo del set point, y permanece activa en caso contrario. |
| El HS se reinicia | Las alarmas arrancan borradas y se evalúan nuevamente desde la primera medición. Un sensor que está fuera de servicio desde el arranque no retiene ninguna alarma. |

**Out-of-service sensors** (Configuration > System) define la duración de la retención:

| Opción | Aplicación |
|--------|------------|
| **Until it is back** (por defecto) | El relé debe permanecer accionado hasta que se inspeccione el sensor. Es la opción más segura. |
| **With a timeout** | Un sensor en falla no debe mantener el relé accionado (ventiladores, una baliza) en forma indefinida. La alarma se libera la cantidad de minutos seleccionada después de que el sensor dejó de responder. |

## Ajustes opcionales {#optional-settings}

Los demás parámetros operan con sus valores por defecto. Los siguientes ajustes pueden modificarse:

| Ajuste | Dónde | Por defecto | Modifíquelo cuando |
|--------|-------|-------------|--------------------|
| **Out-of-service sensors** | System | **Until it is back** | Consulte [Alarmas cuando un sensor deja de responder](#alarm-hold). |
| **Minutes** de la sesión Wi-Fi | System | 60 min | Se requiere una sesión más larga. El valor vuelve a 60 después de un reinicio. |
| **Modbus address**, **Baud rate**, **Bit parity** | System | 1, 9600, none | Siempre: deben coincidir con la configuración del SCADA. |
| **Region** | RFID Config | North America | El equipo se instala fuera de América del Norte. |
| **Read power** | RFID Config | 30.0 dBm | Consulte [Potencia de lectura y temperatura](#read-power-and-heat). |
| **Relay** de la alarma | Alarms | **No relay** | Una alarma debe actuar sobre una salida física. |
| **Function** de la alarma | Alarms | **Not set** | Consulte el Manual de usuario: **Absolute** (por encima de un valor), **Unbalance** (desvío respecto de los demás sensores), **Dispersion** (temperatura por encima del sensor más frío) e **Hysteresis** (se activa por encima de un valor y se desactiva por debajo de otro menor, evita el traqueteo del relé). |
| Tema | Barra superior | Claro | Se prefiere el tema oscuro. Lo almacena el navegador. |

El período de medición y los tiempos del lector los configura FDX para cada instalación.

## Trends {#trends}

La página **Trends** almacena el historial del HS. Registra cada sensor, alarma y relé una vez por
minuto y conserva un punto cada 5 minutos durante 30 días y un punto cada 30 minutos durante 3 años,
lo que permite revisar los eventos ocurridos mientras ningún usuario estaba conectado. La página se
describe en detalle en el capítulo [Trends](../components/trends.md) del Manual de usuario de la
aplicación web (FDX-HS-UM-004); a continuación se resume la información esencial.

![Una noche de tres lugares: la alarma (fila roja) activa todo el rango con Relay 1 encendido, y un breve lapso fuera de servicio de un sensor (fila ámbar)](../../images/trends-chart.png)

| Tema | Descripción |
|------|-------------|
| Acceso | Botón **Trends** junto al botón de tema, o **Trends** en el menú lateral. Desde una computadora conectada al puerto Ethernet, el nombre del equipo (por ejemplo `http://fdx-hs-5000.local`) o `http://192.168.20.1` la abre directamente, sin sesión Wi-Fi. |
| Gráfico | Seleccione el **Range** (**1 h** a **30 d**, o **Custom**) y hasta 7 lugares en el dibujo de los equipos. Arrastre sobre el gráfico para ampliar un tramo; **Back** restablece el rango anterior. |
| Filas debajo del gráfico | Estado de los relés, alarmas activas (rojo), lugares fuera de servicio y los períodos en que el HS hizo descansar al lector para enfriarlo (ámbar). Permiten verificar, por ejemplo, que un relé conmutó cuando una temperatura cruzó su set point, o el motivo por el que faltaba un sensor. |
| Temperatura del lector | **Detail for support** agrega un gráfico de la temperatura del lector y de la potencia de lectura en el mismo rango. Los períodos en que el lector se ralentizó para enfriarse aparecen sombreados detrás, lo que muestra el perfil diario de temperatura del lector y el efecto de una menor potencia. |
| **Current alarm set points** | Dibuja los set points de las alarmas que supervisan los lugares seleccionados, para compararlos con las temperaturas. |
| Descarga | **Download CSV** para las temperaturas y para los eventos. |
| Paquete de soporte | Al pie de la página, un archivo con el historial y los registros de diagnóstico del equipo, para enviar al soporte de FDX cuando lo solicite. El soporte de FDX indica cómo descargarlo. |
| Huecos | Un corte en una línea indica que no se registró nada: el HS estaba apagado o no era accesible, o el sensor estaba fuera de servicio (fila ámbar debajo). |

Trends solo muestra los valores medidos por el HS; no modifica la configuración ni las alarmas. Para
configurar el equipo, utilice la llave (HS config) en la parte superior de la página Trends.
