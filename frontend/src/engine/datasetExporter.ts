import type { MaterialType, ScanRecord } from "./types";

export const DATASET_CLASSES: MaterialType[] = [
  "plastic_pet",
  "cardboard",
  "multi_material_cup",
  "aluminum",
  "e_waste_battery",
  "plastic_film",
  "glass",
  "organic",
];

export interface YoloAnnotationRow {
  scanId: string;
  filename: string;
  line: string;
}

export interface ActiveLearningBundle {
  classesTxt: string;
  yoloLines: YoloAnnotationRow[];
  cocoJson: string;
}

export function exportActiveLearningBundle(scans: ScanRecord[]): ActiveLearningBundle {
  const classesTxt = DATASET_CLASSES.join("\n") + "\n";
  const yoloLines: YoloAnnotationRow[] = [];
  const annotations: Record<string, unknown>[] = [];

  scans.forEach((s, index) => {
    const classId = Math.max(0, DATASET_CLASSES.indexOf(s.material));
    const [x, y, w, h] = s.bbox;
    const cx = Math.max(0, Math.min(1, x + w / 2));
    const cy = Math.max(0, Math.min(1, y + h / 2));
    const nw = Math.max(0.01, Math.min(1, w));
    const nh = Math.max(0.01, Math.min(1, h));

    const line = `${classId} ${cx.toFixed(6)} ${cy.toFixed(6)} ${nw.toFixed(6)} ${nh.toFixed(6)}`;
    yoloLines.push({
      scanId: s.id,
      filename: `${s.id}.txt`,
      line,
    });

    annotations.push({
      id: index + 1,
      scan_id: s.id,
      timestamp: s.timestamp,
      city_id: s.cityId,
      item_id: s.itemId,
      category_id: classId,
      category_name: s.material,
      primary_bin: s.primaryBin,
      contamination_score: s.contaminationScore,
      contamination_prevented: s.contaminationPrevented,
      verified_by_human: s.verifiedByUser,
      bbox_xywh_norm: [x, y, nw, nh],
    });
  });

  const cocoJson = JSON.stringify(
    {
      dataset: "SortZero Open Waste Contamination Active-Learning Dataset",
      license: "CC-BY-4.0",
      exported_at: new Date().toISOString(),
      categories: DATASET_CLASSES.map((name, id) => ({ id, name })),
      annotations,
    },
    null,
    2
  );

  return { classesTxt, yoloLines, cocoJson };
}
