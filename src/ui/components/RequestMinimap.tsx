import type { Finding } from '../../engine/types';

interface RequestMinimapProps {
  spannedFindings: readonly Finding[];
  analyzedLength: number;
  missingCount: number;
  activeFindingId: string | null;
  onJumpToFinding: (findingId: string) => void;
  onJumpToGaps: () => void;
}

export function RequestMinimap({
  spannedFindings,
  analyzedLength,
  missingCount,
  activeFindingId,
  onJumpToFinding,
  onJumpToGaps,
}: RequestMinimapProps) {
  const safeMaxLen = Math.max(1, analyzedLength);

  return (
    <div
      aria-label="Request evidence minimap"
      className="hidden md:flex flex-col w-4 shrink-0 py-1"
    >
      <div className="relative flex-1 min-h-[140px] w-full rounded-md border border-desk-border bg-desk-muted/50 overflow-hidden">
        {spannedFindings.map((f) => {
          if (f.start === undefined || f.end === undefined) return null;
          const topPct = Math.min(95, (f.start / safeMaxLen) * 100);
          const rawHeight = ((f.end - f.start) / safeMaxLen) * 100;
          const heightPct = Math.max(4.5, Math.min(100 - topPct, rawHeight));
          const isConf = f.label === 'confirmed';
          const isSelected = activeFindingId === f.id;
          return (
            <button
              key={`mm-${f.id}`}
              type="button"
              onClick={() => onJumpToFinding(f.id)}
              aria-label={`Jump to ${f.label} quote: ${f.quote ?? ''}`}
              title={`${f.label}: ${f.quote ?? ''}`}
              style={{ top: `${topPct}%`, height: `${heightPct}%` }}
              className={`absolute inset-x-0.5 rounded-[2px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                isConf ? 'bg-confirmed-border' : 'minimap-unclear'
              } ${isSelected ? 'ring-2 ring-brand' : ''}`}
            />
          );
        })}

        {missingCount > 0 && (
          <button
            type="button"
            onClick={onJumpToGaps}
            aria-label={`Jump to ${missingCount} missing gap notes`}
            title={`${missingCount} unsettled gaps (no text spans)`}
            className="absolute inset-x-0.5 bottom-0.5 h-2.5 rounded-[2px] border border-dashed border-missing-border bg-missing-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          />
        )}
      </div>
    </div>
  );
}
