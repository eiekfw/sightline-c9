import { useMemo, useState } from 'react';
import { ArrowLeftRight, Crosshair, DollarSign, ShieldAlert, ShieldCheck, Zap } from 'lucide-react';
import type {
  OperatorSightline,
  RoundEconomyState,
  SniperProfile,
  ValMapId,
  ValSide,
} from '../types/valorant';
import {
  computeCounterOverlayForSightline,
  formatRoundClock,
  predictOperatorTendency,
} from '../engine/operatorEngine';
import { ValorantTacticalMap } from './ValorantTacticalMap';

interface OperatorProfilerViewProps {
  mapId: ValMapId;
  snipers: SniperProfile[];
  selectedSniperId: string;
  onSelectSniper: (id: string) => void;
  allSightlines: OperatorSightline[];
}

export function OperatorProfilerView({
  mapId,
  snipers,
  selectedSniperId,
  onSelectSniper,
  allSightlines,
}: OperatorProfilerViewProps) {
  const [side, setSide] = useState<ValSide>('DEF');
  const [economyState, setEconomyState] = useState<RoundEconomyState>('FULL_BUY');
  const [bankCredits, setBankCredits] = useState<number>(5600);
  const [ultReady, setUltReady] = useState<boolean>(false);
  const [roundNumber, setRoundNumber] = useState<number>(4);
  const [selectedAngleId, setSelectedAngleId] = useState<string | null>(null);
  const [showCounterOverlay, setShowCounterOverlay] = useState<boolean>(true);
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [compareSniperId, setCompareSniperId] = useState<string>('sniper-florescent');

  const activeSniper =
    snipers.find((s) => s.id === selectedSniperId) ?? snipers[0];
  const rivalSniper =
    snipers.find((s) => s.id === compareSniperId && s.id !== activeSniper.id) ??
    snipers.find((s) => s.id !== activeSniper.id) ??
    activeSniper;

  const prediction = useMemo(
    () =>
      predictOperatorTendency(
        {
          sniper: activeSniper,
          mapId,
          side,
          economyState,
          teamBankCredits: bankCredits,
          sniperUltReady: ultReady,
          roundNumber,
        },
        allSightlines
      ),
    [activeSniper, mapId, side, economyState, bankCredits, ultReady, roundNumber, allSightlines]
  );

  const rivalPrediction = useMemo(
    () =>
      predictOperatorTendency(
        {
          sniper: rivalSniper,
          mapId,
          side,
          economyState,
          teamBankCredits: bankCredits,
          sniperUltReady: ultReady,
          roundNumber,
        },
        allSightlines
      ),
    [rivalSniper, mapId, side, economyState, bankCredits, ultReady, roundNumber, allSightlines]
  );

  const selectedAngle =
    prediction.topAngles.find((a) => a.id === selectedAngleId) ??
    prediction.topAngles[0] ??
    null;

  const activeCounterOverlay = useMemo(
    () =>
      showCounterOverlay && selectedAngle
        ? computeCounterOverlayForSightline(selectedAngle)
        : null,
    [showCounterOverlay, selectedAngle]
  );

  return (
    <div className="space-y-4">
      {/* Editorial Off-White Sniper Target Banner */}
      <section className="val-paper-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#BD3944]">
            <span>// BLUEPRINT 02 · OPERATOR PROFILER</span>
            <span>·</span>
            <span>{activeSniper.circuit.replace('_', ' ')}</span>
          </div>
          <h2 className="mt-0.5 font-display text-xl font-extrabold tracking-wide text-[#0F1923]">
            Target Sniper: {activeSniper.handle} ({activeSniper.teamName}) — {mapId}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {snipers.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectSniper(s.id)}
              className={`px-3 py-1.5 font-mono text-xs font-bold transition-colors ${
                s.id === activeSniper.id
                  ? 'bg-[#0F1923] text-[#ECE8E1]'
                  : 'border border-[#B7B0A4] bg-[#DFDAD0] text-[#0F1923] hover:bg-[#0F1923]/10'
              }`}
            >
              {s.handle} ({s.teamTag})
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCompareMode((v) => !v)}
            className={`ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold transition-colors ${
              compareMode
                ? 'bg-[#FF4655] text-white'
                : 'border border-[#0F1923] bg-transparent text-[#0F1923] hover:bg-[#0F1923]/10'
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {compareMode ? 'Comparing VCT vs GC' : 'Compare Snipers'}
          </button>
        </div>
      </section>

      {/* Optional Live Side-by-Side VCT vs Game Changers Sniper Comparison */}
      {compareMode && (
        <section className="val-panel border-l-4 border-l-[#00E5A3] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-[#00E5A3]" />
              <h3 className="font-display text-base font-bold text-white">
                Head-to-Head Sniper Comparison — {activeSniper.handle} ({activeSniper.teamTag}) vs{' '}
                {rivalSniper.handle} ({rivalSniper.teamTag})
              </h3>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-[#8B97A4]">Compare Against:</span>
              <select
                aria-label="Compare sniper rival"
                value={rivalSniper.id}
                onChange={(e) => setCompareSniperId(e.target.value)}
                className="border border-[#273645] bg-[#0B131B] px-2.5 py-1 text-xs text-[#ECE8E1]"
              >
                {snipers
                  .filter((s) => s.id !== activeSniper.id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.handle} ({s.teamTag} · {s.circuit === 'GAME_CHANGERS' ? 'GC' : 'VCT'})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[
              { sniper: activeSniper, pred: prediction, accent: '#FF4655' },
              { sniper: rivalSniper, pred: rivalPrediction, accent: '#00E5A3' },
            ].map(({ sniper: s, pred, accent }) => (
              <div key={s.id} className="val-recessed p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-display text-base font-bold text-white">
                      {s.handle}{' '}
                      <span className="font-mono text-xs" style={{ color: accent }}>
                        ({s.teamTag})
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-[#8B97A4]">
                      {s.circuit === 'GAME_CHANGERS' ? 'VCT GAME CHANGERS' : 'VCT AMERICAS'} ·{' '}
                      {s.primaryAgents.join(' / ')}
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-2xl font-extrabold tabular-nums" style={{ color: accent }}>
                      {pred.buyProbabilityPct}%
                    </div>
                    <div className="text-[10px] text-[#8B97A4]">OP BUY ({economyState})</div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 border-t border-[#273645] pt-2 font-mono text-[11px] tabular-nums">
                  <div>
                    <div className="text-[9px] text-[#8B97A4]">OP K/R</div>
                    <div className="font-bold text-[#FFB800]">{s.opKillsPerRound.toFixed(2)}</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#8B97A4]">1ST KILL</div>
                    <div className="font-bold text-white">{s.opFirstKillPct}%</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#8B97A4]">AGGRESSION</div>
                    <div className="font-bold text-[#00E5A3]">{s.aggressionRating}/100</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Split: Economy Simulator + Sniper Sightline Cone Map */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        {/* Left: Economy Buy-Probability Simulator & Counter Protocols */}
        <div className="space-y-4">
          <div className="val-panel p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-[#FFB800]" />
                <h3 className="font-display text-base font-bold text-[#ECE8E1]">
                  Round Economy &amp; Op-Buy Predictor
                </h3>
              </div>
              <span
                className={`px-2 py-0.5 font-mono text-xs font-bold ${
                  prediction.riskTier === 'EXTREME'
                    ? 'bg-[#FF4655] text-white'
                    : prediction.riskTier === 'HIGH'
                    ? 'bg-[#FFB800] text-[#0F1923]'
                    : prediction.riskTier === 'MODERATE'
                    ? 'bg-[#38BDF8]/25 text-[#38BDF8]'
                    : 'bg-[#00E5A3]/20 text-[#00E5A3]'
                }`}
              >
                {prediction.riskTier} RISK
              </span>
            </div>

            {/* Big Readout Box */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[150px_1fr]">
              <div className="val-recessed flex flex-col items-center justify-center p-3 text-center">
                <div className="font-mono text-[10px] text-[#8B97A4]">OP BUY PROB</div>
                <div
                  className={`mt-1 font-display text-5xl font-extrabold tabular-nums ${
                    prediction.buyProbabilityPct >= 75
                      ? 'text-[#FF4655]'
                      : prediction.buyProbabilityPct >= 50
                      ? 'text-[#FFB800]'
                      : 'text-[#00E5A3]'
                  }`}
                >
                  {prediction.buyProbabilityPct}%
                </div>
                <div className="mt-1 font-mono text-[10px] text-[#ECE8E1]">
                  {prediction.expectedWeapon}
                </div>
              </div>

              {/* Site Hold Probability Distribution */}
              <div className="val-recessed p-3 space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#8B97A4]">
                  <span>LIKELY INITIAL HOLD SECTOR</span>
                  <span>THRESH: ${activeSniper.opBuyThresholdCredits}</span>
                </div>
                <div className="space-y-1.5">
                  {prediction.siteBreakdown.map((b) => (
                    <div key={b.site}>
                      <div className="mb-0.5 flex justify-between font-mono text-[11px] tabular-nums">
                        <span className="font-bold text-[#ECE8E1]">
                          {b.site === 'MID' ? 'MID CONTROL' : `SITE ${b.site}`}
                        </span>
                        <span className="text-[#FF4655]">{b.pct}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-[#16222E]">
                        <div
                          className="h-full bg-[#FF4655] transition-[width] duration-200"
                          style={{ width: `${b.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive Controls */}
            <div className="space-y-3 border-t border-[#273645] pt-3">
              <div>
                <div className="mb-1 flex items-center justify-between font-mono text-xs tabular-nums">
                  <span className="text-[#8B97A4]">Enemy Sniper Bank Credits</span>
                  <span className="font-bold text-[#FFB800]">
                    ${bankCredits.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Enemy sniper bank credits"
                  min={1800}
                  max={9000}
                  step={100}
                  value={bankCredits}
                  onChange={(e) => setBankCredits(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer accent-[#FFB800]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div>
                  <label htmlFor="op-econ" className="block font-mono text-[10px] text-[#8B97A4]">
                    ROUND ECONOMY
                  </label>
                  <select
                    id="op-econ"
                    value={economyState}
                    onChange={(e) =>
                      setEconomyState(e.target.value as RoundEconomyState)
                    }
                    className="mt-1 w-full border border-[#273645] bg-[#0B131B] px-2 py-1.5 font-mono text-xs text-[#ECE8E1]"
                  >
                    <option value="FULL_BUY">Full Buy</option>
                    <option value="BONUS">Bonus Round</option>
                    <option value="FORCE">Force / Hero</option>
                    <option value="ECO">Eco / Save</option>
                    <option value="PISTOL">Pistol</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="op-side" className="block font-mono text-[10px] text-[#8B97A4]">
                    SNIPER SIDE
                  </label>
                  <select
                    id="op-side"
                    value={side}
                    onChange={(e) => setSide(e.target.value as ValSide)}
                    className="mt-1 w-full border border-[#273645] bg-[#0B131B] px-2 py-1.5 font-mono text-xs text-[#ECE8E1]"
                  >
                    <option value="DEF">Defense (DEF)</option>
                    <option value="ATK">Attack (ATK)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="op-round" className="block font-mono text-[10px] text-[#8B97A4]">
                    ROUND #
                  </label>
                  <input
                    id="op-round"
                    type="number"
                    min={1}
                    max={24}
                    value={roundNumber}
                    onChange={(e) => setRoundNumber(Number(e.target.value) || 4)}
                    className="mt-1 w-full border border-[#273645] bg-[#0B131B] px-2 py-1.5 font-mono text-xs text-[#ECE8E1]"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#ECE8E1] select-none">
                <input
                  type="checkbox"
                  checked={ultReady}
                  onChange={(e) => setUltReady(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#FF4655]"
                />
                <Zap className="h-3.5 w-3.5 text-[#FFB800]" />
                Sniper Ultimate Ready (Jett Bladestorm / Chamber Tour de Force)
              </label>
            </div>
          </div>

          {/* Concrete Anti-Operator Counter Protocol */}
          <div className="val-panel p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#FF4655]" />
              <h3 className="font-display text-base font-bold text-[#ECE8E1]">
                Anti-Operator Counter Protocols
              </h3>
            </div>
            <ul className="space-y-2">
              {prediction.counterDirectives.map((dir, i) => (
                <li
                  key={i}
                  className="val-recessed border-l-2 border-l-[#FF4655] px-3 py-2 text-xs leading-relaxed text-[#ECE8E1]"
                >
                  {dir}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Interactive Operator Sightline Cone Map + Visual Counter-Overlay */}
        <div className="val-panel p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Crosshair className="h-4 w-4 text-[#FF4655]" />
              <h3 className="font-display text-base font-bold text-[#ECE8E1]">
                {mapId} Sniper Sightline Cones ({prediction.topAngles.length} Hot Angles)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowCounterOverlay((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[11px] font-bold transition-colors ${
                showCounterOverlay
                  ? 'border border-[#00E5A3] bg-[#00E5A3]/18 text-[#00E5A3]'
                  : 'border border-[#273645] bg-[#0B131B] text-[#8B97A4] hover:text-white'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {showCounterOverlay ? 'Counter-Overlay ON' : 'Show Counter-Overlay'}
            </button>
          </div>

          <ValorantTacticalMap
            mapId={mapId}
            mode="OPERATOR"
            sightlines={prediction.topAngles}
            selectedSightlineId={selectedAngle?.id}
            onSelectSightline={(s) => setSelectedAngleId(s.id)}
            counterOverlay={activeCounterOverlay}
          />

          {activeCounterOverlay && (
            <div className="flex flex-wrap items-center justify-between gap-2 border border-[#00E5A3]/50 bg-[#00E5A3]/10 px-3 py-2 font-mono text-xs">
              <span className="font-bold text-[#00E5A3]">
                {activeCounterOverlay.label}
              </span>
              <span className="font-bold text-white tabular-nums">
                1st-Kill Risk: <span className="text-[#FF4655] line-through">{activeCounterOverlay.riskBeforePct}%</span>{' '}
                → <span className="text-[#00E5A3]">{activeCounterOverlay.riskAfterPct}%</span>{' '}
                (-{activeCounterOverlay.riskBeforePct - activeCounterOverlay.riskAfterPct}%)
              </span>
            </div>
          )}

          {selectedAngle && (
            <div className="val-recessed p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-bold text-white">
                    {selectedAngle.callout}
                  </span>
                  {selectedAngle.source === 'GRID_IMPORT' && (
                    <span className="border border-[#FFB800]/60 bg-[#FFB800]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFB800]">
                      GRID IMPORT
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs text-[#FF4655] tabular-nums">
                  1st Contact {formatRoundClock(selectedAngle.contactSecRemaining)} ·{' '}
                  {selectedAngle.firstKillRatePct}% FK · {selectedAngle.escapeRatePct}% Untraded
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#ECE8E1]/90">
                <strong className="font-mono text-[10px] text-[#00E5A3]">
                  UTILITY CLEAR //{' '}
                </strong>
                {selectedAngle.counterUtility}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* VCT Americas & Game Changers Star Sniper Comparison Table */}
      <section className="val-panel p-4">
        <h3 className="mb-3 font-display text-base font-bold text-[#ECE8E1]">
          VCT Americas &amp; Game Changers — Operator Tendency Benchmark
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#273645] font-mono text-[11px] text-[#8B97A4]">
                <th className="py-2 pr-3">SNIPER</th>
                <th className="py-2 px-3">CIRCUIT</th>
                <th className="py-2 px-3">AGENTS</th>
                <th className="py-2 px-3">OP K/R</th>
                <th className="py-2 px-3">1ST KILL %</th>
                <th className="py-2 px-3">UNTRADED %</th>
                <th className="py-2 pl-3">SCOUTING SIGNATURE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2D3B]">
              {snipers.map((s) => {
                const isSelected = s.id === activeSniper.id;
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelectSniper(s.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#FF4655]/14' : 'hover:bg-[#1C2B3A]'
                    }`}
                  >
                    <td className="py-2.5 pr-3 font-display text-sm font-bold text-white">
                      {s.handle}{' '}
                      <span className="font-mono text-[11px] text-[#FF4655]">
                        ({s.teamTag})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[10px] text-[#00E5A3]">
                      {s.circuit === 'GAME_CHANGERS' ? 'GAME CHANGERS' : 'VCT AMERICAS'}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#ECE8E1]">
                      {s.primaryAgents.join(' / ')}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#FFB800] tabular-nums">
                      {s.opKillsPerRound.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#ECE8E1] tabular-nums">
                      {s.opFirstKillPct}%
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#8B97A4] tabular-nums">
                      {s.untradedEscapePct}%
                    </td>
                    <td className="py-2.5 pl-3 text-[11px] text-[#8B97A4] max-w-sm">
                      {s.signatureNote}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
