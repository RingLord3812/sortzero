import type { MaterialType, PixelAnalysisResult } from "./types";

/**
 * Deterministic pixel-level surface contamination analyzer operating directly on RGBA ImageData.
 * Measures:
 *  - Dark oil/grease saturation patches (low luminance + warm amber/brown hue typical of food oil on fiber)
 *  - Specular moisture/liquid glare clusters
 *  - Surface contrast inhomogeneity (clean packaging vs blotchy stained surfaces)
 */
export function analyzeImagePixels(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  material: MaterialType
): PixelAnalysisResult {
  const totalPixels = Math.max(1, width * height);
  let darkWarmStainCount = 0;
  let greasePatchCount = 0;
  let specularGlareCount = 0;
  let sumLum = 0;
  let sumLumSq = 0;

  // Sample central 80% region to reduce background table noise
  const x0 = Math.floor(width * 0.1);
  const x1 = Math.max(x0 + 1, Math.floor(width * 0.9));
  const y0 = Math.floor(height * 0.1);
  const y1 = Math.max(y0 + 1, Math.floor(height * 0.9));
  let sampled = 0;

  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      sumLum += lum;
      sumLumSq += lum * lum;
      sampled++;

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;

      // Dark warm brown/amber grease or coffee stain (low luminance, warm R > G > B, medium-high saturation)
      if (lum >= 25 && lum <= 125 && r > g && g >= b && sat >= 0.35) {
        darkWarmStainCount++;
        if (lum <= 105 && r - b >= 35) {
          greasePatchCount++;
        }
      }

      // High-intensity specular reflection (liquid drops / wet film)
      if (lum > 240 && sat < 0.08) {
        specularGlareCount++;
      }
    }
  }

  const denom = Math.max(1, sampled || totalPixels);
  const meanLum = sumLum / denom;
  const variance = Math.max(0, sumLumSq / denom - meanLum * meanLum);
  const stdLum = Math.sqrt(variance);

  const darkStainRatio = darkWarmStainCount / denom;
  const greaseRatio = greasePatchCount / denom;
  const moistureGlareRatio = specularGlareCount / denom;

  const signals: string[] = [];
  let score = 6;

  if (material === "cardboard" || material === "multi_material_cup") {
    score += greaseRatio * 220 + darkStainRatio * 85;
    if (stdLum > 32 && darkStainRatio > 0.1) {
      score += 18;
      signals.push("High luminance drop patch (oil saturation on paper fibers)");
    }
    if (greaseRatio > 0.14) {
      signals.push(`Dark amber grease patch covers ~${Math.round(greaseRatio * 100)}% of surface`);
    }
  } else if (material === "plastic_pet" || material === "aluminum" || material === "glass") {
    score += darkStainRatio * 140 + Math.max(0, moistureGlareRatio - 0.15) * 90;
    if (darkStainRatio > 0.18) {
      signals.push("Opaque liquid or food residue detected inside container");
    }
  } else if (material === "plastic_film") {
    score = Math.max(62, score + darkStainRatio * 90 + moistureGlareRatio * 50);
    signals.push("Flexible LDPE film triggers curbside MRF disc-screen tangling");
  } else if (material === "e_waste_battery") {
    score = 95;
    signals.push("Hazardous lithium-ion battery — thermal runaway fire risk");
  } else if (material === "organic") {
    score = 12;
    signals.push("Biodegradable organic matter — ideal for compost diversion");
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  if (signals.length === 0) {
    signals.push(clamped < 30 ? "Surface luminance uniform — low contamination risk" : "Moderate residue — quick rinse recommended");
  }

  return {
    contaminationScore: clamped,
    greaseRatio: Number(greaseRatio.toFixed(3)),
    moistureGlareRatio: Number(moistureGlareRatio.toFixed(3)),
    darkStainRatio: Number(darkStainRatio.toFixed(3)),
    detectedSignals: signals,
  };
}
