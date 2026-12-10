from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from sortzero.inspector import deep_inspect_image
from sortzero.rules import CITIES, EPA_WARM_FACTORS


class AuditScanInput(BaseModel):
    item_label: str
    material: str
    primary_bin: str
    weight_kg: float = Field(ge=0.0, default=0.05)
    contamination_prevented: bool = False


class AuditReportRequest(BaseModel):
    facility_name: str = "Pilot Recycling Station"
    city_id: str = "san_francisco"
    scans: list[AuditScanInput] = Field(default_factory=list)


def create_app() -> FastAPI:
    app = FastAPI(title="SortZero Deep Inspector API", version="1.0.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://127.0.0.1:5173", "http://localhost:5173", "*"],
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/health")
    def health() -> dict[str, Any]:
        return {"status": "ok", "service": "sortzero-deep-inspector"}

    @app.get("/api/rules")
    def list_rules() -> dict[str, Any]:
        return {"cities": CITIES, "epa_warm_factors_kg_co2e_per_kg": EPA_WARM_FACTORS}

    @app.get("/api/rules/{city_id}")
    def get_city_rule(city_id: str) -> dict[str, Any]:
        for c in CITIES:
            if c["id"] == city_id:
                return c
        raise HTTPException(status_code=404, detail="Unknown city_id")

    @app.post("/api/inspect")
    async def inspect_upload(
        image: UploadFile = File(...),
        city_id: str = Form("san_francisco"),
        item_id: str = Form("pizza_box"),
        material_hint: str = Form("cardboard"),
    ) -> dict[str, Any]:
        raw = await image.read()
        if not raw:
            raise HTTPException(status_code=400, detail="Empty image upload")
        return deep_inspect_image(
            image_bytes=raw,
            city_id=city_id,
            item_id=item_id,
            material_hint=material_hint,
        )

    @app.post("/api/audit/report")
    def generate_audit_report(req: AuditReportRequest) -> dict[str, Any]:
        total_items = len(req.scans)
        diverted_kg = sum(s.weight_kg for s in req.scans if s.primary_bin != "LANDFILL")
        prevented = sum(1 for s in req.scans if s.contamination_prevented)
        protected_batch_kg = prevented * 18.0
        co2e_kg = sum(
            s.weight_kg * EPA_WARM_FACTORS.get(s.material, 1.0)
            for s in req.scans
            if s.primary_bin != "LANDFILL"
        ) + (prevented * 0.25 * 18.0 * 2.15 * 0.05)

        summary = {
            "facility_name": req.facility_name,
            "city_id": req.city_id,
            "total_items": total_items,
            "diverted_kg": round(diverted_kg, 3),
            "contaminated_batches_saved": prevented,
            "protected_recycling_batch_kg": round(protected_batch_kg, 1),
            "co2e_saved_kg": round(co2e_kg, 3),
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }

        md = (
            f"# SortZero Waste Contamination Audit — {req.facility_name}\n\n"
            f"- **Municipality Profile:** `{req.city_id}`\n"
            f"- **Items Inspected:** {total_items}\n"
            f"- **Waste Diverted from Landfill:** {summary['diverted_kg']} kg\n"
            f"- **Contamination Events Intercepted:** {prevented} (~{summary['protected_recycling_batch_kg']} kg of clean blue-bin batches protected)\n"
            f"- **Estimated GHG Reduction (US EPA WARM v16):** **{summary['co2e_saved_kg']} kg CO2e**\n"
        )
        return {"summary": summary, "markdown": md}

    return app


app = create_app()
