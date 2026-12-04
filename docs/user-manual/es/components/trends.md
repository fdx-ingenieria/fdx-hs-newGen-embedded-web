# Trends {#trends}

| | |
|---|---|
| **Ruta** | `/trend/` (una página propia, fuera de la aplicación web) |
| **Menú** | **Trends** en el menú lateral, o el botón del gráfico al lado del botón de tema |

El historial de temperaturas del equipo. El HS registra, una vez por minuto, la temperatura de cada
sensor, las alarmas, los relés y lo que les pasó, y lo conserva:

| Detalle | Se conserva |
|---------|-------------|
| Un punto cada 5 minutos | 30 días |
| Un punto cada 30 minutos | 3 años |

Cómo usarla en el día a día: [Trends](../start/03-operation.md#trends) en la Guía de primeros pasos (FDX-HS-UM-006). Úsela, por ejemplo, para comprobar que los ventiladores arrancaron cuando una temperatura superó su
set point, o para descargar los datos después de un ensayo largo. La página funciona por
Ethernet sin sesión Wi-Fi (ver [Por Ethernet](../00-introduction.md#over-ethernet)). Los horarios son
los del reloj del HS, en la zona horaria que se indica debajo del título **Trends**.

![Página Trends con tres lugares en el gráfico](../../images/trends-desktop.png)

## Barra superior {#top-bar}

| Elemento | Descripción |
|----------|-------------|
| Estado del registro | Se muestra solo cuando algo anda mal: **Waiting** (el registro acaba de arrancar), **Not recording**, **HS offline** o **Recorder offline**. Un aviso rojo o ámbar debajo de la barra lo explica. Mientras todo está bien no se muestra nada. |
| **Last poll** | Cuánto hace que el registro leyó el HS por última vez. |
| Botón HS config | La llave. Abre la aplicación web. Por Ethernet primero enciende el punto de acceso Wi-Fi, lo que demora unos segundos. |
| Botón de tema | Alterna entre el tema claro y el tema oscuro. |

También aparece un aviso cuando el reloj del HS y el de su computadora difieren en más de unos
minutos: todos los horarios registrados vienen del reloj del HS.

## Elegir qué ver {#choosing-what-to-see}

1. **Rango**, arriba a la derecha: **1 h**, **3 h**, **6 h**, **24 h**, **7 d**, **30 d**, o
   **Custom** para ingresar una fecha y hora **From** y **To** y presionar **Apply**. Los rangos
   fijos siempre terminan en el momento actual y avanzan con el tiempo.

   ![Rango personalizado: From y To](../../images/trends-custom.png)
2. **Installation**: cada equipo se dibuja como un gabinete, con sus ubicaciones como filas y sus
   posiciones como columnas, según las etiquetas de [Labels](labels.md). Seleccione un lugar para
   agregarlo al gráfico y selecciónelo otra vez para quitarlo. Hasta **7** lugares a la vez; el
   contador indica cuántos hay en el gráfico. Un lugar elegido toma el color de su línea, así que el
   mapa también es la leyenda del gráfico. Un lugar con borde punteado no tiene nada registrado en
   el rango. Pase el cursor sobre un lugar para ver el tag que lo midió.

## Temperaturas {#temperatures}

Para cada lugar elegido, el gráfico dibuja la temperatura promedio como una línea sobre una banda
tenue que va del mínimo al máximo de cada punto. La línea se corta donde no hay nada registrado (el
HS estaba apagado o no respondía). Pase el cursor sobre el gráfico para leer todos los lugares en
ese momento, con las alarmas activas entonces.

![Una noche de tres lugares con el punto de consigna actual: Relay 1 encendido y la alarma activa todo el rango, y un breve lapso fuera de servicio de AB26](../../images/trends-chart.png)

| Control | Acción |
|---------|--------|
| Arrastrar sobre el gráfico | Muestra ese tramo como el nuevo rango. |
| **Back** | Vuelve al rango anterior al arrastre. |
| **Live** | Se muestra mientras el borde derecho del gráfico sigue al HS en tiempo real. |
| **Download CSV** | Todos los valores registrados de los lugares del gráfico, en el rango. |
| **Current alarm set points** | Dibuja el set point de cada alarma que vigila los lugares elegidos como una línea gris punteada. Son los set points configurados ahora; una nota indica cuándo cambió la configuración dentro del rango. |
| **Detail for support** | Agrega gráficos que usa el soporte de FDX: señal (RSSI) y calidad de cada tag, temperatura del lector y potencia del lector. |

Debajo del gráfico, sobre el mismo eje de tiempo, una fila por cada relé y cada alarma, y una por
cada lugar elegido que estuvo fuera de servicio:

| Marca | Significado |
|-------|-------------|
| Barra gris | Relé encendido. |
| Barra rayada | Estado desconocido (nada registrado). |
| Barra roja | Alarma activa. |
| Barra ámbar | Fuera de servicio, o el HS dejando descansar al lector para enfriarlo. |
| Línea azul punteada | Reinicio del HS. |
| Línea gris punteada | Cambio de configuración. |

## Eventos {#events}

Todo lo que pasó en el rango, del más reciente al más antiguo: relés que conmutan, alarmas que se
activan y se liberan, sensores que pasan a fuera de servicio y vuelven, reinicios del HS, cambios de
configuración y enfriamiento del lector. Cada fila muestra **Time**, **What** (con el color de su
línea cuando el lugar está en el gráfico), **Event** y **Where**. La tabla muestra 50 filas a la vez;
el botón de abajo (por ejemplo **Show 50 more of 120**) agrega las siguientes. **Download CSV** descarga todos los eventos del rango.

![Eventos del rango, del más reciente al más antiguo](../../images/trends-events.png)

> **NOTE:** Con un rango muy largo la página puede dibujar solo los primeros eventos, y lo avisa.
> Elija un rango más corto, o use el CSV, que los tiene todos.

## Paquete de soporte {#support-bundle}

Un archivo para el soporte de FDX, al final de la página. El soporte de FDX le indica cómo
descargarlo cuando lo necesita.

## Mensajes {#messages}

| Mensaje | Significado |
|---------|-------------|
| **The HS is not set up yet** | No se registró ningún sensor. Registre los sensores en la aplicación web con **Open the HS config**; aparecen unos minutos después de que el HS empieza a medirlos. |
| **No places picked** | Seleccione uno o más lugares en la instalación. |
| **Nothing recorded for these places in this range** | Elija otro rango u otros lugares. |
