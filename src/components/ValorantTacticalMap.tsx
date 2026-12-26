import type {
  CounterOverlayPlan,
  OperatorSightline,
  UtilityKind,
  UtilityPlacement,
  ValMapId,
} from '../types/valorant';
import { MAP_BLUEPRINTS } from '../data/valorantData';
import type { ActiveUtilityState } from '../engine/utilityEngine';
import { formatRoundClock } from '../engine/operatorEngine';

interface ValorantTacticalMapProps {
  mapId: ValMapId;
  mode: 'UTILITY' | 'OPERATOR';
  utilityStates?: ActiveUtilityState[];
  selectedUtilityId?: string | null;
  onSelectUtility?: (u: UtilityPlacement) => void;
  sightlines?: OperatorSightline[];
  selectedSightlineId?: string | null;
  onSelectSightline?: (s: OperatorSightline) => void;
  counterOverlay?: CounterOverlayPlan | null;
}

const UTILITY_COLORS: Record<UtilityKind, { fill: string; stroke: string; label: string }> = {
  SMOKE: { fill: 'rgba(0, 229, 163, 0.24)', stroke: '#00E5A3', label: 'SMK' },
  FLASH: { fill: 'rgba(255, 184, 0, 0.24)', stroke: '#FFB800', label: 'FLS' },
  RECON: { fill: 'rgba(56, 189, 248, 0.22)', stroke: '#38BDF8', label: 'RCN' },
  STALL: { fill: 'rgba(255, 70, 85, 0.26)', stroke: '#FF4655', label: 'STL' },
};

/**
 * Compute an Operator sniper vision cone polygon from (ox, oy) aimed toward (tx, ty).
 */
function buildConePolygon(ox: number, oy: number, tx: number, ty: number, halfAngleDeg = 11): string {
  const dx = tx - ox;
  const dy = ty - oy;
  const dist = Math.hypot(dx, dy) || 1;
  const baseAngle = Math.atan2(dy, dx);
  const spread = (halfAngleDeg * Math.PI) / 180;
  const coneLen = dist + 6;

  const p1x = ox + Math.cos(baseAngle - spread) * coneLen;
  const p1y = oy + Math.sin(baseAngle - spread) * coneLen;
  const p2x = ox + Math.cos(baseAngle + spread) * coneLen;
  const p2y = oy + Math.sin(baseAngle + spread) * coneLen;

  return `${ox.toFixed(1)},${oy.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`;
}

