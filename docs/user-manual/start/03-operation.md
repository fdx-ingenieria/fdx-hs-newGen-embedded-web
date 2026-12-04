# Daily operation

## Operating states {#operating-states}

The mode indicator in the top bar of the web application shows what the HS is doing.

| State | How you see it | What the HS does |
|-------|----------------|------------------|
| **Manual mode** (normal operation) | Bookmark icon | Reads only the configured sensors, evaluates the alarms, drives the relays and publishes Modbus. This is where the unit should be every day. |
| **Discovery mode** | Magnifier icon | Lists every tag in range so you can configure new sensors. Started with **Discovery** in Sensors; it ends when you press **Stop discovery**, leave the view or the Wi-Fi session ends. The relays keep their state while it runs. |
| **Reader hot** | Amber or red reader temperature in the top bar, and a notice on every view | Normal operation, but the reader rests longer between reads to cool down, so measurements arrive 2 or 4 times less often (see [Read power and heat](#read-power-and-heat)). |
| **Reader fault** | Red banner on every view, **System** relay in **Fault** | The reader or its antennas do not answer: the HS is not measuring. |

A new unit with no configured sensors starts in discovery mode by itself.

## Front panel LEDs {#leds}

The LEDs tell you the state of the unit without connecting to it. The markings of each LED on the
enclosure are shown in the FDX-HS-CM User Manual (FDX-HS-UM-002).

| LED | State | Meaning |
|-----|-------|---------|
| System | Steady on | The unit is measuring and every configured sensor is read. |
| | On, with a short blink off every 2 seconds | The unit is measuring, but at least one sensor is not read. The **System** relay is in **Fault**. |
| | Fast blinking (twice per second) | The unit cannot measure: the reader does not answer or no antenna was found. |
| | Off | The HS application is not running (starting up, stopped, or no power). |
| Reading | Lights during each read burst | The reader is transmitting. It lights for about 2 seconds every few seconds; the bursts are further apart when the reader is hot. Always off: the reader does not answer. |
| Modbus activity | Flickers | Data is arriving on the RS-485 line, from your master or from other devices on the same bus. Always off: no traffic, check the wiring and the master. |
| Alarm 1, Alarm 2 | On | **Relay 1** or **Relay 2** is on: one of its alarms is active. |
| WIFI | On | The Wi-Fi access point is on and the web application can be reached. |

## The measurement cycle {#measurement-cycle}

Every **measure period** (2 minutes by default) the HS turns the readings collected in that period
into one temperature per sensor and then, in this order: grades the read quality, evaluates every
alarm, drives the relays and updates Modbus. The Trends page records the result once a minute.

What this means in practice:

| You do | You see the effect |
|--------|--------------------|
| Configure a new sensor | Its first temperature arrives on the next measurement. Until then it shows no reading. |
| Change an alarm (set point, function, locations, relay) | The alarm is evaluated with the new values on the next measurement. |
| Change **Out-of-service sensors** | Applies on the next measurement. |
| Change the **Read power** | The reader uses it at once; the qualities reflect it from the next full measurement. |
| Power on or restart the HS | The relays stay released (**Waiting**) until the first measurement, up to one measure period. |

When the reader is hot, the measure period is 2 or 4 times longer, and so is every wait above.

![Sensors in list view: temperature, quality with signal level, readings and age](../images/overview-list.png)

## Read quality {#read-quality}

Each sensor shows a quality next to its temperature. It answers one question: **how much can I
trust this temperature?** It is computed every measure period and weighs two things: how many
valid readings the sensor gave compared with how many it could have given, and how strong its
signal was at the reader.

| Quality | Meaning | What to do |
|---------|---------|------------|
| **Excellent** | Strong signal, read in almost every round. | Nothing. |
| **Good** | Enough valid readings. | Nothing. |
| **Regular** | Fewer readings than expected. The value is usable. | If it stays there, check the sensor position. |
| **Bad** | Only one or two readings, or the previous value is being held for one period because the new readings were not usable. | Check the position of the tag and what surrounds it. |
| **Out of service** | No usable reading in the period. The temperature is not shown and the sensor cannot trigger an alarm. | See [A sensor is out of service](04-troubleshooting.md#sensor-out-of-service). |

Two more rules refine the level:

- if the readings of the period scatter by more than 2 °C, the quality drops one level;
- a sensor whose readings are rejected once keeps its previous temperature for one period with
  quality **Bad**; if it happens again the sensor goes **Out of service**. A sensor not read at all
  goes **Out of service** at once.

Any sensor **Out of service** releases the **System** relay (**Fault**, reason **N sensors down**)
until it reads again.

## Read power and heat {#read-power-and-heat}

The **Read power** (Configuration > RFID Config) sets the power at which the reader transmits, from
1.0 to 30.0 dBm. It is applied at once, with no restart.

**Power affects the reader temperature.** The reader chip temperature is shown in the top bar. The
higher the power, the hotter the reader runs, and the heat builds up slowly: after a change the
temperature takes about **an hour** to settle. To protect itself, the HS lengthens its measure
period when the reader gets hot. At sites with a high ambient temperature it is therefore worth
using the lowest power that reads every sensor well, so the reader stays out of this mode:

| Reader temperature | Top bar | What the HS does | Back to normal at |
|--------------------|---------|------------------|-------------------|
| Below 65 °C | Normal | Measures at the configured period. | |
| 65 °C or more | Amber, notice **Reader hot** | Rests the reader twice as long; one measurement every 2 periods (every 4 min instead of 2). | 60 °C |
| 75 °C or more | Red, notice **Reader hot** | Rests the reader 4 times as long; one measurement every 4 periods (every 8 min instead of 2). | 70 °C |

While the reader is hot, temperatures, alarms, relays and Modbus are updated less often, but every
measurement is as accurate as before.

![Read power card in RFID Config](../images/rfid-config-user.png)

**More power does not always read better.** In a tight cabinet, with many sensors or with metal
around them, too much power can make the tags answer worse. Use the lowest power that reads every
sensor well:

1. Note the quality of every sensor at the current power.
2. Lower the power 1 to 2 dBm, press **Apply** and wait **two measurements**.
3. Repeat while no sensor gets worse. When one drops a level or goes **Out of service**, go back
   to the previous value.
4. At hot sites, check the reader temperature an hour later, in the top bar or in Trends. If it still reaches 65 °C, ask FDX:
   shade, ventilation or a longer rest between reads may be needed.

## Alarms when a sensor stops answering {#alarm-hold}

A sensor that overheats can damage itself or its signal path and stop answering. The HS never
takes that as "the temperature went back to normal":

| Situation | What the alarm does |
|-----------|---------------------|
| The sensor that triggered the alarm stops answering | The alarm stays active (**hold**) until that sensor reads again, or for the timeout you chose (see below). |
| A sensor that was **not** in alarm stops answering | It is ignored by the alarm; the System relay reports it. |
| Every sensor of the alarm stops answering (antenna, cable or reader down) | The alarm stays active until one of them comes back, whatever the setting. |
| The sensor comes back | It is evaluated normally: the alarm clears if it is below the set point, and stays if it is still hot. |
| The HS restarts | Alarms start cleared and are evaluated again from the first measurement. A sensor that is out of service from the start does not hold any alarm. |

**Out-of-service sensors** (Configuration > System) chooses how long the hold lasts:

| Option | Use it when |
|--------|-------------|
| **Until it is back** (default) | The relay must stay on until somebody checks the sensor. The safest option. |
| **With a timeout** | A dead sensor must not keep the relay on (fans, a warning light) indefinitely. The alarm is released that many minutes after the sensor stopped answering. |

## Optional settings {#optional-settings}

Everything else works with its default value. These are the settings you may want to change:

| Setting | Where | Default | Change it when |
|---------|-------|---------|----------------|
| **Out-of-service sensors** | System | **Until it is back** | See [Alarms when a sensor stops answering](#alarm-hold). |
| Wi-Fi session **Minutes** | System | 60 min | You need a longer session today. It goes back to 60 after a restart. |
| **Modbus address**, **Baud rate**, **Bit parity** | System | 1, 9600, none | Always: they must match your SCADA. |
| **Region** | RFID Config | North America | The unit is installed outside North America. |
| **Read power** | RFID Config | 30.0 dBm | See [Read power and heat](#read-power-and-heat). |
| Alarm **Relay** | Alarms | **No relay** | An alarm must act on a physical output. |
| Alarm **Function** | Alarms | **Not set** | See the User Manual: **Absolute** (above a value), **Unbalance** (different from the others), **Dispersion** (hotter than the coolest) and **Hysteresis** (on above one value, off below a lower one, avoids relay chatter). |
| Theme | Top bar | Light | You prefer the dark theme. Stored by your browser. |

The measure period and the reader timing are set by FDX for your site.

## Trends {#trends}

The **Trends** page is the memory of the HS. It records every sensor, alarm and relay once a minute
and keeps one point every 5 minutes for 30 days and one every 30 minutes for 3 years, so you can
look back at what happened while nobody was connected. The page is described in full in the
[Trends](../components/trends.md) chapter of the Web Application User Manual (FDX-HS-UM-004); what
you need to know to start:

![A night of three places: the alarm (red row) active the whole range with Relay 1 on, and a short out-of-service spell of one sensor (amber row)](../images/trends-chart.png)

| Topic | What to know |
|-------|--------------|
| Opening it | **Trends** button next to the theme button, or **Trends** in the side menu. From a computer connected to the Ethernet port, the name of the unit (for example `http://fdx-hs-5000.local`) or `http://192.168.20.1` opens it directly, without a Wi-Fi session. |
| Chart | Pick the **Range** (**1 h** to **30 d**, or **Custom**) and up to 7 places on the equipment drawing. Drag across the chart to zoom in; **Back** returns. |
| Rows under the chart | Relay states, active alarms (red), places out of service and the periods when the HS rested the reader to cool it (amber). Use them to check, for example, that a relay switched when a temperature crossed its set point, or why a sensor was missing. |
| Reader temperature | **Detail for support** adds a chart of the reader temperature and the read power over the same range. The periods when the reader was slowed down to cool are shaded behind it, so you can see how hot it gets during the day and whether a lower power helped. |
| **Current alarm set points** | Draws the set points of the alarms that watch the picked places, to compare them with the temperatures. |
| Download | **Download CSV** for the temperatures and for the events. |
| Support bundle | At the bottom of the page, a file with the history and the diagnostic logs of the unit, to send to FDX support when they ask for it. FDX support tells you how to download it. |
| Gaps | A break in a line means nothing was recorded: the HS was off or not reachable, or the sensor was out of service (amber row below). |

Trends only shows what the HS measured: it does not change the configuration or the alarms. To
configure the unit, use the wrench (HS config) at the top of the Trends page.
