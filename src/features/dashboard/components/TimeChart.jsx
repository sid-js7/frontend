import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Small SVG time-series chart, drawn at the container's real pixel width.
 *
 * kind "line": one or more series (2px lines, crosshair + dots on hover).
 * kind "bar":  one signed series (bars from the zero baseline, 2px gaps,
 *              4px rounded data end).
 *
 * Hover, touch and arrow keys pick a period; the tooltip lists every series
 * at it. Values are formatted with `format`; axes use `formatAxis`.
 */
export default function TimeChart({
  kind = 'line',
  labels,
  tooltipLabels = labels,
  series,
  format,
  formatAxis = format,
  height,
  ariaLabel
}) {
  const wrap = useRef(null);
  const size = useSize(wrap);
  const width = size.w;
  // No `height`: fill the positioned parent box and follow its height.
  const fill = height === null || height === undefined;
  const h = fill ? size.h : height;
  const [active, setActive] = useState(null);

  const n = labels.length;
  const m = { top: 10, right: 10, bottom: 22, left: 52 };
  const innerW = Math.max(0, width - m.left - m.right);
  const innerH = Math.max(0, h - m.top - m.bottom);

  const { ticks, y } = useMemo(() => {
    const values = series.flatMap((s) => s.values);
    const t = niceTicks(Math.min(0, ...values), Math.max(0, ...values));
    const lo = t[0];
    const hi = t[t.length - 1];
    return { ticks: t, y: (v) => m.top + innerH - ((v - lo) / (hi - lo || 1)) * innerH };
  }, [series, innerH, m.top]);

  const band = n ? innerW / n : 0;
  const x = (i) => (kind === 'bar' ? m.left + band * i + band / 2 : m.left + (n > 1 ? (innerW * i) / (n - 1) : innerW / 2));
  const zero = y(0);

  const pick = (clientX) => {
    const rect = wrap.current?.getBoundingClientRect();
    if (!rect || !n) return;
    const px = clientX - rect.left - m.left;
    const i = kind === 'bar' ? Math.floor(px / (band || 1)) : Math.round((px / (innerW || 1)) * (n - 1));
    setActive(Math.max(0, Math.min(n - 1, i)));
  };

  const onKey = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const step = e.key === 'ArrowRight' ? 1 : -1;
      setActive((a) => Math.max(0, Math.min(n - 1, (a ?? (step > 0 ? -1 : n)) + step)));
    } else if (e.key === 'Escape') setActive(null);
  };

  // x labels: first and last always, others only where they have room (≥ 56px apart).
  const shownX = new Set();
  if (n) {
    const gap = 56;
    shownX.add(0);
    let last = x(0);
    for (let i = 1; i < n - 1; i += 1) {
      if (x(i) - last >= gap && x(n - 1) - x(i) >= gap) {
        shownX.add(i);
        last = x(i);
      }
    }
    if (n > 1 && x(n - 1) - x(0) >= gap) shownX.add(n - 1);
  }
  const xLabelAt = (i) => shownX.has(i);

  const tipLeft = active !== null ? x(active) : 0;
  const tipOnLeft = tipLeft > width / 2;

  return (
    <div
      ref={wrap}
      className={`${fill ? 'absolute inset-0' : 'relative'} select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`}
      style={fill ? undefined : { height }}
      tabIndex={0}
      role="img"
      aria-label={ariaLabel}
      onKeyDown={onKey}
      onPointerMove={(e) => pick(e.clientX)}
      onPointerDown={(e) => pick(e.clientX)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
      onBlur={() => setActive(null)}
    >
      {width > 0 && h > 40 && (
        <svg width={width} height={h} aria-hidden="true" className="block overflow-visible">
          {/* grid + y labels */}
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={m.left}
                x2={width - m.right}
                y1={y(t)}
                y2={y(t)}
                stroke="var(--border)"
                strokeWidth={t === 0 ? 1.25 : 1}
                strokeDasharray={t === 0 ? undefined : '2 4'}
              />
              <text x={m.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[0.625rem] tabular-nums">
                {formatAxis(t)}
              </text>
            </g>
          ))}

          {/* x labels */}
          {labels.map((l, i) =>
            xLabelAt(i) ? (
              <text
                key={i}
                x={x(i)}
                y={h - 6}
                textAnchor={kind === 'bar' ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}
                className="fill-muted text-[0.625rem]"
              >
                {l}
              </text>
            ) : null
          )}

          {kind === 'bar'
            ? series[0].values.map((v, i) => {
                const w = Math.max(1, band - 2);
                const top = y(Math.max(v, 0));
                const bottom = y(Math.min(v, 0));
                return (
                  <path
                    key={i}
                    d={barPath(x(i) - w / 2, top, w, Math.max(0, bottom - top), v < 0)}
                    fill={series[0].color}
                    opacity={active === null || active === i ? 1 : 0.45}
                  />
                );
              })
            : series.map((s) => {
                const line = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('');
                return (
                  <g key={s.key}>
                    {n > 1 && <path d={`${line}L${x(n - 1)},${zero}L${x(0)},${zero}Z`} fill={s.color} opacity="0.08" />}
                    <path d={line} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                  </g>
                );
              })}

          {/* crosshair + markers */}
          {active !== null && kind === 'line' && (
            <g>
              <line x1={x(active)} x2={x(active)} y1={m.top} y2={m.top + innerH} stroke="var(--muted)" strokeOpacity="0.6" />
              {series.map((s) => (
                <circle key={s.key} cx={x(active)} cy={y(s.values[active])} r="4" fill={s.color} stroke="var(--surface)" strokeWidth="2" />
              ))}
            </g>
          )}
          {kind === 'bar' && zero > m.top && <line x1={m.left} x2={width - m.right} y1={zero} y2={zero} stroke="var(--muted)" strokeOpacity="0.5" />}
        </svg>
      )}

      {active !== null && (
        <div
          role="status"
          className="pointer-events-none absolute top-1 z-10 min-w-36 border border-line bg-surface px-3 py-2 text-xs shadow-ink"
          style={{ left: tipLeft, transform: tipOnLeft ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)' }}
        >
          <p className="font-semibold whitespace-nowrap text-muted">{tooltipLabels[active]}</p>
          <ul className="mt-1 space-y-0.5">
            {series.map((s) => (
              <li key={s.key} className="flex items-center gap-2 whitespace-nowrap">
                <span className="h-2 w-2 shrink-0" style={{ background: s.color }} />
                <span className="font-semibold text-fg tabular-nums">{format(s.values[active])}</span>
                <span className="text-muted">{s.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function useSize(ref) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) =>
      setSize({ w: Math.floor(entry.contentRect.width), h: Math.floor(entry.contentRect.height) })
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** Round axis ticks (1 / 2 / 5 × 10ⁿ) covering [lo, hi], always including 0. */
function niceTicks(lo, hi) {
  if (lo === hi) return hi === 0 ? [0, 100] : [Math.min(0, lo), Math.max(0, hi)];
  const raw = (hi - lo) / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((f) => f * pow).find((s) => s >= raw) ?? 10 * pow;
  const ticks = [];
  for (let t = Math.floor(lo / step) * step; t <= Math.ceil(hi / step) * step + step / 2; t += step) ticks.push(Math.round(t));
  return ticks;
}

/** A bar with a 4px rounded data end (top when positive, bottom when negative), square at the baseline. */
function barPath(x, y, w, h, negative) {
  const r = Math.min(4, w / 2, h);
  if (h <= 0) return '';
  if (negative) {
    return `M${x},${y}H${x + w}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}Z`;
  }
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}
