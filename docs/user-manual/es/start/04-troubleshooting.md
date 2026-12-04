# Situaciones habituales y solución de problemas {#common-situations-and-troubleshooting}

## Reconfigurar con una alarma activa {#reconfiguring-active-alarm}

Una alarma se evalúa con la configuración vigente en cada medición. Si la configuración se modifica
mientras una alarma está activa, el HS no conserva la condición que la activó:

| Cambio | Resultado en la próxima medición |
|--------|----------------------------------|
| Borrar el sensor en alarma, o moverlo a una ubicación que la alarma no supervisa | Si no queda ningún sensor en las ubicaciones de la alarma, la alarma **se borra** y su relé se libera, aunque el equipo siga caliente. En caso contrario, la alarma se evalúa con los sensores restantes. |
| **Delete all** de los sensores | Todas las alarmas se borran. |
| Subir el set point por encima de la temperatura actual | La alarma se borra. |
| Quitar una ubicación de la alarma, o fijar su función en **Not set** | La alarma se evalúa sin esa ubicación, o se desactiva. |
| Cambiar el relé de la alarma | Se controla el nuevo relé; el anterior se libera si ninguna otra alarma lo controla. |

> **WARNING:** No reconfigure sensores ni alarmas para silenciar una alarma. Identifique primero la
> causa. Una reconfiguración borra la alarma en la próxima medición, persista o no el punto caliente.

## El descubrimiento y los relés {#discovery-and-the-relays}

Mientras **Discovery** está en curso, las alarmas se siguen evaluando y mostrando, pero **los relés
mantienen el estado que tenían al comenzar el descubrimiento**: una alarma nueva no acciona su relé,
y una alarma activa que se borra no lo libera, hasta que finaliza el descubrimiento. El
descubrimiento finaliza al presionar **Stop discovery**, al cerrar la vista Sensors o al finalizar
la sesión Wi-Fi.

Este comportamiento es intencional: durante el descubrimiento el equipo lee todos los tags al
alcance con un ciclo corto destinado a localizar tags, no a medir. Mantener los relés evita que
conmuten mientras se configuran sensores, lo que enviaría falsas alarmas o fallas al sistema de
control.

Ejecute el descubrimiento solo durante la configuración de sensores, y deténgalo al completarla.

## Agregar o mover una antena {#adding-an-antenna}

El HS detecta sus antenas al arrancar. **Una antena conectada con el equipo energizado no se
utiliza** hasta que es detectada, y los sensores frente a ella permanecen en **Not read** u
**Out of service**.

1. Siempre que sea posible, desenergice el equipo antes de conectar o desconectar un cable de
   antena.
2. Si el equipo estaba energizado, vaya a **Configuration > RFID Config** y presione
   **Detect antennas**.
3. Verifique que la lista muestre cada puerto con antena conectada. Si falta alguna, revise el cable
   y presione **Detect antennas** nuevamente.
4. Espere dos mediciones y verifique en el Overview los sensores de esa antena.

Aplique el mismo procedimiento después de desconectar o mover un cable. La potencia de lectura
configurada se aplica a las antenas detectadas.

## Un sensor está fuera de servicio {#sensor-out-of-service}

1. Si varios sensores de la misma antena están fuera de servicio, revise primero esa antena y su
   cable, y ejecute **Detect antennas**.
2. Verifique que el tag siga enfrentado a una antena y que ningún objeto metálico lo cubra.
3. Si el lector está caliente, reduzca la potencia de lectura: una potencia excesiva también puede
   provocar lecturas fallidas.
4. Un sensor que alterna entre fuera de servicio y **Bad** o **Regular** se encuentra en el límite
   del alcance de la antena: muévalo u oriéntelo hacia la antena.

