# Configuración RFID {#rfid-config}

| | |
|---|---|
| **Ruta** | `/configuration/readerConfig` |
| **Menú** | **Configuration > RFID Config** |

Ajustes del lector RFID que se comunica con los sensores.

![RFID Config en modo usuario](../../images/rfid-config-user.png)

## Detección de antenas {#antenna-detection}

Explora el lector RFID en busca de antenas conectadas. Úselo después de conectar o mover un cable
de antena.

1. Presione **Detect antennas**.
2. El resultado lista cada puerto con una antena (**P1**, **P2**, ...). **No antennas detected**
   significa que el lector RFID respondió pero no encontró ninguna: verifique los cables y vuelva
   a explorar.

## Potencia de lectura {#read-power}

Con cuánta fuerza transmite el lector RFID para leer los sensores, en dBm con un decimal, de 1.0
a 30.0 dBm. La tarjeta abre con la potencia que está usando el lector y también la muestra en mW.

1. Cambie el valor con **-** y **+** (0.5 dBm por pulsación; mantenga presionado para seguir
   cambiándolo) o escríbalo. Con el campo seleccionado, las flechas arriba y abajo del teclado lo
   cambian de a 0.1 dBm.
2. Presione **Apply**. La nueva potencia llega al lector de inmediato; no hace falta contraseña
   ni reiniciar, y los demás ajustes del lector no cambian.

**Revert** vuelve al valor guardado sin aplicar nada.

Más potencia alcanza sensores más lejanos, pero calienta el chip del lector. Cuando el lector se
calienta descansa más tiempo entre lecturas para enfriarse, por lo que los valores se actualizan
con menos frecuencia (la barra superior muestra la temperatura del lector). En un espacio reducido
una potencia menor puede leer más sensores. Cómo encontrar la potencia adecuada:
[Potencia de lectura y temperatura](../start/03-operation.md#read-power-and-heat) en la Guía de primeros pasos (FDX-HS-UM-006).

## Ajustes del lector {#reader-settings}

| Campo | Valores | Descripción |
|-------|--------|-------------|
| **Region** | North America, Europe | Banda de radiofrecuencia permitida en su país. Seleccione la región donde está instalado el equipo. |

Presione **Save** para aplicar.
