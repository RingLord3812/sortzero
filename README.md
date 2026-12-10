# SortZero — Edge-AI Waste Contamination & Multi-Material Sorting Engine

> **Arbiter Hacks V1 — Theme Track: Rethinking Waste**  
> **Live Demo (GitHub Pages):** https://ringlord3812.github.io/sortzero/  
> **Repository:** https://github.com/RingLord3812/sortzero  
> Stopping recycling stream contamination ("wish-cycling") at the bin using zero-cost browser Edge-AI (COCO-SSD + MobileNet-1000), pixel-level surface contamination analysis, municipality-specific rule graphs, EPA WARM v16 CO2e accounting, and open active-learning dataset exports.

## Why SortZero?
Across North American, European, and Asian municipal recycling facilities (MRFs), **25–35% of blue-bin loads are contaminated** by wish-cycling: grease-soaked pizza boxes, unemptied poly-lined coffee cups, soft plastic film bags that tangle spinning MRF disc screens, and lithium-ion batteries that trigger sorting-plant fires. A single contaminated item can cause an entire 18 kg office bin—or multi-ton bale—to be rejected to landfill.

Existing waste apps simply call a cloud LLM to say *"this is a box -> recycle"*, ignoring **surface contamination**, **multi-material components**, **local municipal rules**, and **real-world offline deployment cost**.

## Core Capabilities
1. **Zero-Cost Dual-Model Browser Edge Vision & Pixel Contamination Analyzer (`<80ms`, Offline-Ready):**
   - Runs **TensorFlow.js COCO-SSD + MobileNet v2 (1,000 ImageNet classes)** directly on browser WebGL/WASM to recognize real uploaded photos (bottles, cartons/pizza boxes, coffee mugs, plastic bags, cans, batteries, glass jars, organic food) + a deterministic **RGBA pixel-level contamination engine** detecting dark amber oil/grease saturation on corrugated fiber, liquid residue, and surface inhomogeneity—zero cloud server required.
2. **Municipality Rule Graph (4 Real Jurisdictions):**
   - Live rule switching across **San Francisco (Recology 3-Bin)**, **New York City (DSNY)**, **Tokyo (Shibuya 3-Part PET & Resource Separation)**, and **Ho Chi Minh City (Vietnam Law on Environmental Protection 2020)**.
3. **Multi-Material Component Splitter & 1-Step Prep Directives:**
   - Automatically decomposes complex objects (e.g., Takeout Coffee Cup -> Cardboard Sleeve `RECYCLE`, Rigid `#5 PP` Lid `RECYCLE/LOCAL`, Poly-Lined Cup `LANDFILL`; Greasy Pizza Box -> Clean Lid `RECYCLE`, Oil-Soaked Bottom `COMPOST/LANDFILL`) and flags **Lithium-Ion Fire Hazards** & **LDPE Film MRF Tanglers**.
4. **US EPA WARM v16 CO2e & Contamination Audit Ledger:**
   - Calculates real diverted mass (kg), greenhouse gas reduction (`kg CO2e` via EPA WARM v16 factors), and protected blue-bin batches, exporting downloadable Markdown facility audit reports.
5. **Fullscreen Bin-Mounted Kiosk Mode:**
   - High-contrast tablet/kiosk interface engineered for real-world deployment above school, cafe, and office sorting stations at `$0/month`.
6. **Open Active-Learning Dataset Exporter (CC-BY-4.0):**
   - Human-verified scans export directly as **YOLO normalized `.txt` annotations + `classes.txt`** and **COCO-compatible JSON** to help communities fine-tune stronger recycling vision models.
7. **Optional Python FastAPI Deep Inspector (`backend/`):**
   - Provides Pillow pixel inspection + optional Gemini Vision multi-material reasoning + Markdown facility audit API when hosted locally or on-prem.

## Quick Start

### Frontend (Edge-First Web App — Runs Standalone / GitHub Pages)
```bash
cd frontend
npm install
npm test        # Vitest unit tests (rules, pixel analyzer, WARM, YOLO export)
npm run dev     # http://localhost:5173
npm run build   # Static production bundle in frontend/dist
```

### Optional Backend (Python FastAPI Deep Inspector)
```bash
cd backend
uv sync --extra dev
uv run pytest -v
uv run uvicorn sortzero.app:app --host 127.0.0.1 --port 8000
```

## Architecture
- `frontend/src/engine/contaminationAnalyzer.ts` — Deterministic RGBA pixel grease/stain/moisture analyzer
- `frontend/src/engine/municipalityRules.ts` — 4-city rule graph & multi-material component decomposition
- `frontend/src/engine/impactCalculator.ts` — US EPA WARM v16 GHG & batch-contamination accounting
- `frontend/src/engine/datasetExporter.ts` — YOLO + COCO open dataset exporter
- `frontend/src/engine/edgeVision.ts` — Client-side TensorFlow.js COCO-SSD WebGL/WASM inference
- `backend/src/sortzero/` — Optional FastAPI + Pillow + Gemini Vision Deep Inspector & Audit API
- `.github/workflows/deploy-pages.yml` — Automated Vitest + Pytest CI & GitHub Pages deployment
