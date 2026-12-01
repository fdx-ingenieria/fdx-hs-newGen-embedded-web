# Labels

| | |
|---|---|
| **Route** | `/configuration/labels` |
| **Menu** | **Configuration > Labels** |

Labels are the names used to describe where each sensor is installed. There are three lists:

| List | Describes | Example |
|------|-----------|---------|
| **Equipment** | The piece of equipment | Panel 1, Machine 2 |
| **Location** | A part of the equipment | Upper section, Lower section |
| **Position** | A point on that part | Left, Center, Right |

Each name occupies a numbered **slot**. Sensors and alarms store the slot number, not the name,
so renaming a slot renames it everywhere at once (Overview, Sensors, Alarms).

![Labels view with the three lists side by side](../images/labels-desktop.png)

On a wide screen the three lists are shown side by side; on narrow screens each list is a tab,
with its count of named slots (for example **4/6**) and a red dot when it has duplicate names.
Above the lists, **A sensor reads like** previews how a sensor's place is shown, using the first
name of each list.

Each list has a fixed number of slots, set by the Modbus map of the device:

| List | Slots |
|------|-------|
| **Equipment** | 6 |
| **Location** | 6 |
| **Position** | 5 |

Next to each name you can see how many sensors (sensor icon) and alarms (bell) use that slot, or
**free** when nothing uses it. Use it to know what a change will affect before saving.

| Action | How |
|--------|-----|
| Rename a slot | Type in its field. Up to 20 characters; a counter appears when you get close. Leave it empty to mark the slot as unused. |
| Add a slot | Press **Add slot** under the list. The counter next to it shows the slots used out of the maximum; the button turns off when the list is full. |
| Remove a slot | Only the last slot of a list can be removed, with the remove button on its row. Middle slots cannot be removed because sensors and alarms refer to them by number; leave them empty instead. If the slot is in use, you are asked to confirm. |

A slot in use that is left empty is outlined in amber with the warning **Used by N sensors: they
will show no name**. Saving with such slots asks for confirmation.

The same name cannot be used twice in one list. Duplicated names are outlined in red, listed under
the list, and saving is blocked until you fix them.

While there are changes to save, a bar sticks to the bottom of the view:

- **Save labels**: stores the changes on the device.
- **Discard**: returns to the names stored on the device.
