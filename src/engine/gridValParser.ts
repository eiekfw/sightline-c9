import type {
  OperatorSightline,
  ParsedGridValPayload,
  UtilityKind,
  UtilityPlacement,
  ValMapId,
  ValSide,
} from '../types/valorant';

interface GenericObj {
  [key: string]: unknown;
}

function normalizeMapId(raw: unknown): ValMapId {
  const s = String(raw ?? '').toUpperCase();
  if (s.includes('HAVEN')) return 'HAVEN';
  if (s.includes('BIND')) return 'BIND';
  if (s.includes('LOTUS')) return 'LOTUS';
  return 'ASCENT';
}

function normalizeValSide(raw: unknown): ValSide {
  const s = String(raw ?? '').toUpperCase();
  if (s.includes('ATK') || s.includes('ATTACK')) return 'ATK';
  return 'DEF';
}

function classifyUtilityKind(ability: string): UtilityKind {
  const lower = ability.toLowerCase();
  if (lower.includes('smoke') || lower.includes('cover') || lower.includes('cloud') || lower.includes('nebula')) {
    return 'SMOKE';
  }
  if (lower.includes('flash') || lower.includes('blind') || lower.includes('leer') || lower.includes('dizzy')) {
    return 'FLASH';
  }
  if (lower.includes('recon') || lower.includes('drone') || lower.includes('haunt') || lower.includes('dog') || lower.includes('knife')) {
    return 'RECON';
  }
  return 'STALL';
}

function clampCoord(v: unknown, fallback: number): number {
  const num = Number(v);
  if (Number.isNaN(num)) return fallback;
  // Support both normalized 0..100 coordinates and raw VALORANT world units (-8000..8000)
  if (num >= 0 && num <= 100) return Math.round(num);
  const norm = ((num + 8000) / 16000) * 100;
  return Math.min(92, Math.max(8, Math.round(norm)));
}

/**
 * Parses official GRID VALORANT Series State JSON or Series Events JSONL payloads
 * extracting Operator kill sightlines and utility cast coordinates for map projection.
 */
export function parseGridValorantData(rawInput: string): ParsedGridValPayload {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Input is empty. Paste GRID VALORANT Series State JSON or Events JSONL.');
  }
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    throw new Error('Unsupported format. Expected GRID JSON object or newline-delimited JSONL.');
  }

  try {
    const doc = JSON.parse(trimmed) as GenericObj;
    return parseSeriesState(doc);
  } catch {
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const events: GenericObj[] = [];
    for (let i = 0; i < lines.length; i++) {
      try {
        events.push(JSON.parse(lines[i]) as GenericObj);
      } catch {
        throw new Error(`Invalid JSON on line ${i + 1} of JSONL event stream.`);
      }
    }
    return parseEventsJsonl(events);
  }
}

