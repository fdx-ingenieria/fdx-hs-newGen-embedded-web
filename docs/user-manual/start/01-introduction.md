# Before you start

## About this guide

This guide covers the commissioning of a new FDX-HS-CM, hereafter the HS, and the information
required for its routine operation: the measurement principle, the meaning of the read quality, the
effect of the reader power, the behavior of the alarms when a sensor stops responding, and the
actions to take in less frequent situations.

This guide complements the other product manuals. Each view of the web application is described in
detail in the Web Application User Manual (FDX-HS-UM-004); mounting, wiring and technical data are
covered in the FDX-HS-CM User Manual (FDX-HS-UM-002).

> **NOTE:** This guide applies to firmware 3.6 and web application 1.5 or later. The versions
> installed on the unit are shown at the bottom of the side menu (**FW**, **WA**, **MB**).

## How the HS works

- Passive wireless RFID temperature **sensors**, without batteries, are fixed on the points to be
  monitored.
- The HS **reader** energizes and reads the sensors through its **antennas** (up to four).
- The reader operates in short read bursts. The readings collected during one **measure period**
  (2 minutes, unless FDX configured a different value for the site) are processed into **one
  temperature per sensor**. All other functions run once per measure period: alarm evaluation,
  relay control, and the update of the Modbus registers and of the Trends page.
- **Alarms** compare these temperatures with the configured set points and control **Relay 1** or
  **Relay 2**. A third relay, **System**, reports the health of the HS itself to the control system.
- The **web application** is used to configure the unit and to monitor it in real time; the
  **Trends** page stores the history of every temperature, relay and alarm. Measurement, alarm
  evaluation, recording and Modbus publication continue whether or not a user is connected.

> **NOTE:** **Higher read power does not necessarily improve reading.** The reader leaves the
> factory at its maximum power (30 dBm). In compact cabinets, with many sensors close to each other
> or with surrounding metal, this power level can degrade the response of the sensors and increases
> the reader temperature. Reducing it by a few dB frequently improves the number and reliability of
> the sensors read. See [Read power and heat](03-operation.md#read-power-and-heat).

![The Overview: summary cards, relay panel and the sensors of one equipment](../images/overview-desktop.png)

> **NOTE:** Since the HS measures once per measure period, most configuration changes (a new
> sensor, a new set point, a new alarm) take effect **on the next measurement**, not immediately.
> The Overview shows **Next reading in N s** to indicate the remaining time.

## Security of the unit

The HS is designed for installation in industrial cabinets without becoming an access point to the
plant network.

| Topic | Implementation |
|-------|----------------|
| Wi-Fi | The access point is **off** during normal operation. It is turned on only by pressing the button on the unit or by a request over Ethernet (the HS config wrench on the Trends page), and it turns off automatically after 60 minutes. The network is encrypted (WPA2) and requires the password supplied by FDX. |
| Ethernet | Fixed address `192.168.20.1`. The port acts as a DHCP server for the connected computer; it is intended for a direct connection, not for a plant network. It serves the Trends page, from which the web application can also be opened to configure the unit: the HS config wrench first starts a Wi-Fi session, since the web application is only served during a session. |
| Internet | The HS does not connect to the internet and does not send data to FDX or to any cloud service. Its data is read only by the Modbus master and **viewed** in the web application and the Trends page, which the unit serves **locally** to the connected computer. |
| Network services | The unit accepts only the connections it requires: the web pages, the address service (DHCP) for the connected computer, the network name service (mDNS) and FDX maintenance access. Maintenance access is authenticated with personal cryptographic keys, not with shared passwords. |
| USB and serial ports | USB storage devices are not accepted. The serial service port only outputs diagnostic messages and provides no access to the system. |
| Fail-safe outputs | If the HS application stops for any reason, the three relays are released, which is the same state as a power loss. The **System** relay then signals a fault to the control system, so that a stopped unit is never reported as healthy. |
