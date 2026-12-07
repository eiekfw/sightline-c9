import type {
  AntiStratDirective,
  OperatorPredictionResult,
  SniperProfile,
  UtilityGapWindow,
  ValMapId,
  ValTeamProfile,
} from '../types/valorant';
import { formatRoundClock } from './operatorEngine';

export function buildValScoutingDossierMarkdown(params: {
  mapId: ValMapId;
  opponent: ValTeamProfile;
  sniper: SniperProfile;
  opPrediction: OperatorPredictionResult;
  gapWindows: UtilityGapWindow[];
  directives: AntiStratDirective[];
}): string {
  const { mapId, opponent, sniper, opPrediction, gapWindows, directives } = params;

  const lines: string[] = [
    `# Sightline C9 — VALORANT / GC Tactical Anti-Strat Briefing`,
    ``,
    `- **Map**: ${mapId} · **Target Opponent**: ${opponent.name} (${opponent.tag} · ${opponent.region})`,
    `- **Primary Sniper Profiled**: ${sniper.handle} (${sniper.primaryAgents.join('/')})`,
    `- **Generated**: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
    ``,
    `## 1. Opponent Macro Snapshot (${opponent.tag})`,
    `- **ATK / DEF Round Win %**: ${opponent.atkRoundWinPct}% / ${opponent.defRoundWinPct}%`,
    `- **Pistol Win %**: ${opponent.pistolWinPct}% · **Post-Plant Win %**: ${opponent.postPlantWinPct}%`,
    `- **Avg First Contact**: ${opponent.avgFirstContactSec}s after barrier drop`,
    `- **Expected ${mapId} Comp**: ${opponent.preferredComp[mapId].join(', ')}`,
    `> **Exploitable Weakness**: ${opponent.antiStratWeakness}`,
    ``,
    `## 2. Operator Tendency Forecast (${sniper.handle})`,
    `- **Predicted Op Buy Probability**: **${opPrediction.buyProbabilityPct}%** (${opPrediction.riskTier} RISK)`,
    `- **Expected Weapon**: ${opPrediction.expectedWeapon}`,
    `- **Site Hold Distribution**: ${opPrediction.siteBreakdown.map((s) => `${s.site} ${s.pct}%`).join(' | ')}`,
    `- **Primary Hold Angles**:`,
    ...opPrediction.topAngles.map(
      (a) =>
        `  - **${a.callout}** (${formatRoundClock(a.contactSecRemaining)} contact · ${a.firstKillRatePct}% FK · ${a.escapeRatePct}% escape) — *Counter*: ${a.counterUtility}`
    ),
    ``,
    `## 3. Detected Utility Timing Gap Windows (${mapId})`,
    ...(gapWindows.length > 0
      ? gapWindows.map((g) => `- **${g.callout}** (${formatRoundClock(g.expiresAtSecRemaining)}): ${g.recommendation}`)
      : ['- No defensive smoke/stall gaps detected for current filter.']),
    ``,
    `## 4. Pre-Match Anti-Strat Directives`,
    ...directives.map(
      (d) => `- **[${d.priority} · ${d.mapId} · ${d.timing}] ${d.title}**\n  - ${d.protocol}`
    ),
  ];

  return lines.join('\n');
}
