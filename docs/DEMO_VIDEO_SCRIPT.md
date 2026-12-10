# SortZero — 2m 30s Demo Video Script (Arbiter Hacks V1)

> **Target Length:** 2:15 – 2:45 (strictly within Arbiter Hacks V1's 2–3 minute limit!)  
> **Recording Setup:** Open SortZero at `http://localhost:5173` (or your GitHub Pages URL) in 1920×1080 fullscreen browser; use OBS Studio or Windows Snipping Tool screen recorder + mic (or narrate clearly in English).

---

### [0:00 – 0:20] The Problem (Hook)
- **Visual:** Start on SortZero Tab 1 showing the **Greasy Pizza Box** selected with the big amber/green contamination alert.
- **Narration:**
  > "Up to 35% of curbside recycling gets thrown into landfills because of wish-cycling — throwing greasy pizza boxes, plastic-lined coffee cups, or plastic film into the blue bin. One contaminated item can ruin an entire recycling batch. Meet **SortZero**: a zero-cost, offline-ready Edge-AI waste contamination and multi-material sorting engine."

### [0:20 – 1:05] Live Contamination Detection + Municipality Rule Flip
- **Visual:**
  1. Show **Greasy Pizza Box** in **San Francisco** -> highlight the pixel contamination score (`~78/100`), the detected grease patch signal, and the 2-component split (*Tear off clean top lid -> Recycle; Put greasy bottom -> Green Compost*).
  2. Drag the **Clean ↔ Greasy simulation slider** down below 50 -> watch the verdict flip live to **Blue Bin Recycling**!
  3. Switch the city dropdown from **San Francisco** to **Tokyo (Shibuya)** and click **Clean PET #1 Bottle** -> show how rules instantly adapt (*Peel label & remove cap separately in Tokyo vs Keep cap on in San Francisco*).
  4. Click **3-Part Takeout Coffee Cup** -> show the 3 separate components (Cardboard Sleeve, `#5 PP` Lid, Poly-Lined Cup Body).
  5. Click **Lithium-Ion Battery** -> show the red **FIRE HAZARD** banner directing to Special E-Waste Drop-Off.
- **Narration:**
  > "Unlike basic wrappers that just say 'cardboard equals recycle', SortZero runs pixel-level surface contamination analysis directly in the browser in under 80 milliseconds—completely offline at zero server cost. For this greasy pizza box in San Francisco, SortZero detects oil saturation, blocks it from the blue bin, and tells you to tear off the clean lid for recycling while composting the greasy bottom. Drag the contamination slider to clean cardboard and the rule flips live. Switch from San Francisco to Tokyo on a PET bottle, and SortZero automatically enforces Shibuya's cap-and-label removal rule. It also splits multi-material coffee cups component-by-component and flags lithium-ion batteries as MRF fire hazards."

### [1:05 – 1:30] Real-World Feasibility: Kiosk Mode & Live Webcam
- **Visual:** Click **Kiosk Mode** button -> show the giant full-screen high-contrast bin-mounted tablet display -> click **Soft Plastic Grocery Film** (or hold up a real bottle to the webcam!). Exit Kiosk Mode.
- **Narration:**
  > "Because SortZero runs client-side with TensorFlow.js and HTML5 Canvas, any recycled tablet mounted above an office or campus sorting station can launch **Kiosk Mode** with zero cloud API bills and instant visual bin directives."

### [1:30 – 2:05] Measurable Impact (EPA WARM v16) & Open YOLO Dataset
- **Visual:**
  1. Click **Tab 2 (EPA WARM CO2e Impact & Audit)** -> highlight Total Items, Contaminated Batches Saved (`× 18 kg`), Diverted kg, and `kg CO2e` saved; click **Export Audit Report (.md)**.
  2. Click **Tab 3 (Open Active-Learning Dataset)** -> show the live normalized YOLO bounding boxes and COCO JSON; click **Export YOLO (.txt)**.
- **Narration:**
  > "To measure real-world impact, SortZero calculates avoided greenhouse gases using US EPA WARM v16 emission factors and tracks how many 18-kilogram recycling batches were protected from contamination—exportable as a Markdown facility audit report. Even better, every human-verified scan builds an open CC-BY-4.0 YOLO and COCO contamination dataset that municipalities and researchers can download to train better sorting models."

### [2:05 – 2:25] Closing & Tech Stack
- **Visual:** Briefly flash GitHub repo / passing Vitest + Pytest terminal or optional FastAPI Deep Inspector badge, then return to SortZero main screen.
- **Narration:**
  > "Built with React, TypeScript, TensorFlow.js, and an optional Python FastAPI Deep Inspector—fully tested with Vitest and Pytest and deployable free on GitHub Pages. That's SortZero: smarter sorting at the bin, zero contamination at the plant. Thanks for watching!"
