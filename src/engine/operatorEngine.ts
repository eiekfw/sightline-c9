import type {
  CounterOverlayPlan,
  OperatorPredictionInput,
  OperatorPredictionResult,
  OperatorSightline,
} from '../types/valorant';
import { OPERATOR_SIGHTLINES, VAL_MAPS } from '../data/valorantData';

/**
 * Deterministic Operator Buy-Probability & Sniper Tendency Profiler.
 * Evaluates economy threshold ($4,700+), round state, sniper ultimate economy
 * (Jett Bladestorm / Chamber Tour de Force), and historical map hold angles.
 */
export function predictOperatorTendency(
  input: OperatorPredictionInput,
  allSightlines: OperatorSightline[] = OPERATOR_SIGHTLINES
): OperatorPredictionResult {
  const { sniper, mapId, side, economyState, teamBankCredits, sniperUltReady, roundNumber } =
    input;

  let prob = 0;
  let expectedWeapon = 'Vandal / Phantom';

  if (economyState === 'PISTOL') {
    prob = 0;
    expectedWeapon = 'Classic / Ghost / Sheriff';
  } else if (economyState === 'ECO') {
    prob = sniperUltReady ? 28 : 4;
    expectedWeapon = sniperUltReady
      ? sniper.primaryAgents.includes('Chamber')
        ? 'Tour de Force (Ult Op)'
        : 'Eco + Jett Knives'
      : 'Sheriff / Stinger';
  } else if (economyState === 'FORCE') {
    prob = teamBankCredits >= 4700 ? 34 : sniperUltReady ? 42 : 12;
    expectedWeapon =
      prob >= 35 ? 'Hero-Buy Operator (Light Shield)' : 'Outlaw / Marshall';
  } else if (economyState === 'BONUS') {
    prob = teamBankCredits >= 5200 ? 48 : 22;
    expectedWeapon = prob >= 40 ? 'Carried / Bonus Operator' : 'Bonus Rifle / Outlaw';
  } else {
    // FULL_BUY
    const bankDelta = teamBankCredits - sniper.opBuyThresholdCredits;
    prob = 54 + Math.min(34, Math.max(-24, Math.round(bankDelta / 65)));
    expectedWeapon = 'Operator + Heavy Shields';
  }

  // Side modifier: Snipers pull Op significantly more on Defense
  if (side === 'DEF' && economyState !== 'PISTOL') {
    prob += Math.round((sniper.defOpPreferencePct - 65) * 0.45);
  } else if (side === 'ATK' && economyState !== 'PISTOL') {
    prob -= 14;
  }

  // Sniper ultimate synergy (Chamber Tour de Force acts as a free Op; Jett Knives enables glass-cannon Op economy)
  if (sniperUltReady && economyState !== 'PISTOL') {
    prob += sniper.primaryAgents.includes('Chamber') ? 22 : 11;
    if (sniper.primaryAgents.includes('Chamber') && teamBankCredits < 4700) {
      expectedWeapon = 'Chamber Tour de Force (Free Op)';
    }
  }

  // Round 1/13 pistol guard
  if (roundNumber === 1 || roundNumber === 13) {
    prob = 0;
    expectedWeapon = 'Pistol Round — No Operator';
  }

  const buyProbabilityPct = Math.min(97, Math.max(0, Math.round(prob)));

  const riskTier: OperatorPredictionResult['riskTier'] =
    buyProbabilityPct >= 75
      ? 'EXTREME'
      : buyProbabilityPct >= 50
      ? 'HIGH'
      : buyProbabilityPct >= 25
      ? 'MODERATE'
      : 'LOW';

  // Pull GRID-imported sightlines first, then sniper-specific or map fallback sightlines
  const mapAngles = allSightlines.filter((s) => s.mapId === mapId);
  const gridAngles = mapAngles.filter((s) => s.source === 'GRID_IMPORT');
  const sniperMapAngles = mapAngles.filter(
    (s) => s.source !== 'GRID_IMPORT' && s.sniperId === sniper.id
  );
  const baseAngles =
    sniperMapAngles.length > 0
      ? sniperMapAngles
      : mapAngles.filter((s) => s.source !== 'GRID_IMPORT');

  const topAngles = [
    ...gridAngles,
    ...baseAngles.slice().sort((a, b) => b.frequencyPct - a.frequencyPct),
  ].slice(0, 4);

  // Site hold probability distribution
  const mapInfo = VAL_MAPS.find((m) => m.id === mapId);
  const buckets: ('A' | 'B' | 'C' | 'MID')[] = mapInfo?.sites.includes('C')
    ? ['A', 'MID', 'B', 'C']
    : ['A', 'MID', 'B'];

  const rawWeights = new Map<'A' | 'B' | 'C' | 'MID', number>(
    buckets.map((b) => [b, 12])
  );
  for (const ang of topAngles) {
    rawWeights.set(ang.site, (rawWeights.get(ang.site) ?? 10) + ang.frequencyPct);
  }
  const weightSum = Array.from(rawWeights.values()).reduce((a, b) => a + b, 0) || 1;
  const siteBreakdown = buckets.map((site) => ({
    site,
    pct: Math.round(((rawWeights.get(site) ?? 0) / weightSum) * 100),
  }));

  const primaryAngle = topAngles[0];
  const counterDirectives: string[] = [];

  if (buyProbabilityPct >= 50) {
    counterDirectives.push(
      `High Op Alert (${buyProbabilityPct}%): Mandate jump-spot or Drone/Dog clearance before crossing ${
        primaryAngle?.callout ?? 'primary choke'
      }.`
    );
    if (primaryAngle) {
      counterDirectives.push(
        `Pre-aim / Utility Counter (${formatRoundClock(primaryAngle.contactSecRemaining)}): ${primaryAngle.counterUtility}`
      );
    }
    counterDirectives.push(
      `Trade Discipline: ${sniper.handle} escapes untraded ${sniper.untradedEscapePct}% of the time — pair flash + double-swing to punish Dash/TP reset.`
    );
  } else if (buyProbabilityPct >= 20) {
    counterDirectives.push(
      `Watch for Light-Shield Hero Op or Outlaw (${buyProbabilityPct}%): Hold anti-pick smoke for long sightlines.`
    );
    counterDirectives.push(
      `Fast split tempo into weak side punishes low utility investment on ${economyState} rounds.`
    );
  } else {
    counterDirectives.push(
      `Low Operator Threat (${buyProbabilityPct}%): Standard rifle/pistol spacing applies; prioritize anti-rush sentinel traps and close-range trade angles.`
    );
  }

  return {
    buyProbabilityPct,
    riskTier,
    expectedWeapon,
    siteBreakdown,
    topAngles,
    counterDirectives,
  };
}

