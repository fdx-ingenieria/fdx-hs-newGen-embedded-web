# Antes de comenzar {#before-you-start}

## Acerca de esta guía {#about-this-guide}

Esta guía lo acompaña desde un FDX-HS-CM nuevo, al que esta guía llama el HS, hasta un equipo que
supervisa sus instalaciones, y explica lo poco que necesita saber para operarlo día a día: cómo
mide, qué significa la calidad de lectura, por qué importa la potencia del lector, cómo se
comportan las alarmas cuando un sensor deja de responder y qué hacer en las situaciones menos
habituales.

No reemplaza a los demás manuales. Cada vista de la aplicación web se describe campo por campo en
el Manual de usuario de la aplicación web (FDX-HS-UM-004); el montaje, el cableado y los datos
técnicos están en el Manual de Usuario del FDX-HS-CM (FDX-HS-UM-002).

> **NOTE:** Esta guía describe el firmware 3.6 y la aplicación web 1.5 o posteriores. Las versiones
> de su equipo figuran al pie del menú lateral (**FW**, **WA**, **MB**).

## Cómo funciona el HS {#how-the-hs-works}

- Los **sensores** de temperatura RFID, inalámbricos y sin batería, se fijan sobre los puntos que
  desea supervisar.
- El **lector** del HS los energiza y los lee a través de sus **antenas** (hasta cuatro).
- El lector trabaja en ráfagas cortas. Todas las lecturas recogidas durante un **período de
  medición** (2 minutos, salvo que FDX haya fijado otro valor para su instalación) se promedian en
  **una temperatura por sensor**. Todo lo demás ocurre una vez por período de medición: se evalúan
  las alarmas, se accionan los relés y se actualizan los registros Modbus y la página Trends.
- Las **alarmas** comparan esas temperaturas con sus set points y accionan el **Relay 1** o
  el **Relay 2**. Un tercer relé, **System**, le indica a su sistema de control que el HS funciona
  correctamente.
- La **aplicación web** sirve para configurar el equipo y observarlo en tiempo real; la página
  **Trends** guarda el historial de cada temperatura, relé y alarma. El HS mide, alarma, registra y
  publica por Modbus haya o no alguien conectado.

> **NOTE:** **Más potencia no siempre es mejor.** El lector sale de fábrica con su potencia máxima
> (30 dBm). En gabinetes compactos, con muchos sensores juntos o con metal alrededor, tanta potencia
> puede hacer que los sensores respondan peor, y además calienta el lector. Bajarla unos pocos dB
> suele leer más sensores y de forma más confiable. Consulte
> [Potencia de lectura y temperatura](03-operation.md#read-power-and-heat).

![El Overview: tarjetas de resumen, panel de relés y los sensores de un equipo](../../images/overview-desktop.png)

> **NOTE:** Como el HS mide una vez por período de medición, casi todo cambio que usted haga (un
> sensor nuevo, un set point nuevo, una alarma nueva) tiene efecto **en la próxima
> medición**, no en el acto. El Overview muestra **Next reading in N s** para que sepa cuánto
> esperar.

## Seguridad del equipo {#security-of-the-unit}

El HS está diseñado para instalarse en un gabinete industrial sin convertirse en una puerta de
entrada a su planta.

| Tema | Cómo lo resuelve el HS |
|------|------------------------|
| Wi-Fi | El punto de acceso está **apagado** en operación normal. Solo se enciende cuando alguien presiona el botón del equipo, o lo solicita por Ethernet (la llave de HS config en la página Trends). Se apaga solo a los 60 minutos. La red está cifrada (WPA2) y requiere la contraseña suministrada por FDX. |
| Ethernet | Dirección fija `192.168.20.1`. El puerto funciona como servidor DHCP para la computadora conectada a él, así que está pensado para una conexión directa, no para una red de planta. Abre la página Trends, y desde allí también puede abrir la aplicación web para configurar el equipo: la llave de HS config enciende primero una sesión Wi-Fi, porque la aplicación web solo está disponible durante una. |
| Internet | El HS no se conecta a internet y nunca envía datos a FDX ni a ningún servicio en la nube. Sus datos solo los lee su maestro por Modbus, y se **visualizan** en la aplicación web y en la página Trends, que el propio equipo sirve **localmente** a la computadora conectada a él. |
| Servicios de red | El equipo acepta solo las conexiones que necesita: las páginas web, el servicio de direcciones (DHCP) para la computadora conectada a él, el servicio de nombres de red (mDNS) y el acceso de mantenimiento de FDX. El acceso de mantenimiento usa claves criptográficas personales, no contraseñas compartidas. |
| Puertos USB y serie | No se aceptan memorias USB. El puerto serie de servicio solo emite mensajes de diagnóstico; no da acceso al sistema. |
| Salidas con falla segura | Si la aplicación del HS se detiene por cualquier motivo, los tres relés se liberan, el mismo estado que ante un corte de alimentación. El relé **System** señala entonces una falla a su sistema de control, de modo que un equipo detenido nunca parece sano. |