export function ValorantTacticalMap({
  mapId,
  mode,
  utilityStates = [],
  selectedUtilityId,
  onSelectUtility,
  sightlines = [],
  selectedSightlineId,
  onSelectSightline,
  counterOverlay = null,
}: ValorantTacticalMapProps) {
  const zones = MAP_BLUEPRINTS[mapId];

  return (
    <div className="relative aspect-square w-full max-w-[490px] mx-auto overflow-hidden border border-[#2C3E50] bg-[#0A1118]">
      {/* Corner Coordinate Telemetry */}
      <div className="pointer-events-none absolute left-2.5 top-2 z-10 flex items-center gap-2 font-mono text-[10px] text-[#8B97A4]">
        <span className="bg-[#FF4655] px-1.5 py-0.5 font-bold text-white">
          {mapId}
        </span>
        <span>SECTOR // {mode === 'UTILITY' ? 'UTILITY_GRID' : 'OP_SIGHTLINES'}</span>
      </div>
      <div className="pointer-events-none absolute right-2.5 top-2 z-10 font-mono text-[10px] text-[#8B97A4]">
        DEF ↑ / ATK ↓
      </div>

      <svg
        viewBox="0 0 100 100"
        className="h-full w-full"
        role="img"
        aria-label={`${mapId} VALORANT tactical blueprint`}
      >
        <defs>
          <pattern id="val-hatch" width="3" height="3" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="3" stroke="#FF4655" strokeWidth="0.6" opacity="0.45" />
          </pattern>
        </defs>

        {/* Tactical Blueprint Grid */}
        <rect x="0" y="0" width="100" height="100" fill="#0B131B" />
        {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((v) => (
          <g key={v} opacity="0.14">
            <line x1={v} y1="0" x2={v} y2="100" stroke="#8B97A4" strokeWidth="0.25" />
            <line x1="0" y1={v} x2="100" y2={v} stroke="#8B97A4" strokeWidth="0.25" />
          </g>
        ))}

        {/* Architectural Map Zones */}
        {zones.map((z) => {
          const isSite = z.kind === 'SITE';
          const isTp = z.kind === 'TELEPORTER';
          const isDoor = z.kind === 'DOOR';
          const isSpawn = z.kind === 'SPAWN';
          return (
            <g key={z.id}>
              <rect
                x={z.x}
                y={z.y}
                width={z.w}
                height={z.h}
                fill={
                  isSite
                    ? 'rgba(236, 232, 225, 0.08)'
                    : isTp
                    ? 'rgba(255, 184, 0, 0.14)'
                    : isDoor
                    ? 'rgba(56, 189, 248, 0.16)'
                    : isSpawn
                    ? 'rgba(139, 151, 164, 0.06)'
                    : 'rgba(38, 52, 66, 0.42)'
                }
                stroke={
                  isSite
                    ? '#ECE8E1'
                    : isTp
                    ? '#FFB800'
                    : isDoor
                    ? '#38BDF8'
                    : isSpawn
                    ? '#3A4D61'
                    : '#2C3F52'
                }
                strokeWidth={isSite ? 0.7 : 0.45}
                strokeDasharray={isSpawn || isDoor ? '2 1.5' : undefined}
              />
              {/* Site Plant Box Corner Marks */}
              {isSite && (
                <path
                  d={`M ${z.x} ${z.y + 3} L ${z.x} ${z.y} L ${z.x + 3} ${z.y}`}
                  fill="none"
                  stroke="#FF4655"
                  strokeWidth="0.9"
                />
              )}
              {isDoor && (
                <circle
                  cx={z.x + z.w / 2}
                  cy={z.y + z.h / 2}
                  r={Math.min(z.w, z.h) * 0.42}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="0.5"
                  strokeDasharray="1.4 1"
                />
              )}
              <text
                x={z.x + z.w / 2}
                y={isSite ? z.y + z.h - 2.6 : z.y + z.h / 2 + 1}
                textAnchor="middle"
                fontSize={isSite ? '2.8' : isTp || isDoor ? '1.9' : '2.1'}
                fontWeight={isSite ? '700' : '600'}
                fill={isSite ? '#ECE8E1' : isTp ? '#FFB800' : isDoor ? '#38BDF8' : '#7E8F9F'}
                fontFamily="JetBrains Mono"
                opacity={isSite ? 0.85 : 0.78}
              >
                {z.label}
              </text>
            </g>
          );
        })}

        {/* Connecting Corridor Hints */}
        <line x1="50" y1="15" x2="50" y2="84" stroke="#26384A" strokeWidth="0.4" strokeDasharray="1.5 2" />

        {/* UTILITY OVERLAY MODE */}
        {mode === 'UTILITY' &&
          utilityStates.map(({ placement, status }) => {
            const palette = UTILITY_COLORS[placement.kind];
            const isSelected = selectedUtilityId === placement.id;
            const opacity =
              status === 'ACTIVE'
                ? 1
                : status === 'EXPIRING_SOON'
                ? 0.85
                : status === 'INCOMING'
                ? 0.35
                : 0.22;

            return (
              <g
                key={placement.id}
                role="button"
                tabIndex={0}
                aria-label={`${placement.agent} ${placement.abilityName} at ${placement.callout} (${status})`}
                onClick={() => onSelectUtility?.(placement)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectUtility?.(placement);
                  }
                }}
                opacity={opacity}
                className="cursor-pointer focus-visible:outline-none"
              >
                {/* Cast Trajectory Vector */}
                <line
                  x1={placement.originX}
                  y1={placement.originY}
                  x2={placement.x}
                  y2={placement.y}
                  stroke={palette.stroke}
                  strokeWidth={isSelected ? 0.85 : 0.5}
                  strokeDasharray="1.8 1.2"
                  opacity="0.7"
                />
                <circle
                  cx={placement.originX}
                  cy={placement.originY}
                  r="1.2"
                  fill={placement.side === 'ATK' ? '#FF4655' : '#00E5A3'}
                />

                {/* Utility Impact Area */}
                <circle
                  cx={placement.x}
                  cy={placement.y}
                  r={placement.radius}
                  fill={placement.kind === 'STALL' ? 'url(#val-hatch)' : palette.fill}
                  stroke={isSelected ? '#FFFFFF' : palette.stroke}
                  strokeWidth={isSelected ? 1.0 : 0.6}
                  strokeDasharray={
                    placement.kind === 'RECON' || status === 'EXPIRING_SOON'
                      ? '2 1.2'
                      : undefined
                  }
                />

                {/* Center Tag */}
                <circle
                  cx={placement.x}
                  cy={placement.y}
                  r="2.8"
                  fill="#0F1923"
                  stroke={palette.stroke}
                  strokeWidth="0.6"
                />
                <text
                  x={placement.x}
                  y={placement.y + 0.85}
                  textAnchor="middle"
                  fontSize="2.0"
                  fontWeight="700"
                  fill={palette.stroke}
                  fontFamily="JetBrains Mono"
                >
                  {palette.label}
                </text>
              </g>
            );
          })}

        {/* OPERATOR SIGHTLINE CONE MODE */}
        {mode === 'OPERATOR' &&
          sightlines.map((line) => {
            const isSelected = selectedSightlineId === line.id;
            const cone = buildConePolygon(
              line.originX,
              line.originY,
              line.targetX,
              line.targetY,
              isSelected ? 12 : 9
            );
            return (
              <g
                key={line.id}
                role="button"
                tabIndex={0}
                aria-label={`Operator sightline at ${line.callout}, ${line.frequencyPct}% frequency`}
                onClick={() => onSelectSightline?.(line)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSightline?.(line);
                  }
                }}
                className="cursor-pointer focus-visible:outline-none"
              >
                {/* Sniper Sightline Cone */}
                <polygon
                  points={cone}
                  fill="#FF4655"
                  opacity={isSelected ? 0.34 : 0.16}
                />
                {/* Laser Centerline */}
                <line
                  x1={line.originX}
                  y1={line.originY}
                  x2={line.targetX}
                  y2={line.targetY}
                  stroke={isSelected ? '#FFFFFF' : '#FF4655'}
                  strokeWidth={isSelected ? 0.9 : 0.6}
                  strokeDasharray="2 1"
                />
                {/* Crosshair Target Reticle */}
                <circle
                  cx={line.targetX}
                  cy={line.targetY}
                  r="2.4"
                  fill="none"
                  stroke="#FF4655"
                  strokeWidth="0.6"
                />
                <line
                  x1={line.targetX - 3.5}
                  y1={line.targetY}
                  x2={line.targetX + 3.5}
                  y2={line.targetY}
                  stroke="#FF4655"
                  strokeWidth="0.45"
                />
                <line
                  x1={line.targetX}
                  y1={line.targetY - 3.5}
                  x2={line.targetX}
                  y2={line.targetY + 3.5}
                  stroke="#FF4655"
                  strokeWidth="0.45"
                />
                {/* Sniper Anchor Origin */}
                <rect
                  x={line.originX - 2.3}
                  y={line.originY - 2.3}
                  width="4.6"
                  height="4.6"
                  transform={`rotate(45 ${line.originX} ${line.originY})`}
                  fill={isSelected ? '#ECE8E1' : '#FF4655'}
                  stroke="#0F1923"
                  strokeWidth="0.6"
                />
                <text
                  x={line.originX}
                  y={line.originY - 4.2}
                  textAnchor="middle"
                  fontSize="2.3"
                  fontWeight="700"
                  fill="#ECE8E1"
                  fontFamily="JetBrains Mono"
                >
                  {formatRoundClock(line.contactSecRemaining)}
                </text>
              </g>
            );
          })}

        {/* VISUAL COUNTER-UTILITY OVERLAY (Animated Trajectory + Sweep Zone + Risk Drop!) */}
        {counterOverlay && (
          <g className="pointer-events-none">
            {/* Curved Utility Arc from Approach -> Choke/Anchor */}
            <path
              d={`M ${counterOverlay.fromX} ${counterOverlay.fromY} Q ${
                (counterOverlay.fromX + counterOverlay.toX) / 2 +
                (counterOverlay.fromX > 50 ? -10 : 10)
              } ${(counterOverlay.fromY + counterOverlay.toY) / 2 - 8} ${counterOverlay.toX} ${
                counterOverlay.toY
              }`}
              fill="none"
              stroke="#00E5A3"
              strokeWidth="1.2"
              strokeDasharray="2.4 1.4"
            />
            {/* Origin Throw Marker */}
            <circle
              cx={counterOverlay.fromX}
              cy={counterOverlay.fromY}
              r="2.0"
              fill="#00E5A3"
              stroke="#0A1118"
              strokeWidth="0.6"
            />
            {/* Counter Impact Sweep Zone */}
            <circle
              cx={counterOverlay.toX}
              cy={counterOverlay.toY}
              r={counterOverlay.sweepRadius}
              fill="rgba(0, 229, 163, 0.22)"
              stroke="#00E5A3"
              strokeWidth="1.0"
              strokeDasharray="2.2 1.2"
            />
            <circle
              cx={counterOverlay.toX}
              cy={counterOverlay.toY}
              r="3.2"
              fill="#0F1923"
              stroke="#00E5A3"
              strokeWidth="0.8"
            />
            <text
              x={counterOverlay.toX}
              y={counterOverlay.toY + 0.9}
              textAnchor="middle"
              fontSize="2.0"
              fontWeight="800"
              fill="#00E5A3"
              fontFamily="JetBrains Mono"
            >
              CTR
            </text>
            {/* Floating Risk-Reduction Telemetry Pill */}
            <rect
              x={Math.max(4, Math.min(60, counterOverlay.toX - 18))}
              y={Math.max(8, counterOverlay.toY - counterOverlay.sweepRadius - 7.5)}
              width="36"
              height="6.2"
              rx="1"
              fill="#0A1118"
              stroke="#00E5A3"
              strokeWidth="0.55"
            />
            <text
              x={Math.max(22, Math.min(78, counterOverlay.toX))}
              y={Math.max(12.2, counterOverlay.toY - counterOverlay.sweepRadius - 3.3)}
              textAnchor="middle"
              fontSize="2.25"
              fontWeight="800"
              fill="#00E5A3"
              fontFamily="JetBrains Mono"
            >
              FK {counterOverlay.riskBeforePct}% → {counterOverlay.riskAfterPct}%
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
