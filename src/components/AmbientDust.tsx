import { useMemo } from 'react';

interface AmbientDustProps {
  opacityClass?: string;
}

export function AmbientDust({ opacityClass = 'opacity-55' }: AmbientDustProps) {
  const points = useMemo(() => {
    const pts: Array<{ cx: number; cy: number; r: number; fill: string; op: number }> = [];
    for (let i = 0; i < 64; i++) {
      const cx = (i * 197 + 43) % 1280;
      const cy = (i * 313 + 79) % 900;
      const r = i % 3 === 0 ? 1.4 : 0.9;
      const fill = i % 4 === 0 ? '#FFF6D6' : '#F5D076';
      const op = Number((0.12 + (i % 5) * 0.06).toFixed(2));
      pts.push({ cx, cy, r, fill, op });
    }
    return pts;
  }, []);

  return (
    <svg
      viewBox="0 0 1280 900"
      className={`pointer-events-none fixed inset-0 w-full h-full no-print ${opacityClass}`}
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      {points.map((p, idx) => (
        <circle key={idx} cx={p.cx} cy={p.cy} r={p.r} fill={p.fill} fillOpacity={p.op} />
      ))}
    </svg>
  );
}
