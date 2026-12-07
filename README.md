# AirRadar24 — Srinagar ADS-B Radar

A local-first aviation monitoring dashboard for the Srinagar region. It reads receive-only ADS-B / Mode S aircraft data from a locally operated RTL-SDR + readsb station and displays aircraft positions, altitude, speed, heading, callsign and receiver statistics.

**This project does not receive ATC voice communications, transmit radio signals, decrypt communications, or rebroadcast aircraft data.** It is not an aviation safety or navigation system.

## Current architecture

- Receiver: RTL-SDR USB and a suitable 1090 MHz antenna (hardware operation is gated on legal confirmation).
- Decoder: readsb-compatible decoder writing aircraft.json and receiver.json.
- Backend: FastAPI reads the local decoder JSON files and serves the dashboard.
- Frontend: responsive dark aviation dashboard with Leaflet map, aircraft list, search, selected-aircraft details and receiver status.
- Runtime: local computer / Raspberry Pi. GitHub stores source and runs basic validation; GitHub Actions cannot access a USB SDR connected to your computer.

## Legal and privacy boundary

India has rules governing wireless equipment and wireless receiving apparatus. The DoT publishes the Indian Wireless Telegraphy Act, 1933 and related subordinate rules. Do not assume that possession or operation of an RTL-SDR for ADS-B reception is exempt. **Before connecting/operating the receiver in Srinagar/Jammu and Kashmir, confirm the current authorisation requirements with the competent DoT/WPC authority.** The project intentionally excludes ATC voice monitoring and any transmission.

The dashboard is local-first: it reads files on the same computer and does not upload your receiver feed. Do not expose the FastAPI service or decoder ports to the public internet.

## Run the dashboard (backend only)

Requires Python 3.10+.

~~~bash
git clone https://github.com/ums91/AirRadar24.git
cd AirRadar24
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --host 127.0.0.1 --port 8000
~~~

Open http://127.0.0.1:8000. If the decoder is not running or its JSON files are absent, the interface will clearly show Receiver Offline. No aircraft are fabricated for demonstration.

## Connect readsb after legal confirmation

Install a maintained readsb build using the official project documentation and the package instructions for your OS. Configure it for your RTL-SDR and enable JSON output. The default paths in .env.example are /run/readsb/aircraft.json and /run/readsb/receiver.json; update them to match your actual installation.

Example with custom paths:

~~~bash
export AIRRADAR_AIRCRAFT_JSON=/path/to/readsb/aircraft.json
export AIRRADAR_RECEIVER_JSON=/path/to/readsb/receiver.json
uvicorn backend.main:app --host 127.0.0.1 --port 8000
~~~

See [Receiver setup and legal notes](docs/RECEIVER_SETUP.md).

## Dashboard features

- Live local aircraft list and map refresh (5-second polling).
- Aircraft callsign / ICAO search.
- Selected aircraft details: altitude, ground speed, heading, squawk, range and last-seen age.
- Receiver state, message count and data age.
- Srinagar reference point and configurable 300 km display filter.
- Responsive desktop and mobile layouts.

## Data interpretation

ADS-B coverage is incomplete. Targets can be absent or have missing position/callsign/altitude fields. Terrain, antenna placement, line of sight, RF interference, receiver settings and aircraft equipment affect reception. The 300 km setting is a map filter, not a promised reception radius.

## Data sources and references

- [readsb JSON output format](https://github.com/wiedehopf/readsb/blob/dev/README-json.md)
- [readsb project](https://github.com/wiedehopf/readsb)
- [OpenSky Network API documentation](https://openskynetwork.github.io/opensky-api/rest.html) — optional public data source for a future separately labelled mode; use only within its terms and rate limits.
- [DoT / WPC](https://www.dot.gov.in/)
- [Indian Wireless Telegraphy Act, 1933](https://eservices.dot.gov.in/sites/default/files/2024-11/The_Indian_Wireless_Act%2C_1933.pdf)

## Development

~~~bash
python -m py_compile backend/main.py
~~~

GitHub Actions runs basic backend syntax and frontend-file checks on pushes and pull requests.
