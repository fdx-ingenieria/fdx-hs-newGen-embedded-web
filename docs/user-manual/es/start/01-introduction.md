# Antes de comenzar {#before-you-start}

## Acerca de esta guía {#about-this-guide}

Esta guía cubre la puesta en marcha de un FDX-HS-CM nuevo, en adelante el HS, y la información
necesaria para su operación habitual: el principio de medición, el significado de la calidad de
lectura, el efecto de la potencia del lector, el comportamiento de las alarmas cuando un sensor deja
de responder y las acciones a seguir en las situaciones menos frecuentes.

Esta guía complementa a los demás manuales del producto. Cada vista de la aplicación web se describe
en detalle en el Manual de usuario de la aplicación web (FDX-HS-UM-004); el montaje, el cableado y
los datos técnicos se encuentran en el Manual de Usuario del FDX-HS-CM (FDX-HS-UM-002).

> **NOTE:** Esta guía corresponde al firmware 3.6 y a la aplicación web 1.5 o posteriores. Las
> versiones instaladas en el equipo se indican al pie del menú lateral (**FW**, **WA**, **MB**).

## Cómo funciona el HS {#how-the-hs-works}

- Los **sensores** de temperatura RFID, inalámbricos, pasivos y sin batería, se fijan sobre los
  puntos a supervisar.
- El **lector** del HS energiza y lee los sensores a través de sus **antenas** (hasta cuatro).
- El lector opera en ráfagas de lectura cortas. Las lecturas recogidas durante un **período de
  medición** (2 minutos, salvo que FDX haya configurado otro valor para la instalación) se procesan
  en **una temperatura por sensor**. Las demás funciones se ejecutan una vez por período de
  medición: evaluación de las alarmas, control de los relés y actualización de los registros Modbus
  y de la página Trends.
- Las **alarmas** comparan esas temperaturas con los set points configurados y controlan el
  **Relay 1** o el **Relay 2**. Un tercer relé, **System**, informa al sistema de control el estado
  del propio HS.
- La **aplicación web** permite configurar el equipo y supervisarlo en tiempo real; la página
  **Trends** almacena el historial de cada temperatura, relé y alarma. La medición, la evaluación de
  alarmas, el registro y la publicación por Modbus continúan haya o no un usuario conectado.

> **NOTE:** **Una mayor potencia de lectura no necesariamente mejora la lectura.** El lector sale
> de fábrica con su potencia máxima (30 dBm). En gabinetes compactos, con muchos sensores próximos
> entre sí o con metal alrededor, ese nivel de potencia puede degradar la respuesta de los sensores
> y eleva la temperatura del lector. Reducirla algunos dB suele mejorar la cantidad y la
> confiabilidad de los sensores leídos. Consulte
> [Potencia de lectura y temperatura](03-operation.md#read-power-and-heat).

![El Overview: tarjetas de resumen, panel de relés y los sensores de un equipo](../../images/overview-desktop.png)

> **NOTE:** Dado que el HS mide una vez por período de medición, la mayoría de los cambios de
> configuración (un sensor nuevo, un set point nuevo, una alarma nueva) tienen efecto **en la
> próxima medición** y no en forma inmediata. El Overview muestra **Next reading in N s** para
> indicar el tiempo restante.

## Seguridad del equipo {#security-of-the-unit}

El HS está diseñado para instalarse en gabinetes industriales sin constituir un punto de acceso a la
red de planta.

| Tema | Implementación |
|------|----------------|
| Wi-Fi | El punto de acceso está **apagado** en operación normal. Se enciende únicamente al presionar el botón del equipo o por una solicitud a través de Ethernet (la llave de HS config en la página Trends), y se apaga automáticamente a los 60 minutos. La red está cifrada (WPA2) y requiere la contraseña suministrada por FDX. |
| Ethernet | Dirección fija `192.168.20.1`. El puerto actúa como servidor DHCP para la computadora conectada; está previsto para una conexión directa, no para una red de planta. Sirve la página Trends, desde la cual también puede abrirse la aplicación web para configurar el equipo: la llave de HS config inicia primero una sesión Wi-Fi, ya que la aplicación web solo está disponible durante una sesión. |
| Internet | El HS no se conecta a internet y no envía datos a FDX ni a ningún servicio en la nube. Sus datos solo son leídos por el maestro Modbus y se **visualizan** en la aplicación web y en la página Trends, que el equipo sirve **localmente** a la computadora conectada. |
| Servicios de red | El equipo acepta únicamente las conexiones que requiere: las páginas web, el servicio de direcciones (DHCP) para la computadora conectada, el servicio de nombres de red (mDNS) y el acceso de mantenimiento de FDX. El acceso de mantenimiento se autentica con claves criptográficas personales, no con contraseñas compartidas. |
| Puertos USB y serie | No se aceptan dispositivos de almacenamiento USB. El puerto serie de servicio solo emite mensajes de diagnóstico y no brinda acceso al sistema. |
| Salidas con falla segura | Si la aplicación del HS se detiene por cualquier motivo, los tres relés se liberan, el mismo estado que ante un corte de alimentación. El relé **System** señala entonces una falla al sistema de control, de modo que un equipo detenido nunca se informa como operativo. |
