# Common situations and troubleshooting

## Reconfiguring while an alarm is active {#reconfiguring-active-alarm}

An alarm is evaluated with the configuration in place at each measurement. If you change the
configuration while an alarm is active, the HS does not remember why it was active:

| Change | Result on the next measurement |
|--------|--------------------------------|
| Delete the sensor in alarm, or move it to a location the alarm does not watch | If no sensor is left in the alarm's locations, the alarm **clears** and its relay releases, even if the equipment is still hot. Otherwise it is evaluated with the sensors that remain. |
| **Delete all** sensors | Every alarm clears. |
| Raise the set point above the current temperature | The alarm clears. |
| Remove a location from the alarm, or set its function to **Not set** | The alarm is evaluated without it, or switched off. |
| Change the relay of the alarm | The new relay is driven; the old one releases if no other alarm drives it. |

> **WARNING:** Do not reconfigure sensors or alarms to silence an alarm. Find the cause first.
> Reconfiguring clears the alarm on the next measurement whether or not the hot spot is still there.

## Discovery and the relays {#discovery-and-the-relays}

While **Discovery** runs, the alarms are still evaluated and shown, but **the relays keep the state
they had when discovery started**: a new alarm does not switch its relay, and an active alarm that
clears does not release it, until discovery ends. Discovery ends when you press **Stop discovery**,
leave the Sensors view or the Wi-Fi session ends.

This is done on purpose: during discovery the unit reads every tag in range, with a short cycle
made for finding tags, not for measuring. Holding the relays avoids them switching on and off while
you configure sensors, which would send false alarms or faults to your control system.

Run discovery only while you configure sensors, and stop it when you are done.

## Adding or moving an antenna {#adding-an-antenna}

The HS finds its antennas when it starts. **An antenna connected while the unit is on is not used**
until it is detected, so the sensors in front of it stay **Not read** or **Out of service**.

1. Whenever possible, switch the unit off before connecting or disconnecting an antenna cable.
2. If the unit was on, go to **Configuration > RFID Config** and press **Detect antennas**.
3. Check that the list shows every port with an antenna. If one is missing, check the cable and
   press **Detect antennas** again.
4. Wait two measurements and check the sensors of that antenna in the Overview.

Do the same after disconnecting or moving a cable. The configured read power is applied to the
antennas found.

## A sensor is out of service {#sensor-out-of-service}

1. If several sensors on the same antenna are out of service, check that antenna and its cable
   first, and run **Detect antennas**.
2. Check that the tag still faces an antenna and nothing metallic covers it.
3. If the reader is hot, try a lower read power: too much power can also cause misses.
4. A sensor that is out of service from time to time and then **Bad** or **Regular** is at the edge
   of the antenna range: move it or turn it toward the antenna.

Remember that an alarm the sensor had triggered stays active (see
[Alarms when a sensor stops answering](03-operation.md#alarm-hold)).

## Quick reference {#quick-reference}

| Symptom | Likely cause | What to do |
|---------|--------------|------------|
| System LED blinking fast | The unit cannot measure: reader or antennas. | Check the antenna cables, then **Detect antennas**. |
| System LED with a short blink off | At least one sensor is not read. | See [A sensor is out of service](#sensor-out-of-service). |
| Modbus activity LED always off | No data on the RS-485 line. | Check the wiring and that the master is polling. |
| A change does not show | The HS applies it on the next measurement. | Wait for **Next reading in N s** to reach 0. When the reader is hot the wait is 2 or 4 times longer. |
| New sensor shows no temperature | It has not been measured yet. | Wait one measure period. |
| **Reader hot: measuring every ... instead of ...** | Reader above 65 °C. | Lower the read power, improve ventilation or shade. It recovers by itself 5 °C below the threshold. |
| Red reader banner, **System** relay **Fault** (**Reader offline**, **No antenna**) | Reader or antennas not answering. | Check the antenna cables, then **Detect antennas**. The HS retries by itself; if the banner stays, restart the unit and contact FDX. |
| **System** relay **Fault**, **N sensors down** | Some sensors are out of service. | See [A sensor is out of service](#sensor-out-of-service). |
| **System** relay **Waiting** after power on | No measurement yet since the start. | Wait one measure period. |
| An alarm stays active with its sensor out of service | Alarm hold. | Check the sensor. Optionally set a timeout in **Out-of-service sensors**. |
| An alarm cleared right after editing sensors | The alarm was left without sensors in its locations. | Check the alarm's locations and the sensor places. |
| A relay does not switch while configuring | Discovery is running. | Press **Stop discovery**. |
| The page stopped updating | The Wi-Fi session ended (the HS keeps measuring) or the connection dropped. | Press the Wi-Fi button again and reload the page. |
| The `.local` name (for example `fdx-hs-5000.local`) does not open | Some Android phones do not support `.local` names. | Use **`http://192.168.10.1`** on Wi-Fi, **`http://192.168.20.1`** on Ethernet. |
| Nothing opens over Ethernet | The computer has a fixed address, or the port is on a network with its own DHCP server. | Set the computer's network to automatic (it gets `192.168.20.100` to `.200`) and connect it directly to the HS. |
| The SCADA reads the wrong sensors | **Reorder slots** was run. | Update the SCADA with the current Modbus map. |
| No Modbus communication | Address, baud rate or parity differ from the master. | Check **Configuration > System**. |
| Gap in Trends | The HS was off, its clock was corrected, or the sensor was out of service (band below the chart). | Nothing, unless the HS was not supposed to be off. |
| An alarm from last night, nobody saw it | It cleared before anyone connected. | Open **Trends**: the alarm band and the relay states show when it started and ended. |

When you contact FDX support, include the **FW**, **WA** and **MB** versions shown at the bottom of
the side menu, the serial number of the unit and what you see on the Overview.
