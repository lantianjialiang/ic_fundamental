import { useId, useState } from 'react'
import { useLocale } from '../../i18n/LocaleContext'
import { loc } from '../../i18n/locale'
import { Readout, Seg } from '../fund/parts'
import { OUTPUT_DRIVE_SPEC, readOutputDrive } from './model.mjs'

type OutputState = 'voh' | 'vol'

function OutputCircuit({ state, loaded }: { state: OutputState; loaded: boolean }) {
  const { t } = useLocale()
  const arrow = useId()
  const high = state === 'voh'
  const currentMa = loaded ? 8 : 0
  const result = readOutputDrive(currentMa, currentMa, 50)
  const voltage = (high ? result.voh : result.vol).toFixed(2)
  const caption = loaded
    ? high ? t(loc('负载从芯片吸走 8 mA，高位下降', 'The load sinks 8 mA from the pin, pulling the high level down'))
      : t(loc('负载向芯片送入 8 mA，低位上升', 'The load sources 8 mA into the pin, lifting the low level'))
    : t(loc('电压表几乎不取电流，输出接近电源轨', 'The voltmeter draws negligible current, so the pin is near the rail'))
  const forceLabel = high ? 'Sink 8 mA' : 'Source 8 mA'

  return (
    <figure className="dc-quick__circuit">
      <h3>{loaded ? t(loc('带载测量', 'Under load')) : t(loc('空载测量', 'No load'))}</h3>
      <svg viewBox="0 0 500 205" role="img" aria-label={`${caption}. Y = ${voltage} V`}>
        <defs>
          <marker id={arrow} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" viewBox="0 0 8 8">
            <path d="M0 0 L8 4 L0 8Z" className="dc-quick__signal-fill" />
          </marker>
        </defs>
        <rect x="14" y="24" width="282" height="152" rx="12" className="dc-quick__scope-dut" />
        <text x="30" y="51">DUT</text>
        <g className="dc-quick__wire">
          {high ? <circle cx="66" cy="106" r="27" /> : <path d="M66 106 V136 M48 136 H84 M54 144 H78 M60 152 H72" />}
          <path d={high ? 'M93 106 H120' : 'M66 106 H120'} />
          <path d="M120 106 H138 L145 94 L155 118 L165 94 L175 118 L185 94 L192 106 H350" />
          {loaded ? <rect x="350" y="75" width="136" height="62" rx="9" /> : <circle cx="382" cy="106" r="32" />}
        </g>
        <text x="66" y={high ? '111' : '89'} textAnchor="middle">{high ? '3.3 V' : 'GND'}</text>
        <text x="166" y="78" textAnchor="middle">50 Ω</text>
        <circle cx="296" cy="106" r="5" className="dc-quick__signal-fill" />
        <text x="296" y="135" textAnchor="middle" className="dc-quick__signal-fill">Y = {voltage} V</text>
        {loaded ? (
          <>
            <path d={high ? 'M240 76 H325' : 'M325 76 H240'} className="dc-quick__signal" markerEnd={`url(#${arrow})`} />
            <text x="277" y="63" textAnchor="middle" className="dc-quick__signal-fill">8 mA</text>
            <text x="418" y="100" textAnchor="middle">Active Load</text>
            <text x="418" y="124" textAnchor="middle" className="dc-quick__signal-fill">{forceLabel}</text>
          </>
        ) : (
          <>
            <text x="261" y="81" textAnchor="middle">I ≈ 0</text>
            <text x="382" y="112" textAnchor="middle">V</text>
          </>
        )}
      </svg>
      <figcaption>
        <p>{caption}</p>
        <code>{high ? `3.30 V − ${loaded ? '0.008' : '0'} A × 50 Ω` : `${loaded ? '0.008' : '0'} A × 50 Ω`} = {voltage} V</code>
      </figcaption>
    </figure>
  )
}

export function OutputCircuitPair({ state }: { state: OutputState }) {
  return <div className="dc-quick__figures"><OutputCircuit state={state} loaded={false} /><OutputCircuit state={state} loaded /></div>
}

const toY = (voltage: number) => 255 - voltage * 65

function stepWave(high: number, low: number) {
  const upper = toY(high)
  const lower = toY(low)
  return `M65 ${upper} H160 V${lower} H255 V${upper} H350 V${lower} H445 V${upper} H540 V${lower} H635`
}

