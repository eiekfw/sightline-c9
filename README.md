# Sightline C9 — VALORANT & Game Changers Tactical Utility & Operator Profiler

Built for **Cloud9 × JetBrains: Sky's The Limit Hackathon 2026** — **Category 1 (VAL/GC: VALORANT Tactical Scouting, Utility Placement & Operator Profiler)**.

- **Live Demo:** https://eiekfw.github.io/sightline-c9/
- **Video Demo:** https://youtu.be/NUd73waFljg
- **License:** MIT (`./LICENSE`)

Sightline C9 is a VCT-grade tactical scouting platform built specifically for **VALORANT and Game Changers** coaching staffs, uniting a chronological **2D Utility Placement & Timing-Gap Engine**, an **Economy-Aware Operator Tendency & Sightline Cone Profiler**, **Official GRID VALORANT JSON/JSONL Ingestion**, and an **Anti-Strat Briefing Workspace**.

## Core Modules

1. **Utility Placement & Round-Tempo Engine (`UtilityEngineView`)**
   - Architectural 2D callout blueprints for **Ascent**, **Haven (3-site)**, **Bind (Teleporters)**, and **Lotus (3-site Revolving Doors)**.
   - Interactive **Round-Clock Scrubber (`01:40` Barrier Drop → `00:00`)** with one-click **`Play Round Tempo`** simulation showing Smokes, Flashes, Recon Scans, and Stall/Molly zones with cast trajectories.
   - **Automated Fade-Gap Detector**: Pinpoints exact timing windows when defensive smokes or stalls expire (e.g., *Omen A-Main One-Way fades at 01:16 — 5s re-hit window*).

2. **Operator Tendency & Sniper Profiler (`OperatorProfilerView`)**
   - Interactive **Economy & Round-State Simulator** (`$1,800`–`$9,000` bank slider, `PISTOL / ECO / FORCE / BONUS / FULL BUY`, Side toggle, Jett/Chamber Ultimate toggle) computing real-time **Operator Buy Probability (0–97%)**, **Expected Weapon**, and **Site Hold Distribution**.
   - **Sniper Sightline Cone Blueprint + Visual Counter-Overlay**: Plots exact first-contact hold cones, contact timestamps, first-kill %, and untraded escape rates across **VCT Americas** (`C9 OXY`, `SEN zekken`, `G2 jawgemo`) and **VCT Game Changers** (`SR florescent`), with a 1-click **Visual Counter-Overlay** quantifying First-Kill risk reduction (e.g. `73% → 23%`) and a **Head-to-Head Compare Snipers (VCT vs GC)** mode.

3. **GRID VALORANT Data Hub (`GridValHubView`)**
   - Native parser for **GRID VALORANT Series State JSON** and **Series Events JSONL** streams (`player-used-ability`, `player-killed-player` with `weapon: "operator"`).
   - One-click **Map Coordinate Projection** injects parsed GRID utility & Operator kill lines directly onto the live 2D tactical blueprint.

4. **Anti-Strat Scouting Briefing (`AntiStratView`)**
   - Structured Pistol / Anti-Operator / Execute-Counter / Post-Plant protocol manager persisted locally, with one-click **Copy / Download Markdown Briefing**.

## Local Development & Verification

```bash
npm install
npm run dev      # Local dev server (http://localhost:5174)
npm test         # Vitest suite (Utility engine, Operator profiler, GRID parser)
npm run build    # Type-check (tsc -b) and production build
```

## License

Released under the [MIT License](./LICENSE).
