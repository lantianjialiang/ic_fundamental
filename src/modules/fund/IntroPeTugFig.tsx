import { useLocale } from '../../i18n/LocaleContext'
import { loc } from '../../i18n/locale'
import { useReducedMotion } from '../module01/hooks/useReducedMotion'
import { TUG_RON_MAX, TUG_RON_MIN, TUG_VDD, VOH_LV, VOL_LV, tugDrop, tugPin, tugPower, type TugLevel } from './data/intro'

const L = {
  dut: loc('DUT 输出级', 'DUT output stage'),
  pullUp: loc('上拉管', 'Pull-up'),
  pullDown: loc('下拉管', 'Pull-down'),
  pin: loc('管脚', 'Pin'),
  tester: loc('测试机电流源', 'Tester current source'),
  effort: loc('DUT 的努力：把管子开得更足（Ron 更小）', "The DUT's effort: turn the transistor on harder (smaller Ron)"),
  ideal: loc('DUT 想守住的 VDD', 'VDD the DUT tries to hold'),
  intoDut: loc('IOL 灌进管脚', 'IOL pushed into the pin'),
  outOfDut: loc('IOH 从管脚抽出', 'IOH pulled out of the pin'),
  pinV: loc('管脚电压', 'Pin voltage'),
  pwr: loc('烧在管子上的功率', 'Power burnt in the transistor'),
  off: loc('未接入', 'not connected'),
  cap: loc(
    '把 DUT 的输出级拆开看：VDD 经上拉管（输出 1）或下拉管（输出 0）到管脚，测试机的电流负载再从管脚抽走 IOH / 灌进 IOL。小圆点就是电流：走得越快、长得越大，电流越大。管脚电压 = 理想值 − 电流 × Ron。',
    'The DUT output stage taken apart: VDD reaches the pin through the pull-up (output 1) or the pull-down (output 0), and the tester current load then pulls IOH out of the pin or pushes IOL into it. The dots are the current: the faster and larger they are, the more current flows. Pin voltage = ideal value − current × Ron.',
  ),
}

const MONO = 'var(--mono)'
const HOT = 'var(--gold)'
const IOH_C = 'var(--sky)'
const IDLE = 'var(--line-2)'

/* 电路坐标 */
const X = 90 // DUT 支路
const X_LOAD = 390 // 负载支路
const PIN_Y = 200
const Y_VDD = 62
const Y_GND = 316
/* 电压标尺 */
const GX = 500
const GX_R = 580
const GY0 = 340
const GY1 = 70

type Pt = [number, number]
const pathD = (pts: Pt[]) => pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ')
const pathLen = (pts: Pt[]) => pts.slice(1).reduce((s, [x, y], i) => s + Math.hypot(x - pts[i][0], y - pts[i][1]), 0)
function pointAt(pts: Pt[], f: number): Pt {
  const len = pathLen(pts)
  let left = f * len
  for (let i = 1; i < pts.length; i += 1) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    if (left <= seg || i === pts.length - 1) {
      const k = seg === 0 ? 0 : Math.min(1, left / seg)
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]
    }
    left -= seg
  }
  return pts[pts.length - 1]
}

/** 沿路径流动的小圆点：速度、半径随电流变大 */
function Flow({ pts, ma, color, reduced }: { pts: Pt[]; ma: number; color: string; reduced: boolean }) {
  if (ma < 0.02) return null
  const len = pathLen(pts)
  const n = Math.max(3, Math.round(len / 46))
  const speed = 30 + 14 * Math.min(ma, 8) // 像素 / 秒
  const dur = Math.max(0.3, Math.round((len / speed) * 10) / 10)
  const r = 2.2 + Math.min(ma, 8) * 0.14
  const d = pathD(pts)
  return (
    <g fill={color}>
      {Array.from({ length: n }, (_, i) => {
        if (reduced) {
          const p = pointAt(pts, (i + 0.5) / n)
          return <circle key={i} cx={p[0]} cy={p[1]} r={r} />
        }
        return (
          <circle key={i} r={r}>
            <animateMotion dur={`${dur}s`} begin={`${(-(i * dur) / n).toFixed(2)}s`} repeatCount="indefinite" path={d} calcMode="linear" />
          </circle>
        )
      })}
    </g>
  )
}

function ISrc({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="10" fill="var(--fig-box)" stroke={color} strokeWidth="1.8" />
      <path d={`M${cx} ${cy - 6} V${cy + 5}`} stroke={color} strokeWidth="1.6" />
      <path d={`M${cx - 4} ${cy + 1} L${cx} ${cy + 6} L${cx + 4} ${cy + 1}`} fill="none" stroke={color} strokeWidth="1.6" />
    </g>
  )
}

function Ground({ x, y, color }: { x: number; y: number; color: string }) {
  return <path d={`M${x - 12} ${y} H${x + 12} M${x - 8} ${y + 6} H${x + 8} M${x - 4} ${y + 12} H${x + 4}`} stroke={color} strokeWidth="1.8" />
}