function parseSeriesState(root: GenericObj): ParsedGridValPayload {
  const dataNode = (root.data as GenericObj | undefined) ?? root;
  const state = (dataNode.seriesState as GenericObj | undefined) ?? dataNode;

  const seriesId = String(state.id ?? root.seriesId ?? 'GRID-VAL-SERIES');
  const tournament = (state.tournament as GenericObj | undefined)?.name;
  const tournamentName = String(tournament ?? state.tournamentName ?? 'GRID VCT Official Series');

  const games = Array.isArray(state.games) ? (state.games as GenericObj[]) : [];
  const firstGame = games[0] ?? {};
  const mapObj = firstGame.map as GenericObj | undefined;
  const mapId = normalizeMapId(mapObj?.name ?? firstGame.mapName ?? state.map);

  const teamsSet = new Set<string>();
  const injectedUtilities: UtilityPlacement[] = [];
  const injectedSightlines: OperatorSightline[] = [];
  const warnings: string[] = [];

  if (Array.isArray(state.teams)) {
    for (const t of state.teams as GenericObj[]) {
      if (t.name) teamsSet.add(String(t.name));
    }
  }

  const segments = Array.isArray(firstGame.segments)
    ? (firstGame.segments as GenericObj[])
    : [];

  segments.forEach((seg, rIdx) => {
    const roundNum = Number(seg.sequenceNumber ?? rIdx + 1);
    const events = Array.isArray(seg.events) ? (seg.events as GenericObj[]) : [];

    events.forEach((ev, eIdx) => {
      const typeStr = String(ev.type ?? ev.action ?? '').toLowerCase();
      const weapon = String(ev.weapon ?? '').toLowerCase();
      const side = normalizeValSide(ev.side ?? (ev.actor as GenericObj | undefined)?.side);
      const clock = Number(ev.roundTimeRemainingSec ?? ev.clockSec ?? 85);

      if (typeStr.includes('ability') || typeStr.includes('utility')) {
        const abilityName = String(ev.ability ?? ev.abilityName ?? 'Tactical Utility');
        const agent = String(ev.agent ?? 'Omen');
        const x = clampCoord(ev.x ?? (ev.position as GenericObj | undefined)?.x, 65);
        const y = clampCoord(ev.y ?? (ev.position as GenericObj | undefined)?.y, 40);
        injectedUtilities.push({
          id: `grid-u-${roundNum}-${eIdx}`,
          mapId,
          teamId: 'grid-import',
          side,
          agent,
          abilityName,
          kind: classifyUtilityKind(abilityName),
          x,
          y,
          originX: clampCoord(ev.originX, Math.max(10, x - 8)),
          originY: clampCoord(ev.originY, Math.max(10, y - 10)),
          radius: 8,
          castAtSecRemaining: Math.min(100, Math.max(5, clock)),
          durationSec: classifyUtilityKind(abilityName) === 'SMOKE' ? 15 : 6,
          frequencyPct: 100,
          callout: String(ev.callout ?? `GRID R${roundNum}`),
          tacticalNote: `Imported from GRID Series ${seriesId} (Round ${roundNum}).`,
          counterWindowNote: 'Verify enemy follow-up flash timing from imported replay.',
          source: 'GRID_IMPORT',
        });
      }

      if (weapon.includes('operator') || typeStr.includes('operator')) {
        const ox = clampCoord(ev.originX ?? (ev.killerPos as GenericObj | undefined)?.x, 73);
        const oy = clampCoord(ev.originY ?? (ev.killerPos as GenericObj | undefined)?.y, 28);
        const tx = clampCoord(ev.targetX ?? (ev.victimPos as GenericObj | undefined)?.x, 82);
        const ty = clampCoord(ev.targetY ?? (ev.victimPos as GenericObj | undefined)?.y, 52);
        injectedSightlines.push({
          id: `grid-op-${roundNum}-${eIdx}`,
          mapId,
          sniperId: 'sniper-zekken',
          side,
          site: ox > 60 ? 'A' : ox < 32 ? 'B' : 'MID',
          callout: String(ev.callout ?? `GRID R${roundNum} Operator Kill`),
          originX: ox,
          originY: oy,
          targetX: tx,
          targetY: ty,
          contactSecRemaining: Math.min(100, Math.max(5, clock)),
          frequencyPct: 100,
          firstKillRatePct: 100,
          escapeRatePct: 80,
          counterUtility: 'Imported GRID Operator kill line — assign pre-contact Drone/Flash clear.',
          source: 'GRID_IMPORT',
        });
      }
    });
  });

  if (segments.length === 0) {
    warnings.push('No `segments[]` rounds found; check that payload contains VALORANT round data.');
  }

  return {
    format: 'GRID_VAL_SERIES_STATE',
    seriesId,
    tournamentName,
    mapId,
    teams: Array.from(teamsSet),
    roundsAnalyzed: segments.length,
    operatorKillsCount: injectedSightlines.length,
    utilityCastsCount: injectedUtilities.length,
    injectedUtilities,
    injectedSightlines,
    warnings,
  };
}

function parseEventsJsonl(events: GenericObj[]): ParsedGridValPayload {
  const teams = new Set<string>();
  const rounds = new Set<number>();
  const injectedUtilities: UtilityPlacement[] = [];
  const injectedSightlines: OperatorSightline[] = [];

  let seriesId = 'GRID-VAL-EVENTS';
  let mapId: ValMapId = 'ASCENT';

  events.forEach((ev, idx) => {
    if (ev.seriesId) seriesId = String(ev.seriesId);
    if (ev.map) mapId = normalizeMapId(ev.map);
    const rNum = Number(ev.round ?? ev.roundNumber ?? 1);
    rounds.add(rNum);

    const actor = (ev.actor as GenericObj | undefined) ?? {};
    const target = (ev.target as GenericObj | undefined) ?? {};
    if (actor.team) teams.add(String(actor.team));

    const typeStr = String(ev.type ?? ev.action ?? '').toLowerCase();
    const weapon = String(ev.weapon ?? target.weapon ?? '').toLowerCase();
    const side = normalizeValSide(actor.side ?? ev.side);
    const clock = Number(ev.roundTimeRemainingSec ?? 88);

    if (typeStr.includes('ability') || typeStr.includes('utility')) {
      const abilityName = String(target.ability ?? ev.ability ?? 'Utility Cast');
      const x = clampCoord(target.x ?? ev.x, 76);
      const y = clampCoord(target.y ?? ev.y, 44);
      injectedUtilities.push({
        id: `grid-ev-u-${idx}`,
        mapId,
        teamId: 'grid-import',
        side,
        agent: String(actor.agent ?? 'Sova'),
        abilityName,
        kind: classifyUtilityKind(abilityName),
        x,
        y,
        originX: clampCoord(actor.x, Math.max(10, x - 7)),
        originY: clampCoord(actor.y, Math.max(10, y - 9)),
        radius: 8,
        castAtSecRemaining: clock,
        durationSec: classifyUtilityKind(abilityName) === 'SMOKE' ? 15 : 6,
        frequencyPct: 100,
        callout: String(ev.callout ?? `R${rNum} Event`),
        tacticalNote: `Streamed from GRID JSONL event #${idx + 1}.`,
        counterWindowNote: 'Analyze timing overlap with teammate flash/peek.',
        source: 'GRID_IMPORT',
      });
    } else if (weapon.includes('operator')) {
      const ox = clampCoord(actor.x, 72);
      const oy = clampCoord(actor.y, 29);
      const tx = clampCoord(target.x, 82);
      const ty = clampCoord(target.y, 55);
      injectedSightlines.push({
        id: `grid-ev-op-${idx}`,
        mapId,
        sniperId: 'sniper-oxy',
        side,
        site: ox > 60 ? 'A' : ox < 32 ? 'B' : 'MID',
        callout: String(ev.callout ?? `R${rNum} Operator Pick`),
        originX: ox,
        originY: oy,
        targetX: tx,
        targetY: ty,
        contactSecRemaining: clock,
        frequencyPct: 100,
        firstKillRatePct: 100,
        escapeRatePct: 85,
        counterUtility: 'Imported GRID Operator sightline — assign smoke/drone clearance.',
        source: 'GRID_IMPORT',
      });
    }
  });

  return {
    format: 'GRID_VAL_EVENTS',
    seriesId,
    tournamentName: 'GRID Live VALORANT Events Stream (JSONL)',
    mapId,
    teams: Array.from(teams),
    roundsAnalyzed: rounds.size,
    operatorKillsCount: injectedSightlines.length,
    utilityCastsCount: injectedUtilities.length,
    injectedUtilities,
    injectedSightlines,
    warnings: [],
  };
}

