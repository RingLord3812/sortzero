import { mapCocoLabelToWasteItem } from "./municipalityRules";
import type { WasteItemId } from "./types";

export interface EdgeDetection {
  itemId: WasteItemId;
  rawLabel: string;
  confidence: number;
  bbox: [number, number, number, number]; // normalized [x, y, w, h]
  latencyMs: number;
}

interface CocoPrediction {
  class: string;
  score: number;
  bbox: [number, number, number, number];
}

interface LoadedCocoModel {
  detect: (input: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement) => Promise<CocoPrediction[]>;
}

let cachedModel: LoadedCocoModel | null = null;
let loadPromise: Promise<LoadedCocoModel | null> | null = null;

export async function loadEdgeVisionModel(): Promise<LoadedCocoModel | null> {
  if (cachedModel) return cachedModel;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const tf = await import("@tensorflow/tfjs");
      await tf.ready();
      const cocoSsd = await import("@tensorflow-models/coco-ssd");
      cachedModel = await cocoSsd.load({ base: "lite_mobilenet_v2" });
      return cachedModel;
    } catch {
      return null;
    }
  })();

  return loadPromise;
}

export async function detectWasteOnEdge(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  width: number,
  height: number
): Promise<EdgeDetection | null> {
  const t0 = performance.now();
  const model = await loadEdgeVisionModel();
  if (!model) return null;

  try {
    const preds = await model.detect(source);
    const latencyMs = Math.round(performance.now() - t0);
    for (const p of preds) {
      const mapped = mapCocoLabelToWasteItem(p.class);
      if (mapped && p.score >= 0.32) {
        const [bx, by, bw, bh] = p.bbox;
        return {
          itemId: mapped,
          rawLabel: p.class,
          confidence: Number(p.score.toFixed(2)),
          bbox: [
            Math.max(0, bx / Math.max(1, width)),
            Math.max(0, by / Math.max(1, height)),
            Math.min(1, bw / Math.max(1, width)),
            Math.min(1, bh / Math.max(1, height)),
          ],
          latencyMs,
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}