function Mos({
  x,
  y,
  color,
  active,
  heat,
  label,
  sub,
  note,
}: {
  x: number
  y: number
  color: string
  active: boolean
  heat: number
  label: string
  sub: string
  note: string
}) {
  return (
    <g>
      <rect x={x - 16} y={y} width="32" height="44" rx="4" fill="var(--fig-box)" stroke={color} strokeWidth="2" />
      {active && heat > 0.02 ? <rect x={x - 16} y={y} width="32" height="44" rx="4" fill={color} fillOpacity={Math.min(0.55, heat)} /> : null}
      <text x={x + 24} y={y + 18} fill={active ? color : 'var(--muted)'} fontSize="11">
        {label}
      </text>
      <text x={x + 24} y={y + 34} fill="var(--text-2)" fontSize="11" fontFamily={MONO}>
        {sub}
      </text>
      {active ? (
        <text x={x + 24} y={y + 50} fill={color} fontSize="11" fontFamily={MONO}>
          {note}
        </text>
      ) : null}
    </g>
  )
}

export function PeTugFig({ level, ma, ohm }: { level: TugLevel; ma: number; ohm: number }) {
  const { t } = useLocale()
  const reduced = useReducedMotion()
  const high = level === 1
  const drop = tugDrop(ma, ohm)
  const v = tugPin(level, ma, ohm)
  const limit = high ? VOH_LV : VOL_LV
  const ok = high ? v >= limit : v <= limit
  const pwr = tugPower(ma, ohm)
  const effort = Math.min(1, Math.max(0, 1 - (ohm - TUG_RON_MIN) / (TUG_RON_MAX - TUG_RON_MIN)))
  const vy = (x: number) => GY0 - (Math.min(Math.max(x, 0), TUG_VDD) / TUG_VDD) * (GY0 - GY1)
  const tone = ok ? HOT : 'var(--red)'
  const on = (active: boolean) => (active ? HOT : IDLE)
  const ron = `Ron ${ohm} Ω`

  /* 电流路径：1 → VDD 经上拉管到管脚、再被负载抽走；0 → 负载灌进管脚、经下拉管到地 */
  const flowPts: Pt[] = high
    ? [
        [40, Y_VDD],
        [X, Y_VDD],
        [X, PIN_Y],
        [X_LOAD, PIN_Y],
        [X_LOAD, Y_GND],
      ]
    : [
        [430, Y_VDD],
        [X_LOAD, Y_VDD],
        [X_LOAD, PIN_Y],
        [X, PIN_Y],
        [X, Y_GND],
      ]
  const flowColor = high ? IOH_C : HOT

  /* 标尺上实际电压标签，避开限值标签 */
  const vLabelY = Math.abs(vy(v) - vy(limit)) < 16 ? vy(v) + 18 : vy(v) + 4
  /* 压降从哪一端量起：1 是从 VDD 往下掉，0 是从 0 V 往上抬 */
  const dropFrom = high ? vy(TUG_VDD) : GY0

  return (
    <figure className="term-fig">
      <svg viewBox="0 0 760 400" className="term-fig__svg" role="img" aria-label={t(L.cap)}>
        <rect width="760" height="400" rx="10" fill="var(--well)" />

        {/* ---------- DUT 输出级 ---------- */}
        <rect x="14" y="24" width="240" height="346" rx="10" fill="none" stroke="var(--line)" strokeDasharray="5 4" />
        <text x="26" y="44" fill="var(--text)" fontSize="12">
          {t(L.dut)}
        </text>

        <path d={`M40 ${Y_VDD} H140`} stroke={on(high)} strokeWidth="2.5" />
        <text x="40" y={Y_VDD - 8} fill={on(high)} fontSize="11" fontFamily={MONO}>
          {`VDD ${TUG_VDD.toFixed(1)} V`}
        </text>
        <path d={`M${X} ${Y_VDD} V88 M${X} 132 V${PIN_Y}`} stroke={on(high)} strokeWidth="2.5" />
        <Mos x={X} y={88} color={on(high)} active={high} heat={pwr / 20} label={t(L.pullUp)} sub={ron} note={`−${drop.toFixed(2)} V`} />

        <path d={`M${X} ${PIN_Y} V252 M${X} 296 V${Y_GND}`} stroke={on(!high)} strokeWidth="2.5" />
        <Mos x={X} y={252} color={on(!high)} active={!high} heat={pwr / 20} label={t(L.pullDown)} sub={ron} note={`+${drop.toFixed(2)} V`} />
        <Ground x={X} y={Y_GND} color={on(!high)} />

        {/* 努力条：Ron 越小 = 管子开得越足 */}
        <text x="28" y="340" fill="var(--text-2)" fontSize="10">
          {t(L.effort)}
        </text>
        <rect x="28" y="346" width="212" height="8" rx="4" fill="var(--line)" />
        <rect x="28" y="346" width={Math.max(6, 212 * effort)} height="8" rx="4" fill={HOT} />

        {/* ---------- 管脚连线 ---------- */}
        <path d={`M${X} ${PIN_Y} H${X_LOAD}`} stroke={tone} strokeWidth="2.5" />
        <circle cx={X} cy={PIN_Y} r="4" fill={tone} />
        <circle cx="254" cy={PIN_Y} r="4" fill={tone} />
        <text x="254" y={PIN_Y - 10} textAnchor="middle" fill="var(--text)" fontSize="11">
          {t(L.pin)}
        </text>
        <text x="322" y={PIN_Y - 10} textAnchor="middle" fill={flowColor} fontSize="11">
          {t(high ? L.outOfDut : L.intoDut)}
        </text>

        {/* ---------- 测试机电流负载 ---------- */}
        <path d={`M350 ${Y_VDD} H430`} stroke={on(!high)} strokeWidth="2.5" />
        <text x="350" y={Y_VDD - 8} fill={on(!high)} fontSize="10">
          {t(L.tester)}
        </text>
        <path d={`M${X_LOAD} ${Y_VDD} V140 M${X_LOAD} 180 V${PIN_Y}`} stroke={on(!high)} strokeWidth="2.5" />
        <ISrc cx={X_LOAD} cy={160} color={on(!high)} />
        <text x={X_LOAD + 18} y={164} fill={on(!high)} fontSize="11" fontFamily={MONO}>
          {high ? `IOL ${t(L.off)}` : `IOL ${ma.toFixed(1)} mA`}
        </text>
        <path d={`M${X_LOAD} ${PIN_Y} V240 M${X_LOAD} 280 V${Y_GND}`} stroke={on(high)} strokeWidth="2.5" />
        <ISrc cx={X_LOAD} cy={260} color={on(high)} />
        <text x={X_LOAD + 18} y={264} fill={on(high)} fontSize="11" fontFamily={MONO}>
          {high ? `IOH ${ma.toFixed(1)} mA` : `IOH ${t(L.off)}`}
        </text>
        <Ground x={X_LOAD} y={Y_GND} color={on(high)} />

        {/* ---------- 电流小圆点 ---------- */}
        <Flow pts={flowPts} ma={ma} color={flowColor} reduced={reduced} />

        {/* ---------- 电压标尺 ---------- */}
        <rect x={GX + 10} y={GY1} width={GX_R - GX - 10} height={GY0 - GY1} rx="4" fill="var(--fig-box)" stroke="var(--line)" />
        <rect x={GX + 10} y={vy(v)} width={GX_R - GX - 10} height={Math.max(2, GY0 - vy(v))} rx="4" fill={tone} fillOpacity="0.55" />
        <path d={`M${GX} ${GY1 - 10} V${GY0 + 6}`} stroke="var(--line-2)" strokeWidth="1.5" />
        <text x={GX - 6} y={GY0 + 20} textAnchor="end" fill="var(--muted)" fontSize="10" fontFamily={MONO}>
          0 V
        </text>

        {/* DUT 想守住的 VDD */}
        <path d={`M${GX} ${vy(TUG_VDD)} H740`} stroke="var(--text-2)" strokeWidth="1.2" strokeDasharray="4 4" />
        <text x={GX_R + 12} y={vy(TUG_VDD) + 4} fill="var(--text-2)" fontSize="10">
          {t(L.ideal)}
        </text>

        {/* 规格限值 */}
        <path d={`M${GX} ${vy(limit)} H740`} stroke="var(--sky)" strokeWidth="1.4" strokeDasharray="4 4" />
        <text x={GX_R + 12} y={vy(limit) + 4} fill="var(--sky)" fontSize="11" fontFamily={MONO}>
          {high ? `VOH ${VOH_LV} V` : `VOL ${VOL_LV} V`}
        </text>

        {/* 实际管脚电压 */}
        <path d={`M${GX} ${vy(v)} H${GX_R + 8}`} stroke={tone} strokeWidth="2.5" />
        <text x={GX_R + 12} y={vLabelY} fill={tone} fontSize="12" fontFamily={MONO}>
          {`${v.toFixed(2)} V`}
        </text>

        {/* 压降：理想值到实际值之间 */}
        {drop > 0.005 ? (
          <g>
            <path d={`M${GX - 14} ${dropFrom} V${vy(v)}`} stroke={flowColor} strokeWidth="1.6" />
            <path d={`M${GX - 19} ${dropFrom} H${GX - 9} M${GX - 19} ${vy(v)} H${GX - 9}`} stroke={flowColor} strokeWidth="1.6" />
            <text x={GX - 22} y={(dropFrom + vy(v)) / 2 - 1} textAnchor="end" fill={flowColor} fontSize="10" fontFamily={MONO}>
              {`${high ? 'IOH' : 'IOL'}×Ron`}
            </text>
            <text x={GX - 22} y={(dropFrom + vy(v)) / 2 + 13} textAnchor="end" fill={flowColor} fontSize="11" fontFamily={MONO}>
              {`= ${drop.toFixed(2)} V`}
            </text>
          </g>
        ) : null}

        {/* 管脚电压与管子功耗 */}
        <text x={GX + 10} y={GY0 + 26} fill="var(--text-2)" fontSize="11">
          {`${t(L.pinV)} ${v.toFixed(2)} V · ${t(L.pwr)} ${pwr.toFixed(2)} mW`}
        </text>
      </svg>
      <figcaption>{t(L.cap)}</figcaption>
    </figure>
  )
}
