import { useEffect, useMemo, useState } from 'react';
import {
  Crosshair,
  Database,
  Download,
  FileText,
  Radar,
} from 'lucide-react';
import type {
  AntiStratDirective,
  OperatorSightline,
  ParsedGridValPayload,
  UtilityPlacement,
  ValMapId,
} from './types/valorant';
import {
  DEFAULT_ANTI_STRAT_DIRECTIVES,
  OPERATOR_SIGHTLINES,
  SNIPER_PROFILES,
  UTILITY_PLACEMENTS,
  VAL_MAPS,
  VAL_TEAMS,
} from './data/valorantData';
import { predictOperatorTendency } from './engine/operatorEngine';
import { detectUtilityGapWindows } from './engine/utilityEngine';
import { buildValScoutingDossierMarkdown } from './engine/valDossierExporter';
import { UtilityEngineView } from './components/UtilityEngineView';
import { OperatorProfilerView } from './components/OperatorProfilerView';
import { GridValHubView } from './components/GridValHubView';
import { AntiStratView } from './components/AntiStratView';

type ValTab = 'UTILITY' | 'OPERATOR' | 'GRID' | 'DOSSIER';

const STORAGE_KEY_DIRECTIVES = 'sightline_c9_directives_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<ValTab>(() => {
    const t = new URLSearchParams(window.location.search).get('tab')?.toUpperCase();
    if (t === 'OPERATOR' || t === 'GRID' || t === 'DOSSIER') return t;
    return 'UTILITY';
  });
  const [mapId, setMapId] = useState<ValMapId>(() => {
    const m = new URLSearchParams(window.location.search).get('map')?.toUpperCase();
    if (m === 'HAVEN' || m === 'BIND' || m === 'LOTUS') return m;
    return 'ASCENT';
  });
  const [opponentId, setOpponentId] = useState<string>('sen-val');
  const [selectedSniperId, setSelectedSniperId] = useState<string>('sniper-zekken');

  const [utilities, setUtilities] = useState<UtilityPlacement[]>(() => UTILITY_PLACEMENTS);
  const [sightlines, setSightlines] = useState<OperatorSightline[]>(() => OPERATOR_SIGHTLINES);
  const [directives, setDirectives] = useState<AntiStratDirective[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DIRECTIVES);
      if (saved) {
        const parsed = JSON.parse(saved) as AntiStratDirective[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_ANTI_STRAT_DIRECTIVES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DIRECTIVES, JSON.stringify(directives));
    } catch {
      // ignore
    }
  }, [directives]);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', activeTab.toLowerCase());
    url.searchParams.set('map', mapId.toLowerCase());
    window.history.replaceState({}, '', url.toString());
  }, [activeTab, mapId]);

  const opponent =
    VAL_TEAMS.find((t) => t.id === opponentId) ?? VAL_TEAMS[1];
  const activeSniper =
    SNIPER_PROFILES.find((s) => s.id === selectedSniperId) ?? SNIPER_PROFILES[1];

  const handleSelectOpponent = (newId: string) => {
    setOpponentId(newId);
    const matchingSniper = SNIPER_PROFILES.find((s) => s.teamId === newId);
    if (matchingSniper) setSelectedSniperId(matchingSniper.id);
  };

  const handleInjectGridData = (payload: ParsedGridValPayload) => {
    setMapId(payload.mapId);
    if (payload.injectedUtilities.length > 0) {
      setUtilities((prev) => [
        ...payload.injectedUtilities,
        ...prev.filter((u) => u.source !== 'GRID_IMPORT'),
      ]);
    }
    if (payload.injectedSightlines.length > 0) {
      setSightlines((prev) => [
        ...payload.injectedSightlines,
        ...prev.filter((s) => s.source !== 'GRID_IMPORT'),
      ]);
    }
    setActiveTab(payload.injectedSightlines.length > 0 ? 'OPERATOR' : 'UTILITY');
  };

  const dossierMarkdown = useMemo(() => {
    const opPred = predictOperatorTendency(
      {
        sniper: activeSniper,
        mapId,
        side: 'DEF',
        economyState: 'FULL_BUY',
        teamBankCredits: 5600,
        sniperUltReady: false,
        roundNumber: 4,
      },
      sightlines
    );
    const gaps = detectUtilityGapWindows(utilities, mapId);
    return buildValScoutingDossierMarkdown({
      mapId,
      opponent,
      sniper: activeSniper,
      opPrediction: opPred,
      gapWindows: gaps,
      directives,
    });
  }, [activeSniper, mapId, sightlines, utilities, opponent, directives]);

  const handleExportDossier = () => {
    const blob = new Blob([dossierMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sightline-C9-${mapId}-vs-${opponent.tag}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: { id: ValTab; label: string; icon: typeof Radar }[] = [
    { id: 'UTILITY', label: 'Utility Engine', icon: Radar },
    { id: 'OPERATOR', label: 'Operator Profiler', icon: Crosshair },
    { id: 'GRID', label: 'GRID VAL Hub', icon: Database },
    { id: 'DOSSIER', label: 'Anti-Strat Brief', icon: FileText },
  ];

  return (
    <div className="min-h-screen flex flex-col text-[#ECE8E1]">
      <a
        href="#val-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-[#FF4655] focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Skip to tactical workspace
      </a>

      {/* VCT Broadcast Tactical Header */}
      <header className="sticky top-0 z-30 border-b border-[#273645] bg-[#0F1923]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          {/* Brand Identity */}
          <div className="flex items-center gap-3">
            <div className="val-clip-sm flex h-9 w-9 items-center justify-center bg-[#FF4655] font-display text-base font-extrabold tracking-wider text-white">
              S9
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-extrabold tracking-wider text-[#ECE8E1]">
                  Sightline C9
                </h1>
                <span className="border border-[#FF4655]/60 bg-[#FF4655]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FF4655]">
                  VAL / GC
                </span>
              </div>
              <p className="font-mono text-[10px] text-[#8B97A4]">
                UTILITY PLACEMENT &amp; OPERATOR TENDENCY ENGINE
              </p>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="flex flex-wrap items-center gap-1" aria-label="Tactical modules">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-sm font-bold tracking-wider transition-colors ${
                    active
                      ? 'border-b-2 border-b-[#FF4655] bg-[#16222E] text-white'
                      : 'text-[#8B97A4] hover:bg-[#16222E]/60 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      active ? 'text-[#FF4655]' : 'text-[#8B97A4]'
                    }`}
                  />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Map & Opponent Switchers */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex border border-[#273645] bg-[#0B131B] p-0.5">
              {VAL_MAPS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMapId(m.id)}
                  className={`px-2.5 py-1 font-mono text-[11px] font-bold transition-colors ${
                    mapId === m.id
                      ? 'bg-[#ECE8E1] text-[#0F1923]'
                      : 'text-[#8B97A4] hover:text-white'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>

            <label htmlFor="val-opp" className="sr-only">
              Target Opponent
            </label>
            <select
              id="val-opp"
              value={opponentId}
              onChange={(e) => handleSelectOpponent(e.target.value)}
              className="border border-[#273645] bg-[#0B131B] px-2.5 py-1.5 font-mono text-xs text-[#ECE8E1]"
            >
              {VAL_TEAMS.filter((t) => t.id !== 'c9-val').map((t) => (
                <option key={t.id} value={t.id}>
                  vs {t.name} ({t.tag})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportDossier}
              className="inline-flex items-center gap-1.5 border border-[#273645] bg-[#16222E] px-2.5 py-1.5 font-mono text-xs font-bold text-[#ECE8E1] hover:border-[#FF4655]"
              title="Download VALORANT anti-strat Markdown dossier"
            >
              <Download className="h-3.5 w-3.5 text-[#FF4655]" />
              Brief
            </button>
          </div>
        </div>
      </header>

      <main id="val-main" className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-4">
        {activeTab === 'UTILITY' && (
          <UtilityEngineView
            mapId={mapId}
            opponent={opponent}
            allUtilities={utilities}
          />
        )}

        {activeTab === 'OPERATOR' && (
          <OperatorProfilerView
            mapId={mapId}
            snipers={SNIPER_PROFILES}
            selectedSniperId={selectedSniperId}
            onSelectSniper={setSelectedSniperId}
            allSightlines={sightlines}
          />
        )}

        {activeTab === 'GRID' && (
          <GridValHubView
            onInjectToMap={handleInjectGridData}
            onExportDossier={handleExportDossier}
          />
        )}

        {activeTab === 'DOSSIER' && (
          <AntiStratView
            mapId={mapId}
            directives={directives}
            onAddDirective={(d) =>
              setDirectives((prev) => [{ ...d, id: `as-${Date.now()}` }, ...prev])
            }
            onDeleteDirective={(id) =>
              setDirectives((prev) => prev.filter((d) => d.id !== id))
            }
            dossierMarkdown={dossierMarkdown}
            onExportDossier={handleExportDossier}
          />
        )}
      </main>

      <footer className="border-t border-[#22303E] bg-[#0B131B] px-4 py-2.5">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#8B97A4]">
          <span>
            SIGHTLINE C9 // Cloud9 × JetBrains Sky&apos;s The Limit Hackathon 2026 (Category 1: VALORANT / Game Changers)
          </span>
          <span>
            Curated VCT/GC Sample Data · Upload Live GRID JSON/JSONL · MIT Licensed
          </span>
        </div>
      </footer>
    </div>
  );
}
