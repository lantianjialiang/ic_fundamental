import type { ReactNode } from 'react'
import { useLocale } from '../i18n/LocaleContext'
import { loc, type LText } from '../i18n/locale'
import type { Gauge, Mark, Resource, Run, Shmoo, Trace } from './content'

const RESOURCE_LABEL: Record<Resource, [string, LText]> = {
  pattern: ['PATTERN', loc('向量存储', 'Vectors')],
  timing: ['TIMING', loc('边沿与采样', 'Edges / strobe')],
  driver: ['DRIVER', loc('输入电平', 'Input levels')],
  dut: ['LS163A', loc('被测件', 'DUT')],
  load: ['LOAD', loc('有源负载', 'Active load')],
  compare: ['CMP', loc('门限比较', 'Comparator')],
  pmu: ['PMU', loc('强制 / 量测', 'Force / measure')],
  dps: ['DPS', loc('电源与电流', 'Power supply')],
  log: ['LOG', loc('数据记录', 'Datalog')],
}

const GROUPS: Array<{ title: LText; ids: Resource[] }> = [
  { title: loc('Function HW', 'Function HW'), ids: ['pattern', 'timing'] },
  { title: loc('Pin electronics', 'Pin electronics'), ids: ['driver', 'load', 'compare', 'pmu'] },
  { title: loc('DUT', 'DUT'), ids: ['dut'] },
  { title: loc('Power / data', 'Power / data'), ids: ['dps', 'log'] },
]

const fmt = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1))

function traceTone(name: string) {
  if (name === 'CLK') return 'clock'
  if (name === 'DATA') return 'data'
  if (name === 'TC') return 'carry'
  if (name.startsWith('Q')) return 'out'
  return 'ctrl'
}

export function Waveform({
  traces,
  span = 40,
  cursor,
  marks,
}: {
  traces: Trace[]
  span?: number
  cursor?: number
  marks?: Mark[]
}) {
  const { t } = useLocale()
  const width = 660
  const left = 58
  const right = 16
  const top = marks ? 34 : 20
  const rowHeight = 34
  const height = top + traces.length * rowHeight + 28
  const plot = width - left - right
  const x = (time: number) => left + (plot * time) / span
  const y = (row: number, high: boolean) => top + row * rowHeight + (high ? 9 : 27)
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  const minor = Array.from({ length: 9 }, (_, index) => (index + 1) / 10)

  return (
    <figure className="fg-wave">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={t(loc('数字波形', 'Digital waveform'))}
        preserveAspectRatio="xMidYMid meet"
      >
        {minor.map((fraction) => (
          <line
            key={`m${fraction}`}
            className="fg-wave__grid"
            x1={x(span * fraction)}
            y1={top - 4}
            x2={x(span * fraction)}
            y2={height - 22}
          />
        ))}
        {ticks.map((fraction) => (
          <g key={`t${fraction}`}>
            <line
              className="fg-wave__grid fg-wave__grid--major"
              x1={x(span * fraction)}
              y1={top - 4}
              x2={x(span * fraction)}
              y2={height - 22}
            />
            <text className="fg-wave__tick" x={x(span * fraction)} y={height - 8} textAnchor="middle">
              {fmt(Number((span * fraction).toFixed(2)))}
            </text>
          </g>
        ))}

        {marks?.map((mark) => (
          <g key={`${mark.from}-${mark.to}`}>
            <rect
              className="fg-wave__mark"
              x={x(mark.from)}
              y={top - 20}
              width={Math.max(2, x(mark.to) - x(mark.from))}
              height={height - 36}
            />
            <text
              className="fg-wave__mark-label"
              x={(x(mark.from) + x(mark.to)) / 2}
              y={top - 24}
              textAnchor="middle"
            >
              {t(mark.label)}
            </text>
          </g>
        ))}

        {traces.map((trace, row) => {
          const path =
            trace.edges
              .map(([time, high], index) =>
                index === 0 ? `M ${x(time)} ${y(row, high)}` : `H ${x(time)} V ${y(row, high)}`,
              )
              .join(' ') + ` H ${x(span)}`
          return (
            <g key={trace.name} className={`fg-wave__trace fg-wave__trace--${traceTone(trace.name)}`}>
              <text className="fg-wave__name" x={left - 10} y={y(row, true) + 5} textAnchor="end">
                {trace.name}
              </text>
              <path d={path} />
            </g>
          )
        })}

        {cursor !== undefined && Number.isFinite(cursor) && (
          <g className="fg-wave__cursor">
            <line x1={x(cursor)} y1={top - 6} x2={x(cursor)} y2={height - 22} />
            <rect x={x(cursor) - 18} y={top - 20} width="36" height="14" rx="3" />
            <text x={x(cursor)} y={top - 10} textAnchor="middle">
              {fmt(cursor)}
            </text>
          </g>
        )}

        <text className="fg-wave__unit" x={width - right} y={height - 8} textAnchor="end">
          ns
        </text>
      </svg>
    </figure>
  )
}

