# Installation and first setup

## Mounting sensors and antennas

Mount the unit, the antennas and the sensors as described in the FDX-HS-CM User Manual
(FDX-HS-UM-002). The following conditions are required for reliable reading:

- each sensor must face an antenna, with no metallic object between them or covering the sensor;
- each sensor must be fixed with good thermal contact on the point to be measured;
- **all antennas must be connected before the unit is powered**. The HS detects its antennas at
  startup: an antenna connected afterwards is not used until **Detect antennas** is run (see
  [Adding or moving an antenna](04-troubleshooting.md#adding-an-antenna)).

## First connection

1. Power the unit and allow about one minute for startup.
2. Press and hold the Wi-Fi button until the blue **WIFI** LED turns on (about 5 seconds).
3. Connect the computer, tablet or phone to the Wi-Fi network of the unit, using the password
   supplied by FDX. The network name is **fdx-hs-** followed by the serial number of the unit: for
   example, the unit with serial number 5000 is **`fdx-hs-5000`**.
4. In a browser, open the same name followed by **.local**, in the example
   **`http://fdx-hs-5000.local`**, or **`http://192.168.10.1`**, which is always available,
   including on Android phones.

The Ethernet connection does not require the button. The Ethernet port of the HS has the fixed
address **`192.168.20.1`** and acts as a DHCP server: a computer connected to it, directly or
through a switch and with automatic network settings, receives an address between
`192.168.20.100` and `192.168.20.200`. Opening the name of the unit, for example
**`http://fdx-hs-5000.local`**, or **`http://192.168.20.1`** displays the **Trends** page. The
wrench (HS config) at the top right opens the web application; the HS starts its Wi-Fi session
automatically.

> **WARNING:** Do not connect the Ethernet port to a network that already has a DHCP server, as is
> the case for most plant and office networks: the HS would also assign addresses on that network.
> The address is fixed in this version; a configurable address, or an address obtained from the
> network, is planned for a later version.

The HS announces its name, for example `fdx-hs-5000.local`, on Wi-Fi and Ethernet (mDNS), so its
address does not need to be known.

A session lasts 60 minutes. When it ends, the page stops updating while the HS continues measuring.
Press the button again to reconnect.

## Commissioning step by step {#commissioning}

Perform the first commissioning in the following order. Each step indicates the view of the web
application where it is carried out; the User Manual (FDX-HS-UM-004) describes each view in detail.

| # | Where | Action |
|---|-------|--------|
| 1 | **Configuration > RFID Config** | Press **Detect antennas** and verify that every installed antenna is listed (**P1**, **P2**, ...). Select the **Region** of the country and press **Save**. |
| 2 | **Configuration > System** | Set the **Modbus address**, **Baud rate** and **Bit parity** of the SCADA link. Select the alarm behavior for **Out-of-service sensors** (see [Optional settings](03-operation.md#optional-settings)). |
| 3 | **Configuration > Labels** | Define the names of the equipment, locations and positions. These names identify each sensor in every view. |
| 4 | **Configuration > Sensors** | Press **Discovery**. Every tag in range is listed with signal bars. Assign the equipment, location and position of each tag, individually or with **Quick setup**. |
| 5 | **Overview** | Wait **two measurements** (about 4 minutes) and verify that every sensor shows a temperature with quality **Regular** or better (see [Read quality](03-operation.md#read-quality)). |
| 6 | **Configuration > RFID Config** | Adjust the **Read power** (see [Read power and heat](03-operation.md#read-power-and-heat)). |
| 7 | **Configuration > Alarms** | Create the alarms and select the relay controlled by each one. Test them as described below. |
| 8 | **Configuration > Sensors** | Once the installation is final, press **Reorder slots** once. Then provide the **Modbus** register map to the SCADA integrator. |
| 9 | **Overview** | Verify that the **System** relay shows **OK** and that the System LED of the unit is steady on (see [Front panel LEDs](03-operation.md#leds)). |
| 10 | **Trends** | On the following day, open **Trends** and review the first hours of history: every sensor must show a continuous line, with no unexpected out-of-service or reader-cooling bands (see [Trends](03-operation.md#trends)). |

> **NOTE:** A new HS with no configured sensors starts listing every tag in range, ready for step 4.
> Discovery stops when the Sensors view is closed or when the Wi-Fi session ends.

![Sensors view with discovery running: unconfigured tags with signal bars, and the configured sensors](../images/sensors-desktop.png)

> **WARNING:** **Reorder slots** changes the Modbus address of the sensors. Run it before the SCADA
> is configured, or update the SCADA immediately afterwards.

## Placing sensors with the signal bars

During **Discovery** each tag shows signal bars instead of a quality. Use them to position the
sensors, with 3 or 4 bars as the target. A tag with 1 bar, or one that shows **Not read**, must be
moved, turned toward the antenna or cleared of surrounding metal.

The signal bars indicate the strength of the response of a tag at a given instant. The read
quality, shown once the sensor is configured, indicates how reliably the sensor is read over a full
measure period. A sensor can have a strong signal and still be read only intermittently; for this
reason step 5 verifies the quality.

## Testing an alarm and its relay

Before handing over the installation, verify each relay once:

1. Edit an **Absolute** alarm and set its **Set point** a few degrees **below** the current
   temperature of one of its sensors. Press **Save**.
2. Wait for the next measurement (**Next reading in N s** in the Overview). The alarm turns red and
   its relay shows **On**.
3. Verify that the control system received the signal.
4. Restore the operating set point and press **Save**. The alarm clears on the next measurement.

> **NOTE:** Do not run **Discovery** during the test: while discovery runs, the relays keep the
> state they had when it started (see [Discovery and the relays](04-troubleshooting.md#discovery-and-the-relays)).
