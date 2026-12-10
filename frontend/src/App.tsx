import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Camera,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Leaf,
  Maximize2,
  Minimize2,
  Recycle,
  ScanLine,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { checkBackendHealth, requestAuditMarkdown, runDeepInspect, type DeepInspectResponse } from "./apiClient";
import { analyzeImagePixels } from "./engine/contaminationAnalyzer";
import { exportActiveLearningBundle } from "./engine/datasetExporter";
import { detectWasteOnEdge, loadEdgeVisionModel } from "./engine/edgeVision";
import { calculateImpactLedger, EPA_WARM_FACTORS_KG_CO2E_PER_KG } from "./engine/impactCalculator";
import {
  CITIES,
  evaluateDisposalDecision,
  getCityProfile,
  ITEM_CATALOG,
} from "./engine/municipalityRules";
import { SAMPLE_SCENARIOS, type SampleScenario } from "./engine/sampleGallery";
import type { BinType, CityId, PixelAnalysisResult, ScanRecord, WasteItemId } from "./engine/types";

const STORAGE_KEY = "sortzero_scans_v1";

function downloadText(filename: string, content: string, mime = "text/plain") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function binBadgeClass(bin: BinType): string {
  if (bin === "RECYCLE") return "pill-blue";
  if (bin === "COMPOST") return "pill-green";
  if (bin === "SPECIAL_DROP_OFF") return "pill-amber";
  return "pill-slate";
}

