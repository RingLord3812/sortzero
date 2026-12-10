import type {
  BinType,
  CityId,
  CityProfile,
  DisposalDecision,
  MaterialComponent,
  MaterialType,
  WasteItemId,
} from "./types";

export const CITIES: CityProfile[] = [
  {
    id: "san_francisco",
    name: "San Francisco",
    country: "USA",
    authority: "Recology SF (3-Stream Mandatory Ordinance)",
    binLabels: {
      RECYCLE: "Blue Bin (Recycling)",
      COMPOST: "Green Bin (Compost)",
      LANDFILL: "Black Bin (Landfill)",
      SPECIAL_DROP_OFF: "SF Hazardous / E-Waste Drop-Off",
    },
    localNote: "Greasy cardboard & food-soiled paper belong in Green Compost; plastic film tangles MRF sorters.",
  },
  {
    id: "nyc",
    name: "New York City",
    country: "USA",
    authority: "DSNY Curbside Rules",
    binLabels: {
      RECYCLE: "Blue/Green Mixed Paper & Metal/Glass/Plastic",
      COMPOST: "Brown Bin (Curbside Composting)",
      LANDFILL: "Trash (Black Bag)",
      SPECIAL_DROP_OFF: "NYC SAFE Disposal / Retail Drop-Off",
    },
    localNote: "Keep rigid plastics, metal & glass separate from clean paper; heavily oil-soaked pizza bottoms go to Brown Compost or Trash.",
  },
  {
    id: "tokyo",
    name: "Tokyo (Shibuya)",
    country: "Japan",
    authority: "Shibuya Ward Resource Separation",
    binLabels: {
      RECYCLE: "Resource Stream (PET / Cans / Clean Paper)",
      COMPOST: "Burnable / Organics Stream",
      LANDFILL: "Burnable / Non-Recyclable",
      SPECIAL_DROP_OFF: "Battery & Small Appliance Collection Box",
    },
    localNote: "PET bottles MUST have cap and label peeled off separately, rinsed, and flattened.",
  },
  {
    id: "hcmc",
    name: "Ho Chi Minh City",
    country: "Vietnam",
    authority: "Law on Environmental Protection 2020 (3-Group)",
    binLabels: {
      RECYCLE: "Nhóm 1: Rác Tái Chế (Recyclable)",
      COMPOST: "Nhóm 2: Rác Thực Phẩm (Food/Organic)",
      LANDFILL: "Nhóm 3: Rác Sinh Hoạt Khác (Residual)",
      SPECIAL_DROP_OFF: "Điểm Thu Hồi Pin / Rác Nguy Hại (Vietnam Recycles)",
    },
    localNote: "Separate clean recyclables (PET, cans, dry cardboard) from wet food waste so informal & municipal recovery stays uncontaminated.",
  },
];

export interface ItemCatalogEntry {
  id: WasteItemId;
  label: string;
  material: MaterialType;
  resinCode: string;
  estimatedWeightKg: number;
  cocoAliases: string[];
}

export const ITEM_CATALOG: Record<WasteItemId, ItemCatalogEntry> = {
  pet_bottle: {
    id: "pet_bottle",
    label: "PET Beverage Bottle (#1)",
    material: "plastic_pet",
    resinCode: "#1 PET",
    estimatedWeightKg: 0.028,
    cocoAliases: ["bottle", "wine glass"],
  },
  pizza_box: {
    id: "pizza_box",
    label: "Corrugated Pizza Box",
    material: "cardboard",
    resinCode: "PAP 20",
    estimatedWeightKg: 0.35,
    cocoAliases: ["pizza", "book", "suitcase", "laptop"],
  },
  coffee_cup: {
    id: "coffee_cup",
    label: "Multi-Material Takeout Coffee Cup",
    material: "multi_material_cup",
    resinCode: "PAP + #5 PP + LDPE",
    estimatedWeightKg: 0.022,
    cocoAliases: ["cup"],
  },
  aluminum_can: {
    id: "aluminum_can",
    label: "Aluminum Beverage Can",
    material: "aluminum",
    resinCode: "ALU 41",
    estimatedWeightKg: 0.015,
    cocoAliases: ["can", "vase"],
  },
  lithium_battery: {
    id: "lithium_battery",
    label: "Lithium-Ion Battery / E-Waste Cell",
    material: "e_waste_battery",
    resinCode: "Li-Ion UN3481",
    estimatedWeightKg: 0.048,
    cocoAliases: ["cell phone", "remote", "mouse", "keyboard"],
  },
  plastic_film_bag: {
    id: "plastic_film_bag",
    label: "Soft LDPE Plastic Film Bag (#4)",
    material: "plastic_film",
    resinCode: "#4 LDPE Film",
    estimatedWeightKg: 0.008,
    cocoAliases: ["handbag", "backpack"],
  },
  glass_jar: {
    id: "glass_jar",
    label: "Clear Glass Food Jar",
    material: "glass",
    resinCode: "GL 70",
    estimatedWeightKg: 0.24,
    cocoAliases: ["bowl"],
  },
  food_scraps: {
    id: "food_scraps",
    label: "Organic Food Scraps",
    material: "organic",
    resinCode: "ORG",
    estimatedWeightKg: 0.18,
    cocoAliases: ["banana", "apple", "orange", "broccoli", "sandwich", "donut", "cake"],
  },
};

