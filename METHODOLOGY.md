# Methodology — Sightline C9

## 1. The Pro VALORANT & Game Changers Coaching Problem
Coaches preparing for VCT Americas and Game Changers matches face two acute VOD-review bottlenecks:
1. **Static utility heatmaps hide timing**: Knowing an enemy Omen smokes A-Main in 84% of Defense rounds is incomplete without knowing *when* the smoke pops (`01:31`) and *when* the 5-second unsmoked re-hit gap opens (`01:16`).
2. **Operator counter-planning depends on live round economy**: Enemy Awpers buy Operators dynamically based on credit thresholds (`$4,700`–`$5,400`), Defense/Attack bias, and Ultimate economy (Chamber *Tour de Force* / Jett *Bladestorm*).

## 2. Architecture & Algorithmic Approach
- **Round-Clock Utility State Machine (`src/engine/utilityEngine.ts`)**: Evaluates every utility lineup (`SMOKE`, `FLASH`, `RECON`, `STALL`) against the 100-second round clock (`01:40 → 00:00`) to classify `INCOMING`, `ACTIVE`, `EXPIRING_SOON`, and `EXPIRED` states, automatically surfacing defensive fade gaps.
- **Economy-Aware Operator Predictor (`src/engine/operatorEngine.ts`)**: Models Operator purchase probability from round economy state, sniper credit bank, sniper-specific buy threshold, Defense preference weight, and sniper ultimate availability, pairing the risk forecast with exact SVG sightline cones and counter-utility protocols.
- **GRID VALORANT Ingestion (`src/engine/gridValParser.ts`)**: Parses both GRID Series State JSON (`games[].segments[].events[]`) and GRID Events JSONL streams, normalizing raw or 0–100 coordinates directly onto Ascent, Haven, and Bind tactical blueprints.