function loadSavedScans(): ScanRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"scanner" | "impact" | "dataset">("scanner");
  const [kioskMode, setKioskMode] = useState(false);
  const [cityId, setCityId] = useState<CityId>("san_francisco");
  const [selectedItemId, setSelectedItemId] = useState<WasteItemId>("pizza_box");
  const [activeSampleId, setActiveSampleId] = useState<string>(SAMPLE_SCENARIOS[0].id);
  const [contaminationOverride, setContaminationOverride] = useState<number | null>(null);
  const [pixelResult, setPixelResult] = useState<PixelAnalysisResult>({
    contaminationScore: 76,
    greaseRatio: 0.24,
    moistureGlareRatio: 0.02,
    darkStainRatio: 0.31,
    detectedSignals: ["Dark amber grease patch covers ~24% of surface"],
  });
  const [currentBbox, setCurrentBbox] = useState<[number, number, number, number]>([0.14, 0.14, 0.72, 0.72]);
  const [inferenceMeta, setInferenceMeta] = useState<{ mode: string; latencyMs: number; confidence: number }>({
    mode: "Edge Pixel + Rule Engine",
    latencyMs: 14,
    confidence: 0.94,
  });

  const [tfReady, setTfReady] = useState<"idle" | "loading" | "ready">("idle");
  const [backendOnline, setBackendOnline] = useState(false);
  const [deepResult, setDeepResult] = useState<DeepInspectResponse | null>(null);
  const [deepLoading, setDeepLoading] = useState(false);
  const [webcamOn, setWebcamOn] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [scans, setScans] = useState<ScanRecord[]>(() => loadSavedScans());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const city = useMemo(() => getCityProfile(cityId), [cityId]);
  const effectiveScore = contaminationOverride ?? pixelResult.contaminationScore;

  const decision = useMemo(
    () =>
      evaluateDisposalDecision({
        itemId: selectedItemId,
        cityId,
        contaminationScore: effectiveScore,
      }),
    [selectedItemId, cityId, effectiveScore]
  );

  const ledger = useMemo(() => calculateImpactLedger(scans), [scans]);
  const datasetBundle = useMemo(() => exportActiveLearningBundle(scans), [scans]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scans));
    } catch {
      // ignore quota errors
    }
  }, [scans]);

  useEffect(() => {
    checkBackendHealth().then(setBackendOnline);
  }, []);

  const drawBoxOverlay = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, bbox: [number, number, number, number], label: string, alert: boolean) => {
      const [x, y, bw, bh] = bbox;
      const color = alert ? "#f59e0b" : "#10b981";
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(x * w, y * h, bw * w, bh * h);

      ctx.fillStyle = color;
      const text = ` ${label} `;
      ctx.font = "bold 14px Segoe UI, sans-serif";
      const tw = ctx.measureText(text).width + 10;
      const ly = Math.max(22, y * h);
      ctx.fillRect(x * w, ly - 22, tw, 22);
      ctx.fillStyle = "#04120e";
      ctx.fillText(text, x * w + 5, ly - 6);
    },
    []
  );

  const recordScan = useCallback(
    (
      itemId: WasteItemId,
      score: number,
      bbox: [number, number, number, number],
      confidence: number,
      latencyMs: number,
      verified = false
    ) => {
      const dec = evaluateDisposalDecision({ itemId, cityId, contaminationScore: score });
      const rec: ScanRecord = {
        id: `scan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        cityId,
        itemId,
        itemLabel: dec.itemLabel,
        material: dec.material,
        primaryBin: dec.primaryBin,
        contaminationScore: dec.contaminationScore,
        contaminationPrevented: dec.contaminationAlert,
        estimatedWeightKg: dec.estimatedWeightKg,
        confidence,
        bbox,
        verifiedByUser: verified,
        inferenceMode: tfReady === "ready" ? "edge_tfjs" : "edge_heuristic",
        latencyMs,
      };
      setScans((prev) => [rec, ...prev].slice(0, 200));
    },
    [cityId, tfReady]
  );

  const runSampleScenario = useCallback(
    (scenario: SampleScenario, autoLog = false) => {
      setWebcamOn(false);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setActiveSampleId(scenario.id);
      setSelectedItemId(scenario.itemId);
      setContaminationOverride(null);
      setDeepResult(null);

      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = 480;
      const h = 360;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const t0 = performance.now();
      scenario.draw(ctx, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const itemMeta = ITEM_CATALOG[scenario.itemId];
      const pix = analyzeImagePixels(imgData.data, w, h, itemMeta.material);
      const latency = Math.max(4, Math.round(performance.now() - t0));

      const dec = evaluateDisposalDecision({
        itemId: scenario.itemId,
        cityId,
        contaminationScore: pix.contaminationScore,
      });
      drawBoxOverlay(ctx, w, h, scenario.bbox, `${itemMeta.resinCode} • Contam ${pix.contaminationScore}%`, dec.contaminationAlert);

      setPixelResult(pix);
      setCurrentBbox(scenario.bbox);
      setInferenceMeta({ mode: "Edge Pixel + Municipality Graph", latencyMs: latency, confidence: 0.94 });
      if (autoLog) {
        recordScan(scenario.itemId, pix.contaminationScore, scenario.bbox, 0.94, latency, false);
      }
    },
    [cityId, drawBoxOverlay, recordScan]
  );

  // Draw initial scenario on mount and when switching back to scanner/kiosk
  useEffect(() => {
    if (activeTab === "scanner" || kioskMode) {
      const s = SAMPLE_SCENARIOS.find((x) => x.id === activeSampleId) ?? SAMPLE_SCENARIOS[0];
      const t = setTimeout(() => runSampleScenario(s, false), 40);
      return () => clearTimeout(t);
    }
  }, [activeTab, kioskMode]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLoadTfModel = async () => {
    setTfReady("loading");
    const m = await loadEdgeVisionModel();
    setTfReady(m ? "ready" : "idle");
    setStatusMsg(
      m
        ? "Dual Edge-AI loaded on WebGL/WASM (COCO-SSD + MobileNet-1000 ImageNet)!"
        : "Edge fallback active (model download unavailable offline)."
    );
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setWebcamOn(false);
    setActiveSampleId("");
    setContaminationOverride(null);
    setDeepResult(null);

    const img = new Image();
    img.onload = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const w = 480;
      const h = 360;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#050d0c";
      ctx.fillRect(0, 0, w, h);
      const scale = Math.min(w / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);

      const t0 = performance.now();
      let detectedItem: WasteItemId = selectedItemId;
      let bbox: [number, number, number, number] = [0.15, 0.15, 0.7, 0.7];
      let conf = 0.86;
      let mode = "Edge Pixel Analyzer";

      setTfReady((prev) => (prev === "idle" ? "loading" : prev));
      const det = await detectWasteOnEdge(canvas, w, h, img);
      if (det) {
        setTfReady("ready");
        detectedItem = det.itemId;
        bbox = det.bbox;
        conf = det.confidence;
        mode = det.engineLabel;
      }

      const imgData = ctx.getImageData(0, 0, w, h);
      const itemMeta = ITEM_CATALOG[detectedItem];
      const pix = analyzeImagePixels(imgData.data, w, h, itemMeta.material);
      const latency = Math.max(8, Math.round(performance.now() - t0));
      const dec = evaluateDisposalDecision({
        itemId: detectedItem,
        cityId,
        contaminationScore: pix.contaminationScore,
      });
      drawBoxOverlay(ctx, w, h, bbox, `${itemMeta.resinCode} • ${pix.contaminationScore}%`, dec.contaminationAlert);

      setSelectedItemId(detectedItem);
      setPixelResult(pix);
      setCurrentBbox(bbox);
      setInferenceMeta({ mode, latencyMs: latency, confidence: conf });
      recordScan(detectedItem, pix.contaminationScore, bbox, conf, latency, false);
      setStatusMsg(`Scanned uploaded image in ${latency}ms (${mode}).`);
    };
    img.src = URL.createObjectURL(file);
  };

  const toggleWebcam = async () => {
    if (webcamOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setWebcamOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setWebcamOn(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
      handleLoadTfModel();
    } catch {
      setStatusMsg("Camera permission unavailable — use Built-in Test Scenarios or Upload Photo.");
    }
  };

  const captureWebcamFrame = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const w = 480;
    const h = 360;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);

    const t0 = performance.now();
    const det = await detectWasteOnEdge(canvas, w, h);
    const detectedItem: WasteItemId = det?.itemId ?? selectedItemId;
    const bbox: [number, number, number, number] = det?.bbox ?? [0.18, 0.18, 0.64, 0.64];
    const conf = det?.confidence ?? 0.85;
    const imgData = ctx.getImageData(0, 0, w, h);
    const pix = analyzeImagePixels(imgData.data, w, h, ITEM_CATALOG[detectedItem].material);
    const latency = Math.max(8, Math.round(performance.now() - t0));

    setSelectedItemId(detectedItem);
    setPixelResult(pix);
    setCurrentBbox(bbox);
    setContaminationOverride(null);
    setInferenceMeta({
      mode: det ? det.engineLabel : "Edge Live Pixel Analysis",
      latencyMs: latency,
      confidence: conf,
    });
    recordScan(detectedItem, pix.contaminationScore, bbox, conf, latency, false);
    setStatusMsg(`Captured webcam frame in ${latency}ms!`);
  };

  const handleDeepBackendInspect = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setDeepLoading(true);
    canvas.toBlob(async (blob) => {
      if (!blob) {
        setDeepLoading(false);
        return;
      }
      const res = await runDeepInspect({
        blob,
        cityId,
        itemId: selectedItemId,
        material: ITEM_CATALOG[selectedItemId].material,
      });
      setDeepResult(res);
      setDeepLoading(false);
      setStatusMsg(res ? `Deep Inspection completed via ${res.engine}!` : "Local FastAPI server not running; using Edge-AI mode.");
    }, "image/png");
  };

  const handleVerifyAndSaveDataset = () => {
    recordScan(selectedItemId, effectiveScore, currentBbox, inferenceMeta.confidence, inferenceMeta.latencyMs, true);
    setStatusMsg("Verified & saved to Impact Ledger + Active-Learning Open Dataset!");
  };

  const handleExportAuditReport = async () => {
    const apiMd = backendOnline
      ? await requestAuditMarkdown({ facilityName: `${city.name} Pilot Station`, cityId, scans })
      : null;
    const fallbackMd =
      `# SortZero Waste Contamination Audit — ${city.name}\n\n` +
      `- **Rule Authority:** ${city.authority}\n` +
      `- **Total Items Inspected:** ${ledger.totalItemsScanned}\n` +
      `- **Contamination Batches Intercepted:** ${ledger.contaminatedBatchesSaved} (~${ledger.protectedRecyclingBatchKg} kg blue-bin protected)\n` +
      `- **Total Waste Diverted:** ${ledger.totalDivertedKg} kg\n` +
      `- **Estimated GHG Savings (US EPA WARM v16):** **${ledger.totalCo2eSavedKg} kg CO2e**\n`;
    downloadText(`sortzero_audit_${cityId}.md`, apiMd || fallbackMd, "text/markdown");
    setStatusMsg("Downloaded Facility Contamination Audit Report (.md)!");
  };

  const meterColor =
    effectiveScore >= 55 ? "#f43f5e" : effectiveScore >= 30 ? "#f59e0b" : "#10b981";

  // --- FULLSCREEN KIOSK STATION MODE ---
  if (kioskMode) {
    return (
      <div className="kiosk-shell">
        <div className="card-head">
          <div className="brand">
            <div className="brand-icon"><Recycle size={22} /></div>
            <div>
              <h1>SortZero Station Kiosk — {city.name}</h1>
              <p>{city.authority} • Hold item in front of camera or select test object</p>
            </div>
          </div>
          <div className="row">
            <select
              className="select-input"
              value={cityId}
              onChange={(e) => setCityId(e.target.value as CityId)}
            >
              {CITIES.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.country})</option>
              ))}
            </select>
            <button className="btn btn-ghost" onClick={() => setKioskMode(false)}>
              <Minimize2 size={16} /> Exit Kiosk
            </button>
          </div>
        </div>

        <div className="kiosk-grid">
          <div className="card">
            <div className="stage-wrap">
              {webcamOn ? (
                <video ref={videoRef} className="stage-video" muted playsInline />
              ) : (
                <canvas ref={canvasRef} className="stage-canvas" />
              )}
              <div className="stage-overlay-pill">
                ⚡ {inferenceMeta.mode} • {inferenceMeta.latencyMs}ms
              </div>
            </div>
            <div className="row" style={{ marginBottom: 10 }}>
              <button className="btn btn-primary" onClick={toggleWebcam}>
                <Camera size={16} /> {webcamOn ? "Stop Camera" : "Start Kiosk Camera"}
              </button>
              {webcamOn && (
                <button className="btn btn-secondary" onClick={captureWebcamFrame}>
                  <ScanLine size={16} /> Scan Now
                </button>
              )}
            </div>
            <div className="samples-grid">
              {SAMPLE_SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  className={`sample-tile ${activeSampleId === s.id ? "active" : ""}`}
                  onClick={() => runSampleScenario(s, true)}
                >
                  <span className="sample-tag">{s.tag}</span>
                  <strong>{s.title}</strong>
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <div className={`bin-banner bin-${decision.primaryBin}`} style={{ padding: "28px 26px" }}>
              <div>
                <div className="muted" style={{ fontWeight: 700 }}>DROP INTO THIS BIN:</div>
                <div className="bin-title" style={{ fontSize: 34 }}>{city.binLabels[decision.primaryBin]}</div>
                <div className="bin-sub">{decision.itemLabel} ({decision.resinCode})</div>
              </div>
              <span className={`pill ${binBadgeClass(decision.primaryBin)}`} style={{ fontSize: 15, padding: "8px 16px" }}>
                {decision.primaryBin.replace("_", " ")}
              </span>
            </div>

            {decision.hazardWarning && (
              <div className="hazard-box">
                <ShieldAlert size={20} /> {decision.hazardWarning}
              </div>
            )}

            <h3 style={{ margin: "8px 0" }}>1-Step Prep Before Dropping:</h3>
            <ol className="steps-list" style={{ fontSize: 17 }}>
              {decision.prepSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>

            <div className="row" style={{ marginTop: 18 }}>
              <button className="btn btn-primary" onClick={handleVerifyAndSaveDataset}>
                <CheckCircle2 size={16} /> Confirm Sorted Correctly (+Log Impact)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon"><Recycle size={22} /></div>
          <div>
            <h1>SortZero</h1>
            <p>Edge-AI Contamination &amp; Multi-Material Sorting Engine • Arbiter Hacks V1 (Rethinking Waste)</p>
          </div>
        </div>

        <div className="top-controls">
          <select
            aria-label="Municipality Rule Set"
            className="select-input"
            value={cityId}
            onChange={(e) => setCityId(e.target.value as CityId)}
          >
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>📍 {c.name} ({c.country})</option>
            ))}
          </select>

          <span className={`pill ${tfReady === "ready" ? "pill-green" : "pill-blue"}`}>
            <Cpu size={13} /> {tfReady === "ready" ? "COCO + MobileNet-1000 Ready" : tfReady === "loading" ? "Loading Edge Models..." : "Edge AI (0$ Offline)"}
          </span>

          <span className={`pill ${backendOnline ? "pill-green" : "pill-slate"}`}>
            <Sparkles size={13} /> {backendOnline ? "FastAPI Deep API: Online" : "Standalone Edge Mode"}
          </span>

          <button className="btn btn-amber" onClick={() => setKioskMode(true)}>
            <Maximize2 size={15} /> Kiosk Mode
          </button>
        </div>
      </header>

      <nav className="tabs-bar">
        <button className={`tab-btn ${activeTab === "scanner" ? "active" : ""}`} onClick={() => setActiveTab("scanner")}>
          <ScanLine size={16} /> 1. Live Contamination Scanner
        </button>
        <button className={`tab-btn ${activeTab === "impact" ? "active" : ""}`} onClick={() => setActiveTab("impact")}>
          <BarChart3 size={16} /> 2. EPA WARM CO2e Impact &amp; Audit ({ledger.totalItemsScanned})
        </button>
        <button className={`tab-btn ${activeTab === "dataset" ? "active" : ""}`} onClick={() => setActiveTab("dataset")}>
          <Database size={16} /> 3. Open Active-Learning Dataset ({scans.length})
        </button>
      </nav>

      <main className="main-wrap">
        {statusMsg && (
          <div
            style={{
              marginBottom: 14,
              padding: "10px 14px",
              borderRadius: 12,
              background: "rgba(16, 185, 129, 0.14)",
              border: "1px solid rgba(16, 185, 129, 0.4)",
              fontSize: 13,
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            <span>{statusMsg}</span>
            <button
              style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}
              onClick={() => setStatusMsg("")}
            >
              ✕
            </button>
          </div>
        )}

        {/* TAB 1: LIVE SCANNER */}
        {activeTab === "scanner" && (
          <div className="scanner-grid">
            <section className="card">
              <div className="card-head">
                <h2><Camera size={18} color="#10b981" /> Inspection Camera / Sample Bench</h2>
                <div className="row">
                  <button className="btn btn-primary" onClick={toggleWebcam}>
                    <Camera size={15} /> {webcamOn ? "Stop Webcam" : "Live Webcam"}
                  </button>
                  {webcamOn && (
                    <button className="btn btn-secondary" onClick={captureWebcamFrame}>
                      <ScanLine size={15} /> Capture &amp; Inspect
                    </button>
                  )}
                  <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
                    <Upload size={15} /> Upload Photo
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={handleUploadPhoto}
                  />
                </div>
              </div>

              <div className="stage-wrap">
                {webcamOn ? (
                  <video ref={videoRef} className="stage-video" muted playsInline />
                ) : (
                  <canvas ref={canvasRef} className="stage-canvas" />
                )}
                <div className="stage-overlay-pill">
                  ⚡ {inferenceMeta.mode} • {inferenceMeta.latencyMs}ms • {Math.round(inferenceMeta.confidence * 100)}% conf
                </div>
              </div>

              <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
                <span className="muted"><b>1-Click Realistic Test Scenarios</b> (runs real pixel contamination analysis):</span>
                {tfReady === "idle" && (
                  <button className="btn btn-ghost" style={{ padding: "5px 10px", fontSize: 12 }} onClick={handleLoadTfModel}>
                    <Cpu size={13} /> Preload COCO + MobileNet-1000
                  </button>
                )}
              </div>

              <div className="samples-grid">
                {SAMPLE_SCENARIOS.map((s) => (
                  <button
                    key={s.id}
                    className={`sample-tile ${activeSampleId === s.id ? "active" : ""}`}
                    onClick={() => runSampleScenario(s, true)}
                  >
                    <span className="sample-tag">{s.tag}</span>
                    <strong>{s.title}</strong>
                    <span style={{ fontSize: 11, color: "#94a3b8" }}>{s.subtitle}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <h2><Leaf size={18} color="#38bdf8" /> Municipality Routing &amp; Contamination Verdict</h2>
                <span className="pill pill-blue">{city.name}</span>
              </div>

              <div className={`bin-banner bin-${decision.primaryBin}`}>
                <div>
                  <div className="muted" style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.7 }}>
                    DIRECT TO BIN ({city.authority})
                  </div>
                  <div className="bin-title">{city.binLabels[decision.primaryBin]}</div>
                  <div className="bin-sub">{decision.itemLabel} • Code: <b>{decision.resinCode}</b></div>
                </div>
                <span className={`pill ${binBadgeClass(decision.primaryBin)}`} style={{ fontSize: 13, padding: "6px 12px" }}>
                  {decision.primaryBin.replace("_", " ")}
                </span>
              </div>

              {decision.hazardWarning && (
                <div className="hazard-box">
                  <AlertTriangle size={18} />
                  <span>{decision.hazardWarning}</span>
                </div>
              )}

              <div className="meter-wrap">
                <div className="meter-row">
                  <span><b>Surface Contamination / MRF Risk Score</b></span>
                  <span style={{ fontWeight: 900, color: meterColor }}>{effectiveScore} / 100</span>
                </div>
                <div className="meter-bar">
                  <div className="meter-fill" style={{ width: `${effectiveScore}%`, background: meterColor }} />
                </div>
                <p className="muted" style={{ margin: "8px 0 6px" }}>{decision.contaminationReason}</p>
                <div className="row" style={{ fontSize: 11, color: "#94a3b8" }}>
                  {pixelResult.detectedSignals.map((sig, i) => (
                    <span key={i} className="pill pill-slate">{sig}</span>
                  ))}
                </div>

                {/* Interactive Contamination Simulation Slider for Judges */}
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid rgba(148,163,184,0.15)" }}>
                  <div className="row" style={{ justifyContent: "space-between", fontSize: 12 }}>
                    <label htmlFor="contamSlider" className="muted">
                      Simulate Clean ↔ Greasy/Soiled (watch bin rule flip live):
                    </label>
                    <select
                      className="select-input"
                      style={{ padding: "4px 8px", fontSize: 12 }}
                      value={selectedItemId}
                      onChange={(e) => {
                        setSelectedItemId(e.target.value as WasteItemId);
                        setContaminationOverride(null);
                      }}
                    >
                      {Object.values(ITEM_CATALOG).map((it) => (
                        <option key={it.id} value={it.id}>{it.label}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    id="contamSlider"
                    type="range"
                    min={0}
                    max={100}
                    value={effectiveScore}
                    onChange={(e) => setContaminationOverride(Number(e.target.value))}
                    style={{ width: "100%", marginTop: 6, accentColor: "#10b981" }}
                  />
                </div>
              </div>

              <h3 style={{ margin: "0 0 8px", fontSize: 14 }}>Multi-Material Component Breakdown</h3>
              <div className="component-list">
                {decision.components.map((comp, idx) => (
                  <div key={idx} className="component-row">
                    <div>
                      <strong>{comp.name}</strong> <span className="muted">({comp.resinOrCode})</span>
                      <div className="muted" style={{ fontSize: 12 }}>{comp.action}</div>
                    </div>
                    <span className={`pill ${binBadgeClass(comp.bin)}`}>{comp.bin.replace("_", " ")}</span>
                  </div>
                ))}
              </div>

              <h3 style={{ margin: "0 0 6px", fontSize: 14 }}>Required Prep Steps</h3>
              <ol className="steps-list">
                {decision.prepSteps.map((st, idx) => (
                  <li key={idx}>{st}</li>
                ))}
              </ol>

              {deepResult && (
                <div className="meter-wrap" style={{ borderLeft: "4px solid #38bdf8" }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "#7dd3fc", marginBottom: 4 }}>
                    FastAPI Deep Inspector ({deepResult.engine})
                  </div>
                  <div className="muted">{deepResult.reason}</div>
                  {deepResult.gemini_vision_note && (
                    <div style={{ marginTop: 6, fontSize: 13 }}>{deepResult.gemini_vision_note}</div>
                  )}
                </div>
              )}

              <div className="row">
                <button className="btn btn-primary" onClick={handleVerifyAndSaveDataset}>
                  <CheckCircle2 size={15} /> Verify &amp; Save to Open Dataset + Impact
                </button>
                {backendOnline && (
                  <button className="btn btn-secondary" onClick={handleDeepBackendInspect} disabled={deepLoading}>
                    <Sparkles size={15} /> {deepLoading ? "Inspecting..." : "Run FastAPI Deep Inspect"}
                  </button>
                )}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: IMPACT & AUDIT */}
        {activeTab === "impact" && (
          <div>
            <div className="kpi-grid">
              <div className="kpi-tile">
                <span className="kpi-label">Total Items Inspected</span>
                <div className="kpi-val">{ledger.totalItemsScanned}</div>
                <div className="kpi-sub">Across {city.name} &amp; active sessions</div>
              </div>
              <div className="kpi-tile">
                <span className="kpi-label">Contaminated Batches Saved</span>
                <div className="kpi-val" style={{ color: "#f59e0b" }}>{ledger.contaminatedBatchesSaved}</div>
                <div className="kpi-sub">~{ledger.protectedRecyclingBatchKg} kg clean blue-bin protected</div>
              </div>
              <div className="kpi-tile">
                <span className="kpi-label">Waste Diverted from Landfill</span>
                <div className="kpi-val" style={{ color: "#38bdf8" }}>{ledger.totalDivertedKg} kg</div>
                <div className="kpi-sub">Recycle ({ledger.recycledCount}) • Compost ({ledger.compostedCount}) • E-Waste ({ledger.specialDropOffCount})</div>
              </div>
              <div className="kpi-tile">
                <span className="kpi-label">GHG Saved (US EPA WARM v16)</span>
                <div className="kpi-val">{ledger.totalCo2eSavedKg} kg</div>
                <div className="kpi-sub">CO2e avoided vs landfilling baseline</div>
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <h2><BarChart3 size={18} color="#10b981" /> Facility Contamination Audit Ledger</h2>
                <div className="row">
                  <button className="btn btn-primary" onClick={handleExportAuditReport}>
                    <Download size={15} /> Export Audit Report (.md)
                  </button>
                  <button className="btn btn-ghost" onClick={() => setScans([])}>Clear Session Log</button>
                </div>
              </div>

              <p className="muted" style={{ marginTop: 0 }}>
                Emission factors derived from <b>US EPA WARM v16</b> (kg CO2e/kg diverted: Aluminum {EPA_WARM_FACTORS_KG_CO2E_PER_KG.aluminum},
                Cardboard {EPA_WARM_FACTORS_KG_CO2E_PER_KG.cardboard}, E-Waste {EPA_WARM_FACTORS_KG_CO2E_PER_KG.e_waste_battery}, PET {EPA_WARM_FACTORS_KG_CO2E_PER_KG.plastic_pet}).
                Intercepting a high-contamination item prevents an average <b>18 kg</b> office blue-bin batch from MRF rejection.
              </p>

              {scans.length === 0 ? (
                <p className="muted">No items scanned yet. Go to Tab 1 and click any sample scenario or scan with your camera!</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>City</th>
                      <th>Bin Verdict</th>
                      <th>Contam Score</th>
                      <th>Batch Protected</th>
                      <th>Verified</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scans.slice(0, 25).map((s) => (
                      <tr key={s.id}>
                        <td><b>{s.itemLabel}</b><br /><span className="muted" style={{ fontSize: 11 }}>{s.material} • {s.estimatedWeightKg} kg</span></td>
                        <td>{s.cityId}</td>
                        <td><span className={`pill ${binBadgeClass(s.primaryBin)}`}>{s.primaryBin}</span></td>
                        <td><b>{s.contaminationScore}%</b></td>
                        <td>{s.contaminationPrevented ? <span className="pill pill-amber">Saved 18 kg bin</span> : "-"}</td>
                        <td>{s.verifiedByUser ? <span className="pill pill-green">Human Verified</span> : "Auto"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: OPEN ACTIVE-LEARNING DATASET */}
        {activeTab === "dataset" && (
          <div className="card">
            <div className="card-head">
              <div>
                <h2><Database size={18} color="#38bdf8" /> Open Recycling &amp; Contamination Dataset Exporter (CC-BY-4.0)</h2>
                <p className="muted" style={{ margin: "4px 0 0" }}>
                  Every verified correction in SortZero builds an open YOLO + COCO contamination dataset to train better municipal sorting vision models.
                </p>
              </div>
              <div className="row">
                <button
                  className="btn btn-primary"
                  onClick={() =>
                    downloadText(
                      "sortzero_yolo_annotations.txt",
                      `# classes.txt:\n${datasetBundle.classesTxt}\n# YOLO [class_id cx cy w h]:\n` +
                        datasetBundle.yoloLines.map((y) => `${y.filename}: ${y.line}`).join("\n")
                    )
                  }
                >
                  <Download size={15} /> Export YOLO (.txt)
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => downloadText("sortzero_coco_dataset.json", datasetBundle.cocoJson, "application/json")}
                >
                  <Download size={15} /> Export COCO/JSON
                </button>
              </div>
            </div>

            <h3 style={{ fontSize: 14, marginBottom: 8 }}>YOLO Normalized Bounding Boxes ({datasetBundle.yoloLines.length} samples)</h3>
            <div className="code-box">
              {datasetBundle.yoloLines.length === 0
                ? "# Scan or verify items in Tab 1 to populate YOLO annotations..."
                : datasetBundle.yoloLines.map((y) => `${y.filename}  ->  ${y.line}`).join("\n")}
            </div>

            <h3 style={{ fontSize: 14, margin: "16px 0 8px" }}>COCO / Active-Learning JSON Preview</h3>
            <div className="code-box">{datasetBundle.cocoJson}</div>
          </div>
        )}
      </main>
    </div>
  );
};
