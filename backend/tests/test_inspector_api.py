from __future__ import annotations

import io
from PIL import Image
from fastapi.testclient import TestClient


def _png_bytes(color: tuple[int, int, int], center_stain: tuple[int, int, int] | None = None) -> bytes:
    img = Image.new("RGB", (96, 96), color)
    if center_stain:
        for y in range(20, 76):
            for x in range(20, 76):
                img.putpixel((x, y), center_stain)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_rules_and_health_endpoints() -> None:
    from sortzero.app import create_app

    client = TestClient(create_app())
    assert client.get("/api/health").status_code == 200
    rules = client.get("/api/rules").json()
    assert len(rules["cities"]) == 4
    sf = client.get("/api/rules/san_francisco").json()
    assert sf["id"] == "san_francisco"


def test_inspect_endpoint_detects_grease_contamination_offline() -> None:
    from sortzero.app import create_app

    client = TestClient(create_app())
    greasy_png = _png_bytes((215, 186, 146), center_stain=(82, 50, 20))
    resp = client.post(
        "/api/inspect",
        data={"city_id": "san_francisco", "material_hint": "cardboard", "item_id": "pizza_box"},
        files={"image": ("pizza.png", greasy_png, "image/png")},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["contamination_score"] >= 55
    assert body["primary_bin"] == "COMPOST"
    assert body["contamination_alert"] is True


def test_audit_report_generates_epa_warm_markdown() -> None:
    from sortzero.app import create_app

    client = TestClient(create_app())
    resp = client.post(
        "/api/audit/report",
        json={
            "facility_name": "Campus Hall B",
            "city_id": "san_francisco",
            "scans": [
                {"item_label": "Aluminum Can", "material": "aluminum", "primary_bin": "RECYCLE", "weight_kg": 0.015, "contamination_prevented": False},
                {"item_label": "Greasy Pizza Box", "material": "cardboard", "primary_bin": "COMPOST", "weight_kg": 0.35, "contamination_prevented": True},
            ],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "Campus Hall B" in data["markdown"]
    assert "EPA WARM" in data["markdown"]
    assert data["summary"]["contaminated_batches_saved"] == 1
