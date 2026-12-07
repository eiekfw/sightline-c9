import { useEffect, useMemo, useState } from 'react';
import { Clock, Pause, Play, Radio, ShieldAlert } from 'lucide-react';
import type {
  UtilityKind,
  UtilityPlacement,
  ValMapId,
  ValSide,
  ValTeamProfile,
} from '../types/valorant';
import { detectUtilityGapWindows, evaluateUtilityAtClock } from '../engine/utilityEngine';
import { formatRoundClock } from '../engine/operatorEngine';
import { ValorantTacticalMap } from './ValorantTacticalMap';

interface UtilityEngineViewProps {
  mapId: ValMapId;
  opponent: ValTeamProfile;
  allUtilities: UtilityPlacement[];
}

export function UtilityEngineView({
  mapId,
  opponent,
  allUtilities,
}: UtilityEngineViewProps) {
  const [clockSec, setClockSec] = useState<number>(84); // 01:24 peak early-round action
  const [isPlaying, setIsPlaying] = useState(false);
  const [sideFilter, setSideFilter] = useState<ValSide | 'ALL'>('ALL');
  const [kindFilter, setKindFilter] = useState<UtilityKind | 'ALL'>('ALL');
  const [selectedUtil, setSelectedUtil] = useState<UtilityPlacement | null>(null);

  // Auto-play round clock scrubber (100 -> 20s)
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setClockSec((prev) => (prev <= 20 ? 100 : prev - 2));
    }, 350);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const filteredUtilities = useMemo(() => {
    return allUtilities.filter((u) => {
      if (u.mapId !== mapId) return false;
      if (sideFilter !== 'ALL' && u.side !== sideFilter) return false;
      if (kindFilter !== 'ALL' && u.kind !== kindFilter) return false;
      return true;
    });
  }, [allUtilities, mapId, sideFilter, kindFilter]);

  const utilityStates = useMemo(
    () => evaluateUtilityAtClock(filteredUtilities, mapId, clockSec),
    [filteredUtilities, mapId, clockSec]
  );

  const gapWindows = useMemo(
    () => detectUtilityGapWindows(allUtilities, mapId),
    [allUtilities, mapId]
  );

  const activeSelection =
    selectedUtil && selectedUtil.mapId === mapId
      ? selectedUtil
      : utilityStates.find((s) => s.status === 'ACTIVE')?.placement ??
        utilityStates[0]?.placement ??
        null;

  const activeCount = utilityStates.filter(
    (u) => u.status === 'ACTIVE' || u.status === 'EXPIRING_SOON'
  ).length;

  return (
    <div className="space-y-4">
      {/* Editorial Off-White VALORANT Briefing Strip */}
      <section className="val-paper-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#BD3944]">
            <span>// BLUEPRINT 01</span>
            <span>·</span>
            <span>{opponent.circuit.replace('_', ' ')}</span>
          </div>
          <h2 className="mt-0.5 font-display text-xl font-extrabold tracking-wide text-[#0F1923]">
            Utility Placement &amp; Round-Tempo Engine — {mapId} ({opponent.tag})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-[#0F1923] tabular-nums">
          <div>
            <div className="text-[10px] text-[#53606E]">EXPECTED COMP</div>
            <div className="font-bold">{opponent.preferredComp[mapId].join(' · ')}</div>
          </div>
          <div className="border-l border-[#C5BEB2] pl-4">
            <div className="text-[10px] text-[#53606E]">AVG 1ST CONTACT</div>
            <div className="font-bold text-[#BD3944]">
              {opponent.avgFirstContactSec}s
            </div>
          </div>
        </div>
      </section>

      {/* Round Clock Timeline Scrubber Bar */}
      <section className="val-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsPlaying((v) => !v)}
              className="val-btn-red inline-flex items-center gap-1.5 px-3.5 py-1.5 font-display text-sm font-bold tracking-wider"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause Tempo
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Play Round Tempo
                </>
              )}
            </button>
            <div className="flex items-center gap-2 font-mono">
              <Clock className="h-4 w-4 text-[#FF4655]" />
              <span className="text-lg font-bold text-[#ECE8E1] tabular-nums">
                {formatRoundClock(clockSec)}
              </span>
              <span className="text-xs text-[#8B97A4]">
                ({activeCount} active on map)
              </span>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex border border-[#273645] bg-[#0B131B] p-0.5 text-xs">
              {(['ALL', 'DEF', 'ATK'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSideFilter(s)}
                  className={`px-2.5 py-1 font-mono font-semibold transition-colors ${
                    sideFilter === s
                      ? s === 'ATK'
                        ? 'bg-[#FF4655] text-white'
                        : s === 'DEF'
                        ? 'bg-[#00E5A3] text-[#0F1923]'
                        : 'bg-[#ECE8E1] text-[#0F1923]'
                      : 'text-[#8B97A4] hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1">
              {(['ALL', 'SMOKE', 'FLASH', 'RECON', 'STALL'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(k)}
                  className={`border px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                    kindFilter === k
                      ? 'border-[#FF4655] bg-[#FF4655]/20 text-white'
                      : 'border-[#273645] bg-[#0B131B] text-[#8B97A4] hover:text-white'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Scrubber Slider (100s Barrier Drop -> 0s End) */}
        <div className="mt-3">
          <div className="mb-1 flex justify-between font-mono text-[10px] text-[#8B97A4]">
            <span>01:40 BARRIER DROP</span>
            <span>01:20 DEFAULT PROBE</span>
            <span>01:00 EXECUTE WINDOW</span>
            <span>00:35 POST-PLANT / RETAKE</span>
            <span>00:00</span>
          </div>
          <input
            type="range"
            aria-label="Round clock timeline scrubber"
            min={0}
            max={100}
            value={100 - clockSec}
            onChange={(e) => {
              setIsPlaying(false);
              setClockSec(100 - Number(e.target.value));
            }}
            className="h-2 w-full cursor-pointer accent-[#FF4655]"
          />
        </div>
      </section>

      {/* Main Split: 2D Tactical Blueprint + Inspector & Gap Windows */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        {/* Left: Interactive 2D Map */}
        <div className="val-panel p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#ECE8E1]">
              {mapId} Interactive Utility Blueprint
            </h3>
            <div className="flex items-center gap-3 font-mono text-[10px]">
              <span className="text-[#00E5A3]">● SMOKE</span>
              <span className="text-[#FFB800]">● FLASH</span>
              <span className="text-[#38BDF8]">● RECON</span>
              <span className="text-[#FF4655]">● STALL</span>
            </div>
          </div>

          <ValorantTacticalMap
            mapId={mapId}
            mode="UTILITY"
            utilityStates={utilityStates}
            selectedUtilityId={activeSelection?.id}
            onSelectUtility={(u) => {
              setSelectedUtil(u);
              setIsPlaying(false);
              setClockSec(u.castAtSecRemaining);
            }}
          />
        </div>

        {/* Right: Selected Ability Inspector + Timing Gap Counter Windows */}
        <div className="flex flex-col gap-4">
          {/* Selected Lineup Telemetry */}
          <div className="val-panel p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-[#FF4655]" />
                <h3 className="font-display text-base font-bold text-[#ECE8E1]">
                  Selected Utility Node
                </h3>
              </div>
              {activeSelection && (
                <span className="border border-[#273645] bg-[#0B131B] px-2 py-0.5 font-mono text-xs text-[#00E5A3] tabular-nums">
                  {activeSelection.frequencyPct}% Round Freq
                </span>
              )}
            </div>

            {activeSelection ? (
              <div className="mt-3 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      activeSelection.side === 'ATK'
                        ? 'bg-[#FF4655] text-white'
                        : 'bg-[#00E5A3] text-[#0F1923]'
                    }`}
                  >
                    {activeSelection.side}
                  </span>
                  <span className="font-display text-lg font-bold text-white">
                    {activeSelection.agent} — {activeSelection.abilityName}
                  </span>
                  {activeSelection.source === 'GRID_IMPORT' && (
                    <span className="border border-[#FFB800]/60 bg-[#FFB800]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#FFB800]">
                      GRID IMPORT
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 font-mono text-xs tabular-nums">
                  <div className="val-recessed p-2">
                    <div className="text-[10px] text-[#8B97A4]">CAST CLOCK</div>
                    <div className="font-bold text-[#ECE8E1]">
                      {formatRoundClock(activeSelection.castAtSecRemaining)}
                    </div>
                  </div>
                  <div className="val-recessed p-2">
                    <div className="text-[10px] text-[#8B97A4]">DURATION</div>
                    <div className="font-bold text-[#00E5A3]">
                      {activeSelection.durationSec}s
                    </div>
                  </div>
                  <div className="val-recessed p-2">
                    <div className="text-[10px] text-[#8B97A4]">CALLOUT</div>
                    <div className="truncate font-bold text-[#ECE8E1]">
                      {activeSelection.callout}
                    </div>
                  </div>
                </div>

                <div className="val-recessed p-3 text-xs leading-relaxed text-[#ECE8E1]">
                  <span className="font-mono text-[10px] font-bold text-[#8B97A4]">
                    TACTICAL INTENT //{' '}
                  </span>
                  {activeSelection.tacticalNote}
                </div>

                <div className="border border-[#FF4655]/50 bg-[#FF4655]/10 p-3 text-xs leading-relaxed text-[#ECE8E1]">
                  <span className="font-mono text-[10px] font-bold text-[#FF4655]">
                    COUNTER-STRAT RESPONSE //{' '}
                  </span>
                  {activeSelection.counterWindowNote}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#8B97A4]">
                No utility matches current filter. Clear side or ability filter to inspect lineups.
              </p>
            )}
          </div>

          {/* Chronological Ability Feed & Detected Re-Hit Timing Gaps */}
          <div className="val-panel p-4 flex-1 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#ECE8E1]">
                Detected Smoke/Stall Fade Gaps ({gapWindows.length})
              </h3>
              <ShieldAlert className="h-4 w-4 text-[#FFB800]" />
            </div>

            <div className="space-y-2">
              {gapWindows.map((gap) => (
                <button
                  key={gap.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setClockSec(gap.expiresAtSecRemaining);
                  }}
                  className="val-recessed w-full p-2.5 text-left transition-colors hover:border-[#FFB800]"
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-bold text-[#FFB800]">
                      JUMP TO {formatRoundClock(gap.expiresAtSecRemaining)} · {gap.callout}
                    </span>
                    <span className="text-[#00E5A3] tabular-nums">
                      +{gap.windowDurationSec}s window
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-snug text-[#ECE8E1]/90">
                    {gap.recommendation}
                  </p>
                </button>
              ))}
            </div>

            <div className="border-t border-[#273645] pt-3">
              <div className="mb-2 font-mono text-[11px] font-semibold text-[#8B97A4]">
                ALL {mapId} LINEUPS ({utilityStates.length}) — CLICK TO JUMP CLOCK
              </div>
              <div className="max-h-[160px] space-y-1.5 overflow-y-auto pr-1">
                {utilityStates.map(({ placement, status }) => (
                  <button
                    key={placement.id}
                    type="button"
                    onClick={() => {
                      setSelectedUtil(placement);
                      setIsPlaying(false);
                      setClockSec(placement.castAtSecRemaining);
                    }}
                    className={`flex w-full items-center justify-between border px-2.5 py-1.5 text-left text-xs transition-colors ${
                      activeSelection?.id === placement.id
                        ? 'border-[#FF4655] bg-[#FF4655]/15 text-white'
                        : 'border-[#22303E] bg-[#0B131B] text-[#8B97A4] hover:text-white'
                    }`}
                  >
                    <span className="truncate font-medium text-[#ECE8E1]">
                      {formatRoundClock(placement.castAtSecRemaining)} · {placement.agent}{' '}
                      {placement.abilityName}
                    </span>
                    <span
                      className={`shrink-0 font-mono text-[10px] font-bold ${
                        status === 'ACTIVE'
                          ? 'text-[#00E5A3]'
                          : status === 'EXPIRING_SOON'
                          ? 'text-[#FFB800]'
                          : 'text-[#8B97A4]'
                      }`}
                    >
                      {status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
