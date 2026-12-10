import type { CityId, MaterialType, ScanRecord, WasteItemId } from "./engine/types";

const DEFAULT_API_BASE = "http://127.0.0.1:8000";

export interface DeepInspectResponse {
  engine: string;
  contamination_score: number;
  grease_ratio: number;
  signals: string[];
  primary_bin: string;
  contamination_alert: boolean;
  reason: string;
  gemini_vision_note: string;
}

export async function checkBackendHealth(baseUrl = DEFAULT_API_BASE): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1400);
    const resp = await fetch(`${baseUrl}/api/health`, { signal: ctrl.signal });
    clearTimeout(timer);
    return resp.ok;
  } catch {
    return false;
  }
}

export async function runDeepInspect(params: {
  blob: Blob;
  cityId: CityId;
  itemId: WasteItemId;
  material: MaterialType;
  baseUrl?: string;
}): Promise<DeepInspectResponse | null> {
  try {
    const fd = new FormData();
    fd.append("image", params.blob, "capture.png");
    fd.append("city_id", params.cityId);
    fd.append("item_id", params.itemId);
    fd.append("material_hint", params.material);
    const resp = await fetch(`${params.baseUrl || DEFAULT_API_BASE}/api/inspect`, {
      method: "POST",
      body: fd,
    });
    if (!resp.ok) return null;
    return (await resp.json()) as DeepInspectResponse;
  } catch {
    return null;
  }
}

export async function requestAuditMarkdown(params: {
  facilityName: string;
  cityId: CityId;
  scans: ScanRecord[];
  baseUrl?: string;
}): Promise<string | null> {
  try {
    const resp = await fetch(`${params.baseUrl || DEFAULT_API_BASE}/api/audit/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        facility_name: params.facilityName,
        city_id: params.cityId,
        scans: params.scans.map((s) => ({
          item_label: s.itemLabel,
          material: s.material,
          primary_bin: s.primaryBin,
          weight_kg: s.estimatedWeightKg,
          contamination_prevented: s.contaminationPrevented,
        })),
      }),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return String(data.markdown || "");
  } catch {
    return null;
  }
}