export const SAMPLE_GRID_VAL_STATE_JSON = JSON.stringify(
  {
    data: {
      seriesState: {
        id: '2741089-VCT-AMER-KICKOFF',
        tournament: { name: 'VCT Americas 2026 — Cloud9 vs Sentinels (Map 1: Ascent)' },
        teams: [
          { id: 'c9-val', name: 'Cloud9' },
          { id: 'sen-val', name: 'Sentinels' },
        ],
        games: [
          {
            sequenceNumber: 1,
            map: { name: 'Ascent' },
            segments: [
              {
                sequenceNumber: 4,
                events: [
                  {
                    type: 'player-used-ability',
                    side: 'DEF',
                    agent: 'Omen',
                    ability: 'Dark Cover (A-Main Deep)',
                    x: 79,
                    y: 50,
                    originX: 60,
                    originY: 25,
                    roundTimeRemainingSec: 94,
                    callout: 'A Main Arch',
                  },
                  {
                    type: 'player-killed-player',
                    side: 'DEF',
                    weapon: 'operator',
                    killerPos: { x: 71, y: 25 },
                    victimPos: { x: 80, y: 50 },
                    roundTimeRemainingSec: 91,
                    callout: 'Generator → A Main Peek',
                  },
                ],
              },
              {
                sequenceNumber: 7,
                events: [
                  {
                    type: 'player-used-ability',
                    side: 'ATK',
                    agent: 'Sova',
                    ability: 'Recon Bolt (Mid Market)',
                    x: 38,
                    y: 34,
                    originX: 48,
                    originY: 60,
                    roundTimeRemainingSec: 79,
                    callout: 'Mid Courtyard → Market',
                  },
                  {
                    type: 'player-killed-player',
                    side: 'DEF',
                    weapon: 'operator',
                    killerPos: { x: 45, y: 29 },
                    victimPos: { x: 50, y: 54 },
                    roundTimeRemainingSec: 76,
                    callout: 'Mid Arch → Catwalk Pick',
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  },
  null,
  2
);

export const SAMPLE_GRID_VAL_EVENTS_JSONL = [
  { seriesId: '2741089-VAL-STREAM', map: 'Haven', round: 5, type: 'player-used-ability', actor: { team: 'Cloud9', side: 'ATK', agent: 'Breach', x: 79, y: 58 }, target: { ability: 'Flashpoint (A Long)', x: 81, y: 38 }, roundTimeRemainingSec: 92, callout: 'A Long Entry' },
  { seriesId: '2741089-VAL-STREAM', map: 'Haven', round: 5, type: 'player-killed-player', weapon: 'operator', actor: { team: 'Shopify Rebellion GC', side: 'DEF', agent: 'Chamber', x: 15, y: 25 }, target: { x: 14, y: 58 }, roundTimeRemainingSec: 95, callout: 'C Long First Contact' },
  { seriesId: '2741089-VAL-STREAM', map: 'Haven', round: 8, type: 'player-used-ability', actor: { team: 'Cloud9', side: 'ATK', agent: 'Omen', x: 48, y: 64 }, target: { ability: 'Dark Cover (B Site Left)', x: 46, y: 31 }, roundTimeRemainingSec: 72, callout: 'B Site Execute' },
]
  .map((e) => JSON.stringify(e))
  .join('\n');