Una alarma disparada por el sensor permanece activa (consulte
[Alarmas cuando un sensor deja de responder](03-operation.md#alarm-hold)).

## Referencia rápida {#quick-reference}

| Síntoma | Causa probable | Acción |
|---------|----------------|--------|
| LED System con parpadeo rápido | El equipo no puede medir: lector o antenas. | Revise los cables de antena y luego ejecute **Detect antennas**. |
| LED System con un breve apagado | Al menos un sensor no se lee. | Consulte [Un sensor está fuera de servicio](#sensor-out-of-service). |
| LED de actividad Modbus apagado en forma permanente | No hay datos en la línea RS-485. | Revise el cableado y verifique que el maestro esté encuestando. |
| Un cambio no tiene efecto visible | El HS lo aplica en la próxima medición. | Espere a que **Next reading in N s** llegue a 0. Con el lector caliente, la espera es 2 o 4 veces mayor. |
| La temperatura sigue lentamente un ensayo con pistola de calor o taza caliente | Comportamiento esperado: el HS valida las lecturas antes de publicarlas, y los sensores con pocas lecturas responden más lentamente. | Consulte [Por qué la temperatura no se muestra al instante](03-operation.md#processing-delay). |
| Un sensor nuevo no muestra temperatura | Aún no fue medido. | Espere un período de medición. |
| **Reader hot: measuring every ... instead of ...** | Lector por encima de 65 °C. | Reduzca la potencia de lectura, o mejore la ventilación o el sombreado. La operación normal se restablece en forma automática 5 °C por debajo del umbral. |
| Banner rojo del lector, relé **System** en **Fault** (**Reader offline**, **No antenna**) | El lector o las antenas no responden. | Revise los cables de antena y luego ejecute **Detect antennas**. El HS reintenta en forma automática; si el banner persiste, reinicie el equipo y contacte a FDX. |
| Relé **System** en **Fault**, **N sensors down** | Algunos sensores están fuera de servicio. | Consulte [Un sensor está fuera de servicio](#sensor-out-of-service). |
| Relé **System** en **Waiting** después del encendido | Aún no se completó ninguna medición desde el arranque. | Espere un período de medición. |
| Una alarma permanece activa con su sensor fuera de servicio | Retención de la alarma. | Inspeccione el sensor. Opcionalmente, configure un tiempo límite en **Out-of-service sensors**. |
| Una alarma se borró inmediatamente después de editar sensores | La alarma quedó sin sensores en sus ubicaciones. | Revise las ubicaciones de la alarma y los lugares de los sensores. |
| Un relé no conmuta durante la configuración | El descubrimiento está en curso. | Presione **Stop discovery**. |
| La página dejó de actualizarse | Finalizó la sesión Wi-Fi (el HS continúa midiendo) o se perdió la conexión. | Presione nuevamente el botón Wi-Fi y recargue la página. |
| El nombre `.local` (por ejemplo `fdx-hs-5000.local`) no abre | Algunos teléfonos Android no admiten nombres `.local`. | Utilice **`http://192.168.10.1`** por Wi-Fi y **`http://192.168.20.1`** por Ethernet. |
| No abre nada por Ethernet | La computadora tiene una dirección fija, o el puerto está conectado a una red con su propio servidor DHCP. | Configure la red de la computadora en automático (recibe una dirección entre `192.168.20.100` y `.200`) y conéctela directamente al HS. |
| El SCADA lee sensores equivocados | Se ejecutó **Reorder slots**. | Actualice el SCADA con el mapa Modbus vigente. |
| Sin comunicación Modbus | La dirección, la velocidad o la paridad difieren de las del maestro. | Revise **Configuration > System**. |
| Hueco en Trends | El HS estaba apagado, se corrigió su reloj, o el sensor estaba fuera de servicio (banda debajo del gráfico). | Ninguna, salvo que el HS debiera haber estado encendido. |
| Una alarma ocurrió durante la noche sin ser advertida | Se borró antes de que alguien se conectara. | Abra **Trends**: la banda de la alarma y el estado de los relés muestran cuándo comenzó y cuándo terminó. |

Al contactar al soporte de FDX, indique las versiones **FW**, **WA** y **MB** que figuran al pie
del menú lateral, el número de serie del equipo y una descripción de lo que muestra el Overview.
