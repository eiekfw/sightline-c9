import type { UtilityGapWindow, UtilityPlacement, ValMapId } from '../types/valorant';
import { formatRoundClock } from './operatorEngine';

export interface ActiveUtilityState {
  placement: UtilityPlacement;
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'INCOMING' | 'EXPIRED';
  secondsLeft: number;
}

/**
 * Evaluates every utility lineup on a map against the current Round Clock
 * (`100` = 01:40 barrier drop down to `0` = 00:00).
 */
export function evaluateUtilityAtClock(
  placements: UtilityPlacement[],
  mapId: ValMapId,
  clockSecRemaining: number
): ActiveUtilityState[] {
  return placements
    .filter((p) => p.mapId === mapId)
    .map((placement) => {
      const endSec = Math.max(0, placement.castAtSecRemaining - placement.durationSec);

      if (clockSecRemaining > placement.castAtSecRemaining) {
        return {
          placement,
          status: 'INCOMING' as const,
          secondsLeft: clockSecRemaining - placement.castAtSecRemaining,
        };
      }
      if (clockSecRemaining <= placement.castAtSecRemaining && clockSecRemaining >= endSec) {
        const secondsLeft = clockSecRemaining - endSec;
        return {
          placement,
          status: secondsLeft <= 3 ? ('EXPIRING_SOON' as const) : ('ACTIVE' as const),
          secondsLeft,
        };
      }
      return {
        placement,
        status: 'EXPIRED' as const,
        secondsLeft: 0,
      };
    })
    .sort((a, b) => b.placement.castAtSecRemaining - a.placement.castAtSecRemaining);
}

/**
 * Automatically identifies high-value tactical re-hit / counter-strat timing gaps
 * when enemy defensive Smokes or Stall utility expire.
 */
export function detectUtilityGapWindows(
  placements: UtilityPlacement[],
  mapId: ValMapId
): UtilityGapWindow[] {
  return placements
    .filter(
      (p) =>
        p.mapId === mapId &&
        p.side === 'DEF' &&
        (p.kind === 'SMOKE' || p.kind === 'STALL')
    )
    .map((p) => {
      const expiresAt = Math.max(0, p.castAtSecRemaining - p.durationSec);
      const windowDurationSec = p.kind === 'SMOKE' ? 5 : 7;
      return {
        id: `gap-${p.id}`,
        callout: p.callout,
        abilityName: p.abilityName,
        agent: p.agent,
        expiresAtSecRemaining: expiresAt,
        windowDurationSec,
        recommendation: `${p.agent} ${p.abilityName} drops at ${formatRoundClock(
          expiresAt
        )} — ${windowDurationSec}s uncontested re-hit window. ${p.counterWindowNote}`,
      };
    })
    .sort((a, b) => b.expiresAtSecRemaining - a.expiresAtSecRemaining);
}
