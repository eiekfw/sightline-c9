import { useState } from 'react';
import { CheckCircle2, Database, Download, Play, Upload } from 'lucide-react';
import type { ParsedGridValPayload } from '../types/valorant';
import {
  SAMPLE_GRID_VAL_EVENTS_JSONL,
  SAMPLE_GRID_VAL_STATE_JSON,
  parseGridValorantData,
} from '../engine/gridValParser';
import { formatRoundClock } from '../engine/operatorEngine';

interface GridValHubViewProps {
  onInjectToMap: (payload: ParsedGridValPayload) => void;
  onExportDossier: () => void;
}

export function GridValHubView({
  onInjectToMap,
  onExportDossier,
}: GridValHubViewProps) {
  const [rawText, setRawText] = useState(SAMPLE_GRID_VAL_STATE_JSON);
  const [parsed, setParsed] = useState<ParsedGridValPayload | null>(() =>
    parseGridValorantData(SAMPLE_GRID_VAL_STATE_JSON)
  );
  const [error, setError] = useState<string | null>(null);
  const [injectedBanner, setInjectedBanner] = useState<string | null>(null);

  const handleParse = (content: string) => {
    setRawText(content);
    setInjectedBanner(null);
    try {
      const res = parseGridValorantData(content);
      setParsed(res);
      setError(null);
    } catch (err) {
      setParsed(null);
      setError(err instanceof Error ? err.message : 'Unable to parse GRID payload');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      handleParse(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.readAsText(file);
  };

  const handleInject = () => {
    if (!parsed) return;
    onInjectToMap(parsed);
    setInjectedBanner(
      `Projected ${parsed.utilityCastsCount} utility node(s) and ${parsed.operatorKillsCount} Operator sightline(s) onto ${parsed.mapId}.`
    );
  };

  return (
    <div className="space-y-4">
      <section className="val-paper-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="val-clip-sm flex h-9 w-9 items-center justify-center bg-[#0F1923] text-[#FF4655]">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-[10px] font-bold text-[#BD3944]">
              // GRID ESPORTS TELEMETRY PIPELINE
            </div>
            <h2 className="font-display text-xl font-extrabold text-[#0F1923]">
              GRID VALORANT Series State &amp; Events Ingestion
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onExportDossier}
          className="inline-flex items-center gap-1.5 bg-[#0F1923] px-3 py-1.5 font-mono text-xs font-bold text-[#ECE8E1] hover:bg-[#1C2C3B]"
        >
          <Download className="h-3.5 w-3.5 text-[#FF4655]" />
          Export Briefing (.md)
        </button>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Raw GRID Input */}
        <section className="val-panel flex flex-col p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#ECE8E1]">
              1. GRID VALORANT Payload (.json / .jsonl)
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleParse(SAMPLE_GRID_VAL_STATE_JSON)}
                className="border border-[#273645] bg-[#0B131B] px-2.5 py-1 font-mono text-[11px] text-[#00E5A3] hover:border-[#00E5A3]"
              >
                Sample State JSON
              </button>
              <button
                type="button"
                onClick={() => handleParse(SAMPLE_GRID_VAL_EVENTS_JSONL)}
                className="border border-[#273645] bg-[#0B131B] px-2.5 py-1 font-mono text-[11px] text-[#FFB800] hover:border-[#FFB800]"
              >
                Sample Events JSONL
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1 border border-[#FF4655]/60 bg-[#FF4655]/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-white hover:bg-[#FF4655]/25">
                <Upload className="h-3 w-3" />
                Upload File
                <input
                  type="file"
                  accept=".json,.jsonl,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <textarea
            value={rawText}
            onChange={(e) => handleParse(e.target.value)}
            rows={18}
            spellCheck={false}
            aria-label="GRID VALORANT JSON or JSONL payload"
            className="w-full flex-1 border border-[#273645] bg-[#0B131B] p-3 font-mono text-[11px] leading-relaxed text-[#ECE8E1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655]"
          />

          {error && (
            <div className="border border-[#FF4655] bg-[#FF4655]/15 px-3 py-2 text-xs text-[#FF4655]">
              {error}
            </div>
          )}
        </section>

        {/* Right: Parsed Telemetry & Map Projection */}
        <section className="val-panel flex flex-col p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#ECE8E1]">
              2. Extracted Utility &amp; Operator Sightlines
            </h3>
            {parsed && (
              <span className="inline-flex items-center gap-1 bg-[#00E5A3]/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[#00E5A3]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {parsed.format}
              </span>
            )}
          </div>

          {parsed ? (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                <div className="val-recessed col-span-2 p-2.5">
                  <div className="font-mono text-[10px] text-[#8B97A4]">SERIES ID</div>
                  <div
                    title={parsed.seriesId}
                    className="mt-0.5 truncate font-mono text-xs font-bold text-white"
                  >
                    {parsed.seriesId}
                  </div>
                </div>
                <div className="val-recessed p-2.5">
                  <div className="font-mono text-[10px] text-[#8B97A4]">MAP</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-[#FF4655]">
                    {parsed.mapId}
                  </div>
                </div>
                <div className="val-recessed p-2.5">
                  <div className="font-mono text-[10px] text-[#8B97A4]">UTILITY</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-[#00E5A3] tabular-nums">
                    {parsed.utilityCastsCount}
                  </div>
                </div>
                <div className="val-recessed p-2.5">
                  <div className="font-mono text-[10px] text-[#8B97A4]">OP KILLS</div>
                  <div className="mt-0.5 font-mono text-xs font-bold text-[#FFB800] tabular-nums">
                    {parsed.operatorKillsCount}
                  </div>
                </div>
              </div>

              <div className="val-recessed p-3">
                <div className="font-display text-sm font-bold text-white">
                  {parsed.tournamentName}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#8B97A4]">
                  Teams: {parsed.teams.join(' vs ') || 'Unlabeled'} · {parsed.roundsAnalyzed} round(s) extracted
                </div>
              </div>

              <div className="val-recessed flex-1 max-h-[250px] overflow-y-auto p-3 space-y-2">
                <div className="font-mono text-[10px] font-bold text-[#8B97A4]">
                  EXTRACTED MAP COORDINATE EVENTS
                </div>
                {parsed.injectedUtilities.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between border-b border-[#1D2B38] pb-1.5 font-mono text-[11px]"
                  >
                    <span className="text-[#00E5A3]">
                      [UTIL · {u.kind}] {u.agent} {u.abilityName}
                    </span>
                    <span className="text-[#8B97A4]">
                      ({u.x},{u.y}) · {formatRoundClock(u.castAtSecRemaining)}
                    </span>
                  </div>
                ))}
                {parsed.injectedSightlines.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between border-b border-[#1D2B38] pb-1.5 font-mono text-[11px]"
                  >
                    <span className="text-[#FF4655]">
                      [OP LINE] {s.callout}
                    </span>
                    <span className="text-[#FFB800]">
                      ({s.originX},{s.originY})→({s.targetX},{s.targetY})
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleInject}
                className="val-btn-red inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 font-display text-sm font-bold tracking-wider"
              >
                <Play className="h-4 w-4" />
                Project GRID Coordinates onto {parsed.mapId} Tactical Map
              </button>

              {injectedBanner && (
                <div className="border border-[#00E5A3]/60 bg-[#00E5A3]/12 px-3 py-2 text-xs text-[#00E5A3]">
                  {injectedBanner}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center border border-dashed border-[#273645] bg-[#0B131B] p-6 text-xs text-[#8B97A4]">
              Fix JSON/JSONL syntax or load an official GRID VALORANT sample above.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
