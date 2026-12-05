import json
from pathlib import Path
from typing import Any, Dict


def _read_demo_data() -> Dict[str, Any]:
    adjacent_file = Path(__file__).with_name("demo_data.json")
    project_file = (
        Path(__file__).resolve().parents[1]
        / "frontend"
        / "src"
        / "data"
        / "demo_data.json"
    )
    data_file = adjacent_file if adjacent_file.is_file() else project_file
    if not data_file.is_file():
        raise FileNotFoundError("The bundled HimPrahari demo dataset was not found.")

    with data_file.open("r", encoding="utf-8") as source:
        data = json.load(source)
    if not isinstance(data, dict) or data.get("is_demo") is not True:
        raise ValueError("The HimPrahari data file must identify itself as a demo dataset.")
    return data


class HimPrahariService:
    @staticmethod
    def health_check() -> str:
        return "HimPrahari backend is running successfully!"

    @staticmethod
    def get_project_info() -> str:
        return "HimPrahari - Mountain Safety Intelligence System"

    @staticmethod
    def get_weather() -> str:
        """Return bundled illustrative weather values as JSON; no live feed is queried."""
        data = _read_demo_data()
        return json.dumps(data["weather"], ensure_ascii=False)

    @staticmethod
    def get_demo_warnings() -> str:
        """Return simulated warning cards, not official weather alerts."""
        data = _read_demo_data()
        return json.dumps(data["warnings"], ensure_ascii=False)

    @staticmethod
    def get_community_data() -> str:
        """Return bundled illustrative community records as JSON."""
        data = _read_demo_data()
        return json.dumps(data["community"], ensure_ascii=False)
