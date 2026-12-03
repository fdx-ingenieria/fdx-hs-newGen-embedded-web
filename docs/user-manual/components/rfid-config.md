# RFID Config

| | |
|---|---|
| **Route** | `/configuration/readerConfig` |
| **Menu** | **Configuration > RFID Config** |

Settings of the RFID reader that talks to the sensors.

![RFID Config in user mode](../images/rfid-config-user.png)

## Antenna detection

Scans the reader for connected antennas. Use it after connecting or moving an antenna cable.

1. Press **Detect antennas**.
2. The result lists each port with an antenna (**P1**, **P2**, ...). **No antennas detected**
   means the reader answered but found none: check the cables and scan again.

## Read power

How strongly the reader transmits to read the sensors, in dBm with one decimal, from 1.0 to
30.0 dBm. The card opens with the power the reader is using and also shows it in mW.

1. Change the value with **-** and **+** (0.5 dBm per press; hold to keep changing), or type it.
   With the field selected, the up and down arrow keys change it by 0.1 dBm.
2. Press **Apply**. The new power reaches the reader right away; no password or restart is
   needed, and the other reader settings are not changed.

**Revert** returns to the saved value without applying anything.

More power reaches sensors farther away, but it heats the reader chip. When the reader gets hot
it rests longer between reads to cool down, so the values update less often (the top bar shows
the reader temperature). In a tight space a lower power can read more sensors. How to find the right
power: [Read power and heat](../start/03-operation.md#read-power-and-heat) in the Getting Started Guide (FDX-HS-UM-006).

## Reader settings

| Field | Values | Description |
|-------|--------|-------------|
| **Region** | North America, Europe | Radio frequency band allowed in your country. Select the region where the unit is installed. |

Press **Save** to apply.
