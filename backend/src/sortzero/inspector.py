from __future__ import annotations

import io
import math
import os
from typing import Any

from PIL import Image

from sortzero.rules import route_waste_bin


def analyze_image_bytes(image_bytes: bytes, material: str = "cardboard") -> dict[str, Any]:
    """Deterministic Pillow pixel contamination inspection (runs 100% offline with zero API cost)."""
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img.thumbnail((192, 192))
    w, h = img.size
    pixels = img.load()

    x0, x1 = int(w * 0.1), max(int(w * 0.1) + 1, int(w * 0.9))
    y0, y1 = int(h * 0.1), max(int(h * 0.1) + 1, int(h * 0.9))

    sampled = 0
    dark_warm = 0
    grease_patch = 0
    specular = 0
    sum_lum = 0.0
    sum_lum_sq = 0.0

    for y in range(y0, y1):
        for x in range(x0, x1):
            r, g, b = pixels[x, y]
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            sum_lum += lum
            sum_lum_sq += lum * lum
            sampled += 1

            max_c = max(r, g, b)
            min_c = min(r, g, b)
            sat = 0.0 if max_c == 0 else (max_c - min_c) / max_c

            if 25 <= lum <= 125 and r > g >= b and sat >= 0.35:
                dark_warm += 1
                if lum <= 105 and (r - b) >= 35:
                    grease_patch += 1
            if lum > 240 and sat < 0.08:
                specular += 1

    denom = max(1, sampled)
    mean_lum = sum_lum / denom
    std_lum = math.sqrt(max(0.0, (sum_lum_sq / denom) - (mean_lum * mean_lum)))

    dark_ratio = dark_warm / denom
    grease_ratio = grease_patch / denom
    glare_ratio = specular / denom

    score = 6.0
    signals: list[str] = []
    if material in {"cardboard", "multi_material_cup"}:
        score += grease_ratio * 220.0 + dark_ratio * 85.0
        if std_lum > 32.0 and dark_ratio > 0.1:
            score += 18.0
            signals.append("Luminance variance indicates oil saturation on fiber")
        if grease_ratio > 0.14:
            signals.append(f"Dark amber grease patch spans ~{round(grease_ratio * 100)}% of surface")
    elif material == "plastic_film":
        score = max(62.0, score + dark_ratio * 90.0)
        signals.append("Flexible LDPE film tangles curbside MRF screens")
    elif material == "e_waste_battery":
        score = 95.0
        signals.append("Hazardous lithium-ion battery")
    elif material == "organic":
        score = 12.0
        signals.append("Organic biodegradable waste")
    else:
        score += dark_ratio * 140.0 + max(0.0, glare_ratio - 0.15) * 90.0
        if dark_ratio > 0.18:
            signals.append("Residual opaque food/liquid detected")

    clamped = max(0, min(100, int(round(score))))
    if not signals:
        signals.append("Clean uniform surface" if clamped < 30 else "Moderate residue detected")

    return {
        "contamination_score": clamped,
        "grease_ratio": round(grease_ratio, 3),
        "dark_stain_ratio": round(dark_ratio, 3),
        "moisture_glare_ratio": round(glare_ratio, 3),
        "signals": signals,
    }


def deep_inspect_image(
    image_bytes: bytes,
    city_id: str,
    item_id: str,
    material_hint: str,
) -> dict[str, Any]:
    pixel_res = analyze_image_bytes(image_bytes, material=material_hint)
    routing = route_waste_bin(item_id, city_id, pixel_res["contamination_score"])
    engine = "pillow_pixel_analyzer"

    gemini_note = ""
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if api_key:
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=api_key)
            model = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
            resp = client.models.generate_content(
                model=model,
                contents=[
                    types.Part.from_bytes(data=image_bytes, mime_type="image/png"),
                    (
                        f"Inspect this waste item for recycling in {city_id}. In 2 concise sentences, "
                        "state its materials/resin code, any visible grease/liquid contamination, and exact prep step."
                    ),
                ],
            )
            gemini_note = (resp.text or "").strip()
            if gemini_note:
                engine = f"pillow+{model}"
        except Exception:
            gemini_note = ""

    return {
        "engine": engine,
        "city_id": city_id,
        "item_id": item_id,
        "material": material_hint,
        "contamination_score": pixel_res["contamination_score"],
        "grease_ratio": pixel_res["grease_ratio"],
        "signals": pixel_res["signals"],
        "primary_bin": routing["primary_bin"],
        "contamination_alert": routing["contamination_alert"],
        "reason": routing["reason"],
        "gemini_vision_note": gemini_note,
    }
