# System: service settings

| | |
|---|---|
| **View** | [System](../components/system.md) |

Reveal the admin controls with the gesture on the **System** card: **Ctrl + Shift + double
click** anywhere on the card (computer) or **press and hold** the **System** title (touch).

![System view in admin mode with timers and the extra cards](../images/system-admin.png)

## Admin password and Restart service

In admin mode an **Admin** card appears at the top of the view. Type the admin password there once:
it unlocks the **Save** buttons of the **System** and **Inventory timing** cards.

| Control | Action |
|---------|--------|
| **Password** | Admin password, used by every **Save** of those cards and by **Restart service**. |
| **Restart service** | Restarts the HS application after a confirmation. The page disconnects for a few seconds. |

With a wrong password the page shows **Wrong password** under the button you pressed and nothing is
changed.

## Serial

| Field | Range | Description |
|-------|-------|-------------|
| **Serial** | Up to 8 characters | Serial number of the unit. It also names the Wi-Fi network and the address of the unit: serial 5000 gives the network `fdx-hs-5000` and the address `fdx-hs-5000.local`. |

**Save** in the **System** card saves the serial number only.

## Inventory timing

| Field | Range | Description |
|-------|-------|-------------|
| **Reader on (ms)** | 100 to 5000 | Time the reader transmits in each inventory cycle. |
| **Reader off (ms)** | 100 to 60000 | Rest time between inventory cycles. Longer rests keep the reader cooler at hot sites. |
| **Measure period (s)** | 1 to 3600 | How often the collected readings become a new measurement (temperatures, alarms, Modbus). |

Rules checked on screen:

- The **Measure period** must be at least **Reader on + Reader off** (one full inventory cycle
  per measurement). An amber message shows when this is not met and **Save** stays disabled.
- With [Out-of-service sensors](../components/system.md#out-of-service-sensors) set to **With a timeout**, the **Measure period** cannot be
  longer than that timeout. An amber message shows when this is not met and **Save** stays
  disabled: raise the timeout first.
- A blue recommendation appears when the measure period is below **1.5 times** (ideally 2 times)
  **Reader on + Reader off**. Saving is allowed, but a tight window may collect fewer than two
  readings and mark sensors as out of service by mistake.

**Save** in this card saves these three fields only.

## Installation mode (Manual / Auto)

![Operating mode and Modbus cards in admin mode](../images/system-admin-cards.png)

Selects the operating mode of the unit. Despite its name, this card is not the
[Installation](installation.md) tool.

| Mode | Use |
|------|-----|
| **Manual** | Normal installations. Only the sensors you register in [Sensors](../components/sensors.md) are processed. |
| **Auto** | Sensor groups are registered automatically per antenna and followed as they change. |

**Current** shows the active mode. To change it, type the admin password in this card's own
**Password** field and press **Switch to Auto** or **Switch to Manual**. The change applies
immediately.
