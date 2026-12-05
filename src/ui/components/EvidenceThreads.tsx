import { useEffect, useState, type RefObject } from 'react';
import type { Finding } from '../../engine/types';

interface EvidenceThreadsProps {
  containerRef: RefObject<HTMLDivElement | null>;
  activeFinding: Finding | null;
  markRefs: RefObject<Map<string, HTMLElement>>;
  rowRefs: RefObject<Map<string, HTMLElement>>;
  gapRef: RefObject<HTMLElement | null>;
}

interface LineGeometry {
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  height: number;
  kind: 'confirmed' | 'unclear' | 'missing';
}

function buildWavyBezierPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(8, Math.min(28, Math.floor(dist / 14)));
  const nx = dist > 0 ? -dy / dist : 0;
  const ny = dist > 0 ? dx / dist : 1;
  const amp = 4.2;

  const pts: string[] = [`M ${x1.toFixed(1)} ${y1.toFixed(1)}`];
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    // Ease amplitude to 0 at both endpoints
    const envelope = Math.sin(t * Math.PI);
    const wave = Math.sin(t * Math.PI * 5) * amp * envelope;
    const px = x1 + dx * t + nx * wave;
    const py = y1 + dy * t + ny * wave;
    pts.push(`L ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  return pts.join(' ');
}

function buildSmoothCurve(x1: number, y1: number, x2: number, y2: number): string {
  const cx = (x1 + x2) / 2;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx.toFixed(1)} ${y1.toFixed(1)}, ${cx.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export function EvidenceThreads({
  containerRef,
  activeFinding,
  markRefs,
  rowRefs,
  gapRef,
}: EvidenceThreadsProps) {
  const [geom, setGeom] = useState<LineGeometry | null>(null);

  useEffect(() => {
    if (!activeFinding) {
      setGeom(null);
      return;
    }

    let rafId = 0;

    const compute = () => {
      const container = containerRef.current;
      const rowEl = rowRefs.current?.get(activeFinding.id);
      const targetEl =
        activeFinding.label === 'missing'
          ? gapRef.current
          : markRefs.current?.get(activeFinding.id);

      if (!container || !rowEl || !targetEl) {
        setGeom(null);
        return;
      }

      const cRect = container.getBoundingClientRect();
      const rRect = rowEl.getBoundingClientRect();
      const tRect = targetEl.getBoundingClientRect();

      if (cRect.width < 600 || rRect.height === 0 || tRect.height === 0) {
        setGeom(null);
        return;
      }

      const x1 = tRect.right - cRect.left + 4;
      const y1 = tRect.top + tRect.height / 2 - cRect.top;
      const x2 = rRect.left - cRect.left - 4;
      const y2 = rRect.top + Math.min(28, rRect.height / 2) - cRect.top;

      if (x2 <= x1 + 8) {
        setGeom(null);
        return;
      }

      const d =
        activeFinding.label === 'unclear'
          ? buildWavyBezierPath(x1, y1, x2, y2)
          : buildSmoothCurve(x1, y1, x2, y2);

      setGeom({
        d,
        x1,
        y1,
        x2,
        y2,
        width: cRect.width,
        height: cRect.height,
        kind: activeFinding.label,
      });
    };

    const scheduleCompute = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(compute);
    };

    scheduleCompute();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      ro = new ResizeObserver(scheduleCompute);
      ro.observe(containerRef.current);
    }

    window.addEventListener('resize', scheduleCompute);
    window.addEventListener('scroll', scheduleCompute, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', scheduleCompute);
      window.removeEventListener('scroll', scheduleCompute, true);
    };
  }, [activeFinding, containerRef, gapRef, markRefs, rowRefs]);

  if (!geom) return null;

  const stroke =
    geom.kind === 'confirmed'
      ? 'var(--confirmed-border)'
      : geom.kind === 'unclear'
        ? 'var(--unclear-border)'
        : 'var(--missing-border)';

  return (
    <svg
      aria-hidden="true"
      width={geom.width}
      height={geom.height}
      viewBox={`0 0 ${geom.width} ${geom.height}`}
      className="no-print pointer-events-none hidden lg:block absolute inset-0 z-20 overflow-visible"
    >
      <path
        d={geom.d}
        fill="none"
        stroke={stroke}
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray={geom.kind === 'missing' ? '6 5' : undefined}
      />
      <circle cx={geom.x1} cy={geom.y1} r={3.5} fill={stroke} />
      <circle cx={geom.x2} cy={geom.y2} r={3.5} fill={stroke} />
    </svg>
  );
}
