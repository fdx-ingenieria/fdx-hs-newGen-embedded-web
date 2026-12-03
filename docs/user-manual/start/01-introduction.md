# Before you start

## About this guide

This guide takes you from a new FDX-HS-CM, called the HS in this guide, to a unit that monitors
your equipment, and explains the few things you need to know to run it day to day: how it
measures, what the read quality means, why the reader power matters, how alarms behave when a
sensor stops answering, and what to do in the less common situations.

It does not replace the other manuals. Each view of the web application is described field by
field in the Web Application User Manual (FDX-HS-UM-004); mounting, wiring and technical data are
in the FDX-HS-CM User Manual (FDX-HS-UM-002).

> **NOTE:** This guide describes firmware 3.6 and web application 1.5 or later. The versions of
> your unit are at the bottom of the side menu (**FW**, **WA**, **MB**).

## How the HS works

- Wireless, battery-free RFID temperature **sensors** are fixed on the points you want to watch.
- The HS **reader** powers them and reads them through its **antennas** (up to four).
- The reader works in short bursts. All the readings collected during one **measure period**
  (2 minutes unless FDX set another value for your site) are averaged into **one temperature per
  sensor**. Everything else happens once per measure period: alarms are evaluated, relays are
  driven, Modbus registers and the Trends page are updated.
- **Alarms** compare those temperatures with your set points and drive **Relay 1** or **Relay 2**.
  A third relay, **System**, tells your control system that the HS itself is healthy.
- The **web application** is for configuring and watching the unit live; the **Trends** page keeps
  the history of every temperature, relay and alarm. The HS measures, alarms, records and publishes
  Modbus whether or not anybody is connected.

> **NOTE:** **More power is not always better.** The reader leaves the factory at its maximum
> power (30 dBm). In compact cabinets, with many sensors close together or with metal around them,
> that much power can make the sensors answer worse, and it heats the reader. Lowering it a few dB
> often reads more sensors, more reliably. See [Read power and heat](03-operation.md#read-power-and-heat).

![The Overview: summary cards, relay panel and the sensors of one equipment](../images/overview-desktop.png)

> **NOTE:** Because the HS measures once per measure period, almost every change you make (a new
> sensor, a new set point, a new alarm) shows its effect **on the next measurement**, not at once.
> The Overview shows **Next reading in N s** so you know how long to wait.

## Security of the unit

The HS is designed to sit in an industrial cabinet without becoming a door into your plant.

| Topic | How the HS handles it |
|-------|-----------------------|
| Wi-Fi | The access point is **off** in normal operation. It turns on only when someone presses the button on the unit, or asks for it over Ethernet (the HS config wrench on the Trends page). It turns itself off after 60 minutes. The network is encrypted (WPA2) and needs the password supplied by FDX. |
| Ethernet | Fixed address `192.168.20.1`. The port works as a DHCP server for the computer connected to it, so it is meant for a direct connection, not for a plant network. It opens the Trends page, and from there you can also open the web application to configure the unit: the HS config wrench turns on a Wi-Fi session first, because the web application is only served during one. |
| Internet | The HS does not connect to the internet and never sends data to FDX or to any cloud service. Its data is only read by your master over Modbus, and **viewed** in the web application and the Trends page, which the unit serves **locally** to the computer connected to it. |
| Network services | The unit accepts only the connections it needs: the web pages, the address service (DHCP) for the computer connected to it, the network name service (mDNS) and FDX maintenance access. Maintenance access uses personal cryptographic keys, not shared passwords. |
| USB and serial ports | USB memory sticks are not accepted. The serial service port only outputs diagnostic messages; it does not give access to the system. |
| Fail-safe outputs | If the HS application stops for any reason, all three relays are released, the same state as a power loss. The **System** relay then signals a fault to your control system, so a stopped unit never looks healthy. |
