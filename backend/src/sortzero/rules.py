from __future__ import annotations

from typing import Any

EPA_WARM_FACTORS: dict[str, float] = {
    "aluminum": 8.98,
    "cardboard": 3.14,
    "plastic_pet": 1.04,
    "glass": 0.28,
    "e_waste_battery": 1.62,
    "plastic_film": 1.02,
    "multi_material_cup": 0.72,
    "organic": 0.58,
}

CITIES: list[dict[str, Any]] = [
    {
        "id": "san_francisco",
        "name": "San Francisco",
        "country": "USA",
        "authority": "Recology SF (3-Stream Mandatory Ordinance)",
        "bin_labels": {
            "RECYCLE": "Blue Bin (Recycling)",
            "COMPOST": "Green Bin (Compost)",
            "LANDFILL": "Black Bin (Landfill)",
            "SPECIAL_DROP_OFF": "SF Hazardous / E-Waste Drop-Off",
        },
    },
    {
        "id": "nyc",
        "name": "New York City",
        "country": "USA",
        "authority": "DSNY Curbside Rules",
        "bin_labels": {
            "RECYCLE": "Blue/Green Mixed Paper & Metal/Glass/Plastic",
            "COMPOST": "Brown Bin (Curbside Composting)",
            "LANDFILL": "Trash (Black Bag)",
            "SPECIAL_DROP_OFF": "NYC SAFE Disposal / Retail Drop-Off",
        },
    },
    {
        "id": "tokyo",
        "name": "Tokyo (Shibuya)",
        "country": "Japan",
        "authority": "Shibuya Ward Resource Separation",
        "bin_labels": {
            "RECYCLE": "Resource Stream (PET / Cans / Clean Paper)",
            "COMPOST": "Burnable / Organics Stream",
            "LANDFILL": "Burnable / Non-Recyclable",
            "SPECIAL_DROP_OFF": "Battery & Small Appliance Collection Box",
        },
    },
    {
        "id": "hcmc",
        "name": "Ho Chi Minh City",
        "country": "Vietnam",
        "authority": "Law on Environmental Protection 2020 (3-Group)",
        "bin_labels": {
            "RECYCLE": "Nhóm 1: Rác Tái Chế (Recyclable)",
            "COMPOST": "Nhóm 2: Rác Thực Phẩm (Food/Organic)",
            "LANDFILL": "Nhóm 3: Rác Sinh Hoạt Khác (Residual)",
            "SPECIAL_DROP_OFF": "Điểm Thu Hồi Pin / Rác Nguy Hại",
        },
    },
]


def route_waste_bin(item_id: str, city_id: str, contamination_score: int) -> dict[str, Any]:
    score = max(0, min(100, int(contamination_score)))
    if item_id == "lithium_battery":
        return {
            "primary_bin": "SPECIAL_DROP_OFF",
            "contamination_alert": True,
            "reason": "Lithium-ion thermal runaway fire hazard — deliver to e-waste drop-off.",
        }
    if item_id == "plastic_film_bag":
        target = "SPECIAL_DROP_OFF" if city_id in {"san_francisco", "nyc"} else "LANDFILL"
        return {
            "primary_bin": target,
            "contamination_alert": True,
            "reason": "Soft plastic film tangles MRF sorting rollers — keep out of curbside blue bins.",
        }
    if item_id == "pizza_box":
        if score >= 55:
            target = "COMPOST" if city_id in {"san_francisco", "nyc"} else "LANDFILL"
            return {
                "primary_bin": target,
                "contamination_alert": True,
                "reason": "Heavy oil/grease soak detected on corrugated cardboard — tear clean lid to Recycle, route soiled bottom away from blue bin.",
            }
        return {
            "primary_bin": "RECYCLE",
            "contamination_alert": False,
            "reason": "Clean dry corrugated cardboard accepted in curbside recycling.",
        }
    if item_id == "coffee_cup":
        return {
            "primary_bin": "LANDFILL",
            "contamination_alert": score >= 35,
            "reason": "Poly-lined cup body is non-recyclable; separate cardboard sleeve (Recycle) and empty liquid.",
        }
    if item_id == "food_scraps":
        return {
            "primary_bin": "COMPOST",
            "contamination_alert": False,
            "reason": "Organic matter diverted to compost.",
        }
    return {
        "primary_bin": "RECYCLE",
        "contamination_alert": score >= 60,
        "reason": "Rinse residual liquid before placing in recycling." if score >= 60 else "Clean recyclable material.",
    }
