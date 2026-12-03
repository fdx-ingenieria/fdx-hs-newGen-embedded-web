# Instalación y primera configuración {#installation-and-first-setup}

## Montaje de sensores y antenas {#mounting-sensors-and-antennas}

Monte el equipo, las antenas y los sensores como se describe en el Manual de Usuario del FDX-HS-CM
(FDX-HS-UM-002). Para una lectura confiable, tenga en cuenta:

- cada sensor debe quedar enfrentado a una antena, sin nada metálico entre ambos ni cubriendo el
  sensor;
- fije el sensor con buen contacto térmico sobre el punto que desea medir;
- conecte **todas las antenas antes de energizar el equipo**. El HS busca sus antenas al arrancar:
  una antena conectada después no se usa hasta que ejecute **Detect antennas** (consulte
  [Agregar o mover una antena](04-troubleshooting.md#adding-an-antenna)).

## Primera conexión {#first-connection}

1. Energice el equipo. Espere aproximadamente un minuto a que arranque.
2. Mantenga presionado el botón Wi-Fi hasta que se encienda el LED azul **WIFI** (unos 5 segundos).
3. Conecte su computadora, tablet o teléfono a la red Wi-Fi del equipo, con la contraseña
   suministrada por FDX. Su nombre es **fdx-hs-** seguido del número de serie del equipo: por
   ejemplo, el equipo con número de serie 5000 es **`fdx-hs-5000`**.
4. Abra un navegador e ingrese al mismo nombre seguido de **.local**, en el ejemplo
   **`http://fdx-hs-5000.local`** (o **`http://192.168.10.1`**, que funciona siempre, también en
   teléfonos Android).

Por Ethernet no hace falta presionar el botón. El puerto Ethernet del HS tiene una dirección fija,
**`192.168.20.1`**, y funciona como servidor DHCP: conecte una computadora (directamente o a través
de un switch, con la configuración de red en automático) y recibe sola una dirección entre
`192.168.20.100` y `192.168.20.200`. Abra el nombre del equipo, por ejemplo
**`http://fdx-hs-5000.local`**, o **`http://192.168.20.1`**: se abre la página **Trends**. Presione la llave (HS config) arriba a la
derecha para abrir la aplicación web; el HS enciende su sesión Wi-Fi por sí solo.

> **WARNING:** No conecte el puerto Ethernet a una red que ya tenga un servidor DHCP, como la
> mayoría de las redes de planta y de oficina: el HS también asignaría direcciones en ella. En esta
> versión la dirección es fija; está previsto que una versión posterior permita configurarla, o que
> el HS tome su dirección de la red.

El HS anuncia su nombre, por ejemplo `fdx-hs-5000.local`, por Wi-Fi y por Ethernet (mDNS), así que no hace falta
recordar su dirección.

La sesión dura 60 minutos. Al terminar, la página deja de actualizarse pero el HS sigue midiendo.
Presione el botón nuevamente para volver a conectarse.

## Puesta en marcha paso a paso {#commissioning}

Siga este orden la primera vez. Cada paso indica la vista de la aplicación web donde se realiza; el
Manual de usuario de la aplicación web (FDX-HS-UM-004) describe cada vista en detalle.

| # | Dónde | Qué hacer |
|---|-------|-----------|
| 1 | **Configuration > RFID Config** | Presione **Detect antennas** y verifique que figuren todas las antenas instaladas (**P1**, **P2**, ...). Seleccione la **Region** de su país y presione **Save**. |
| 2 | **Configuration > System** | Configure **Modbus address**, **Baud rate** y **Bit parity** de su enlace SCADA. Elija cómo se comportan las alarmas en **Out-of-service sensors** (consulte [Ajustes opcionales](03-operation.md#optional-settings)). |
| 3 | **Configuration > Labels** | Asigne nombres a sus equipos, ubicaciones y posiciones. Con esos nombres encontrará luego cada sensor. |
| 4 | **Configuration > Sensors** | Presione **Discovery**. Cada tag al alcance aparece con barras de señal. Asigne a cada uno su equipo, ubicación y posición, de a uno o con **Quick setup**. |
| 5 | **Overview** | Espere **dos mediciones** (unos 4 minutos) y verifique que todos los sensores muestren una temperatura y que ninguno esté en **Out of service** (consulte [Calidad de lectura](03-operation.md#read-quality)). |
| 6 | **Configuration > RFID Config** | Ajuste la **Read power** (consulte [Potencia de lectura y temperatura](03-operation.md#read-power-and-heat)). |
| 7 | **Configuration > Alarms** | Cree las alarmas y elija el relé que acciona cada una. Pruébelas (más abajo). |
| 8 | **Configuration > Sensors** | Cuando la instalación sea definitiva, presione **Reorder slots** una vez. Luego entregue el mapa de registros **Modbus** a su integrador SCADA. |
| 9 | **Overview** | Confirme que el relé **System** muestre **OK** y que el LED System del equipo esté encendido fijo (consulte [LEDs del panel frontal](03-operation.md#leds)). |
| 10 | **Trends** | Al día siguiente, abra **Trends** y revise las primeras horas de historial: cada sensor tiene una línea continua y no hay bandas inesperadas de fuera de servicio ni de enfriamiento del lector (consulte [Trends](03-operation.md#trends)). |

> **NOTE:** Un HS nuevo sin sensores arranca listando todos los tags al alcance, listo para el
> paso 4. El modo de descubrimiento se detiene al salir de la vista Sensors o al terminar la sesión
> Wi-Fi.

![Vista Sensors con el descubrimiento en curso: tags sin configurar con barras de señal, y los sensores configurados](../../images/sensors-desktop.png)

> **WARNING:** **Reorder slots** cambia la dirección Modbus de los sensores. Ejecútelo antes de
> configurar el SCADA, o actualice el SCADA inmediatamente después.

## Ubicar los sensores con las barras de señal {#placing-sensors-with-the-signal-bars}

Durante **Discovery** cada tag muestra barras de señal en lugar de una calidad. Úselas mientras
ubica los sensores: busque 3 o 4 barras. Un tag con 1 barra, o que muestra **Not read**, debe
moverse, girarse hacia la antena o alejarse del metal que lo rodea.

Las barras de señal indican qué tan fuerte es la respuesta de un tag en un momento dado. La calidad
de lectura, que se muestra una vez configurado el sensor, indica con qué confiabilidad se lo lee a
lo largo de todo un período de medición. Un sensor puede tener buena señal y aun así leerse solo de
vez en cuando; por eso el paso 5 verifica la calidad.

## Probar una alarma y su relé {#testing-an-alarm-and-its-relay}

Antes de entregar la instalación, verifique cada relé una vez:

1. Edite una alarma **Absolute** y fije su **Set point** unos grados **por debajo** de la
   temperatura actual de uno de sus sensores. Presione **Save**.
2. Espere la próxima medición (**Next reading in N s** en el Overview). La alarma se pone en rojo y
   su relé muestra **On**.
3. Verifique que su sistema de control haya recibido la señal.
4. Restablezca el set point real y presione **Save**. La alarma se borra en la próxima
   medición.

> **NOTE:** No ejecute **Discovery** mientras prueba: durante el descubrimiento los relés mantienen
> el estado que tenían al comenzar (consulte
> [El descubrimiento y los relés](04-troubleshooting.md#discovery-and-the-relays)).
