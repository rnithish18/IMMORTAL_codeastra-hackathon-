import { useState } from 'react';
import { CheckCircle2, CircleDashed, HelpCircle, MinusCircle } from 'lucide-react';
import type { ReadinessReport } from '../../engine/types';

interface ReadinessRadarProps {
  report: ReadinessReport;
}

export function ReadinessRadar({ report }: ReadinessRadarProps) {
  const [showCalc, setShowCalc] = useState(false);

  const cx = 100;
  const cy = 100;
  const maxR = 64;
  const count = report.areas.length;

  const angleFor = (idx: number) => -Math.PI / 2 + (idx * 2 * Math.PI) / count;

  const polygonPoints = (ratios: number[]) =>
    ratios
      .map((r, idx) => {
        const a = angleFor(idx);
        const rad = maxR * r;
        return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`;
      })
      .join(' ');

  const dataPoints = polygonPoints(report.areas.map((a) => Math.max(0.06, a.scoreRatio)));
  const ringRatios = [0.33, 0.66, 1];

  return (
    <section
      aria-label="Readiness by area"
      className="rounded-xl border border-desk-border bg-desk-paper p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-desk-ink">
            Readiness
          </h3>
          <p className="text-xs text-desk-secondary tabular-nums">
            {report.settledTopics} of {report.totalTopics} key topics settled
            {report.partlyTopics > 0 ? ` · ${report.partlyTopics} approximate` : ''}
          </p>
        </div>

        <button
          type="button"
          aria-expanded={showCalc}
          onClick={() => setShowCalc((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-desk-border bg-desk-surface px-2.5 py-1 text-[11px] font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          How this is calculated
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center">
        {/* SVG 6-axis Radar */}
        <div className="sm:col-span-5 flex justify-center">
          <svg
            viewBox="0 0 200 200"
            className="h-44 w-44"
            role="img"
            aria-label={`Readiness chart across ${report.areas.length} areas`}
          >
            {ringRatios.map((ring) => (
              <polygon
                key={ring}
                points={polygonPoints(report.areas.map(() => ring))}
                fill="none"
                stroke="var(--border-hairline)"
                strokeWidth="1"
                strokeDasharray={ring < 1 ? '3 3' : undefined}
              />
            ))}

            {report.areas.map((area, idx) => {
              const a = angleFor(idx);
              const x2 = cx + maxR * Math.cos(a);
              const y2 = cy + maxR * Math.sin(a);
              const lx = cx + (maxR + 18) * Math.cos(a);
              const ly = cy + (maxR + 16) * Math.sin(a);
              const shortLabel = area.label.split(' ')[0] ?? area.label;

              return (
                <g key={area.id}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={x2}
                    y2={y2}
                    stroke="var(--border-hairline)"
                    strokeWidth="1"
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="var(--text-secondary)"
                    fontSize="8.5"
                    fontFamily="Inter, sans-serif"
                    fontWeight="600"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}

            <polygon
              points={dataPoints}
              fill="var(--brand-primary)"
              fillOpacity="0.22"
              stroke="var(--brand-primary)"
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {report.areas.map((area, idx) => {
              const a = angleFor(idx);
              const rad = maxR * Math.max(0.06, area.scoreRatio);
              const px = cx + rad * Math.cos(a);
              const py = cy + rad * Math.sin(a);
              return (
                <circle
                  key={area.id}
                  cx={px}
                  cy={py}
                  r="3.2"
                  fill={area.partlyCount > 0 && area.settledCount === 0 ? 'var(--unclear-text)' : 'var(--brand-primary)'}
                />
              );
            })}
          </svg>
        </div>

        {/* Area count bars */}
        <ul className="sm:col-span-7 space-y-2">
          {report.areas.map((area) => {
            const pct = Math.round(area.scoreRatio * 100);
            return (
              <li key={area.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-desk-ink">{area.label}</span>
                  <span className="font-mono text-[11px] text-desk-secondary tabular-nums">
                    {area.summaryText}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-desk-muted">
                  <div
                    className="h-full rounded-full bg-brand transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {showCalc && (
        <div className="rounded-xl border border-desk-border bg-desk-surface p-3.5 text-xs space-y-2.5">
          <p className="text-desk-secondary">
            Each area counts settled topics directly from your findings: <strong>Confirmed</strong> = 1, <strong>Approximate / Unclear</strong> = 0.5 (half credit), <strong>Missing</strong> = 0. No guesses or weights are invented.
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {report.areas.map((area) => (
              <div key={area.id} className="rounded-lg border border-desk-border bg-desk-paper p-2.5">
                <p className="font-semibold text-desk-ink">
                  {area.label} ({area.summaryText})
                </p>
                <ul className="mt-1.5 space-y-1">
                  {area.topics.map((t) => (
                    <li key={t.topic} className="flex items-start gap-1.5 text-[11px]">
                      {t.status === 'settled' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-confirmed-text shrink-0 mt-0.5" aria-hidden="true" />
                      ) : t.status === 'partly' ? (
                        <MinusCircle className="h-3.5 w-3.5 text-unclear-text shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <CircleDashed className="h-3.5 w-3.5 text-missing-text shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div>
                        <span className="font-medium text-desk-ink">{t.topic}:</span>{' '}
                        <span className="text-desk-secondary">
                          {t.evidenceQuotes.length > 0
                            ? t.evidenceQuotes.map((q) => `"${q}"`).join(', ')
                            : t.reason}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
