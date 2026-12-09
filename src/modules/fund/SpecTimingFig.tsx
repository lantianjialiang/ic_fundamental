import { useLocale } from '../../i18n/LocaleContext'
import { loc, type LText } from '../../i18n/locale'
import { type Seg } from './data/func'

/**
 * 规格书风格的时序图：波形带斜边，每个被测时间量都用「两个箭头」夹住它的
 * 起止时刻，两端落在过 Vref 的竖直参考线上（TI SDLS060 Figure 1 / 2 / 4 的画法）。
 */

export type SpecRow = {
  name: LText
  sub?: LText
  segs: Seg[]
  hiLabel?: string
  loLabel?: string
  color?: string
  /** 这一行在哪个时刻标 Vref（只标一个，避免满屏 Vref） */
  vrefAt?: number
}

export type SpecDim = {
  from: number
  to: number
  label: string
  note?: LText
  /** 画在哪两条波形之间：0 = 第 1、2 行之间，1 = 第 2、3 行之间 */
  lane: number
  /** 区间太窄时，标注放在箭头的哪一侧 */
  side?: 'above' | 'left' | 'right'
}

type Props = {
  span: number
  period: number
  rows: SpecRow[]
  dims: SpecDim[]
  /** 需要画出竖直参考线的时刻（过 Vref 的那一刻） */
  refs: number[]
  strobe?: number
  window?: [number, number]
  ariaLabel: string
}

const X0 = 122
const X1 = 604
const TOP = 34
const ROW_H = 58
const LANE_H = 40
const SLOPE = 4

