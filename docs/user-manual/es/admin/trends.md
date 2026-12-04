# Trends: paquete de soporte {#trends-support-bundle}

| | |
|---|---|
| **Vista** | [Trends](../components/trends.md) |

## Paquete de soporte {#support-bundle}

La tarjeta **Support bundle**, al final de la página Trends, descarga un archivo para el soporte de FDX
con:

- los datos y eventos del rango elegido, en CSV;
- una copia de la base de datos del registro de tendencias;
- los logs del HS desde su último arranque;
- la configuración y las versiones del HS.

![Tarjeta Support bundle](../../images/trends-support.png)

| Campo | Descripción |
|-------|-------------|
| **Range** | **On screen** (el rango del gráfico) o **Everything recorded**, desde el punto más antiguo guardado. |
| **HS admin password** | La contraseña de administrador del HS. Obligatoria. |
| **Download bundle** | Arma el archivo. El navegador lo descarga cuando está listo, lo que puede demorar un minuto con una base de datos grande. |

Con una contraseña incorrecta la tarjeta muestra el rechazo y no se descarga nada. La tarjeta se
muestra aunque la página no pueda dibujar los datos, porque es cuando el soporte más la necesita.

**Detail for support**, en la tarjeta Temperatures, está disponible para todos los usuarios: ver
[Trends > Temperaturas](../components/trends.md#temperatures).
