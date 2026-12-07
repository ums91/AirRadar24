from __future__ import annotations

import json
import os
import time
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parents[1]
WEB_DIR = BASE_DIR / "frontend"
AIRCRAFT_JSON = Path(os.getenv("AIRRADAR_AIRCRAFT_JSON", "/run/readsb/aircraft.json"))
RECEIVER_JSON = Path(os.getenv("AIRRADAR_RECEIVER_JSON", "/run/readsb/receiver.json"))
RANGE_KM = float(os.getenv("AIRRADAR_RANGE_KM", "300"))
STATION_LAT = float(os.getenv("AIRRADAR_STATION_LAT", "33.9871"))
STATION_LON = float(os.getenv("AIRRADAR_STATION_LON", "74.7742"))

app = FastAPI(title="AirRadar24 Local API", version="0.1.0")


def read_json(path: Path) -> dict[str, Any] | None:
    try:
        with path.open("r", encoding="utf-8") as handle:
            value = json.load(handle)
        return value if isinstance(value, dict) else None
    except (OSError, json.JSONDecodeError):
        return None


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "AirRadar24 Local API"}


@app.get("/api/aircraft")
def get_aircraft() -> JSONResponse:
    data = read_json(AIRCRAFT_JSON)
    receiver = read_json(RECEIVER_JSON)
    connected = bool(data and isinstance(data.get("aircraft"), list))
    payload = {
        "receiver_connected": connected,
        "receiver": receiver or {},
        "now": data.get("now") if data else None,
        "messages": data.get("messages", 0) if data else 0,
        "aircraft": data.get("aircraft", []) if data else [],
        "range_km": RANGE_KM,
        "station": {"name": "Srinagar Airport reference", "lat": STATION_LAT, "lon": STATION_LON},
        "server_time": time.time(),
    }
    return JSONResponse(payload, headers={"Cache-Control": "no-store"})


app.mount("/static", StaticFiles(directory=WEB_DIR), name="static")


@app.get("/")
def dashboard() -> FileResponse:
    return FileResponse(WEB_DIR / "index.html")
