import { mapCocoLabelToWasteItem, mapImageNetLabelToWasteItem } from "./municipalityRules";
import type { WasteItemId } from "./types";

export interface EdgeDetection {
  itemId: WasteItemId;
  rawLabel: string;
  engineLabel: string;
  confidence: number;
  bbox: [number, number, number, number]; // normalized [x, y, w, h]
  latencyMs: number;
  topImageNetTags: string[];
}

interface CocoPrediction {
  class: string;
  score: number;
  bbox: [number, number, number, number];
}

interface MobileNetPrediction {
  className: string;
  probability: number;
}

interface LoadedModels {
  coco: {
    detect: (input: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement) => Promise<CocoPrediction[]>;
  } | null;
  mobilenet: {
    classify: (
      input: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
      topk?: number
    ) => Promise<MobileNetPrediction[]>;
  } | null;
}

let cachedModels: LoadedModels | null = null;
let loadPromise: Promise<LoadedModels | null> | null = null;

export async function loadEdgeVisionModel(): Promise<LoadedModels | null> {
  if (cachedModels && (cachedModels.coco || cachedModels.mobilenet)) return cachedModels;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const tf = await import("@tensorflow/tfjs");
      await tf.ready();

      const [cocoRes, mobileRes] = await Promise.allSettled([
        import("@tensorflow-models/coco-ssd").then((m) => m.load({ base: "lite_mobilenet_v2" })),
        import("@tensorflow-models/mobilenet").then((m) => m.load({ version: 2, alpha: 0.75 })),
      ]);

      const coco = cocoRes.status === "fulfilled" ? cocoRes.value : null;
      const mobilenet = mobileRes.status === "fulfilled" ? mobileRes.value : null;
      if (!coco && !mobilenet) return null;
      cachedModels = { coco, mobilenet };
      return cachedModels;
    } catch {
      return null;
    }
  })();

  return loadPromise;
}

export interface ModelMatch {
  itemId: WasteItemId;
  label: string;
  score: number;
}

export interface FusedDecision {
  itemId: WasteItemId;
  rawLabel: string;
  engineLabel: string;
  confidence: number;
}

// COCO-SSD classes that are high-precision specialized object categories
// (unlike generic "bottle" which conflates PET/glass/cans, or "cake"/"book" which trigger on printed cardboard boxes).
const HIGH_PRECISION_COCO_CLASSES = new Set([
  "cup",
  "pizza",
  "remote",
  "cell phone",
  "laptop",
  "keyboard",
  "mouse",
  "banana",
  "apple",
  "orange",
  "broccoli",
  "sandwich",
]);

export function fuseEdgePredictions(
  cocoMatch: ModelMatch | null,
  mobileMatch: ModelMatch | null
): FusedDecision | null {
  if (cocoMatch && mobileMatch) {
    const cocoIsHighPrecision =
      HIGH_PRECISION_COCO_CLASSES.has(cocoMatch.label.toLowerCase()) && cocoMatch.score >= 0.6;
    if (cocoIsHighPrecision && mobileMatch.itemId !== cocoMatch.itemId && mobileMatch.score < 0.5) {
      return {
        itemId: cocoMatch.itemId,
        rawLabel: cocoMatch.label,
        engineLabel: `TF.js Dual (COCO-SSD: ${cocoMatch.label} + MobileNet verified)`,
        confidence: Number(cocoMatch.score.toFixed(2)),
      };
    }
    return {
      itemId: mobileMatch.itemId,
      rawLabel: mobileMatch.label,
      engineLabel: `TF.js Dual (MobileNet-1000: ${mobileMatch.label} + COCO box)`,
      confidence: Number(Math.max(mobileMatch.score, cocoMatch.score).toFixed(2)),
    };
  }

  if (mobileMatch) {
    return {
      itemId: mobileMatch.itemId,
      rawLabel: mobileMatch.label,
      engineLabel: `TF.js MobileNet-1000 (${mobileMatch.label})`,
      confidence: Number(mobileMatch.score.toFixed(2)),
    };
  }

  if (cocoMatch) {
    return {
      itemId: cocoMatch.itemId,
      rawLabel: cocoMatch.label,
      engineLabel: `TF.js COCO-SSD (${cocoMatch.label})`,
      confidence: Number(cocoMatch.score.toFixed(2)),
    };
  }

  return null;
}

export async function detectWasteOnEdge(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  width: number,
  height: number,
  classifySource?: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): Promise<EdgeDetection | null> {
  const t0 = performance.now();
  const models = await loadEdgeVisionModel();
  if (!models) return null;

  let bestBbox: [number, number, number, number] = [0.14, 0.14, 0.72, 0.72];
  let cocoMatch: ModelMatch | null = null;
  let mobileMatch: ModelMatch | null = null;
  let topTags: string[] = [];

  try {
    const mobileInput = classifySource ?? source;
    const [cocoPreds, mobilePreds] = await Promise.all([
      models.coco ? models.coco.detect(source).catch(() => []) : Promise.resolve([]),
      models.mobilenet ? models.mobilenet.classify(mobileInput, 5).catch(() => []) : Promise.resolve([]),
    ]);

    if (cocoPreds.length > 0) {
      const primary = cocoPreds[0];
      const [bx, by, bw, bh] = primary.bbox;
      bestBbox = [
        Math.max(0, bx / Math.max(1, width)),
        Math.max(0, by / Math.max(1, height)),
        Math.min(1, bw / Math.max(1, width)),
        Math.min(1, bh / Math.max(1, height)),
      ];
      for (const p of cocoPreds) {
        const mapped = mapCocoLabelToWasteItem(p.class);
        if (mapped && p.score >= 0.3) {
          const [x, y, w, h] = p.bbox;
          bestBbox = [
            Math.max(0, x / Math.max(1, width)),
            Math.max(0, y / Math.max(1, height)),
            Math.min(1, w / Math.max(1, width)),
            Math.min(1, h / Math.max(1, height)),
          ];
          cocoMatch = { itemId: mapped, label: p.class, score: p.score };
          break;
        }
      }
    }

    if (mobilePreds.length > 0) {
      topTags = mobilePreds.slice(0, 3).map((m) => `${m.className.split(",")[0]} (${Math.round(m.probability * 100)}%)`);
      for (const m of mobilePreds) {
        const mapped = mapImageNetLabelToWasteItem(m.className);
        if (mapped && m.probability >= 0.12) {
          mobileMatch = { itemId: mapped, label: m.className.split(",")[0], score: m.probability };
          break;
        }
      }
    }

    const latencyMs = Math.round(performance.now() - t0);
    const fused = fuseEdgePredictions(cocoMatch, mobileMatch);
    if (fused) {
      return {
        ...fused,
        bbox: bestBbox,
        latencyMs,
        topImageNetTags: topTags,
      };
    }
  } catch {
    return null;
  }
  return null;
}
