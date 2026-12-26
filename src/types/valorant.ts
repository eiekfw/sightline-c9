export type ValMapId = 'ASCENT' | 'HAVEN' | 'BIND' | 'LOTUS';

export type ValSide = 'ATK' | 'DEF';

export type ValCircuit = 'VCT_AMERICAS' | 'GAME_CHANGERS';

export type UtilityKind = 'SMOKE' | 'FLASH' | 'RECON' | 'STALL';

export type RoundEconomyState = 'PISTOL' | 'ECO' | 'FORCE' | 'BONUS' | 'FULL_BUY';

export interface MapZoneCallout {
  id: string;
  label: string;
  x: number; // 0..100 SVG coordinate
  y: number;
  w: number;
  h: number;
  kind: 'SITE' | 'LANE' | 'MID' | 'SPAWN' | 'TELEPORTER' | 'DOOR';
}

export interface CounterOverlayPlan {
  id: string;
  label: string;
  ability: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  sweepRadius: number;
  riskBeforePct: number;
  riskAfterPct: number;
  kind: 'FLASH_ARC' | 'DRONE_SWEEP' | 'REHIT_SMOKE';
}

export interface UtilityPlacement {
  id: string;
  mapId: ValMapId;
  teamId: string;
  side: ValSide;
  agent: string;
  abilityName: string;
  kind: UtilityKind;
  x: number; // 0..100 landing point
  y: number;
  originX: number; // cast position for trajectory vector
  originY: number;
  radius: number; // map radius in SVG units
  castAtSecRemaining: number; // 100 (01:40) down to 0 (00:00)
  durationSec: number;
  frequencyPct: number; // % of rounds this lineup appears
  callout: string;
  tacticalNote: string;
  counterWindowNote: string;
  source?: 'PRO_SCOUT' | 'GRID_IMPORT';
}

export interface OperatorSightline {
  id: string;
  mapId: ValMapId;
  sniperId: string;
  side: ValSide;
  site: 'A' | 'B' | 'C' | 'MID';
  callout: string;
  originX: number; // Sniper anchor
  originY: number;
  targetX: number; // Peek focal point
  targetY: number;
  contactSecRemaining: number; // e.g., 97 = 01:37
  frequencyPct: number;
  firstKillRatePct: number;
  escapeRatePct: number; // % of times sniper gets untraded reposition
  counterUtility: string;
  source?: 'PRO_SCOUT' | 'GRID_IMPORT';
}

export interface SniperProfile {
  id: string;
  handle: string;
  teamId: string;
  teamTag: string;
  teamName: string;
  circuit: ValCircuit;
  primaryAgents: string[];
  opKillsPerRound: number;
  opFirstKillPct: number;
  opBuyThresholdCredits: number; // typical credit bank where team buys Op (e.g. 4700-5400)
  untradedEscapePct: number;
  aggressionRating: number; // 0..100
  defOpPreferencePct: number; // % of Op rounds on Defense
  signatureNote: string;
}

export interface ValTeamProfile {
  id: string;
  tag: string;
  name: string;
  circuit: ValCircuit;
  region: string;
  atkRoundWinPct: number;
  defRoundWinPct: number;
  pistolWinPct: number;
  postPlantWinPct: number;
  avgFirstContactSec: number; // seconds elapsed after barrier drop
  preferredComp: Record<ValMapId, string[]>;
  macroIdentity: string;
  antiStratWeakness: string;
}

export interface OperatorPredictionInput {
  sniper: SniperProfile;
  mapId: ValMapId;
  side: ValSide;
  economyState: RoundEconomyState;
  teamBankCredits: number;
  sniperUltReady: boolean;
  roundNumber: number;
}

export interface OperatorPredictionResult {
  buyProbabilityPct: number;
  riskTier: 'EXTREME' | 'HIGH' | 'MODERATE' | 'LOW';
  expectedWeapon: string;
  siteBreakdown: { site: 'A' | 'B' | 'C' | 'MID'; pct: number }[];
  topAngles: OperatorSightline[];
  counterDirectives: string[];
}

export interface UtilityGapWindow {
  id: string;
  callout: string;
  abilityName: string;
  agent: string;
  expiresAtSecRemaining: number;
  windowDurationSec: number;
  recommendation: string;
}

export interface AntiStratDirective {
  id: string;
  category: 'ANTI_OP' | 'PISTOL' | 'EXEC_COUNTER' | 'POST_PLANT';
  mapId: ValMapId;
  title: string;
  timing: string;
  protocol: string;
  priority: 'CRITICAL' | 'HIGH' | 'STANDARD';
}

export interface ParsedGridValPayload {
  format: 'GRID_VAL_SERIES_STATE' | 'GRID_VAL_EVENTS';
  seriesId: string;
  tournamentName: string;
  mapId: ValMapId;
  teams: string[];
  roundsAnalyzed: number;
  operatorKillsCount: number;
  utilityCastsCount: number;
  injectedUtilities: UtilityPlacement[];
  injectedSightlines: OperatorSightline[];
  warnings: string[];
}
