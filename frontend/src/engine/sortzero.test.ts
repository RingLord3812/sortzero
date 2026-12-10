import { describe, expect, it } from "vitest";
import { analyzeImagePixels } from "./contaminationAnalyzer";
import { exportActiveLearningBundle } from "./datasetExporter";
import { fuseEdgePredictions } from "./edgeVision";
import { calculateImpactLedger, EPA_WARM_FACTORS_KG_CO2E_PER_KG } from "./impactCalculator";
import { CITIES, evaluateDisposalDecision, mapImageNetLabelToWasteItem } from "./municipalityRules";
import type { ScanRecord } from "./types";

describe("ImageNet-1000 (MobileNet) Real-Photo Mapping", () => {
  it("maps real-world ImageNet classes to accurate waste categories", () => {
    expect(mapImageNetLabelToWasteItem("water bottle")).toBe("pet_bottle");
    expect(mapImageNetLabelToWasteItem("pop bottle, soda bottle")).toBe("pet_bottle");
    expect(mapImageNetLabelToWasteItem("carton")).toBe("pizza_box");
    expect(mapImageNetLabelToWasteItem("pizza, pizza pie")).toBe("pizza_box");
    expect(mapImageNetLabelToWasteItem("coffee mug")).toBe("coffee_cup");
    expect(mapImageNetLabelToWasteItem("plastic bag")).toBe("plastic_film_bag");
    expect(mapImageNetLabelToWasteItem("beer bottle")).toBe("glass_jar");
    expect(mapImageNetLabelToWasteItem("cellular telephone, mobile phone")).toBe("lithium_battery");
    expect(mapImageNetLabelToWasteItem("banana")).toBe("food_scraps");
    expect(mapImageNetLabelToWasteItem("can opener, tin opener")).toBe("aluminum_can");
    // Real-photo regression tests discovered against live Wikimedia photographs
    expect(mapImageNetLabelToWasteItem("book jacket, dust cover, dust jacket, dust wrapper")).toBe("pizza_box");
    expect(mapImageNetLabelToWasteItem("binder, ring-binder")).toBe("pizza_box");
    expect(mapImageNetLabelToWasteItem("saltshaker, salt shaker")).toBe("glass_jar");
    expect(mapImageNetLabelToWasteItem("hair spray")).toBe("aluminum_can");
  });

  it("fuses COCO-SSD and MobileNet-1000 without letting weak guesses override high-confidence COCO cups", () => {
    // High-confidence COCO cup (0.92) must beat low-confidence MobileNet pill bottle (0.27)
    const cupRes = fuseEdgePredictions(
      { itemId: "coffee_cup", label: "cup", score: 0.92 },
      { itemId: "glass_jar", label: "pill bottle", score: 0.27 }
    );
    expect(cupRes?.itemId).toBe("coffee_cup");

    // Generic COCO bottle (0.86) should be refined by MobileNet saltshaker (0.77) into glass_jar
    const jarRes = fuseEdgePredictions(
      { itemId: "pet_bottle", label: "bottle", score: 0.86 },
      { itemId: "glass_jar", label: "saltshaker", score: 0.77 }
    );
    expect(jarRes?.itemId).toBe("glass_jar");

    // Printed pizza box: weak COCO cake (0.63) refined by MobileNet book jacket (0.20) -> pizza_box
    const pizzaRes = fuseEdgePredictions(
      { itemId: "food_scraps", label: "cake", score: 0.63 },
      { itemId: "pizza_box", label: "book jacket", score: 0.2 }
    );
    expect(pizzaRes?.itemId).toBe("pizza_box");
  });
});

describe("Municipality Rule Graph & Multi-Material Decomposition", () => {
  it("routes clean PET #1 bottle to RECYCLE across all 4 cities", () => {
    for (const city of CITIES) {
      const decision = evaluateDisposalDecision({
        itemId: "pet_bottle",
        cityId: city.id,
        contaminationScore: 12,
      });
      expect(decision.primaryBin).toBe("RECYCLE");
      expect(decision.contaminationAlert).toBe(false);
      expect(decision.prepSteps.length).toBeGreaterThan(0);
    }
  });

  it("prevents wish-cycling on greasy pizza box by diverting away from RECYCLE", () => {
    const sf = evaluateDisposalDecision({
      itemId: "pizza_box",
      cityId: "san_francisco",
      contaminationScore: 76,
    });
    expect(sf.primaryBin).toBe("COMPOST");
    expect(sf.contaminationAlert).toBe(true);
    expect(sf.components.length).toBeGreaterThanOrEqual(2);

    const nyc = evaluateDisposalDecision({
      itemId: "pizza_box",
      cityId: "nyc",
      contaminationScore: 76,
    });
    expect(nyc.primaryBin).not.toBe("RECYCLE");
    expect(nyc.contaminationAlert).toBe(true);
  });

  it("splits multi-material coffee cup into separate component directives", () => {
    const res = evaluateDisposalDecision({
      itemId: "coffee_cup",
      cityId: "san_francisco",
      contaminationScore: 42,
    });
    expect(res.components.length).toBeGreaterThanOrEqual(3);
    const names = res.components.map((c) => c.name.toLowerCase()).join(" ");
    expect(names).toContain("lid");
    expect(names).toContain("sleeve");
  });

  it("flags lithium battery as SPECIAL_DROP_OFF fire hazard in every city", () => {
    for (const city of CITIES) {
      const res = evaluateDisposalDecision({
        itemId: "lithium_battery",
        cityId: city.id,
        contaminationScore: 0,
      });
      expect(res.primaryBin).toBe("SPECIAL_DROP_OFF");
      expect(res.hazardWarning).toBeTruthy();
    }
  });
});

