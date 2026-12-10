# Arbiter Hacks V1 — Devpost Submission Copy (Theme Track: Rethinking Waste)

> Ready to paste directly into Devpost.
> - **Public GitHub Repo:** https://github.com/RingLord3812/sortzero
> - **Live Demo URL (GitHub Pages):** https://ringlord3812.github.io/sortzero/
> - **Demo Video:** Upload `demo/SortZero_ArbiterHacksV1_Demo.mp4` to YouTube/Vimeo and paste the link below.

---

## Project Title
**SortZero — Edge-AI Contamination & Multi-Material Waste Sorting Engine**

## Tagline (Short Pitch)
Stop recycling contamination at the bin: offline-ready browser Edge-AI that detects grease/multi-material traps, applies local city rules, tracks EPA WARM CO2e savings, and exports open YOLO datasets.

---

## Mandatory Theme Track Paragraph — Specific Waste Problem & Measurement Plan
SortZero directly targets **single-stream recycling contamination ("wish-cycling")**, which currently causes **25–35% of municipal blue-bin material** to be rejected to landfill when items like grease-soaked pizza boxes, unemptied poly-lined coffee cups, soft LDPE plastic film (MRF disc-screen tanglers), and lithium-ion batteries (sorting-plant fire hazards) are mis-sorted. To measure real-world effectiveness at a pilot campus, cafe, or office sorting station running SortZero in Kiosk Mode, we track three concrete KPIs inside SortZero's built-in audit ledger against a 2-week pre-deployment baseline bin audit: **(1) Contamination Interception Rate** (percentage of high-risk soiled/composite/hazard items diverted out of the blue bin before disposal), **(2) Facility Contamination Rate Drop** (measured by weight during weekly custodian bin audits, targeting a reduction from ~28% baseline to `<10%`), and **(3) Verified GHG & Mass Diverted** calculated using **US EPA WARM v16** emission factors (`kg CO2e` saved per material diverted + protected 18 kg blue-bin batches).

---

## Inspiration
Every day, well-meaning people throw greasy pizza boxes, half-full takeout coffee cups, and plastic grocery bags into recycling bins hoping they'll be recycled. In reality, Material Recovery Facilities (MRFs) reject entire contaminated bales to landfill—and soft film or crushed lithium-ion batteries literally shut down or ignite sorting machinery. Existing AI recycling apps are thin cloud wrappers that say "cardboard -> recycle" without checking whether the cardboard is soaked in oil, whether a coffee cup has 3 different materials, or what the user's actual city accepts. We built **SortZero** so any recycled tablet or laptop mounted above a trash station can run real-time contamination-aware sorting at **$0/month operating cost**.

## What It Does
- **Real-Time Dual-Model Edge-AI & Pixel-Level Contamination Analysis:** Combines client-side **TensorFlow.js COCO-SSD + MobileNet v2 (1,000 ImageNet classes)** object recognition for real uploaded photos and webcam frames with a deterministic **RGBA pixel contamination engine** that inspects surface luminance drops, dark amber grease saturation on paper fibers, and residue signals in `<80ms` directly in the browser—working completely offline.
- **4-City Municipality Rule Graph:** Instantly switches bin verdicts and 1-step prep rules across **San Francisco (Recology)**, **New York City (DSNY)**, **Tokyo (Shibuya 3-part PET separation)**, and **Ho Chi Minh City (Vietnam Law on Environmental Protection 2020)**.
- **Multi-Material Component Splitter & Hazard Guard:** Decomposes composite items (e.g., Takeout Coffee Cup -> Cardboard Sleeve to Recycle, `#5 PP` Lid per local rules, Poly-Lined Cup to Landfill; Greasy Pizza Box -> tear clean lid to Recycle, route soiled bottom to Compost/Trash) and triggers immediate fire/tangler alerts for Lithium-Ion cells and LDPE film bags.
- **Live EPA WARM v16 Impact Ledger & Facility Audit Reports:** Tracks diverted kilograms, prevented contamination batches, and `kg CO2e` saved using US EPA WARM v16 emission factors, with 1-click Markdown audit report export.
- **Fullscreen Bin-Mounted Kiosk Mode:** High-contrast station display designed for zero-friction real-world deployment in offices, schools, and cafes.
- **Open Active-Learning Dataset Exporter (CC-BY-4.0):** Turns human-verified scans into downloadable **YOLO normalized `.txt` + `classes.txt`** and **COCO JSON** datasets so communities can continuously improve open-source recycling vision models.

## How We Built It
- **Edge-First Frontend:** React 19, TypeScript, Vite, TensorFlow.js (`@tensorflow-models/coco-ssd`), HTML5 Canvas 2D pixel analysis, WebRTC camera capture, and Vitest unit tests. Designed to run 100% client-side on GitHub Pages with zero backend dependency so deployment cost is `$0/month`.
- **Optional Deep Inspection Backend:** Python 3.12, FastAPI, Pillow (server-side RGB contamination analyzer), optional Gemini Vision (`google-genai`) multi-material reasoning, and Pytest test suite.
- **CI/CD:** GitHub Actions running both Vitest and Pytest on every commit and automatically deploying the production Edge-AI bundle to GitHub Pages.

## Challenges We Ran Into
1. **Avoiding "AI Slop" Cloud Dependency:** Cloud vision APIs cost money per frame and lag on poor Wi-Fi near basement/outdoor bins. Pairing lightweight on-device TF.js detection with deterministic pixel-level surface contamination heuristics let us run sub-80ms inspections offline while keeping an optional FastAPI Deep Inspector for complex enterprise audits.
2. **Municipality Fragmentation:** A greasy pizza box goes to Green Compost in San Francisco, Brown Compost/Trash in NYC, and Residual Waste in HCMC; PET bottle caps stay ON in San Francisco but must be REMOVED along with plastic labels in Tokyo. Encoding a structured rule graph cleanly separated material recognition from local policy.

## Accomplishments We're Proud Of
- Built a complete, deployable Edge-AI sorting workstation with **zero recurring infrastructure cost** and a live **Kiosk Station Mode**.
- Shipped **6 built-in realistic canvas test scenarios** plus an interactive contamination simulator slider so any judge can verify every contamination trap and city-rule flip in seconds—even without holding trash up to a webcam.
- Automated test coverage across both TypeScript (Vitest) and Python (Pytest) verifying every municipality rule, pixel grease threshold, EPA WARM calculation, and YOLO bounding-box export.

## What's Next for SortZero
- Fine-tune a compact custom **YOLOv8-nano / ONNX-Web** model directly on our exported active-learning dataset + TACO/TrashNet to detect resin codes (`#1`–`#7`) and moisture/grease patches natively in a single pass.
- Add barcode/QR municipal packaging lookup and expandable community JSON rule packs via PRs.
- Pilot Kiosk Mode on a low-cost recycled tablet above a university cafeteria recycling station to publish real 30-day contamination reduction data.

## Built With
`typescript`, `react`, `vite`, `tensorflow.js`, `html5-canvas`, `python`, `fastapi`, `pillow`, `gemini-api`, `vitest`, `pytest`, `github-actions`