function OutputWave({ high, low }: { high: number; low: number }) {
  const { t } = useLocale()
  const { vdd, vohMin, volMax } = OUTPUT_DRIVE_SPEC
  const grid = [
    { volts: vdd / 1000 },
    { volts: vohMin / 1000, limit: 'VOH min' },
    { volts: volMax / 1000, limit: 'VOL max' },
    { volts: 0 },
  ]
  return (
    <figure className="dc-quick__wave">
      <svg
        viewBox="0 0 750 284"
        role="img"
        aria-label={`VOH ${high.toFixed(2)} V (min 2.40 V), VOL ${low.toFixed(2)} V (max 0.40 V)`}
      >
        <path d="M65 20 V255 H635" className="dc-quick__wire" />
        {grid.map(({ volts, limit }) => (
          <g key={volts}>
            <line x1="65" x2="635" y1={toY(volts)} y2={toY(volts)} className={limit ? 'dc-quick__limit' : 'dc-quick__gridline'} />
            <text x="54" y={toY(volts)} textAnchor="end" dominantBaseline="middle">{volts.toFixed(1)} V</text>
            {limit ? <text x="644" y={toY(volts)} dominantBaseline="middle" className="dc-quick__limit-label">{limit}</text> : null}
          </g>
        ))}
        <path d={stepWave(vdd / 1000, 0)} className="dc-quick__reference" />
        <path d={stepWave(high, low)} className="dc-quick__signal dc-quick__waveform" />
      </svg>
      <figcaption className="dc-quick__wave-legend">
        <span className="dc-quick__legend-output">{t(loc('当前输出', 'Current output'))}</span>
        <span className="dc-quick__legend-reference">{t(loc('理想空载输出', 'Ideal unloaded output'))}</span>
        <span className="dc-quick__legend-limit">{t(loc('判限', 'Limits'))}</span>
      </figcaption>
    </figure>
  )
}

function Slider({ label, value, unit, min, max, step = 1, onChange }: {
  label: string
  value: number
  unit: string
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
}) {
  return (
    <label className="dc-quick__slider">
      <span>{label}<strong>{value} {unit}</strong></span>
      <input type="range" aria-label={label} aria-valuetext={`${value} ${unit}`} min={min} max={max} step={step} value={value} onChange={(event) => onChange(event.target.valueAsNumber)} />
    </label>
  )
}

export function OutputDriveLab() {
  const { t } = useLocale()
  const [loadOn, setLoadOn] = useState(false)
  const [sinkMa, setSinkMa] = useState(6)
  const [sourceMa, setSourceMa] = useState(6)
  const [ohms, setOhms] = useState(80)
  const result = readOutputDrive(loadOn ? sinkMa : 0, loadOn ? sourceMa : 0, ohms)
  const verdict = (current: number, pass: boolean) => {
    if (!loadOn || current === 0) return t(loc('空载参考', 'No-load reference'))
    return pass ? 'PASS' : 'FAIL'
  }

  return (
    <div className="dc-quick__lab dc-quick__drive-lab">
      <p>{t(loc(
        '先看空载波形，再打开负载。默认两种电流都是 6 mA，输出电阻为 80 Ω。先预测哪一个电平会超限，再移动滑块验证。',
        'Observe the unloaded waveform, then turn on the load. Both currents start at 6 mA and output resistance at 80 Ω. Predict which level crosses its limit, then verify with the sliders.',
      ))}</p>
      <Seg
        options={[
          { id: 'off', label: loc('关闭 Active Load', 'Active Load off') },
          { id: 'on', label: loc('开启 Active Load', 'Active Load on') },
        ]}
        value={loadOn ? 'on' : 'off'}
        onChange={(value) => setLoadOn(value === 'on')}
      />
      <OutputWave high={result.voh} low={result.vol} />
      <div className="dc-quick__sliders">
        <Slider label={t(loc('IOH · 负载从 Y 取电流', 'IOH · Sink current from Y'))} value={sinkMa} unit="mA" min={0} max={12} onChange={setSinkMa} />
        <Slider label={t(loc('IOL · 负载向 Y 送电流', 'IOL · Source current into Y'))} value={sourceMa} unit="mA" min={0} max={12} onChange={setSourceMa} />
        <Slider label={t(loc('DUT 输出等效电阻', 'DUT equivalent output resistance'))} value={ohms} unit="Ω" min={0} max={150} step={5} onChange={setOhms} />
      </div>
      <div role="status" aria-live="polite">
        <Readout items={[
          { label: 'VOH ≥ 2.40 V', value: `${result.voh.toFixed(2)} V · ${verdict(sinkMa, result.vohPass)}`, state: loadOn && sinkMa > 0 ? result.vohPass ? 'pass' : 'fail' : undefined },
          { label: 'VOL ≤ 0.40 V', value: `${result.vol.toFixed(2)} V · ${verdict(sourceMa, result.volPass)}`, state: loadOn && sourceMa > 0 ? result.volPass ? 'pass' : 'fail' : undefined },
        ]} />
      </div>
      <p>{t(loc(
        '先只调 IOL，找到低位刚好通过的电流。再让 IOH 和 IOL 保持不动，增大电阻，观察两个平台朝哪个方向移。',
        'Adjust only IOL to find the largest current that still passes the low-level limit. Then hold both currents fixed and increase resistance. Observe which way each plateau moves.',
      ))}</p>
      <p className="dc-quick__model-note">{t(loc(
        '这是比较高、低稳态电压的线性模型。两个输出状态共用一个示例电阻，波形不模拟边沿。滑块用于观察何时越过课堂判限，器件规格判定要使用 datasheet 要求的负载。',
        'This linear model compares settled levels. Both states share one example resistance and edges are idealized. The sliders show when the levels cross the classroom limits. Device qualification uses the specified datasheet load.',
      ))}</p>
    </div>
  )
}
