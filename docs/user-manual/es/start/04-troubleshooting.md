# Situaciones habituales y solución de problemas {#common-situations-and-troubleshooting}

## Reconfigurar con una alarma activa {#reconfiguring-active-alarm}

Una alarma se evalúa con la configuración vigente en cada medición. Si cambia la configuración
mientras una alarma está activa, el HS no recuerda por qué estaba activa:

| Cambio | Resultado en la próxima medición |
|--------|----------------------------------|
| Borrar el sensor en alarma, o moverlo a una ubicación que la alarma no vigila | Si no queda ningún sensor en las ubicaciones de la alarma, la alarma **se borra** y su relé se libera, aunque el equipo siga caliente. Si quedan, se evalúa con los sensores restantes. |
| **Delete all** de los sensores | Todas las alarmas se borran. |
| Subir el set point por encima de la temperatura actual | La alarma se borra. |
| Quitar una ubicación de la alarma, o poner su función en **Not set** | La alarma se evalúa sin ella, o se desactiva. |
| Cambiar el relé de la alarma | Se acciona el nuevo relé; el anterior se libera si ninguna otra alarma lo acciona. |

> **WARNING:** No reconfigure sensores ni alarmas para silenciar una alarma. Busque primero la
> causa. Reconfigurar borra la alarma en la próxima medición, siga o no presente el punto caliente.

## El descubrimiento y los relés {#discovery-and-the-relays}

Mientras **Discovery** está en curso, las alarmas se siguen evaluando y mostrando, pero **los relés
mantienen el estado que tenían al comenzar el descubrimiento**: una alarma nueva no acciona su
relé, y una alarma activa que se borra no lo libera, hasta que termine el descubrimiento. El
descubrimiento termina al presionar **Stop discovery**, al salir de la vista Sensors o al terminar
la sesión Wi-Fi.

Esto es intencional: durante el descubrimiento el equipo lee todos los tags al alcance, con un
ciclo corto pensado para encontrar tags, no para medir. Mantener los relés evita que conmuten
mientras usted configura sensores, lo que enviaría falsas alarmas o fallas a su sistema de control.

Use el descubrimiento solo mientras configura sensores, y deténgalo al terminar.

## Agregar o mover una antena {#adding-an-antenna}

El HS encuentra sus antenas al arrancar. **Una antena conectada con el equipo encendido no se usa**
hasta que se la detecta, por lo que los sensores frente a ella quedan en **Not read** u
**Out of service**.

1. Siempre que sea posible, apague el equipo antes de conectar o desconectar un cable de antena.
2. Si el equipo estaba encendido, vaya a **Configuration > RFID Config** y presione
   **Detect antennas**.
3. Verifique que la lista muestre cada puerto con antena. Si falta alguna, revise el cable y
   presione **Detect antennas** nuevamente.
4. Espere dos mediciones y revise en el Overview los sensores de esa antena.

Haga lo mismo después de desconectar o mover un cable. La potencia de lectura configurada se aplica
a las antenas encontradas.

## Un sensor está fuera de servicio {#sensor-out-of-service}

1. Si varios sensores de la misma antena están fuera de servicio, revise primero esa antena y su
   cable, y ejecute **Detect antennas**.
2. Verifique que el tag siga enfrentado a una antena y que nada metálico lo cubra.
3. Si el lector está caliente, pruebe con una potencia de lectura menor: demasiada potencia también
   puede causar fallas de lectura.
4. Un sensor que pasa a fuera de servicio de vez en cuando y luego a **Bad** o **Regular** está en
   el límite del alcance de la antena: muévalo o gírelo hacia la antena.

Recuerde que una alarma que el sensor había disparado permanece activa (consulte
[Alarmas cuando un sensor deja de responder](03-operation.md#alarm-hold)).

## Referencia rápida {#quick-reference}

| Síntoma | Causa probable | Qué hacer |
|---------|----------------|-----------|
| LED System parpadea rápido | El equipo no puede medir: lector o antenas. | Revise los cables de antena y luego **Detect antennas**. |
| LED System con un breve apagado | Al menos un sensor no se lee. | Consulte [Un sensor está fuera de servicio](#sensor-out-of-service). |
| LED de actividad Modbus siempre apagado | No hay datos en la línea RS-485. | Revise el cableado y que el maestro esté consultando. |
| Un cambio no se ve | El HS lo aplica en la próxima medición. | Espere a que **Next reading in N s** llegue a 0. Con el lector caliente la espera es 2 o 4 veces mayor. |
| Un sensor nuevo no muestra temperatura | Todavía no se midió. | Espere un período de medición. |
| **Reader hot: measuring every ... instead of ...** | Lector por encima de 65 °C. | Baje la potencia de lectura, mejore la ventilación o dé sombra. Se recupera solo 5 °C por debajo del umbral. |
| Banner rojo del lector, relé **System** en **Fault** (**Reader offline**, **No antenna**) | Lector o antenas sin respuesta. | Revise los cables de antena y luego **Detect antennas**. El HS reintenta por sí solo; si el banner persiste, reinicie el equipo y contacte a FDX. |
| Relé **System** en **Fault**, **N sensors down** | Algunos sensores están fuera de servicio. | Consulte [Un sensor está fuera de servicio](#sensor-out-of-service). |
| Relé **System** en **Waiting** después de encender | Todavía no hubo ninguna medición desde el arranque. | Espere un período de medición. |
| Una alarma sigue activa con su sensor fuera de servicio | Retención de la alarma. | Revise el sensor. Opcionalmente, fije un tiempo límite en **Out-of-service sensors**. |
| Una alarma se borró justo después de editar sensores | La alarma quedó sin sensores en sus ubicaciones. | Revise las ubicaciones de la alarma y los lugares de los sensores. |
| Un relé no conmuta mientras se configura | Hay un descubrimiento en curso. | Presione **Stop discovery**. |
| La página dejó de actualizarse | Terminó la sesión Wi-Fi (el HS sigue midiendo) o se cortó la conexión. | Presione nuevamente el botón Wi-Fi y recargue la página. |
| El nombre `.local` (por ejemplo `fdx-hs-5000.local`) no abre | Algunos teléfonos Android no admiten nombres `.local`. | Use **`http://192.168.10.1`** por Wi-Fi, **`http://192.168.20.1`** por Ethernet. |
| No abre nada por Ethernet | La computadora tiene una dirección fija, o el puerto está en una red con su propio servidor DHCP. | Ponga la red de la computadora en automático (recibe de `192.168.20.100` a `.200`) y conéctela directamente al HS. |
| El SCADA lee sensores equivocados | Se ejecutó **Reorder slots**. | Actualice el SCADA con el mapa Modbus vigente. |
| No hay comunicación Modbus | Dirección, velocidad o paridad distintas de las del maestro. | Revise **Configuration > System**. |
| Hueco en Trends | El HS estuvo apagado, se corrigió su reloj, o el sensor estuvo fuera de servicio (banda debajo del gráfico). | Nada, salvo que el HS no debiera haber estado apagado. |
| Una alarma de anoche que nadie vio | Se borró antes de que alguien se conectara. | Abra **Trends**: la banda de la alarma y el estado de los relés muestran cuándo empezó y terminó. |

Al contactar al soporte de FDX, incluya las versiones **FW**, **WA** y **MB** que figuran al pie del
menú lateral, el número de serie del equipo y lo que ve en el Overview.