describe("Pixel-Level Surface Contamination Analyzer", () => {
  function makeRgba(w: number, h: number, fn: (x: number, y: number) => [number, number, number]): Uint8ClampedArray {
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const [r, g, b] = fn(x, y);
        const i = (y * w + x) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
      }
    }
    return data;
  }

  it("scores clean bright material low and dark oil-stained cardboard high", () => {
    const clean = makeRgba(64, 64, () => [222, 194, 154]);
    const cleanRes = analyzeImagePixels(clean, 64, 64, "cardboard");
    expect(cleanRes.contaminationScore).toBeLessThan(30);

    // Simulate large dark brown/amber oil stains in the center of a cardboard box
    const greasy = makeRgba(64, 64, (x, y) => {
      const dist = Math.hypot(x - 32, y - 32);
      if (dist < 22) return [88, 56, 22]; // dark translucent grease stain
      return [215, 186, 146];
    });
    const greasyRes = analyzeImagePixels(greasy, 64, 64, "cardboard");
    expect(greasyRes.contaminationScore).toBeGreaterThanOrEqual(55);
    expect(greasyRes.detectedSignals.length).toBeGreaterThan(0);
  });
});

describe("EPA WARM v16 Impact Calculator & Active Learning Dataset Exporter", () => {
  it("computes CO2e savings and batch contamination prevention metrics", () => {
    expect(EPA_WARM_FACTORS_KG_CO2E_PER_KG.aluminum).toBeGreaterThan(8.0);
    const scans: ScanRecord[] = [
      {
        id: "s1",
        timestamp: "2026-12-10T10:00:00Z",
        cityId: "san_francisco",
        itemId: "aluminum_can",
        itemLabel: "Aluminum Soda Can",
        material: "aluminum",
        primaryBin: "RECYCLE",
        contaminationScore: 5,
        contaminationPrevented: false,
        estimatedWeightKg: 0.015,
        confidence: 0.94,
        bbox: [0.2, 0.2, 0.4, 0.5],
        verifiedByUser: true,
      },
      {
        id: "s2",
        timestamp: "2026-12-10T10:05:00Z",
        cityId: "san_francisco",
        itemId: "pizza_box",
        itemLabel: "Greasy Pizza Box",
        material: "cardboard",
        primaryBin: "COMPOST",
        contaminationScore: 78,
        contaminationPrevented: true,
        estimatedWeightKg: 0.35,
        confidence: 0.91,
        bbox: [0.1, 0.15, 0.8, 0.7],
        verifiedByUser: true,
      },
    ];
    const ledger = calculateImpactLedger(scans);
    expect(ledger.totalItemsScanned).toBe(2);
    expect(ledger.contaminatedBatchesSaved).toBe(1);
    expect(ledger.totalDivertedKg).toBeGreaterThan(0.35);
    expect(ledger.totalCo2eSavedKg).toBeGreaterThan(0.2);
    expect(ledger.protectedRecyclingBatchKg).toBe(18);
  });

  it("exports valid YOLO annotations and JSON active learning bundle", () => {
    const bundle = exportActiveLearningBundle([
      {
        id: "s1",
        timestamp: "2026-12-10T10:00:00Z",
        cityId: "nyc",
        itemId: "pet_bottle",
        itemLabel: "Clean PET Bottle",
        material: "plastic_pet",
        primaryBin: "RECYCLE",
        contaminationScore: 10,
        contaminationPrevented: false,
        estimatedWeightKg: 0.025,
        confidence: 0.96,
        bbox: [0.25, 0.1, 0.5, 0.8],
        verifiedByUser: true,
      },
    ]);
    expect(bundle.classesTxt).toContain("plastic_pet");
    expect(bundle.yoloLines.length).toBe(1);
    // YOLO format: class_id cx cy w h (all normalized [0..1])
    const parts = bundle.yoloLines[0].line.split(" ");
    expect(parts.length).toBe(5);
    expect(Number(parts[1])).toBeCloseTo(0.5, 2);
    expect(Number(parts[2])).toBeCloseTo(0.5, 2);
  });
});
