# Common situations and troubleshooting

## Reconfiguring while an alarm is active {#reconfiguring-active-alarm}

An alarm is evaluated with the configuration in effect at each measurement. If the configuration is
changed while an alarm is active, the HS does not retain the condition that activated it:

| Change | Result on the next measurement |
|--------|--------------------------------|
| Delete the sensor in alarm, or move it to a location the alarm does not monitor | If no sensor remains in the locations of the alarm, the alarm **clears** and its relay is released, even if the equipment is still hot. Otherwise the alarm is evaluated with the remaining sensors. |
| **Delete all** sensors | Every alarm clears. |
| Raise the set point above the current temperature | The alarm clears. |
| Remove a location from the alarm, or set its function to **Not set** | The alarm is evaluated without that location, or disabled. |
| Change the relay of the alarm | The new relay is controlled; the previous one is released if no other alarm controls it. |

> **WARNING:** Do not reconfigure sensors or alarms to silence an alarm. Identify the cause first.
> A reconfiguration clears the alarm on the next measurement whether or not the hot spot persists.

## Discovery and the relays {#discovery-and-the-relays}

While **Discovery** runs, the alarms are still evaluated and displayed, but **the relays keep the
state they had when discovery started**: a new alarm does not switch its relay, and an active alarm
that clears does not release it, until discovery ends. Discovery ends when **Stop discovery** is
pressed, when the Sensors view is closed or when the Wi-Fi session ends.

This behavior is intentional: during discovery the unit reads every tag in range with a short cycle
intended for locating tags, not for measuring. Holding the relays prevents them from switching while
sensors are being configured, which would send false alarms or faults to the control system.

Run discovery only while configuring sensors, and stop it when the configuration is complete.

## Adding or moving an antenna {#adding-an-antenna}

The HS detects its antennas at startup. **An antenna connected while the unit is powered is not
used** until it is detected, and the sensors in front of it remain **Not read** or
**Out of service**.

1. Whenever possible, power off the unit before connecting or disconnecting an antenna cable.
2. If the unit was powered, go to **Configuration > RFID Config** and press **Detect antennas**.
3. Verify that the list shows every port with an antenna connected. If one is missing, check the
   cable and press **Detect antennas** again.
4. Wait two measurements and verify the sensors of that antenna in the Overview.

Apply the same procedure after disconnecting or moving a cable. The configured read power is
applied to the detected antennas.

## A sensor is out of service {#sensor-out-of-service}

1. If several sensors on the same antenna are out of service, check that antenna and its cable
   first, and run **Detect antennas**.
2. Verify that the tag still faces an antenna and that no metallic object covers it.
3. If the reader is hot, reduce the read power: excessive power can also cause missed readings.
4. A sensor that alternates between out of service and **Bad** or **Regular** is at the limit of
   the antenna range: move it or turn it toward the antenna.

An alarm triggered by the sensor remains active (see
[Alarms when a sensor stops answering](03-operation.md#alarm-hold)).

## Quick reference {#quick-reference}

| Symptom | Probable cause | Action |
|---------|----------------|--------|
| System LED blinking fast | The unit cannot measure: reader or antennas. | Check the antenna cables, then run **Detect antennas**. |
| System LED with a short blink off | At least one sensor is not read. | See [A sensor is out of service](#sensor-out-of-service). |
| Modbus activity LED permanently off | No data on the RS-485 line. | Check the wiring and verify that the master is polling. |
| A change has no visible effect | The HS applies it on the next measurement. | Wait until **Next reading in N s** reaches 0. When the reader is hot, the wait is 2 or 4 times longer. |
| The temperature follows a heat gun or hot cup test slowly | Expected behavior: the HS validates the readings before publishing them, and sensors with few readings respond more slowly. | See [Why the temperature is not shown instantly](03-operation.md#processing-delay). |
| A new sensor shows no temperature | It has not been measured yet. | Wait one measure period. |
| **Reader hot: measuring every ... instead of ...** | Reader above 65 °C. | Reduce the read power, or improve ventilation or shading. Normal operation resumes automatically 5 °C below the threshold. |
| Red reader banner, **System** relay **Fault** (**Reader offline**, **No antenna**) | Reader or antennas not responding. | Check the antenna cables, then run **Detect antennas**. The HS retries automatically; if the banner persists, restart the unit and contact FDX. |
| **System** relay **Fault**, **N sensors down** | Some sensors are out of service. | See [A sensor is out of service](#sensor-out-of-service). |
| **System** relay **Waiting** after power on | No measurement completed since startup. | Wait one measure period. |
| An alarm remains active with its sensor out of service | Alarm hold. | Inspect the sensor. Optionally, set a timeout in **Out-of-service sensors**. |
| An alarm cleared immediately after editing sensors | The alarm was left without sensors in its locations. | Check the locations of the alarm and the places of the sensors. |
| A relay does not switch during configuration | Discovery is running. | Press **Stop discovery**. |
| The page stopped updating | The Wi-Fi session ended (the HS continues measuring) or the connection was lost. | Press the Wi-Fi button again and reload the page. |
| The `.local` name (for example `fdx-hs-5000.local`) does not open | Some Android phones do not support `.local` names. | Use **`http://192.168.10.1`** on Wi-Fi and **`http://192.168.20.1`** on Ethernet. |
| Nothing opens over Ethernet | The computer has a fixed address, or the port is connected to a network with its own DHCP server. | Set the network of the computer to automatic (it receives an address from `192.168.20.100` to `.200`) and connect it directly to the HS. |
| The SCADA reads the wrong sensors | **Reorder slots** was run. | Update the SCADA with the current Modbus map. |
| No Modbus communication | Address, baud rate or parity differ from the master. | Check **Configuration > System**. |
| Gap in Trends | The HS was off, its clock was corrected, or the sensor was out of service (band below the chart). | No action, unless the HS was expected to be on. |
| An alarm occurred overnight without being noticed | It cleared before anyone connected. | Open **Trends**: the alarm band and the relay states show when it started and ended. |

When contacting FDX support, provide the **FW**, **WA** and **MB** versions shown at the bottom of
the side menu, the serial number of the unit and a description of the Overview.
