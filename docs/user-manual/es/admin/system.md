# System: configuración de servicio {#system-service-settings}

| | |
|---|---|
| **Vista** | [System](../components/system.md) |

Muestre los controles de administrador con el gesto sobre la tarjeta **System**: **Ctrl + Shift** y
**doble clic** en cualquier lugar de la tarjeta (computadora) o **mantener presionado** el título
**System** (táctil).

![Vista System en modo administrador con los tiempos y las tarjetas adicionales](../../images/system-admin.png)

## Contraseña de administrador y Restart service {#admin-password-and-restart-service}

En modo administrador aparece una tarjeta **Admin** en la parte superior de la vista. Escriba allí
la contraseña de administrador una sola vez: habilita los botones **Save** de las tarjetas
**System** e **Inventory timing**.

| Control | Acción |
|---------|--------|
| **Password** | Contraseña de administrador, utilizada por cada **Save** de esas tarjetas y por **Restart service**. |
| **Restart service** | Reinicia la aplicación del HS después de una confirmación. La página se desconecta durante algunos segundos. |

Con una contraseña incorrecta la página muestra **Wrong password** debajo del botón presionado y no
se modifica nada.

## Número de serie {#serial}

| Campo | Rango | Descripción |
|-------|-------|-------------|
| **Serial** | Hasta 8 caracteres | Número de serie de la unidad. También da nombre a la red Wi-Fi y a la dirección del equipo: el número de serie 5000 da la red `fdx-hs-5000` y la dirección `fdx-hs-5000.local`. |

**Save** en la tarjeta **System** guarda solo el número de serie.

## Tiempos de inventario {#inventory-timing}

| Campo | Rango | Descripción |
|-------|-------|-------------|
| **Reader on (ms)** | 100 a 5000 | Tiempo durante el cual el lector RFID transmite en cada ciclo de inventario. |
| **Reader off (ms)** | 100 a 60000 | Tiempo de reposo entre ciclos de inventario. Reposos más largos mantienen más frío al lector en sitios calurosos. |
| **Measure period (s)** | 1 a 3600 | Frecuencia con la que las lecturas recolectadas se convierten en una nueva medición (temperaturas, alarmas, Modbus). |

Reglas verificadas en pantalla:

- El **Measure period** (período de medición) debe ser al menos **Reader on + Reader off** (un
  ciclo de inventario completo por medición). Si no se cumple, se muestra un mensaje en ámbar y
  **Save** permanece deshabilitado.
- Con [Out-of-service sensors](../components/system.md#out-of-service-sensors) en **With a timeout**, el **Measure period** no puede ser mayor
  que ese tiempo. Si no se cumple, se muestra un mensaje en ámbar y **Save** permanece
  deshabilitado: primero aumente el tiempo.
- Aparece una recomendación en azul cuando el período de medición es menor que **1,5 veces**
  (idealmente 2 veces) **Reader on + Reader off**. Se permite guardar, pero una ventana ajustada
  puede recolectar menos de dos lecturas y marcar sensores como fuera de servicio por error.

**Save** en esta tarjeta guarda solo estos tres campos.

## Modo de instalación (Manual / Auto) {#installation-mode-manual-auto}

![Tarjetas de modo de funcionamiento y Modbus en modo administrador](../../images/system-admin-cards.png)

Selecciona el modo de funcionamiento de la unidad. A pesar de su nombre, esta tarjeta no es la
[herramienta Installation](installation.md).

| Modo | Uso |
|------|-----|
| **Manual** | Instalaciones normales. Solo se procesan los sensores que usted registra en [Sensors](../components/sensors.md). |
| **Auto** | Los grupos de sensores se registran automáticamente por antena y se siguen a medida que cambian. |

**Current** muestra el modo activo. Para cambiarlo, ingrese la contraseña de administrador en el
campo **Password** propio de esta tarjeta y presione **Switch to Auto** o **Switch to Manual**. El
cambio se aplica de inmediato.
