export type BinType = "RECYCLE" | "COMPOST" | "LANDFILL" | "SPECIAL_DROP_OFF";

export type CityId = "san_francisco" | "nyc" | "tokyo" | "hcmc";

export type MaterialType =
  | "plastic_pet"
  | "cardboard"
  | "multi_material_cup"
  | "aluminum"
  | "e_waste_battery"
  | "plastic_film"
  | "glass"
  | "organic";

export type WasteItemId =
  | "pet_bottle"
  | "pizza_box"
  | "coffee_cup"
  | "aluminum_can"
  | "lithium_battery"
  | "plastic_film_bag"
  | "glass_jar"
  | "food_scraps";

export interface CityProfile {
  id: CityId;
  name: string;
  country: string;
  authority: string;
  binLabels: Record<BinType, string>;
  localNote: string;
}

export interface MaterialComponent {
  name: string;
  resinOrCode: string;
  bin: BinType;
  action: string;
}

export interface DisposalDecision {
  cityId: CityId;
  itemId: WasteItemId;
  itemLabel: string;
  material: MaterialType;
  resinCode: string;
  primaryBin: BinType;
  contaminationScore: number;
  contaminationAlert: boolean;
  contaminationReason: string;
  prepSteps: string[];
  components: MaterialComponent[];
  hazardWarning?: string;
  estimatedWeightKg: number;
  municipalityRuleRef: string;
}

export interface PixelAnalysisResult {
  contaminationScore: number;
  greaseRatio: number;
  moistureGlareRatio: number;
  darkStainRatio: number;
  detectedSignals: string[];
}

export interface ScanRecord {
  id: string;
  timestamp: string;
  cityId: CityId;
  itemId: WasteItemId;
  itemLabel: string;
  material: MaterialType;
  primaryBin: BinType;
  contaminationScore: number;
  contaminationPrevented: boolean;
  estimatedWeightKg: number;
  confidence: number;
  bbox: [number, number, number, number]; // [x, y, w, h] normalized 0..1
  verifiedByUser: boolean;
  inferenceMode?: "edge_tfjs" | "edge_heuristic" | "deep_fastapi";
  latencyMs?: number;
}

export interface ImpactLedger {
  totalItemsScanned: number;
  recycledCount: number;
  compostedCount: number;
  specialDropOffCount: number;
  landfillCount: number;
  contaminatedBatchesSaved: number;
  protectedRecyclingBatchKg: number;
  totalDivertedKg: number;
  totalCo2eSavedKg: number;
  contaminationRatePct: number;
}
