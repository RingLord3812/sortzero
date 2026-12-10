import type { WasteItemId } from "./types";

export interface SampleScenario {
  id: string;
  itemId: WasteItemId;
  title: string;
  subtitle: string;
  tag: string;
  bbox: [number, number, number, number];
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: "sample_greasy_pizza",
    itemId: "pizza_box",
    title: "Greasy Pizza Box",
    subtitle: "Classic wish-cycling contamination trap — heavy cheese/oil soak",
    tag: "CONTAMINATION TRAP",
    bbox: [0.14, 0.14, 0.72, 0.72],
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#161b26";
      ctx.fillRect(0, 0, w, h);
      // Corrugated cardboard base
      ctx.fillStyle = "#d4b483";
      ctx.fillRect(w * 0.14, h * 0.14, w * 0.72, h * 0.72);
      ctx.strokeStyle = "#b08e5c";
      ctx.lineWidth = 4;
      ctx.strokeRect(w * 0.14, h * 0.14, w * 0.72, h * 0.72);
      // Realistic translucent dark amber oil stains (triggers pixel grease detector!)
      const stains = [
        [0.48, 0.5, 0.22],
        [0.36, 0.42, 0.14],
        [0.62, 0.58, 0.15],
        [0.44, 0.62, 0.12],
      ];
      for (const [cx, cy, rad] of stains) {
        const g = ctx.createRadialGradient(w * cx, h * cy, 4, w * cx, h * cy, w * rad);
        g.addColorStop(0, "rgba(86, 52, 18, 0.92)");
        g.addColorStop(0.65, "rgba(105, 66, 24, 0.8)");
        g.addColorStop(1, "rgba(148, 102, 46, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(w * cx, h * cy, w * rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#3f260d";
      ctx.font = "bold 20px Segoe UI, sans-serif";
      ctx.fillText("ARTISAN PIZZA — OIL SOAKED", w * 0.2, h * 0.23);
    },
  },
  {
    id: "sample_pet_bottle",
    itemId: "pet_bottle",
    title: "Clean PET #1 Bottle",
    subtitle: "Empty rinsed clear plastic bottle — high-value recycling",
    tag: "CLEAN RECYCLE",
    bbox: [0.33, 0.1, 0.34, 0.8],
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 0, w, h);
      // Blue cap
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(w * 0.44, h * 0.11, w * 0.12, h * 0.06);
      // Bottle neck & clean translucent body
      const grad = ctx.createLinearGradient(w * 0.34, 0, w * 0.66, 0);
      grad.addColorStop(0, "#cbd5e1");
      grad.addColorStop(0.5, "#f1f5f9");
      grad.addColorStop(1, "#94a3b8");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(w * 0.35, h * 0.22, w * 0.3, h * 0.66, 24);
      ctx.fill();
      ctx.fillRect(w * 0.45, h * 0.17, w * 0.1, h * 0.07);
      // Label band
      ctx.fillStyle = "#0ea5e9";
      ctx.fillRect(w * 0.35, h * 0.44, w * 0.3, h * 0.18);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px Segoe UI, sans-serif";
      ctx.fillText("PET #1", w * 0.42, h * 0.55);
    },
  },
  {
    id: "sample_coffee_cup",
    itemId: "coffee_cup",
    title: "3-Part Takeout Coffee Cup",
    subtitle: "Plastic lid #5 + cardboard sleeve + poly-lined cup + coffee drops",
    tag: "MULTI-MATERIAL",
    bbox: [0.28, 0.14, 0.44, 0.74],
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 0, w, h);
      // White sip lid
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.roundRect(w * 0.28, h * 0.15, w * 0.44, h * 0.08, 10);
      ctx.fill();
      // Tapered cup body
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.moveTo(w * 0.31, h * 0.23);
      ctx.lineTo(w * 0.69, h * 0.23);
      ctx.lineTo(w * 0.62, h * 0.86);
      ctx.lineTo(w * 0.38, h * 0.86);
      ctx.closePath();
      ctx.fill();
      // Cardboard sleeve
      ctx.fillStyle = "#b48a5a";
      ctx.beginPath();
      ctx.moveTo(w * 0.33, h * 0.42);
      ctx.lineTo(w * 0.67, h * 0.42);
      ctx.lineTo(w * 0.64, h * 0.66);
      ctx.lineTo(w * 0.36, h * 0.66);
      ctx.closePath();
      ctx.fill();
      // Dark coffee drip residue
      ctx.fillStyle = "#4b2c15";
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.32, w * 0.09, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: "sample_aluminum_can",
    itemId: "aluminum_can",
    title: "Aluminum Soda Can",
    subtitle: "Highest EPA WARM CO2e return (8.98 kg CO2e / kg recycled)",
    tag: "HIGH CO2E IMPACT",
    bbox: [0.32, 0.15, 0.36, 0.7],
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, w, h);
      const g = ctx.createLinearGradient(w * 0.32, 0, w * 0.68, 0);
      g.addColorStop(0, "#94a3b8");
      g.addColorStop(0.45, "#f8fafc");
      g.addColorStop(1, "#64748b");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(w * 0.33, h * 0.16, w * 0.34, h * 0.68, 18);
      ctx.fill();
      ctx.fillStyle = "#10b981";
      ctx.fillRect(w * 0.33, h * 0.34, w * 0.34, h * 0.28);
      ctx.fillStyle = "#052e16";
      ctx.font = "bold 22px Segoe UI, sans-serif";
      ctx.fillText("ALU 41", w * 0.41, h * 0.5);
    },
  },
  {
    id: "sample_lithium_battery",
    itemId: "lithium_battery",
    title: "Lithium-Ion Battery Pack",
    subtitle: "Thermal runaway fire hazard in trucks & sorting plants",
    tag: "FIRE HAZARD",
    bbox: [0.22, 0.24, 0.56, 0.52],
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(w * 0.22, h * 0.26, w * 0.56, h * 0.48, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(w * 0.22, h * 0.26, w * 0.14, h * 0.48);
      ctx.fillStyle = "#fef3c7";
      ctx.font = "bold 24px Segoe UI, sans-serif";
      ctx.fillText("Li-Ion 18650", w * 0.4, h * 0.5);
      ctx.font = "bold 16px Segoe UI, sans-serif";
      ctx.fillStyle = "#fbbf24";
      ctx.fillText("DO NOT TRASH", w * 0.4, h * 0.59);
    },
  },
  {
    id: "sample_plastic_film",
    itemId: "plastic_film_bag",
    title: "Soft Plastic Grocery Film (#4)",
    subtitle: "Tangles MRF disc screens — requires retail storefront drop-off",
    tag: "MRF TANGLER",
    bbox: [0.2, 0.16, 0.6, 0.68],
    draw: (ctx, w, h) => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(226, 232, 240, 0.82)";
      ctx.beginPath();
      ctx.roundRect(w * 0.22, h * 0.26, w * 0.56, h * 0.56, 26);
      ctx.fill();
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(w * 0.34, h * 0.25, 28, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w * 0.66, h * 0.25, 28, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.font = "bold 22px Segoe UI, sans-serif";
      ctx.fillText("#4 LDPE FILM", w * 0.34, h * 0.56);
    },
  },
];
