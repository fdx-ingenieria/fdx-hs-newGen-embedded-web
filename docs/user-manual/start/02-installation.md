# Installation and first setup

## Mounting sensors and antennas

Mount the unit, the antennas and the sensors as described in the FDX-HS-CM User Manual
(FDX-HS-UM-002). For a reliable read, keep in mind:

- each sensor must face an antenna, with nothing metallic between them or covering the sensor;
- fix the sensor with good thermal contact on the point you want to measure;
- connect **every antenna before powering the unit**. The HS looks for its antennas when it
  starts: an antenna connected later is not used until you run **Detect antennas** (see
  [Adding or moving an antenna](04-troubleshooting.md#adding-an-antenna)).

## First connection

1. Power the unit. Wait about one minute for it to start.
2. Press and hold the Wi-Fi button until the blue **WIFI** LED turns on (about 5 seconds).
3. Connect your computer, tablet or phone to the Wi-Fi network of the unit, with the password
   supplied by FDX. Its name is **fdx-hs-** followed by the serial number of the unit: for example,
   the unit with serial number 5000 is **`fdx-hs-5000`**.
4. Open a browser and go to the same name followed by **.local**, in the example
   **`http://fdx-hs-5000.local`** (or **`http://192.168.10.1`**, which always works, also on
   Android phones).

Over Ethernet no button press is needed. The Ethernet port of the HS has a fixed address,
**`192.168.20.1`**, and works as a DHCP server: connect a computer to it (directly or through a
switch, with its network settings on automatic) and it gets an address between `192.168.20.100` and
`192.168.20.200` by itself. Open the name of the unit, for example **`http://fdx-hs-5000.local`**, or **`http://192.168.20.1`**: the
**Trends** page opens. Press the wrench (HS config) at the top right to open the web application;
the HS turns on its Wi-Fi session by itself.

> **WARNING:** Do not connect the Ethernet port to a network that already has a DHCP server, as
> most plant and office networks do: the HS would also hand out addresses there. The address is
> fixed in this version; a later version is planned to make it configurable, or to let the HS take
> its address from the network.

The HS announces its name, for example `fdx-hs-5000.local`, on Wi-Fi and Ethernet (mDNS), so you do not need
to remember its address.

The session lasts 60 minutes. When it ends, the page stops updating but the HS keeps measuring.
Press the button again to reconnect.

## Commissioning step by step {#commissioning}

Follow this order the first time. Each step names the view of the web application where it is
done; the User Manual (FDX-HS-UM-004) describes each view in detail.

| # | Where | What to do |
|---|-------|------------|
| 1 | **Configuration > RFID Config** | Press **Detect antennas** and check that every antenna you installed is listed (**P1**, **P2**, ...). Select the **Region** of your country and press **Save**. |
| 2 | **Configuration > System** | Set the **Modbus address**, **Baud rate** and **Bit parity** of your SCADA link. Choose how alarms behave with **Out-of-service sensors** (see [Optional settings](03-operation.md#optional-settings)). |
| 3 | **Configuration > Labels** | Name your equipment, locations and positions. These names are how you find each sensor later. |
| 4 | **Configuration > Sensors** | Press **Discovery**. Every tag in range appears with signal bars. Give each one its equipment, location and position, one by one or with **Quick setup**. |
| 5 | **Overview** | Wait **two measurements** (about 4 minutes) and check that every sensor shows a temperature and none is **Out of service** (see [Read quality](03-operation.md#read-quality)). |
| 6 | **Configuration > RFID Config** | Adjust the **Read power** (see [Read power and heat](03-operation.md#read-power-and-heat)). |
| 7 | **Configuration > Alarms** | Create the alarms and choose the relay each one drives. Test them (below). |
| 8 | **Configuration > Sensors** | When the installation is final, press **Reorder slots** once. Then give the **Modbus** register map to your SCADA integrator. |
| 9 | **Overview** | Confirm that the **System** relay shows **OK** and the System LED of the unit is steady on (see [Front panel LEDs](03-operation.md#leds)). |
| 10 | **Trends** | The next day, open **Trends** and check the first hours of history: every sensor has a continuous line and no unexpected out-of-service or reader-cooling bands (see [Trends](03-operation.md#trends)). |

> **NOTE:** A new HS with no sensors starts listing every tag in range, ready for step 4. Discovery
> stops when you leave the Sensors view or when the Wi-Fi session ends.

![Sensors view with discovery running: unconfigured tags with signal bars, and the configured sensors](../images/sensors-desktop.png)

> **WARNING:** **Reorder slots** changes the Modbus address of the sensors. Run it before the
> SCADA is configured, or update the SCADA right after.

## Placing sensors with the signal bars

During **Discovery** each tag shows signal bars instead of a quality. Use them while you place the
sensors: aim for 3 or 4 bars. A tag with 1 bar, or one that shows **Not read**, needs to be moved,
turned toward the antenna, or freed from metal around it.

The signal bars tell you how strong the answer of a tag is at a given moment. The read quality,
shown after the sensor is configured, tells you how reliably it is read over a whole measure
period. A sensor can have a good signal and still be read only now and then; that is why step 5
checks the quality.

## Testing an alarm and its relay

Before handing over the installation, check each relay once:

1. Edit an **Absolute** alarm and set its **Set point** a few degrees **below** the current
   temperature of one of its sensors. Press **Save**.
2. Wait for the next measurement (**Next reading in N s** in the Overview). The alarm turns red
   and its relay shows **On**.
3. Check that your control system received the signal.
4. Restore the real set point and press **Save**. The alarm clears on the next measurement.

> **NOTE:** Do not run **Discovery** while you test: during discovery the relays keep the state
> they had when it started (see [Discovery and the relays](04-troubleshooting.md#discovery-and-the-relays)).
