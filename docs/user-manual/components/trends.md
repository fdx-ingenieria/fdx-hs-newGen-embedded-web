# Trends

| | |
|---|---|
| **Route** | `/trend/` (a page of its own, outside the web application) |
| **Menu** | **Trends** in the side menu, or the chart button next to the theme button |

The temperature history of the unit. The HS records, once a minute, the temperature of every sensor,
the alarms, the relays and what happened to them, and keeps it:

| Detail | Kept for |
|--------|----------|
| One point every 5 minutes | 30 days |
| One point every 30 minutes | 3 years |

How to use it day to day: [Trends](../start/03-operation.md#trends) in the Getting Started Guide (FDX-HS-UM-006). Use it to check, for example, that the fans started when a temperature crossed its set point, or to
download the data after a long test. The page works over Ethernet without a Wi-Fi session (see
[Over Ethernet](../00-introduction.md#over-ethernet)). Times are those of the HS clock, in the time zone
shown under the **Trends** title.

![Trends page with three places on the chart](../images/trends-desktop.png)

## Top bar

| Element | Description |
|---------|-------------|
| Recorder state | Shown only when something is off: **Waiting** (the recorder just started), **Not recording**, **HS offline** or **Recorder offline**. A red or amber notice under the bar explains it. While all is well nothing is shown. |
| **Last poll** | How long ago the recorder last read the HS. |
| HS config button | The wrench. Opens the web application. Over Ethernet it turns on the Wi-Fi access point first, which takes a few seconds. |
| Theme button | Switches between the light and the dark theme. |

A notice also appears when the HS clock and the clock of your computer differ by more than a few
minutes: every recorded time comes from the HS clock.

## Choosing what to see

1. **Range**, at the top right: **1 h**, **3 h**, **6 h**, **24 h**, **7 d**, **30 d**, or **Custom**
   to enter a **From** and **To** date and time and press **Apply**. The fixed ranges always end now
   and move with time.

   ![Custom range: From and To](../images/trends-custom.png)

2. **Installation**: each equipment is drawn as a cabinet, with its locations as rows and its
   positions as columns, as labeled in [Labels](labels.md). Select a place to add it to the chart
   and select it again to remove it. Up to **7** places at a time; the counter shows how many are
   on the chart. A picked place takes the color of its line, so the map is also the legend of the
   chart. A place with a dashed border has nothing recorded in the range. Hover a place to see the
   tag that measured it.

## Temperatures

For each picked place, the chart draws the average temperature as a line over a faint band from the
minimum to the maximum of each point. The line breaks where nothing was recorded (the HS was off or
not reachable). Hover the chart to read every place at that moment, with the alarms then active.

![A night of three places with the current set point: Relay 1 on and the alarm active the whole range, and a short out-of-service spell of AB26](../images/trends-chart.png)

| Control | Action |
|---------|--------|
| Drag across the chart | Shows that span as the new range. |
| **Back** | Returns to the range you were on before dragging. |
| **Live** | Shown while the right edge of the chart follows the HS in real time. |
| **Download CSV** | Every recorded value of the places on the chart, over the range. |
| **Current alarm set points** | Draws the set point of each alarm that watches the picked places as a grey dashed line. They are the set points configured now; a note says when the configuration changed inside the range. |
| **Detail for support** | Adds charts used by FDX support: signal (RSSI) and quality of each tag, reader temperature and reader power. |

Under the chart, on the same time axis, one row for each relay and each alarm, and one for each
picked place that was out of service:

| Mark | Meaning |
|------|---------|
| Grey bar | Relay on. |
| Hatched bar | State unknown (nothing recorded). |
| Red bar | Alarm active. |
| Amber bar | Out of service, or the HS resting the reader to cool it. |
| Blue dashed line | HS restart. |
| Grey dashed line | Configuration change. |

## Events

Everything that happened in the range, newest first: relays switching, alarms raised and cleared,
sensors going out of service and back, HS restarts, configuration changes and reader cooling. Each
row shows the **Time**, **What** (with the color of its line when the place is on the chart), the
**Event** and **Where**. The table shows 50 rows at a time; the button under it (for example **Show 50 more of 120**) adds the next ones.
**Download CSV** downloads every event of the range.

![Events of the range, newest first](../images/trends-events.png)

> **NOTE:** With a very long range the page may draw only the first events and says so. Choose a
> shorter range, or use the CSV, which has them all.

## Support bundle

A file for FDX support, at the bottom of the page. FDX support tells you how to download it when
they need it.

## Messages

| Message | Meaning |
|---------|---------|
| **The HS is not set up yet** | No sensor has been recorded. Register the sensors in the web application with **Open the HS config**; they appear a few minutes after the HS starts measuring them. |
| **No places picked** | Select one or more places in the installation. |
| **Nothing recorded for these places in this range** | Choose another range or other places. |