export function SpecTimingFig({ span, period, rows, dims, refs, strobe, window, ariaLabel }: Props) {
  const { t } = useLocale()
  const height = TOP + rows.length * ROW_H + (rows.length - 1) * LANE_H + 22
  const x = (ns: number) => X0 + (ns / span) * (X1 - X0)
  const rowTop = (r: number) => TOP + r * (ROW_H + LANE_H)
  const hi = (r: number) => rowTop(r) + 12
  const lo = (r: number) => rowTop(r) + 38
  const mid = (r: number) => (hi(r) + lo(r)) / 2
  const laneY = (lane: number) => rowTop(lane) + ROW_H + LANE_H / 2
  const yOf = (r: number, level: Seg['level']) => (level === 'z' ? mid(r) : level ? hi(r) : lo(r))
  const plotTop = 30
  const plotBottom = height - 14
  const cycles = Array.from({ length: Math.round(span / period) }, (_, i) => i)

  return (
    <svg viewBox={`0 0 680 ${height}`} className="term-fig__svg" role="img" aria-label={ariaLabel}>
      <rect width="680" height={height} rx="10" fill="var(--well)" />
      <defs>
        <marker id="spec-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="var(--gold)" />
        </marker>
      </defs>

      {/* 周期起点 */}
      {cycles.map((i) => (
        <g key={`c${i}`}>
          <line x1={x(i * period)} y1={plotTop} x2={x(i * period)} y2={plotBottom} stroke="var(--line)" />
          <text x={x(i * period) + 3} y={16} fill="var(--dim)" fontSize="10" fontFamily="var(--mono)">
            {i === 0 ? 'T0' : `${i * period}`}
          </text>
          {window ? (
            <rect
              x={x(i * period + window[0])}
              y={plotTop - 2}
              width={Math.max(2, x(i * period + window[1]) - x(i * period + window[0]))}
              height={plotBottom - plotTop + 4}
              fill="var(--gold)"
              opacity="0.12"
            />
          ) : null}
        </g>
      ))}
      <line x1={x(span)} y1={plotTop} x2={x(span)} y2={plotBottom} stroke="var(--line)" />
      <text x={x(span) - 3} y={plotBottom + 11} textAnchor="end" fill="var(--dim)" fontSize="10" fontFamily="var(--mono)">
        {`${span} ns`}
      </text>

      {/* 过 Vref 的竖直参考线：每个被测时间量的起点和终点都落在这里 */}
      {refs.map((ns) => (
        <line
          key={`ref${ns}`}
          x1={x(ns)}
          y1={plotTop}
          x2={x(ns)}
          y2={plotBottom}
          stroke="var(--dim)"
          strokeOpacity="0.75"
          strokeDasharray="4 3"
        />
      ))}

      {/* 波形 */}
      {rows.map((row, r) => {
        const color = row.color ?? 'var(--sky)'
        return (
          <g key={row.name.zh}>
            <text x={12} y={mid(r)} fill="var(--text-2)" fontSize="12" fontFamily="var(--mono)">
              {t(row.name)}
            </text>
            {row.sub ? (
              <text x={12} y={mid(r) + 13} fill="var(--dim)" fontSize="10">
                {t(row.sub)}
              </text>
            ) : null}
            {row.hiLabel ? (
              <text x={X1 + 8} y={hi(r) + 4} fill="var(--dim)" fontSize="10" fontFamily="var(--mono)">
                {row.hiLabel}
              </text>
            ) : null}
            {row.loLabel ? (
              <text x={X1 + 8} y={lo(r) + 4} fill="var(--dim)" fontSize="10" fontFamily="var(--mono)">
                {row.loLabel}
              </text>
            ) : null}
            {row.segs.map((seg, i) => {
              const prev = row.segs[i - 1]
              const next = row.segs[i + 1]
              const xs = x(seg.x0)
              const xe = x(seg.x1)
              const y = yOf(r, seg.level)
              const changed = prev !== undefined && prev.level !== seg.level
              const start = changed ? xs + SLOPE : xs
              const end = next !== undefined && next.level !== seg.level ? xe - SLOPE : xe
              return (
                <g key={i}>
                  {changed ? (
                    <line x1={xs - SLOPE} y1={yOf(r, prev.level)} x2={xs + SLOPE} y2={y} stroke={color} strokeWidth="2" />
                  ) : null}
                  <line
                    x1={start}
                    y1={y}
                    x2={end}
                    y2={y}
                    stroke={seg.level === 'z' ? 'var(--muted)' : color}
                    strokeWidth="2"
                    strokeDasharray={seg.level === 'z' ? '4 4' : undefined}
                  />
                </g>
              )
            })}
            {row.vrefAt !== undefined ? (
              <g>
                <line
                  x1={x(row.vrefAt) - 6}
                  y1={mid(r)}
                  x2={x(row.vrefAt) + 6}
                  y2={mid(r)}
                  stroke="var(--text-2)"
                  strokeWidth="1.6"
                />
                <text x={x(row.vrefAt) + 8} y={mid(r) + 3} fill="var(--text-2)" fontSize="9" fontFamily="var(--mono)">
                  Vref
                </text>
              </g>
            ) : null}
          </g>
        )
      })}

      {/* 被测时间量：两个箭头分别指向起点和终点 */}
      {dims.map((dim) => {
        const a = x(dim.from)
        const b = x(dim.to)
        const y = laneY(dim.lane)
        const side = dim.side ?? 'above'
        const cx = (a + b) / 2
        const anchor = side === 'left' ? 'end' : side === 'right' ? 'start' : 'middle'
        const tx = side === 'left' ? a - 9 : side === 'right' ? b + 9 : cx
        const ty = side === 'above' ? y - 7 : y - 1
        return (
          <g key={dim.label}>
            <line x1={a + 2} y1={y} x2={b - 2} y2={y} stroke="var(--gold)" strokeWidth="1.6" markerStart="url(#spec-arrow)" markerEnd="url(#spec-arrow)" />
            <circle cx={a} cy={y} r="2.4" fill="var(--gold)" />
            <circle cx={b} cy={y} r="2.4" fill="var(--gold)" />
            <text x={tx} y={ty} textAnchor={anchor} fill="var(--gold)" fontSize="11" fontFamily="var(--mono)">
              {dim.label}
            </text>
            {dim.note ? (
              <text x={tx} y={ty + 12} textAnchor={anchor} fill="var(--dim)" fontSize="9.5">
                {t(dim.note)}
              </text>
            ) : null}
          </g>
        )
      })}

      {/* Strobe */}
      {strobe !== undefined
        ? cycles.map((i) => (
            <g key={`s${i}`}>
              <line
                x1={x(i * period + strobe)}
                y1={plotTop - 2}
                x2={x(i * period + strobe)}
                y2={plotBottom}
                stroke="var(--gold)"
                strokeWidth="1.8"
              />
              <text x={x(i * period + strobe)} y={plotTop - 7} textAnchor="middle" fill="var(--gold)" fontSize="9.5">
                {t(loc('Strobe', 'Strobe'))}
              </text>
            </g>
          ))
        : null}
      {window ? (
        <text x={x(window[0] + 2)} y={plotBottom + 11} fill="var(--gold-line)" fontSize="9.5">
          {t(loc('输出稳定窗口', 'Stable output window'))}
        </text>
      ) : null}
    </svg>
  )
}