export function GaugeView({ gauge }: { gauge: Gauge }) {
  const { t } = useLocale()
  const width = 360
  const left = 14
  const right = 14
  const span = width - left - right
  const ratio = (value: number) => (value - gauge.min) / (gauge.max - gauge.min)
  const position = (value: number) => left + span * Math.min(1, Math.max(0, ratio(value)))
  const from = position(gauge.window[0])
  const to = position(gauge.window[1])
  const at = position(gauge.value)
  const outside = gauge.value < gauge.window[0] || gauge.value > gauge.window[1]

  return (
    <figure className="fg-gauge" aria-label={t(gauge.label)}>
      <figcaption>
        <span>{t(gauge.label)}</span>
        <b className={outside ? 'is-bad' : 'is-ok'}>
          {gauge.value.toFixed(2).replace(/\.00$/, '')} {gauge.unit}
        </b>
      </figcaption>
      <svg viewBox={`0 0 ${width} 52`} role="presentation">
        <rect className="fg-gauge__track" x={left} y="18" width={span} height="8" rx="4" />
        <rect className="fg-gauge__window" x={from} y="18" width={Math.max(2, to - from)} height="8" rx="4" />
        <line className="fg-gauge__marker" x1={at} y1="10" x2={at} y2="34" />
        <circle className={outside ? 'fg-gauge__dot is-bad' : 'fg-gauge__dot is-ok'} cx={at} cy="22" r="4.5" />
        <text className="fg-gauge__edge" x={left} y="46" textAnchor="start">
          {fmt(gauge.min)}
        </text>
        <text className="fg-gauge__edge" x={left + span} y="46" textAnchor="end">
          {fmt(gauge.max)}
        </text>
        <text className="fg-gauge__window-label" x={(from + to) / 2} y="46" textAnchor="middle">
          {t(loc('窗口', 'window'))} {fmt(gauge.window[0])} … {fmt(gauge.window[1])}
        </text>
      </svg>
    </figure>
  )
}

export function ShmooView({ shmoo }: { shmoo: Shmoo }) {
  const { t } = useLocale()
  return (
    <figure className="fg-shmoo">
      <figcaption>{t(loc('Shmoo：通过区域', 'Shmoo pass map'))}</figcaption>
      <table>
        <thead>
          <tr>
            <th scope="col">{t(shmoo.yLabel)}</th>
            {shmoo.x.map((value) => (
              <th key={value} scope="col">
                {value}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shmoo.y.map((row, rowIndex) => (
            <tr key={row}>
              <th scope="row">{row}</th>
              {shmoo.x.map((col, colIndex) => {
                const pass = shmoo.cells[rowIndex]?.[colIndex] ?? false
                return (
                  <td key={col} className={pass ? 'is-pass' : 'is-fail'} title={pass ? 'PASS' : 'FAIL'}>
                    {pass ? '✓' : '×'}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fg-shmoo__note">
        {t(loc('横轴高脉宽，纵轴周期；绿色为同时满足频率与脉宽的点。', 'High width on the x-axis, period on the y-axis; green meets both limits.'))}
      </p>
    </figure>
  )
}

export function BusRow({ bus }: { bus: Run['bus'] }) {
  const { t } = useLocale()
  if (!bus) return null
  return (
    <div className="fg-bus" aria-label={t(bus.label)}>
      <span className="fg-bus__label">{t(bus.label)}</span>
      <div className="fg-bus__cells">
        {bus.values.map((value, index) => (
          <span key={`${value}-${index}`} className="fg-bus__cell">
            {value}
          </span>
        ))}
      </div>
    </div>
  )
}

export function DataRows({ readings }: { readings: Run['readings'] }) {
  const { t } = useLocale()
  return (
    <dl className="fg-readings">
      {readings.map((reading) => (
        <div key={`${typeof reading.label === 'string' ? reading.label : reading.label.zh}-${reading.value}`}>
          <dt>{t(reading.label)}</dt>
          <dd>
            <b>{reading.value}</b>
            {reading.note ? <small>{t(reading.note)}</small> : null}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function BenchPanel({
  path,
  children,
  idle,
}: {
  path: Resource[]
  children?: ReactNode
  idle?: ReactNode
}) {
  const { t } = useLocale()
  const running = path.length > 0

  return (
    <aside className={`fg-bench${running ? ' is-running' : ''}`} aria-label={t(loc('虚拟测试台', 'Virtual ATE bench'))}>
      <header className="fg-bench__head">
        <span className="fg-bench__dot" aria-hidden="true" />
        <span>{t(loc('虚拟测试台', 'Virtual ATE bench'))}</span>
        <small>{running ? t(loc('运行中', 'live')) : t(loc('待配置', 'idle'))}</small>
      </header>

      <div className="fg-bench__groups">
        {GROUPS.map((group) => (
          <div className="fg-bench__group" key={group.title.zh}>
            <h4>{t(group.title)}</h4>
            <div className="fg-bench__chips">
              {group.ids.map((id) => {
                const [code, label] = RESOURCE_LABEL[id]
                const active = path.includes(id)
                return (
                  <span key={id} className={`fg-chip${active ? ' is-on' : ''}`} title={t(label)}>
                    <b>{code}</b>
                    <small>{t(label)}</small>
                  </span>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {children ?? <div className="fg-bench__idle">{idle}</div>}
    </aside>
  )
}
