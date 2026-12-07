# Receiver setup notes

## Scope

AirRadar24 consumes JSON output produced by a local ADS-B decoder such as readsb. It is designed for receive-only aircraft transponder data (ADS-B / Mode S). It does not implement ATC voice reception, transmission, decryption, or rebroadcasting.

## Legal check before connecting the receiver

India regulates radio equipment and wireless reception. The Department of Telecommunications publishes the Indian Wireless Telegraphy Act, 1933 and related rules, including rules concerning wireless receiving apparatus. Do not assume that an RTL-SDR dongle or a particular reception use is exempt. Before operating the dongle in Srinagar/Jammu and Kashmir, obtain confirmation from the competent DoT/WPC authority on whether possession and the intended receive-only ADS-B use require an authorisation or are otherwise permitted under current law.

Official starting points:
- DoT Wireless Planning & Coordination: https://www.dot.gov.in/
- Indian Wireless Telegraphy Act, 1933: https://eservices.dot.gov.in/sites/default/files/2024-11/The_Indian_Wireless_Act%2C_1933.pdf

This repository is software documentation, not legal advice or an authorisation.

## Hardware and decoder

Only after the required permission/confirmation is in place:
1. Use an RTL-SDR USB receiver and a suitable 1090 MHz ADS-B antenna.
2. Install a maintained readsb build using its official project documentation and the package instructions for your operating system.
3. Configure readsb to use the RTL-SDR device and write its JSON output to a local directory (commonly /run/readsb on Linux).
4. Confirm that aircraft.json and receiver.json are being updated locally.
5. Set AIRRADAR_AIRCRAFT_JSON and AIRRADAR_RECEIVER_JSON to the actual paths.
6. Start AirRadar24 on the same computer as the decoder.

The readsb JSON contract is documented here: https://github.com/wiedehopf/readsb/blob/dev/README-json.md

Do not expose the decoder's raw TCP ports or the local API to the public internet. Keep the backend bound to 127.0.0.1.

## Limitations

- ADS-B is not a complete picture of all aircraft. Aircraft without transmitting/visible ADS-B position data may not appear.
- Reception depends on antenna placement, line of sight, terrain, RF noise, receiver quality and aircraft transmissions.
- The 300 km display filter is a software filter around the Srinagar Airport reference point, not a guaranteed receiver range.
- The map uses OpenStreetMap tiles and therefore needs internet access; locally received aircraft data does not.
- The display is for hobbyist situational awareness only. Never use it for navigation, separation, dispatch, or other operational aviation decisions.
