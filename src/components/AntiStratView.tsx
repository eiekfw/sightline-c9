import { useState } from 'react';
import { ClipboardCheck, Copy, Download, Plus, Trash2 } from 'lucide-react';
import type { AntiStratDirective, ValMapId } from '../types/valorant';

interface AntiStratViewProps {
  mapId: ValMapId;
  directives: AntiStratDirective[];
  onAddDirective: (d: Omit<AntiStratDirective, 'id'>) => void;
  onDeleteDirective: (id: string) => void;
  dossierMarkdown: string;
  onExportDossier: () => void;
}

const CAT_LABELS: Record<AntiStratDirective['category'], string> = {
  ANTI_OP: 'Anti-Operator',
  PISTOL: 'Pistol Protocol',
  EXEC_COUNTER: 'Execute Counter',
  POST_PLANT: 'Post-Plant / Retake',
};

export function AntiStratView({
  mapId,
  directives,
  onAddDirective,
  onDeleteDirective,
  dossierMarkdown,
  onExportDossier,
}: AntiStratViewProps) {
  const [catFilter, setCatFilter] = useState<AntiStratDirective['category'] | 'ALL'>('ALL');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AntiStratDirective['category']>('ANTI_OP');
  const [priority, setPriority] = useState<AntiStratDirective['priority']>('CRITICAL');
  const [timing, setTiming] = useState('01:36 – 01:28');
  const [protocol, setProtocol] = useState('');
  const [copied, setCopied] = useState(false);

  const visible =
    catFilter === 'ALL'
      ? directives
      : directives.filter((d) => d.category === catFilter);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !protocol.trim()) return;
    onAddDirective({
      title: title.trim(),
      category,
      priority,
      mapId,
      timing: timing.trim() || '01:30',
      protocol: protocol.trim(),
    });
    setTitle('');
    setProtocol('');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(dossierMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  return (
    <div className="space-y-4">
      <section className="val-paper-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div>
          <div className="font-mono text-[10px] font-bold text-[#BD3944]">
            // CLOUD9 VAL &amp; GC PRE-MATCH DOSSIER
          </div>
          <h2 className="font-display text-xl font-extrabold text-[#0F1923]">
            Anti-Strat Scouting Briefing &amp; Counter Protocols
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 border border-[#0F1923] bg-transparent px-3 py-1.5 font-mono text-xs font-bold text-[#0F1923] hover:bg-[#0F1923]/10"
          >
            {copied ? (
              <>
                <ClipboardCheck className="h-3.5 w-3.5 text-emerald-700" />
                COPIED
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                COPY BRIEF
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onExportDossier}
            className="val-btn-red inline-flex items-center gap-1.5 px-3.5 py-1.5 font-display text-sm font-bold tracking-wider"
          >
            <Download className="h-3.5 w-3.5" />
            Download Dossier
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        {/* Left: Directive Cards */}
        <section className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCatFilter('ALL')}
              className={`px-2.5 py-1 font-mono text-xs font-semibold ${
                catFilter === 'ALL'
                  ? 'bg-[#FF4655] text-white'
                  : 'border border-[#273645] bg-[#16222E] text-[#8B97A4] hover:text-white'
              }`}
            >
              ALL ({directives.length})
            </button>
            {(Object.keys(CAT_LABELS) as AntiStratDirective['category'][]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={`px-2.5 py-1 font-mono text-xs font-semibold ${
                  catFilter === c
                    ? 'bg-[#FF4655] text-white'
                    : 'border border-[#273645] bg-[#16222E] text-[#8B97A4] hover:text-white'
                }`}
              >
                {CAT_LABELS[c]}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {visible.map((d) => (
              <article
                key={d.id}
                className="val-panel border-l-2 border-l-[#FF4655] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                      <span
                        className={`px-1.5 py-0.5 font-bold ${
                          d.priority === 'CRITICAL'
                            ? 'bg-[#FF4655] text-white'
                            : d.priority === 'HIGH'
                            ? 'bg-[#FFB800] text-[#0F1923]'
                            : 'bg-[#273645] text-[#ECE8E1]'
                        }`}
                      >
                        {d.priority}
                      </span>
                      <span className="text-[#00E5A3] font-bold">{d.mapId}</span>
                      <span className="text-[#8B97A4]">{CAT_LABELS[d.category]}</span>
                      <span className="text-[#FFB800]">CLOCK {d.timing}</span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-white">
                      {d.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteDirective(d.id)}
                    aria-label={`Delete directive ${d.title}`}
                    className="p-1 text-[#8B97A4] hover:text-[#FF4655]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-2 val-recessed p-2.5 text-xs leading-relaxed text-[#ECE8E1]">
                  {d.protocol}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Right: Add Counter Protocol Form */}
        <section className="val-panel p-4 h-fit">
          <h3 className="font-display text-base font-bold text-[#ECE8E1]">
            Add Anti-Strat Protocol ({mapId})
          </h3>
          <p className="mt-0.5 text-xs text-[#8B97A4]">
            Log opponent round-clock habits or Operator counters directly to the match brief.
          </p>

          <form onSubmit={handleSubmit} className="mt-3 space-y-3">
            <div>
              <label htmlFor="as-title" className="block font-mono text-[10px] text-[#8B97A4]">
                PROTOCOL TITLE
              </label>
              <input
                id="as-title"
                name="protocolTitle"
                autoComplete="off"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deny A-Main Operator with 01:37 Drone…"
                className="mt-1 w-full border border-[#273645] bg-[#0B131B] px-2.5 py-1.5 text-xs text-white placeholder-[#5D6B78] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="as-cat" className="block font-mono text-[10px] text-[#8B97A4]">
                  CATEGORY
                </label>
                <select
                  id="as-cat"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as AntiStratDirective['category'])
                  }
                  className="mt-1 w-full border border-[#273645] bg-[#0B131B] px-2 py-1.5 font-mono text-xs text-white"
                >
                  {(Object.keys(CAT_LABELS) as AntiStratDirective['category'][]).map((c) => (
                    <option key={c} value={c}>
                      {CAT_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="as-prio" className="block font-mono text-[10px] text-[#8B97A4]">
                  PRIORITY
                </label>
                <select
                  id="as-prio"
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as AntiStratDirective['priority'])
                  }
                  className="mt-1 w-full border border-[#273645] bg-[#0B131B] px-2 py-1.5 font-mono text-xs text-white"
                >
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="STANDARD">STANDARD</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="as-time" className="block font-mono text-[10px] text-[#8B97A4]">
                ROUND CLOCK WINDOW
              </label>
              <input
                id="as-time"
                name="roundWindow"
                autoComplete="off"
                type="text"
                value={timing}
                onChange={(e) => setTiming(e.target.value)}
                placeholder="e.g. 01:36 – 01:28…"
                className="mt-1 w-full border border-[#273645] bg-[#0B131B] px-2.5 py-1.5 font-mono text-xs text-white"
              />
            </div>

            <div>
              <label htmlFor="as-proto" className="block font-mono text-[10px] text-[#8B97A4]">
                COUNTER-STRAT EXECUTION
              </label>
              <textarea
                id="as-proto"
                name="protocolBody"
                required
                rows={3}
                value={protocol}
                onChange={(e) => setProtocol(e.target.value)}
                placeholder="Exact agent ability timing, trade positioning, or rotation call…"
                className="mt-1 w-full border border-[#273645] bg-[#0B131B] px-2.5 py-1.5 text-xs text-white placeholder-[#5D6B78] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4655]"
              />
            </div>

            <button
              type="submit"
              className="val-btn-red inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 font-display text-sm font-bold tracking-wider"
            >
              <Plus className="h-4 w-4" />
              Save Counter Protocol
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