export function formatRoundClock(secRemaining: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(secRemaining)));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Computes a concrete visual counter-utility plan overlaid directly on an Operator sightline cone,
 * quantifying First-Kill risk reduction (e.g. 77% -> 19%) when anti-Op utility is deployed.
 */
export function computeCounterOverlayForSightline(
  line: OperatorSightline
): CounterOverlayPlan {
  const lower = line.counterUtility.toLowerCase();
  const isSmoke = lower.includes('smoke') || lower.includes('cloud');
  const isDrone =
    lower.includes('drone') ||
    lower.includes('dog') ||
    lower.includes('trailblazer') ||
    lower.includes('prowler') ||
    lower.includes('boom bot') ||
    lower.includes('haunt');

  const kind: CounterOverlayPlan['kind'] = isSmoke
    ? 'REHIT_SMOKE'
    : isDrone
    ? 'DRONE_SWEEP'
    : 'FLASH_ARC';

  const ability = isSmoke
    ? 'Anti-Op Choke Smoke + Trade'
    : isDrone
    ? 'Recon Drone / Prowler Clear'
    : 'Pop-Flash + Double Swing';

  // Position counter throw from attacker approach behind targetX/Y toward sniper anchor/midline
  const dx = line.originX - line.targetX;
  const dy = line.originY - line.targetY;
  const fromX = Math.max(8, Math.min(92, Math.round(line.targetX - dx * 0.28 + (line.targetX > 50 ? -8 : 8))));
  const fromY = Math.max(10, Math.min(92, Math.round(line.targetY - dy * 0.25 + 6)));
  const toX = Math.max(8, Math.min(92, Math.round(line.originX * 0.62 + line.targetX * 0.38)));
  const toY = Math.max(10, Math.min(92, Math.round(line.originY * 0.62 + line.targetY * 0.38)));

  const reductionFactor = isSmoke ? 0.72 : isDrone ? 0.68 : 0.64;
  const riskBeforePct = line.firstKillRatePct;
  const riskAfterPct = Math.max(
    12,
    Math.min(riskBeforePct - 25, Math.round(riskBeforePct * (1 - reductionFactor)))
  );

  return {
    id: `counter-${line.id}`,
    label: `COUNTER // ${ability}`,
    ability,
    fromX,
    fromY,
    toX,
    toY,
    sweepRadius: isSmoke ? 9.5 : isDrone ? 11 : 8,
    riskBeforePct,
    riskAfterPct,
    kind,
  };
}
