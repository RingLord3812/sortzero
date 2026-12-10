import type { ImpactLedger, MaterialType, ScanRecord } from "./types";

/**
 * US EPA WARM v16 (Waste Reduction Model) emission factors:
 * Metric tons CO2e reduced per short ton diverted (~equivalent kg CO2e saved per kg diverted).
 * Values reflect recycling/composting vs landfilling baseline.
 */
export const EPA_WARM_FACTORS_KG_CO2E_PER_KG: Record<MaterialType, number> = {
  aluminum: 8.98,
  cardboard: 3.14,
  plastic_pet: 1.04,
  glass: 0.28,
  e_waste_battery: 1.62,
  plastic_film: 1.02,
  multi_material_cup: 0.72,
  organic: 0.58,
};

/**
 * Average office/campus single-stream recycling bin mass (kg) saved from landfill rejection
 * when a single high-contamination item (greasy pizza box, full liquid cup, plastic film, Li-ion cell)
 * is intercepted BEFORE entering the blue bin.
 */
export const OFFICE_RECYCLING_BATCH_KG = 18;
export const MIXED_RECYCLABLES_WARM_FACTOR = 2.15;

export function calculateImpactLedger(scans: ScanRecord[]): ImpactLedger {
  let recycledCount = 0;
  let compostedCount = 0;
  let specialDropOffCount = 0;
  let landfillCount = 0;
  let contaminatedBatchesSaved = 0;
  let totalDivertedKg = 0;
  let totalCo2eSavedKg = 0;

  for (const s of scans) {
    if (s.primaryBin === "RECYCLE") recycledCount++;
    else if (s.primaryBin === "COMPOST") compostedCount++;
    else if (s.primaryBin === "SPECIAL_DROP_OFF") specialDropOffCount++;
    else landfillCount++;

    const warmFactor = EPA_WARM_FACTORS_KG_CO2E_PER_KG[s.material] ?? 1.0;

    if (s.primaryBin !== "LANDFILL") {
      totalDivertedKg += s.estimatedWeightKg;
      totalCo2eSavedKg += s.estimatedWeightKg * warmFactor;
    }

    if (s.contaminationPrevented) {
      contaminatedBatchesSaved++;
      // Preventing contamination avoids rejecting ~18kg of otherwise clean recyclables
      totalCo2eSavedKg += 0.25 * OFFICE_RECYCLING_BATCH_KG * MIXED_RECYCLABLES_WARM_FACTOR * 0.05;
    }
  }

  const totalItemsScanned = scans.length;
  const contaminationRatePct =
    totalItemsScanned > 0
      ? Number(((contaminatedBatchesSaved / totalItemsScanned) * 100).toFixed(1))
      : 0;

  return {
    totalItemsScanned,
    recycledCount,
    compostedCount,
    specialDropOffCount,
    landfillCount,
    contaminatedBatchesSaved,
    protectedRecyclingBatchKg: contaminatedBatchesSaved * OFFICE_RECYCLING_BATCH_KG,
    totalDivertedKg: Number(totalDivertedKg.toFixed(3)),
    totalCo2eSavedKg: Number(totalCo2eSavedKg.toFixed(3)),
    contaminationRatePct,
  };
}
