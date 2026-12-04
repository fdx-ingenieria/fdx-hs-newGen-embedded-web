# Daily operation

## Operating states {#operating-states}

The mode indicator in the top bar of the web application shows the current state of the HS.

| State | Indication | Behavior of the HS |
|-------|------------|--------------------|
| **Manual mode** (normal operation) | Bookmark icon | Reads only the configured sensors, evaluates the alarms, controls the relays and publishes Modbus. This is the normal operating state of the unit. |
| **Discovery mode** | Magnifier icon | Lists every tag in range for the configuration of new sensors. It is started with **Discovery** in Sensors and ends when **Stop discovery** is pressed, when the view is closed or when the Wi-Fi session ends. The relays keep their state while it runs. |
| **Reader hot** | Amber or red reader temperature in the top bar, and a notice on every view | Normal operation, with longer rest intervals between reads to cool the reader: measurements are 2 or 4 times less frequent (see [Read power and heat](#read-power-and-heat)). |
| **Reader fault** | Red banner on every view, **System** relay in **Fault** | The reader or its antennas do not respond: the HS is not measuring. |

A new unit with no configured sensors starts in discovery mode automatically.

## Front panel LEDs {#leds}

The LEDs show the state of the unit without a connection. The marking of each LED on the enclosure
is shown in the FDX-HS-CM User Manual (FDX-HS-UM-002).

| LED | State | Meaning |
|-----|-------|---------|
| System | Steady on | The unit is measuring and every configured sensor is read. |
| | On, with a short blink off every 2 seconds | The unit is measuring, but at least one sensor is not read. The **System** relay is in **Fault**. |
| | Fast blinking (twice per second) | The unit cannot measure: the reader does not respond or no antenna was found. |
| | Off | The HS application is not running (starting up, stopped, or no power). |
| Reading | On during each read burst | The reader is transmitting. It lights for about 2 seconds every few seconds; the interval is longer when the reader is hot. Permanently off: the reader does not respond. |
| Modbus activity | Flickering | Data is being received on the RS-485 line, from the master or from other devices on the same bus. Permanently off: no traffic; check the wiring and the master. |
| Alarm 1, Alarm 2 | On | **Relay 1** or **Relay 2** is on: one of its alarms is active. |
| WIFI | On | The Wi-Fi access point is on and the web application is available. |

## The measurement cycle {#measurement-cycle}

At the end of each **measure period** (2 minutes by default) the HS processes the readings collected
during the period into one temperature per sensor and then, in this order, grades the read quality,
evaluates every alarm, controls the relays and updates Modbus. The Trends page records the result
once per minute.

Practical consequences:

| Action | Effect |
|--------|--------|
| Configure a new sensor | Its first temperature is published on the next measurement. Until then it shows no reading. |
| Change an alarm (set point, function, locations, relay) | The alarm is evaluated with the new values on the next measurement. |
| Change **Out-of-service sensors** | Applied on the next measurement. |
| Change the **Read power** | Applied to the reader immediately; the qualities reflect it from the next complete measurement. |
| Power on or restart the HS | The relays remain released (**Waiting**) until the first measurement, for up to one measure period. |

When the reader is hot, the measure period is 2 or 4 times longer, and so are all the waiting times
above.

![Sensors in list view: temperature, quality with signal level, readings and age](../images/overview-list.png)

## Read quality {#read-quality}

Each sensor shows a quality next to its temperature. The quality indicates **the degree of
confidence in that temperature**. It is computed every measure period from two factors: the number
of valid readings of the sensor relative to the number it could have provided, and the strength of
its signal at the reader.

| Quality | Meaning | Recommended action |
|---------|---------|--------------------|
| **Excellent** | Strong signal, read in almost every round. | None. |
| **Good** | Sufficient valid readings. | None. |
| **Regular** | Fewer readings than expected. The value is usable. | If the quality persists, check the position of the sensor. |
| **Bad** | Only one or two readings: the value cannot be cross-checked and responds slowly (see [below](#processing-delay)). Also shown while the previous value is held for one period. | Check the position of the tag and its surroundings. |
| **Out of service** | No usable reading in the period. The temperature is not shown and the sensor cannot trigger an alarm. | See [A sensor is out of service](04-troubleshooting.md#sensor-out-of-service). |

Two additional rules refine the level:

- if the readings of the period scatter by more than 2 °C, the quality drops one level;
- a sensor whose readings are all outside the sensor range keeps its previous temperature for one
  period with quality **Bad**; if this recurs, the sensor goes **Out of service**. A sensor that is
  not read at all goes **Out of service** immediately.

Any sensor **Out of service** releases the **System** relay (**Fault**, reason **N sensors down**)
until it is read again.

### Why the temperature is not shown instantly {#processing-delay}

The temperature sensors are passive wireless devices: each sensor performs a measurement only while
it is energized by the reader's RF field, and transmits the result back over the same radio link.
Although the vast majority of readings are correct, an individual reading may occasionally be
erroneous, typically when the RF signal at the sensor is weak or subject to interference. Displaying
raw readings directly would produce spurious temperature fluctuations and could trigger false
alarms. The HS therefore validates each reading against the other readings of the same period
before using it. By design, the HS prioritizes the reliability of the displayed temperature over its
immediacy.

**Processing stages.** During each measure period the HS acquires several readings from every
sensor and processes them in two stages:

1. **Median filter:** readings that deviate from the median of the period are discarded. With three
   or more readings, an isolated erroneous reading is always rejected. With one or two readings, no
   cross-validation is possible.
2. **Exponential moving average (EMA):** the result of each period is combined with the previously
   published value. The weight assigned to a period is proportional to its number of valid
   readings, so a period that could not be cross-validated has only a limited effect on the
   published temperature.

**Response time.** Since the weight of each period depends on its number of valid readings, the
response time depends on the quality of the sensor. A sensor at **Excellent** or **Good** provides
the full number of readings expected in the period; at **Regular**, three or more but fewer than
expected; at **Bad**, two or fewer. Readings of a sensor at **Bad** cannot be cross-validated, so
the HS filters them more strongly: an isolated erroneous reading has only a small effect on the
published temperature, which greatly reduces the risk of a false alarm, at the cost of a slower
response to real changes. The following tables give the response time for each quality, for
sudden and for gradual temperature changes, with the standard measure period of 2 minutes.

**Sudden changes.** The table gives the number of measure periods required for the published value
to settle within 1 °C of the new temperature after a step change of the indicated magnitude,
occurring within a single measure period. Changes of 1 °C or less are reflected within the first
measure period.

| Quality | Change of 5 °C | Change of 10 °C | Change of 20 °C |
|---------|----------------|-----------------|-----------------|
| **Excellent**, **Good** | 3 | 4 | 5 |
| **Regular** | 4 | 5 | 7 |
| **Bad** | 6 to 13 | 9 to 18 | 11 to 23 |

**Gradual changes.** The table gives the maximum rate of change of the process at which every
published value remains within 1 °C of the actual temperature (excluding sensor accuracy).

| Quality | Maximum rate of change |
|---------|------------------------|
| **Excellent**, **Good** | 30 °C/h |
| **Regular** | 18 °C/h |
| **Bad** | 4 °C/h |

> **NOTE:** These values apply with the reader at its normal operating temperature. When the reader
> is hot, the HS measures less often to protect it (see [Read power and heat](#read-power-and-heat)),
> and the response times are longer.

The HS is configured at the factory for equipment with thermal time constants of tens of minutes or
longer, which is the typical case in hot spot monitoring. Under these conditions the processing
delay has no practical impact, provided that all sensors operate at **Regular** quality or better.

**Tests with fast temperature changes.** Tests performed with a heat gun or a hot cup impose rates
of change of several degrees per minute, well above the dynamics the HS is configured for. In such
tests the published temperature rises over several measure periods rather than instantaneously, and
sensors with fewer readings respond more slowly. This is the expected behavior and does not indicate
a sensor fault. For these tests, ensure that all sensors operate at **Good** quality or better, and
allow at least 5 measure periods before evaluating the result.

**Recommended minimum quality.** All sensors should operate at **Regular** quality or better. A
sensor that remains at **Bad** responds slowly and is the most exposed to erroneous readings; its
position, orientation or the read power should be corrected during installation. For applications
with thermal time constants shorter than 15 minutes, or where a faster response is required, contact
FDX to evaluate the appropriate configuration.


## Read power and heat {#read-power-and-heat}

The **Read power** (Configuration > RFID Config) sets the transmit power of the reader, from 1.0 to
30.0 dBm. It is applied immediately, without a restart.

**The read power determines the reader temperature.** The temperature of the reader chip is shown
in the top bar. Higher power raises the reader temperature, and the temperature evolves slowly:
after a change it takes about **one hour** to stabilize. To protect the reader, the HS lengthens its
measure period when the reader temperature is high. At sites with a high ambient temperature, use
the lowest power that reads every sensor reliably, so that the reader stays out of this mode:

| Reader temperature | Top bar | Behavior of the HS | Return to normal at |
|--------------------|---------|--------------------|---------------------|
| Below 65 °C | Normal | Measures at the configured period. | |
| 65 °C or more | Amber, notice **Reader hot** | Doubles the rest interval of the reader; one measurement every 2 periods (every 4 min instead of 2). | 60 °C |
| 75 °C or more | Red, notice **Reader hot** | Quadruples the rest interval of the reader; one measurement every 4 periods (every 8 min instead of 2). | 70 °C |

While the reader is hot, temperatures, alarms, relays and Modbus are updated less frequently; the
accuracy of each measurement is not affected.

![Read power card in RFID Config](../images/rfid-config-user.png)

**Higher power does not necessarily improve reading.** In a compact cabinet, with many sensors or
with surrounding metal, excessive power can degrade the response of the tags. Use the lowest power
that reads every sensor reliably:

1. Record the quality of every sensor at the current power.
2. Reduce the power by 1 to 2 dBm, press **Apply** and wait **two measurements**.
3. Repeat while no sensor degrades. When a sensor drops one level or goes **Out of service**,
   restore the previous value.
4. At sites with a high ambient temperature, check the reader temperature one hour later, in the
   top bar or in Trends. If it still reaches 65 °C, contact FDX: shading, ventilation or a longer
   rest interval between reads may be required.

## Alarms when a sensor stops answering {#alarm-hold}

A sensor exposed to overheating can be damaged, or its signal path degraded, and stop responding.
The HS never interprets the loss of a sensor as a return of the temperature to normal:

| Situation | Alarm behavior |
|-----------|----------------|
| The sensor that triggered the alarm stops responding | The alarm remains active (**hold**) until that sensor is read again, or for the selected timeout (see below). |
| A sensor that was **not** in alarm stops responding | The alarm ignores it; the System relay reports it. |
| Every sensor of the alarm stops responding (antenna, cable or reader failure) | The alarm remains active until one of them is read again, regardless of the setting. |
| The sensor is read again | It is evaluated normally: the alarm clears if the temperature is below the set point, and remains active otherwise. |
| The HS restarts | Alarms start cleared and are evaluated again from the first measurement. A sensor that is out of service from the start does not hold any alarm. |

**Out-of-service sensors** (Configuration > System) defines the duration of the hold:

| Option | Application |
|--------|-------------|
| **Until it is back** (default) | The relay must remain on until the sensor is inspected. This is the safest option. |
| **With a timeout** | A failed sensor must not keep the relay on (fans, a warning light) indefinitely. The alarm is released the selected number of minutes after the sensor stopped responding. |

## Optional settings {#optional-settings}

All other parameters operate with their default values. The following settings can be adjusted:

| Setting | Where | Default | Change it when |
|---------|-------|---------|----------------|
| **Out-of-service sensors** | System | **Until it is back** | See [Alarms when a sensor stops answering](#alarm-hold). |
| Wi-Fi session **Minutes** | System | 60 min | A longer session is required. The value returns to 60 after a restart. |
| **Modbus address**, **Baud rate**, **Bit parity** | System | 1, 9600, none | Always: they must match the SCADA configuration. |
| **Region** | RFID Config | North America | The unit is installed outside North America. |
| **Read power** | RFID Config | 30.0 dBm | See [Read power and heat](#read-power-and-heat). |
| Alarm **Relay** | Alarms | **No relay** | An alarm must act on a physical output. |
| Alarm **Function** | Alarms | **Not set** | See the User Manual: **Absolute** (above a value), **Unbalance** (deviation from the other sensors), **Dispersion** (temperature above the coolest sensor) and **Hysteresis** (on above one value, off below a lower one, prevents relay chatter). |
| Theme | Top bar | Light | The dark theme is preferred. Stored by the browser. |

The measure period and the reader timing are configured by FDX for each site.

## Trends {#trends}

The **Trends** page stores the history of the HS. It records every sensor, alarm and relay once per
minute and keeps one point every 5 minutes for 30 days and one point every 30 minutes for 3 years,
which allows the review of events that occurred while no user was connected. The page is described
in full in the [Trends](../components/trends.md) chapter of the Web Application User Manual
(FDX-HS-UM-004); the essential information is summarized below.

![A night of three places: the alarm (red row) active the whole range with Relay 1 on, and a short out-of-service spell of one sensor (amber row)](../images/trends-chart.png)

| Topic | Description |
|-------|-------------|
| Access | **Trends** button next to the theme button, or **Trends** in the side menu. From a computer connected to the Ethernet port, the name of the unit (for example `http://fdx-hs-5000.local`) or `http://192.168.20.1` opens it directly, without a Wi-Fi session. |
| Chart | Select the **Range** (**1 h** to **30 d**, or **Custom**) and up to 7 places on the equipment drawing. Drag across the chart to zoom in; **Back** restores the previous range. |
| Rows under the chart | Relay states, active alarms (red), places out of service and the periods in which the HS rested the reader to cool it (amber). They allow verifying, for example, that a relay switched when a temperature crossed its set point, or the reason why a sensor was missing. |
| Reader temperature | **Detail for support** adds a chart of the reader temperature and the read power over the same range. The periods in which the reader was slowed down to cool are shaded behind it, which shows the daily temperature profile of the reader and the effect of a lower power. |
| **Current alarm set points** | Draws the set points of the alarms that monitor the selected places, for comparison with the temperatures. |
| Download | **Download CSV** for the temperatures and for the events. |
| Support bundle | At the bottom of the page, a file with the history and the diagnostic logs of the unit, to be sent to FDX support on request. FDX support provides the download instructions. |
| Gaps | A break in a line indicates that nothing was recorded: the HS was off or unreachable, or the sensor was out of service (amber row below). |

Trends only displays the values measured by the HS; it does not modify the configuration or the
alarms. To configure the unit, use the wrench (HS config) at the top of the Trends page.
