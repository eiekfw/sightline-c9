import { describe, expect, it } from 'vitest';
import {
  SNIPER_PROFILES,
  UTILITY_PLACEMENTS,
} from '../../data/valorantData';
import {
  computeCounterOverlayForSightline,
  formatRoundClock,
  predictOperatorTendency,
} from '../operatorEngine';
import {
  detectUtilityGapWindows,
  evaluateUtilityAtClock,
} from '../utilityEngine';
import {
  SAMPLE_GRID_VAL_EVENTS_JSONL,
  SAMPLE_GRID_VAL_STATE_JSON,
  parseGridValorantData,
} from '../gridValParser';

describe('VALORANT Utility Placement & Gap Engine', () => {
  it('classifies utility states accurately against the round clock', () => {
    // At 01:28 (88s), Omen A-Main smoke cast at 91s for 15s (ends at 76s) must be ACTIVE
    const states = evaluateUtilityAtClock(UTILITY_PLACEMENTS, 'ASCENT', 88);
    const omenSmoke = states.find((s) => s.placement.id === 'u-asc-2');
    expect(omenSmoke?.status).toBe('ACTIVE');

    // At 01:18 (78s), only 2s remain -> EXPIRING_SOON
    const lateStates = evaluateUtilityAtClock(UTILITY_PLACEMENTS, 'ASCENT', 78);
    expect(lateStates.find((s) => s.placement.id === 'u-asc-2')?.status).toBe(
      'EXPIRING_SOON'
    );
  });

  it('detects defensive smoke/stall fade timing gaps on Ascent', () => {
    const gaps = detectUtilityGapWindows(UTILITY_PLACEMENTS, 'ASCENT');
    expect(gaps.length).toBeGreaterThanOrEqual(2);
    expect(gaps.some((g) => g.callout.includes('A Main'))).toBe(true);
  });
});

describe('Operator Tendency & Sniper Profiler', () => {
  it('returns 0% Operator probability on Pistol rounds (Round 1 / 13)', () => {
    const flor = SNIPER_PROFILES.find((s) => s.id === 'sniper-florescent')!;
    const pred = predictOperatorTendency({
      sniper: flor,
      mapId: 'ASCENT',
      side: 'DEF',
      economyState: 'PISTOL',
      teamBankCredits: 800,
      sniperUltReady: false,
      roundNumber: 1,
    });
    expect(pred.buyProbabilityPct).toBe(0);
    expect(pred.riskTier).toBe('LOW');
  });

  it('predicts HIGH/EXTREME Operator probability on Defense Full Buy with high credits & Ult', () => {
    const flor = SNIPER_PROFILES.find((s) => s.id === 'sniper-florescent')!;
    const pred = predictOperatorTendency({
      sniper: flor,
      mapId: 'HAVEN',
      side: 'DEF',
      economyState: 'FULL_BUY',
      teamBankCredits: 6200,
      sniperUltReady: true,
      roundNumber: 6,
    });
    expect(pred.buyProbabilityPct).toBeGreaterThanOrEqual(75);
    expect(pred.riskTier).toBe('EXTREME');
    expect(pred.topAngles.length).toBeGreaterThan(0);
    expect(pred.counterDirectives.length).toBeGreaterThanOrEqual(2);
  });

  it('formats round clock timestamps accurately', () => {
    expect(formatRoundClock(100)).toBe('01:40');
    expect(formatRoundClock(65)).toBe('01:05');
    expect(formatRoundClock(0)).toBe('00:00');
  });

  it('supports 3-site Lotus map breakdown and computes counter-overlay risk reduction', () => {
    const oxy = SNIPER_PROFILES.find((s) => s.id === 'sniper-oxy')!;
    const pred = predictOperatorTendency({
      sniper: oxy,
      mapId: 'LOTUS',
      side: 'DEF',
      economyState: 'FULL_BUY',
      teamBankCredits: 5800,
      sniperUltReady: false,
      roundNumber: 5,
    });
    expect(pred.siteBreakdown.map((b) => b.site)).toEqual(['A', 'MID', 'B', 'C']);
    expect(pred.topAngles.length).toBeGreaterThan(0);

    const counter = computeCounterOverlayForSightline(pred.topAngles[0]);
    expect(counter.riskAfterPct).toBeLessThan(counter.riskBeforePct);
    expect(counter.riskBeforePct - counter.riskAfterPct).toBeGreaterThanOrEqual(25);
    expect(counter.toX).toBeGreaterThanOrEqual(8);
    expect(counter.toX).toBeLessThanOrEqual(92);
  });
});

describe('GRID VALORANT Data Parser', () => {
  it('parses GRID VALORANT Series State JSON and extracts utility + Operator kills', () => {
    const res = parseGridValorantData(SAMPLE_GRID_VAL_STATE_JSON);
    expect(res.format).toBe('GRID_VAL_SERIES_STATE');
    expect(res.mapId).toBe('ASCENT');
    expect(res.utilityCastsCount).toBe(2);
    expect(res.operatorKillsCount).toBe(2);
    expect(res.injectedSightlines[0].source).toBe('GRID_IMPORT');
  });

  it('parses GRID VALORANT Events JSONL streams for Haven', () => {
    const res = parseGridValorantData(SAMPLE_GRID_VAL_EVENTS_JSONL);
    expect(res.format).toBe('GRID_VAL_EVENTS');
    expect(res.mapId).toBe('HAVEN');
    expect(res.utilityCastsCount).toBe(2);
    expect(res.operatorKillsCount).toBe(1);
  });
});
