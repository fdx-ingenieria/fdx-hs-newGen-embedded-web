# Operación diaria {#daily-operation}

## Estados de funcionamiento {#operating-states}

El indicador de modo en la barra superior de la aplicación web muestra qué está haciendo el HS.

| Estado | Cómo lo ve | Qué hace el HS |
|--------|------------|----------------|
| **Manual mode** (operación normal) | Ícono de marcador | Lee solo los sensores configurados, evalúa las alarmas, acciona los relés y publica por Modbus. Es el estado en que el equipo debe estar todos los días. |
| **Discovery mode** | Ícono de lupa | Lista todos los tags al alcance para que pueda configurar sensores nuevos. Se inicia con **Discovery** en Sensors; termina al presionar **Stop discovery**, al salir de la vista o al terminar la sesión Wi-Fi. Mientras dura, los relés mantienen su estado. |
| **Reader hot** | Temperatura del lector en ámbar o rojo en la barra superior, y un aviso en todas las vistas | Operación normal, pero el lector descansa más entre lecturas para enfriarse, por lo que las mediciones llegan 2 o 4 veces menos seguido (consulte [Potencia de lectura y temperatura](#read-power-and-heat)). |
| Falla del lector | Banner rojo en todas las vistas, relé **System** en **Fault** | El lector o sus antenas no responden: el HS no está midiendo. |

Un equipo nuevo sin sensores configurados arranca por sí solo en modo de descubrimiento.

## LEDs del panel frontal {#leds}

Los LEDs indican el estado del equipo sin necesidad de conectarse. La serigrafía de cada LED en el
gabinete se muestra en el Manual de Usuario del FDX-HS-CM (FDX-HS-UM-002).

| LED | Estado | Significado |
|-----|--------|-------------|
| System | Encendido fijo | El equipo está midiendo y se leen todos los sensores configurados. |
| | Encendido, con un breve apagado cada 2 segundos | El equipo está midiendo, pero al menos un sensor no se lee. El relé **System** está en **Fault**. |
| | Parpadeo rápido (dos veces por segundo) | El equipo no puede medir: el lector no responde o no se encontró ninguna antena. |
| | Apagado | La aplicación del HS no está en ejecución (arrancando, detenida o sin alimentación). |
| Lectura | Se enciende en cada ráfaga de lectura | El lector está transmitiendo. Se enciende unos 2 segundos cada pocos segundos; las ráfagas se espacian cuando el lector está caliente. Siempre apagado: el lector no responde. |
| Actividad Modbus | Parpadea | Llegan datos por la línea RS-485, de su maestro o de otros dispositivos del mismo bus. Siempre apagado: no hay tráfico, verifique el cableado y el maestro. |
| Alarma 1, Alarma 2 | Encendido | El **Relay 1** o el **Relay 2** está accionado: una de sus alarmas está activa. |
| WIFI | Encendido | El punto de acceso Wi-Fi está encendido y la aplicación web está disponible. |

## El ciclo de medición {#measurement-cycle}

En cada **período de medición** (2 minutos por defecto) el HS convierte las lecturas recogidas en
ese período en una temperatura por sensor y luego, en este orden: califica la calidad de lectura,
evalúa cada alarma, acciona los relés y actualiza Modbus. La página Trends registra el resultado
una vez por minuto.

En la práctica:

| Usted hace | Ve el efecto |
|------------|--------------|
| Configura un sensor nuevo | Su primera temperatura llega en la próxima medición. Hasta entonces no muestra lectura. |
| Cambia una alarma (set point, función, ubicaciones, relé) | La alarma se evalúa con los nuevos valores en la próxima medición. |
| Cambia **Out-of-service sensors** | Se aplica en la próxima medición. |
| Cambia la **Read power** | El lector la usa de inmediato; las calidades lo reflejan a partir de la próxima medición completa. |
| Enciende o reinicia el HS | Los relés quedan liberados (**Waiting**) hasta la primera medición, hasta un período de medición. |

Cuando el lector está caliente, el período de medición es 2 o 4 veces más largo, y también cada una
de las esperas anteriores.

![Sensores en vista de lista: temperatura, calidad con nivel de señal, lecturas y antigüedad](../../images/overview-list.png)

## Calidad de lectura {#read-quality}

Cada sensor muestra una calidad junto a su temperatura. Responde una sola pregunta: **¿cuánto puedo
confiar en esta temperatura?** Se calcula en cada período de medición y pondera dos cosas: cuántas
lecturas válidas dio el sensor en comparación con cuántas podría haber dado, y con qué intensidad
llegó su señal al lector.

| Calidad | Significado | Qué hacer |
|---------|-------------|-----------|
| **Excellent** | Señal fuerte, leído en casi todas las rondas. | Nada. |
| **Good** | Lecturas válidas suficientes. | Nada. |
| **Regular** | Menos lecturas de las esperadas. El valor es utilizable. | Si se mantiene así, revise la posición del sensor. |
| **Bad** | Solo una o dos lecturas, o se mantiene el valor anterior durante un período porque las lecturas nuevas no eran utilizables. | Revise la posición del tag y lo que lo rodea. |
| **Out of service** | Ninguna lectura utilizable en el período. No se muestra la temperatura y el sensor no puede disparar una alarma. | Consulte [Un sensor está fuera de servicio](04-troubleshooting.md#sensor-out-of-service). |

Dos reglas más ajustan el nivel:

- si las lecturas del período se dispersan más de 2 °C, la calidad baja un nivel;
- un sensor cuyas lecturas se rechazan una vez mantiene su temperatura anterior durante un período
  con calidad **Bad**; si vuelve a ocurrir, pasa a **Out of service**. Un sensor que no se lee en
  absoluto pasa a **Out of service** de inmediato.

Cualquier sensor en **Out of service** libera el relé **System** (**Fault**, motivo
**N sensors down**) hasta que vuelva a leerse.

## Potencia de lectura y temperatura {#read-power-and-heat}

La **Read power** (Configuration > RFID Config) establece la potencia con la que transmite el
lector, de 1.0 a 30.0 dBm. Se aplica de inmediato, sin reiniciar.

**La potencia influye en la temperatura del lector.** La temperatura del chip del lector se muestra
en la barra superior. Cuanto mayor es la potencia, más se calienta el lector, y el calor se acumula
lentamente: después de un cambio, la temperatura tarda alrededor de **una hora** en estabilizarse.
Para protegerse, el HS alarga su período de medición cuando el lector se calienta. Por eso, en
instalaciones con temperatura ambiente elevada conviene usar la menor potencia que lea bien todos
los sensores, para que el lector no entre en este modo:

| Temperatura del lector | Barra superior | Qué hace el HS | Vuelve a la normalidad a |
|------------------------|----------------|----------------|--------------------------|
| Menos de 65 °C | Normal | Mide con el período configurado. | |
| 65 °C o más | Ámbar, aviso **Reader hot** | Hace descansar al lector el doble; una medición cada 2 períodos (cada 4 min en lugar de 2). | 60 °C |
| 75 °C o más | Rojo, aviso **Reader hot** | Hace descansar al lector 4 veces más; una medición cada 4 períodos (cada 8 min en lugar de 2). | 70 °C |

Mientras el lector está caliente, las temperaturas, alarmas, relés y Modbus se actualizan con menos
frecuencia, pero cada medición es tan precisa como antes.

![Tarjeta Read power en RFID Config](../../images/rfid-config-user.png)

**Más potencia no siempre lee mejor.** En un gabinete compacto, con muchos sensores o con metal
alrededor, demasiada potencia puede hacer que los tags respondan peor. Use la menor potencia que
lea bien todos los sensores:

1. Anote la calidad de cada sensor con la potencia actual.
2. Baje la potencia 1 a 2 dBm, presione **Apply** y espere **dos mediciones**.
3. Repita mientras ningún sensor empeore. Cuando uno baje un nivel o pase a **Out of service**,
   vuelva al valor anterior.
4. En sitios calurosos, revise la temperatura del lector una hora después, en la barra superior o
   en Trends. Si sigue llegando a 65 °C, consulte a FDX: puede hacer falta sombra, ventilación o un
   descanso más largo entre lecturas.

## Alarmas cuando un sensor deja de responder {#alarm-hold}

Un sensor que se sobrecalienta puede dañarse, o dañar su camino de señal, y dejar de responder. El
HS nunca lo interpreta como "la temperatura volvió a la normalidad":

| Situación | Qué hace la alarma |
|-----------|--------------------|
| El sensor que disparó la alarma deja de responder | La alarma permanece activa (**retención**) hasta que ese sensor vuelva a leerse, o durante el tiempo límite que usted eligió (ver abajo). |
| Un sensor que **no** estaba en alarma deja de responder | La alarma lo ignora; el relé System lo informa. |
| Todos los sensores de la alarma dejan de responder (antena, cable o lector caído) | La alarma permanece activa hasta que vuelva alguno de ellos, cualquiera sea el ajuste. |
| El sensor vuelve | Se evalúa normalmente: la alarma se borra si está por debajo del set point, y sigue activa si todavía está caliente. |
| El HS se reinicia | Las alarmas arrancan borradas y se evalúan nuevamente desde la primera medición. Un sensor que está fuera de servicio desde el arranque no retiene ninguna alarma. |

**Out-of-service sensors** (Configuration > System) elige cuánto dura la retención:

| Opción | Úsela cuando |
|--------|--------------|
| **Until it is back** (por defecto) | El relé debe quedar accionado hasta que alguien revise el sensor. Es la opción más segura. |
| **With a timeout** | Un sensor muerto no debe mantener el relé accionado (ventiladores, una baliza) indefinidamente. La alarma se libera esa cantidad de minutos después de que el sensor dejó de responder. |

## Ajustes opcionales {#optional-settings}

Todo lo demás funciona con su valor por defecto. Estos son los ajustes que puede querer cambiar:

| Ajuste | Dónde | Por defecto | Cámbielo cuando |
|--------|-------|-------------|-----------------|
| **Out-of-service sensors** | System | **Until it is back** | Consulte [Alarmas cuando un sensor deja de responder](#alarm-hold). |
| **Minutes** de la sesión Wi-Fi | System | 60 min | Necesita una sesión más larga hoy. Vuelve a 60 después de un reinicio. |
| **Modbus address**, **Baud rate**, **Bit parity** | System | 1, 9600, none | Siempre: deben coincidir con su SCADA. |
| **Region** | RFID Config | North America | El equipo se instala fuera de América del Norte. |
| **Read power** | RFID Config | 30.0 dBm | Consulte [Potencia de lectura y temperatura](#read-power-and-heat). |
| **Relay** de la alarma | Alarms | **No relay** | Una alarma debe actuar sobre una salida física. |
| **Function** de la alarma | Alarms | **Not set** | Consulte el Manual de usuario: **Absolute** (por encima de un valor), **Unbalance** (distinto de los demás), **Dispersion** (más caliente que el más frío) e **Hysteresis** (se activa por encima de un valor y se desactiva por debajo de otro menor, evita el traqueteo del relé). |
| Tema | Barra superior | Claro | Prefiere el tema oscuro. Lo guarda su navegador. |

El período de medición y los tiempos del lector los fija FDX para su instalación.

## Trends {#trends}

La página **Trends** es la memoria del HS. Registra cada sensor, alarma y relé una vez por minuto y
guarda un punto cada 5 minutos durante 30 días y uno cada 30 minutos durante 3 años, de modo que
puede revisar lo ocurrido mientras nadie estaba conectado. La página se describe en detalle en el
capítulo [Trends](../components/trends.md) del Manual de usuario de la aplicación web
(FDX-HS-UM-004); lo que necesita saber para empezar:

![Una noche de tres lugares: la alarma (fila roja) activa todo el rango con Relay 1 encendido, y un breve lapso fuera de servicio de un sensor (fila ámbar)](../../images/trends-chart.png)

| Tema | Qué saber |
|------|-----------|
| Cómo abrirla | Botón **Trends** junto al botón de tema, o **Trends** en el menú lateral. Desde una computadora conectada al puerto Ethernet, el nombre del equipo (por ejemplo `http://fdx-hs-5000.local`) o `http://192.168.20.1` la abre directamente, sin sesión Wi-Fi. |
| Gráfico | Elija el **Range** (**1 h** a **30 d**, o **Custom**) y hasta 7 lugares en el dibujo de los equipos. Arrastre sobre el gráfico para ampliar un tramo; **Back** vuelve. |
| Filas debajo del gráfico | Estado de los relés, alarmas activas (rojo), lugares fuera de servicio y los períodos en que el HS hizo descansar al lector para enfriarlo (ámbar). Úselas para verificar, por ejemplo, que un relé conmutó cuando una temperatura cruzó su set point, o por qué faltaba un sensor. |
| Temperatura del lector | **Detail for support** agrega un gráfico de la temperatura del lector y de la potencia de lectura en el mismo rango. Los períodos en que el lector se ralentizó para enfriarse aparecen sombreados detrás, así puede ver cuánto se calienta durante el día y si bajar la potencia ayudó. |
| **Current alarm set points** | Dibuja los set points de las alarmas que vigilan los lugares elegidos, para compararlos con las temperaturas. |
| Descarga | **Download CSV** para las temperaturas y para los eventos. |
| Paquete de soporte | Al pie de la página, un archivo con el historial y los registros de diagnóstico del equipo, para enviar al soporte de FDX cuando lo solicite. El soporte de FDX le indica cómo descargarlo. |
| Huecos | Un corte en una línea significa que no se registró nada: el HS estaba apagado o no era accesible, o el sensor estaba fuera de servicio (fila ámbar debajo). |

Trends solo muestra lo que el HS midió: no cambia la configuración ni las alarmas. Para configurar el
equipo, use la llave (HS config) en la parte superior de la página Trends.