export function getCityProfile(cityId: CityId): CityProfile {
  return CITIES.find((c) => c.id === cityId) ?? CITIES[0];
}

export function mapCocoLabelToWasteItem(cocoClass: string): WasteItemId | null {
  const low = cocoClass.toLowerCase().trim();
  for (const entry of Object.values(ITEM_CATALOG)) {
    if (entry.cocoAliases.includes(low)) {
      return entry.id;
    }
  }
  return null;
}

const IMAGENET_KEYWORD_MAP: Array<[WasteItemId, string[]]> = [
  ["lithium_battery", ["battery", "cellular telephone", "mobile phone", "ipod", "remote control", "power bank", "laptop", "hard disc", "circuit", "modem", "charger"]],
  ["plastic_film_bag", ["plastic bag", "shopping bag", "trash bag", "grocery bag", "mailbag", "plastic wrap", "cellophane"]],
  ["pizza_box", ["pizza", "carton", "cardboard", "book jacket", "binder", "comic book", "packet", "crate", "hamper", "box", "envelope", "paper towel"]],
  ["coffee_cup", ["coffee mug", "espresso", "cup", "cappuccino", "measuring cup"]],
  ["aluminum_can", ["soda can", "tin", "can opener", "aerosol", "beer can", "oil filter", "ashcan", "hair spray", "cocktail shaker", "milk can"]],
  ["glass_jar", ["beer bottle", "wine bottle", "pill bottle", "whiskey jug", "saltshaker", "salt shaker", "jar", "beaker", "glass", "pitcher", "perfume", "goblet", "vase"]],
  ["pet_bottle", ["water bottle", "pop bottle", "soda bottle", "water jug", "nipple", "lotion", "soap dispenser"]],
  ["food_scraps", ["banana", "apple", "orange", "lemon", "broccoli", "sandwich", "bagel", "doughnut", "burrito", "hotdog", "cucumber", "mushroom", "strawberry", "pineapple"]],
];

export function mapImageNetLabelToWasteItem(label: string): WasteItemId | null {
  const low = label.toLowerCase().trim();
  for (const [itemId, keywords] of IMAGENET_KEYWORD_MAP) {
    if (keywords.some((kw) => low.includes(kw))) {
      return itemId;
    }
  }
  return null;
}

