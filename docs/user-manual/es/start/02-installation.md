# Instalación y primera configuración {#installation-and-first-setup}

## Montaje de sensores y antenas {#mounting-sensors-and-antennas}

Monte el equipo, las antenas y los sensores según se describe en el Manual de Usuario del FDX-HS-CM
(FDX-HS-UM-002). Una lectura confiable requiere las siguientes condiciones:

- cada sensor debe quedar enfrentado a una antena, sin objetos metálicos entre ambos ni cubriendo el
  sensor;
- cada sensor debe fijarse con buen contacto térmico sobre el punto a medir;
- **todas las antenas deben conectarse antes de energizar el equipo**. El HS detecta sus antenas al
  arrancar: una antena conectada posteriormente no se utiliza hasta ejecutar **Detect antennas**
  (consulte [Agregar o mover una antena](04-troubleshooting.md#adding-an-antenna)).

## Primera conexión {#first-connection}

1. Energice el equipo y espere aproximadamente un minuto para el arranque.
2. Mantenga presionado el botón Wi-Fi hasta que se encienda el LED azul **WIFI** (unos 5 segundos).
3. Conecte la computadora, tablet o teléfono a la red Wi-Fi del equipo, con la contraseña
   suministrada por FDX. El nombre de la red es **fdx-hs-** seguido del número de serie del equipo:
   por ejemplo, el equipo con número de serie 5000 es **`fdx-hs-5000`**.
4. En un navegador, abra el mismo nombre seguido de **.local**, en el ejemplo
   **`http://fdx-hs-5000.local`**, o **`http://192.168.10.1`**, que está siempre disponible,
   también en teléfonos Android.

La conexión por Ethernet no requiere el botón. El puerto Ethernet del HS tiene la dirección fija
**`192.168.20.1`** y actúa como servidor DHCP: una computadora conectada a él, en forma directa o a
través de un switch y con la configuración de red en automático, recibe una dirección entre
`192.168.20.100` y `192.168.20.200`. Al abrir el nombre del equipo, por ejemplo
**`http://fdx-hs-5000.local`**, o **`http://192.168.20.1`**, se muestra la página **Trends**. La
llave (HS config) arriba a la derecha abre la aplicación web; el HS inicia su sesión Wi-Fi en forma
automática.

> **WARNING:** No conecte el puerto Ethernet a una red que ya disponga de un servidor DHCP, como
> ocurre en la mayoría de las redes de planta y de oficina: el HS también asignaría direcciones en
> esa red. En esta versión la dirección es fija; una versión posterior prevé una dirección
> configurable u obtenida de la red.

El HS anuncia su nombre, por ejemplo `fdx-hs-5000.local`, por Wi-Fi y por Ethernet (mDNS), por lo
que no es necesario conocer su dirección.

Una sesión dura 60 minutos. Al finalizar, la página deja de actualizarse mientras el HS continúa
midiendo. Presione el botón nuevamente para volver a conectarse.

## Puesta en marcha paso a paso {#commissioning}

Realice la primera puesta en marcha en el siguiente orden. Cada paso indica la vista de la
aplicación web en la que se realiza; el Manual de usuario de la aplicación web (FDX-HS-UM-004)
describe cada vista en detalle.

| # | Dónde | Acción |
|---|-------|--------|
| 1 | **Configuration > RFID Config** | Presione **Detect antennas** y verifique que figuren todas las antenas instaladas (**P1**, **P2**, ...). Seleccione la **Region** del país y presione **Save**. |
| 2 | **Configuration > System** | Configure **Modbus address**, **Baud rate** y **Bit parity** del enlace SCADA. Seleccione el comportamiento de las alarmas en **Out-of-service sensors** (consulte [Ajustes opcionales](03-operation.md#optional-settings)). |
| 3 | **Configuration > Labels** | Defina los nombres de los equipos, ubicaciones y posiciones. Estos nombres identifican cada sensor en todas las vistas. |
| 4 | **Configuration > Sensors** | Presione **Discovery**. Cada tag al alcance se lista con barras de señal. Asigne el equipo, la ubicación y la posición de cada tag, en forma individual o con **Quick setup**. |
| 5 | **Overview** | Espere **dos mediciones** (unos 4 minutos) y verifique que todos los sensores muestren una temperatura con calidad **Regular** o superior (consulte [Calidad de lectura](03-operation.md#read-quality)). |
| 6 | **Configuration > RFID Config** | Ajuste la **Read power** (consulte [Potencia de lectura y temperatura](03-operation.md#read-power-and-heat)). |
| 7 | **Configuration > Alarms** | Cree las alarmas y seleccione el relé que controla cada una. Pruébelas según se describe más abajo. |
| 8 | **Configuration > Sensors** | Una vez que la instalación sea definitiva, presione **Reorder slots** una vez. Luego entregue el mapa de registros **Modbus** al integrador SCADA. |
| 9 | **Overview** | Verifique que el relé **System** muestre **OK** y que el LED System del equipo esté encendido fijo (consulte [LEDs del panel frontal](03-operation.md#leds)). |
| 10 | **Trends** | Al día siguiente, abra **Trends** y revise las primeras horas de historial: cada sensor debe mostrar una línea continua, sin bandas inesperadas de fuera de servicio ni de enfriamiento del lector (consulte [Trends](03-operation.md#trends)). |

> **NOTE:** Un HS nuevo sin sensores configurados arranca listando todos los tags al alcance, listo
> para el paso 4. El modo de descubrimiento se detiene al cerrar la vista Sensors o al finalizar la
> sesión Wi-Fi.

![Vista Sensors con el descubrimiento en curso: tags sin configurar con barras de señal, y los sensores configurados](../../images/sensors-desktop.png)

> **WARNING:** **Reorder slots** cambia la dirección Modbus de los sensores. Ejecútelo antes de
> configurar el SCADA, o actualice el SCADA inmediatamente después.

## Ubicar los sensores con las barras de señal {#placing-sensors-with-the-signal-bars}

Durante **Discovery** cada tag muestra barras de señal en lugar de una calidad. Utilícelas para
posicionar los sensores, con 3 o 4 barras como objetivo. Un tag con 1 barra, o que muestra
**Not read**, debe moverse, orientarse hacia la antena o alejarse del metal que lo rodea.

Las barras de señal indican la intensidad de la respuesta de un tag en un instante dado. La calidad
de lectura, que se muestra una vez configurado el sensor, indica la confiabilidad con que el sensor
se lee a lo largo de un período de medición completo. Un sensor puede tener una señal intensa y aun
así leerse solo en forma intermitente; por este motivo el paso 5 verifica la calidad.

## Probar una alarma y su relé {#testing-an-alarm-and-its-relay}

Antes de entregar la instalación, verifique cada relé una vez:

1. Edite una alarma **Absolute** y fije su **Set point** unos grados **por debajo** de la
   temperatura actual de uno de sus sensores. Presione **Save**.
2. Espere la próxima medición (**Next reading in N s** en el Overview). La alarma se muestra en rojo
   y su relé indica **On**.
3. Verifique que el sistema de control haya recibido la señal.
4. Restablezca el set point de operación y presione **Save**. La alarma se borra en la próxima
   medición.

> **NOTE:** No ejecute **Discovery** durante la prueba: mientras el descubrimiento está en curso,
> los relés mantienen el estado que tenían al comenzar (consulte
> [El descubrimiento y los relés](04-troubleshooting.md#discovery-and-the-relays)).
