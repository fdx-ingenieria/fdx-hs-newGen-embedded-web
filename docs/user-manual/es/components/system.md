# System {#system}

| | |
|---|---|
| **Ruta** | `/configuration/system` |
| **Menú** | **Configuration > System** |

Configuración general del equipo.

![Vista System en modo usuario](../../images/system-user.png)

## Tarjeta System {#system-card}

Muestra el número de serie (**Serial**) del equipo (solo lectura).

## Sensores fuera de servicio {#out-of-service-sensors}

Qué hace una alarma activa cuando el sensor que la disparó deja de reportar. No requiere
contraseña.

| Opción | Comportamiento |
|--------|----------------|
| **Until it is back** (por defecto) | La alarma permanece activa hasta que ese sensor vuelva a reportar. |
| **With a timeout** | Muestra un campo en minutos (desde el período de medición, redondeado hacia arriba a minutos enteros, hasta 1092). La alarma se libera ese tiempo después de que el sensor dejó de reportar, aunque no haya vuelto a reportar. |

En ambas opciones, si todos los sensores de la alarma dejan de reportar, la alarma permanece activa
hasta que uno vuelva a reportar. Presione **Save** para aplicar; el cambio rige desde la próxima
medición.

Cuándo elegir cada opción: [Alarmas cuando un sensor deja de responder](../start/03-operation.md#alarm-hold)
en la Guía de primeros pasos (FDX-HS-UM-006).

## Sesión Wi-Fi {#wi-fi-session}

Define cuánto tiempo permanece encendido el punto de acceso Wi-Fi, contado desde el momento en que
presiona **Save**.

| Campo | Rango | Notas |
|-------|-------|-------|
| **Minutes** | 1 a 1440 | Se aplica solo a la sesión actual. Después de un reinicio, el equipo vuelve a 60 minutos. |

Cuando se agota el tiempo, el punto de acceso se apaga y ya no es posible acceder a la página.
Presione nuevamente el botón Wi-Fi del HS para volver a conectarse.

## Modbus {#modbus}

Configuración del enlace Modbus RTU (RS-485) hacia el sistema SCADA o maestro. Debe coincidir con
la configuración del maestro.

| Campo | Valores |
|-------|--------|
| **Modbus address** | 1 a 247 |
| **Baud rate** | 9600, 19200, 38400, 57600, 115200 |
| **Bit parity** | none, odd, even |

La cantidad de bits de parada depende de la paridad: **none** utiliza 2 bits de parada; **odd** o
**even** utilizan 1 bit de parada. Presione **Save** para aplicar.