export function evaluateDisposalDecision(params: {
  itemId: WasteItemId;
  cityId: CityId;
  contaminationScore: number;
}): DisposalDecision {
  const { itemId, cityId } = params;
  const score = Math.max(0, Math.min(100, Math.round(params.contaminationScore)));
  const item = ITEM_CATALOG[itemId];
  const city = getCityProfile(cityId);

  let primaryBin: BinType = "RECYCLE";
  let contaminationAlert = false;
  let contaminationReason = "Clean surface detected — safe for single-stream recovery.";
  let prepSteps: string[] = [];
  let components: MaterialComponent[] = [];
  let hazardWarning: string | undefined;

  switch (itemId) {
    case "pet_bottle": {
      if (score >= 60) {
        contaminationAlert = true;
        contaminationReason = "Heavy liquid or food residue detected inside PET bottle — can ruin paper stream in single-stream trucks.";
        primaryBin = "RECYCLE";
        prepSteps =
          cityId === "tokyo"
            ? [
                "Empty all remaining liquid completely and rinse for 3 seconds.",
                "Peel off plastic wrapper label and unscrew cap (separate plastic stream in Tokyo).",
                "Crush bottle flat before placing in PET Resource bin.",
              ]
            : [
                "Empty remaining liquid completely and quick-rinse for 3 seconds.",
                "Shake dry and re-attach cap so small caps aren't lost at MRF screens.",
                `Place clean bottle in ${city.binLabels.RECYCLE}.`,
              ];
      } else {
        primaryBin = "RECYCLE";
        prepSteps =
          cityId === "tokyo"
            ? [
                "Remove cap and plastic sleeve label (Shibuya 3-part PET rule).",
                "Quick rinse, drain, and flatten.",
              ]
            : [
                "Ensure bottle is empty and dry; keep cap screwed on.",
                `Drop directly into ${city.binLabels.RECYCLE}.`,
              ];
      }
      components = [
        {
          name: "PET Bottle Body",
          resinOrCode: "#1 PET",
          bin: "RECYCLE",
          action: "Empty & crush",
        },
        {
          name: "HDPE/PP Bottle Cap",
          resinOrCode: "#2 / #5",
          bin: cityId === "tokyo" ? "SPECIAL_DROP_OFF" : "RECYCLE",
          action: cityId === "tokyo" ? "Separate cap collection" : "Keep screwed on bottle",
        },
      ];
      break;
    }

    case "pizza_box": {
      if (score >= 55) {
        contaminationAlert = true;
        contaminationReason =
          "Oil/grease saturation detected on corrugated fibers. Grease bonds with paper pulp during hydro-pulping and causes entire recycling bales to be rejected.";
        primaryBin = cityId === "san_francisco" || cityId === "nyc" ? "COMPOST" : "LANDFILL";
        prepSteps = [
          "STOP — Do NOT throw whole greasy box into Recycling!",
          "Tear off the clean unstained top lid and flatten it for Recycling.",
          `Place the grease-soaked bottom half into ${city.binLabels[primaryBin]}.`,
        ];
        components = [
          {
            name: "Clean Top Cardboard Lid",
            resinOrCode: "PAP 20 (Clean)",
            bin: "RECYCLE",
            action: "Tear off & flatten dry",
          },
          {
            name: "Grease-Soaked Bottom Tray",
            resinOrCode: "PAP 20 (Soiled)",
            bin: primaryBin,
            action: primaryBin === "COMPOST" ? "Compost oil-soaked fiber" : "Dispose in residual bin",
          },
        ];
      } else {
        primaryBin = "RECYCLE";
        prepSteps = [
          "Brush out any loose crumbs or wax liner paper.",
          `Flatten clean dry box and place in ${city.binLabels.RECYCLE}.`,
        ];
        components = [
          {
            name: "Clean Corrugated Box",
            resinOrCode: "PAP 20",
            bin: "RECYCLE",
            action: "Flatten dry",
          },
        ];
      }
      break;
    }

    case "coffee_cup": {
      contaminationAlert = score >= 35;
      contaminationReason =
        "Composite multi-material alert: paper body is bonded with waterproof LDPE plastic lining, which standard paper mills reject.";
      primaryBin = cityId === "tokyo" || cityId === "hcmc" ? "LANDFILL" : "LANDFILL";
      prepSteps = [
        "Pour out leftover coffee/ice in a sink — never toss liquids into dry bins.",
        "Slide off corrugated cardboard heat sleeve → Recycling.",
        "Pop off rigid #5 PP plastic lid → check local lid rule (Recycle in SF/NYC).",
        `Place plastic-lined cup body into ${city.binLabels.LANDFILL} (unless certified BPI compostable).`,
      ];
      components = [
        {
          name: "Cardboard Heat Sleeve",
          resinOrCode: "PAP 21",
          bin: "RECYCLE",
          action: "Slide off dry & recycle",
        },
        {
          name: "Rigid Plastic Sip Lid",
          resinOrCode: "#5 PP",
          bin: cityId === "san_francisco" || cityId === "nyc" ? "RECYCLE" : "LANDFILL",
          action: cityId === "san_francisco" || cityId === "nyc" ? "Rinse & recycle" : "Residual bin",
        },
        {
          name: "Poly-Lined Paper Cup Body",
          resinOrCode: "PAP + LDPE Liner",
          bin: "LANDFILL",
          action: "Empty liquid first; do NOT put in paper recycling",
        },
      ];
      break;
    }

    case "aluminum_can": {
      primaryBin = "RECYCLE";
      contaminationAlert = score >= 65;
      contaminationReason = contaminationAlert
        ? "Residual sugary liquid detected — quick rinse prevents sticky contamination in sorting bunkers."
        : "Infinitely recyclable aluminum (saves 95% energy vs virgin ore).";
      prepSteps = [
        "Drain any remaining beverage drops.",
        `Place in ${city.binLabels.RECYCLE} (do not crush flat if local MRF uses 2D/3D optical sorting).`,
      ];
      components = [
        {
          name: "Aluminum Can & Tab",
          resinOrCode: "ALU 41",
          bin: "RECYCLE",
          action: "Drain & recycle",
        },
      ];
      break;
    }

    case "lithium_battery": {
      primaryBin = "SPECIAL_DROP_OFF";
      contaminationAlert = true;
      contaminationReason = "CRITICAL HAZARD: Crushed lithium-ion cells cause thermal runaway fires in garbage trucks and MRF sorting facilities.";
      hazardWarning = "FIRE HAZARD — NEVER place in curb Recycling, Compost, or Trash bins!";
      prepSteps = [
        "Tape battery terminals with clear or electrical tape to prevent short circuits.",
        "Store in a cool, dry non-metallic container.",
        `Deliver to ${city.binLabels.SPECIAL_DROP_OFF} (electronics store or municipal e-waste kiosk).`,
      ];
      components = [
        {
          name: "Lithium-Ion Cell / E-Waste",
          resinOrCode: "Li-Ion UN3481",
          bin: "SPECIAL_DROP_OFF",
          action: "Tape terminals & drop at e-waste kiosk",
        },
      ];
      break;
    }

    case "plastic_film_bag": {
      primaryBin = cityId === "san_francisco" || cityId === "nyc" ? "SPECIAL_DROP_OFF" : "LANDFILL";
      contaminationAlert = true;
      contaminationReason =
        "MRF Machinery Tangler: Soft LDPE plastic film wraps around spinning disc screens, forcing entire recycling plants to shut down for manual cutting.";
      hazardWarning = "MRF TANGLER — Never place loose plastic bags in curbside blue bins!";
      prepSteps = [
        "Keep soft plastic bags OUT of curbside recycling bins.",
        "Ensure bag is clean, dry, and free of receipts/stickers.",
        cityId === "san_francisco" || cityId === "nyc"
          ? "Return to grocery store plastic-film drop-off bin (Trex/storefront recycling)."
          : `Reuse if clean, or place soiled film in ${city.binLabels.LANDFILL}.`,
      ];
      components = [
        {
          name: "Soft LDPE Film Bag",
          resinOrCode: "#4 LDPE",
          bin: primaryBin,
          action: primaryBin === "SPECIAL_DROP_OFF" ? "Grocery store film drop-off" : "Reuse or residual bin",
        },
      ];
      break;
    }

    case "glass_jar": {
      primaryBin = "RECYCLE";
      contaminationAlert = score >= 55;
      contaminationReason = contaminationAlert
        ? "Heavy sauce/food residue detected — rinse jar before recycling."
        : "Clean glass container — 100% recyclable.";
      prepSteps = [
        "Scoop out food residue and rinse quickly with cold water.",
        "Separate metal lid (both metal lid and glass jar are recyclable).",
      ];
      components = [
        { name: "Glass Jar", resinOrCode: "GL 70", bin: "RECYCLE", action: "Quick rinse" },
        { name: "Steel/Tin Lid", resinOrCode: "FE 40", bin: "RECYCLE", action: "Separate & recycle" },
      ];
      break;
    }

    case "food_scraps": {
      primaryBin = "COMPOST";
      contaminationAlert = false;
      contaminationReason = "Organic biodegradable waste — diverting from landfill prevents methane emissions.";
      prepSteps = [
        "Remove any produce stickers, twist ties, or plastic wrap.",
        `Place into ${city.binLabels.COMPOST}.`,
      ];
      components = [
        { name: "Organic Food Matter", resinOrCode: "ORG", bin: "COMPOST", action: "Compost without plastic stickers" },
      ];
      break;
    }
  }

  return {
    cityId,
    itemId,
    itemLabel: item.label,
    material: item.material,
    resinCode: item.resinCode,
    primaryBin,
    contaminationScore: score,
    contaminationAlert,
    contaminationReason,
    prepSteps,
    components,
    hazardWarning,
    estimatedWeightKg: item.estimatedWeightKg,
    municipalityRuleRef: `${city.name} — ${city.authority}`,
  };
}
