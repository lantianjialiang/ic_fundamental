import { useState } from 'react'
import { useLocale } from '../i18n/LocaleContext'
import { loc, type LText } from '../i18n/locale'
import { PinElecFig } from '../modules/fund/IntroPeFig'
import {
  HIZ_OFFSET,
  IOH_MA,
  IOL_MA,
  VIH_LV,
  VIL_LV,
  VOH_LV,
  VOL_LV,
  bridge,
  compare,
  peSwitch,
  type PeMode,
  type PeSwitch,
} from '../modules/fund/data/intro'
import { STAGES } from '../modules/fund/data/vector'
import { FORMATS, formatSegments, type Fmt } from '../modules/fund/data/func'
import { SpecTimingFig, type SpecDim, type SpecRow } from '../modules/fund/SpecTimingFig'
import { WaveRows } from '../modules/fund/WaveRows'
import { Seg } from '../modules/fund/parts'
import type { LevelId } from './model'

/* =====================================================================
   闯关前的讲解区：把 PE 卡、Function HW 链路、引脚和波形术语讲清楚。
   这里的内容与变体无关，不含任何一道工单的答案，所以不影响防作弊。
   ===================================================================== */

type TabId = 'pins' | 'pe' | 'func' | 'timing'

const TAB_LABEL: Record<TabId, LText> = {
  pins: loc('① 器件与引脚', '① Device and pins'),
  pe: loc('② PE 卡电路', '② PE card circuit'),
  func: loc('③ Function HW 链路', '③ Function HW chain'),
  timing: loc('④ 波形与时序', '④ Waveforms and timing'),
}

/** 每一关先讲它最需要的那几块；排在最前面的默认选中。 */
const TABS_BY_LEVEL: Record<LevelId, TabId[]> = {
  spec: ['pins', 'timing'],
  bench: ['pe', 'pins'],
  patternBuild: ['pins', 'func', 'timing'],
  pattern: ['func', 'timing'],
  levels: ['pe', 'func'],
  current: ['pe', 'pins'],
  delay: ['timing', 'pe'],
  margin: ['timing', 'func'],
  flow: ['func', 'pe'],
}

export function Primer({ level }: { level: LevelId }) {
  const { t } = useLocale()
  const tabs = TABS_BY_LEVEL[level]
  const patternPractice = level === 'patternBuild'
  const [open, setOpen] = useState(true)
  const [tab, setTab] = useState<TabId>(tabs[0]!)
  const active = tabs.includes(tab) ? tab : tabs[0]!

  return (
    <section className="fg-primer" aria-label={t(loc('闯关前讲解', 'Pre-stage briefing'))}>
      <header className="fg-primer__head">
        <div>
          <p className="fg-kicker">{t(loc('先讲清楚，再闯关', 'Briefing first'))}</p>
          <h2>{t(loc('这一关用到的硬件与术语', 'Hardware and terms used in this stage'))}</h2>
          <p className="fg-primer__lead">
            {t(
              patternPractice ? loc(
                'LS163A 是 4 位同步二进制计数器。先认清引脚和两套命名，再用功能表推导每一拍的 Q 和 RCO。',
                'The LS163A is a 4-bit synchronous binary counter. Match the two sets of pin names, then use the function table to predict Q and RCO for each cycle.',
              ) : loc(
                'PE 卡和 Function HW 是后面所有工单的地基：向量只是 0/1，真正变成电压、变成 PASS/FAIL 的是下面这两张图。花五分钟把开关和通路看懂，后面每一题都能自己推出来。',
                'The PE card and Function HW are the foundation of every work order below: vectors are only 0/1, and these two diagrams are what turn them into voltages and PASS/FAIL. Spend five minutes on the switches and signal paths and you can reason out every task yourself.',
              ),
            )}
          </p>
        </div>
        <button type="button" className="fg-btn fg-btn--ghost" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          {open ? t(loc('收起讲解', 'Hide briefing')) : t(loc('展开讲解', 'Show briefing'))}
        </button>
      </header>

      {open ? (
        <>
          <Seg
            options={tabs.map((id) => ({ id, label: TAB_LABEL[id] }))}
            value={active}
            onChange={(id) => setTab(id)}
          />
          <div className="fg-primer__body">
            {active === 'pins' ? <PinsBrief showPatternNames={patternPractice} /> : null}
            {active === 'pe' ? <PeBrief /> : null}
            {active === 'func' ? <FuncBrief /> : null}
            {active === 'timing' ? <TimingBrief /> : null}
          </div>
        </>
      ) : null}
    </section>
  )
}

/* =====================================================================
   ① 器件与引脚
   ===================================================================== */

const PIN_ROWS: Array<{ no: string; name: string; kind: LText; fn: LText }> = [
  { no: '1', name: 'SR', kind: loc('输入', 'Input'), fn: loc('同步清零，低有效', 'Synchronous clear, active low') },
  { no: '2', name: 'CP', kind: loc('输入', 'Input'), fn: loc('时钟，上升沿有效', 'Clock, rising edge') },
  { no: '3', name: 'A', kind: loc('输入', 'Input'), fn: loc('并行数据 D0', 'Parallel data D0') },
  { no: '4', name: 'B', kind: loc('输入', 'Input'), fn: loc('并行数据 D1', 'Parallel data D1') },
  { no: '5', name: 'C', kind: loc('输入', 'Input'), fn: loc('并行数据 D2', 'Parallel data D2') },
  { no: '6', name: 'D', kind: loc('输入', 'Input'), fn: loc('并行数据 D3', 'Parallel data D3') },
  { no: '7', name: 'CEP', kind: loc('输入', 'Input'), fn: loc('计数使能 P', 'Count enable P') },
  { no: '8', name: 'GND', kind: loc('地', 'Ground'), fn: loc('回流，不算信号脚', 'Return path, not a signal pin') },
  { no: '9', name: 'PE', kind: loc('输入', 'Input'), fn: loc('并行装载，低有效', 'Parallel load, active low') },
  { no: '10', name: 'CET', kind: loc('输入', 'Input'), fn: loc('计数使能 T，同时控制进位', 'Count enable T; also gates carry') },
  { no: '11', name: 'Q3', kind: loc('输出', 'Output'), fn: loc('计数输出', 'Count output') },
  { no: '12', name: 'Q2', kind: loc('输出', 'Output'), fn: loc('计数输出', 'Count output') },
  { no: '13', name: 'Q1', kind: loc('输出', 'Output'), fn: loc('计数输出', 'Count output') },
  { no: '14', name: 'Q0', kind: loc('输出', 'Output'), fn: loc('计数输出', 'Count output') },
  { no: '15', name: 'TC', kind: loc('输出', 'Output'), fn: loc('进位输出，组合逻辑', 'Terminal count, combinational') },
  { no: '16', name: 'VCC', kind: loc('电源', 'Supply'), fn: loc('供电脚，ICC 从这里读', 'Supply pin; ICC is read here') },
]

const PIN_RULES: LText[] = [
  loc(
    '引脚类型决定用哪个资源：输入脚只被 Driver 驱动、不做比较；输出脚只被 Comparator 采样、被 Current Load 加载、被 PMU 量参数；双向脚要靠向量里的 I/O Control 逐拍切换。',
    'The pin type decides the resource: inputs are only driven, never compared; outputs are only sampled by the comparator, loaded by the current load and measured by the PMU; bidirectional pins switch per cycle through I/O Control in the vector.',
  ),
  loc(
    'VCC 不是信号脚：它由 DPS 供电，电源电流 ICC 也只能从 DPS 读，Comparator 和 PMU 都不在电源路径上。',
    'VCC is not a signal pin: the DPS supplies it, and ICC can only be read from the DPS. Neither the comparator nor the PMU sits on the supply path.',
  ),
  loc(
    'SR 与 PE 都是低有效，而且都是同步的：电平加上以后要等下一个时钟上升沿才生效。计数还要求 CEP 与 CET 同时为高。',
    'Both SR and PE are active low and synchronous: the level takes effect only on the next clock rising edge. Counting additionally needs CEP and CET high at the same time.',
  ),
]

const PATTERN_PIN_NAMES: Record<string, string> = {
  SR: '/CLR',
  CP: 'CLK',
  PE: '/LOAD',
  CEP: 'ENP',
  CET: 'ENT',
  A: 'A',
  B: 'B',
  C: 'C',
  D: 'D',
  Q0: 'QA',
  Q1: 'QB',
  Q2: 'QC',
  Q3: 'QD',
  TC: 'RCO',
}

function PinsBrief({ showPatternNames }: { showPatternNames: boolean }) {
  const { t } = useLocale()
  return (
    <div className="fg-prim">
      <div className="fg-prim__cols">
        <figure className="term-fig">
          <table className="fg-prim__table">
            <caption>{t(loc('SN74LS163A · DIP-16 引脚', 'SN74LS163A · DIP-16 pins'))}</caption>
            <thead>
              <tr>
                <th scope="col">{t(loc('脚', 'Pin'))}</th>
                <th scope="col">{t(showPatternNames ? loc('课程术语', 'Course name') : loc('名称', 'Name'))}</th>
                {showPatternNames && <th scope="col">{t(loc('Pattern 列名', 'Pattern column'))}</th>}
                <th scope="col">{t(loc('类型', 'Type'))}</th>
                <th scope="col">{t(loc('功能', 'Function'))}</th>
              </tr>
            </thead>
            <tbody>
              {PIN_ROWS.map((row) => (
                <tr key={row.no}>
                  <td className="fg-prim__num">{row.no}</td>
                  <td className="fg-prim__mono">{row.name}</td>
                  {showPatternNames && <td className="fg-prim__mono">{PATTERN_PIN_NAMES[row.name] ?? '—'}</td>}
                  <td>{t(row.kind)}</td>
                  <td>{t(row.fn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>

        <div>
          <figure className="term-fig">
            <table className="fg-prim__table">
              <caption>{t(loc('功能表（节选）', 'Function table (excerpt)'))}</caption>
              <thead>
                <tr>
                  <th scope="col">SR</th>
                  <th scope="col">PE</th>
                  <th scope="col">CEP</th>
                  <th scope="col">CET</th>
                  <th scope="col">{t(loc('↑CLK 之后', 'After ↑CLK'))}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="fg-prim__mono">L</td>
                  <td className="fg-prim__mono">X</td>
                  <td className="fg-prim__mono">X</td>
                  <td className="fg-prim__mono">X</td>
                  <td>{t(loc('Q = 0（清零）', 'Q = 0 (clear)'))}</td>
                </tr>
                <tr>
                  <td className="fg-prim__mono">H</td>
                  <td className="fg-prim__mono">L</td>
                  <td className="fg-prim__mono">X</td>
                  <td className="fg-prim__mono">X</td>
                  <td>{t(loc('Q 装入 A–D 的四位数据', 'Q loads the four data bits on A–D'))}</td>
                </tr>
                <tr>
                  <td className="fg-prim__mono">H</td>
                  <td className="fg-prim__mono">H</td>
                  <td className="fg-prim__mono">H</td>
                  <td className="fg-prim__mono">H</td>
                  <td>{t(loc('Q = Q + 1（计数）', 'Q = Q + 1 (count)'))}</td>
                </tr>
                <tr>
                  <td className="fg-prim__mono">H</td>
                  <td className="fg-prim__mono">H</td>
                  <td className="fg-prim__mono" colSpan={2}>
                    {t(loc('其它组合', 'Any other') )}
                  </td>
                  <td>{t(loc('保持 Q', 'Hold Q'))}</td>
                </tr>
              </tbody>
            </table>
            <figcaption>
              {t(
                loc('优先级：SR > PE > 计数。TC = CET · (Q = 1111)，是组合输出，不等下一个时钟。', 'Priority: SR > PE > count. TC = CET · (Q = 1111) is combinational and does not wait for the next clock.'),
              )}
            </figcaption>
          </figure>

          <div className="term-explain">
            {showPatternNames && (
              <>
                <h3>{t(loc('CEP 和 CET 有什么区别？', 'How do CEP and CET differ?'))}</h3>
                <p>{t(loc(
                  '清零和装载都释放时，CEP（ENP）和 CET（ENT）必须同时为 1，Q 才会在下一个 CLK 上升沿加一。两者任意一个为 0，Q 就保持。',
                  'With clear and load released, CEP (ENP) and CET (ENT) must both be 1 for Q to increment on the next rising edge. If either one is 0, Q holds.',
                ))}</p>
                <p>{t(loc(
                  'CET 还控制进位输出 TC（RCO）。当 Q=0xF、CEP=0、CET=1 时，Q 保持，RCO 为 H。改成 CEP=1、CET=0，Q 仍保持，RCO 随 CET 拉低而变成 L，无需等时钟上升沿。',
                  'CET also gates carry, TC (RCO). With Q=0xF, CEP=0 and CET=1, Q holds and RCO is H. With CEP=1 and CET=0, Q still holds and RCO drops to L without waiting for a clock edge.',
                ))}</p>
                <h3>{t(loc('怎样把功能表写成 Pattern？', 'How do I write the function table as a pattern?'))}</h3>
                <p>{t(loc(
                  '斜线表示低有效。SR 对应 /CLR，PE 对应 /LOAD。填 0 表示请求清零或装载，等 CLK 上升沿生效。这里的 PE 指并行装载使能，测试机的 PE 卡是 Pin Electronics。',
                  'A slash marks an active-low input. SR maps to /CLR and PE maps to /LOAD. Drive 0 to request clear or load, which takes effect on the rising edge of CLK. The pin name PE means parallel enable. The tester’s PE card means Pin Electronics.',
                ))}</p>
                <p>{t(loc(
                  '功能表输入栏的 X 表示该输入是 0 或 1 都可以，填 Pattern 时仍要选一个电平。Pattern 输出栏的 X 表示跳过这一脚的比较。A 对应最低位，D 对应最高位，输出 QA 到 QD 也是从低位到高位。',
                  'An input X in the function table allows either level. Drive 0 or 1 in the pattern. An output X in the pattern skips comparison on that pin. A is the least significant data bit and D the most significant. QA through QD follow the same low-to-high order.',
                ))}</p>
              </>
            )}
            {(showPatternNames ? PIN_RULES.slice(0, 2) : PIN_RULES).map((rule) => (
              <p key={rule.zh}>{t(rule)}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* =====================================================================
   ② PE 卡电路（教材 Figure 3-5 的重绘图 + 场景 + 手动拨开关）
   ===================================================================== */

type Scenario = {
  id: string
  label: LText
  mode: PeMode
  fdata: 0 | 1
  vout: number
  hiz?: boolean
  title: LText
  text: LText
  points: LText[]
}

const VREF = 1.5

const SCENARIOS: Scenario[] = [
  {
    id: 'drive1',
    label: loc('送 1 给输入脚', 'Drive a 1'),
    mode: 'drive',
    fdata: 1,
    vout: 0.2,
    title: loc('通道当输入用：F1 通、K1 合，驱动器把 VIH 送到管脚', 'Channel as input: F1 on, K1 closed, the driver puts VIH on the pin'),
    text: loc(
      '向量里写 1，时序子系统送来格式化数据 FDATA，驱动器就输出 VIH。F2 断开，所以电流负载不接；比较器也不参与——输入脚没有“输出”可以比较。',
      'The vector says 1, the timing subsystem sends formatted data FDATA, and the driver outputs VIH. F2 is open, so the current load is disconnected, and the comparators take no part: an input pin has no output to compare.',
    ),
    points: [
      loc('电平由 RVS 提供的 VIH / VIL 决定，不是向量里的 1 和 0 本身。', 'The voltage comes from the VIH / VIL supplied by the RVS, not from the 1 and 0 in the vector.'),
      loc('常见错：把 driver 和电流负载同时接到管脚，两者对顶，电流很大。', 'Common mistake: connecting the driver and the current load to the pin at the same time. They fight and the current is large.'),
    ],
  },
  {
    id: 'drive0',
    label: loc('送 0 给输入脚', 'Drive a 0'),
    mode: 'drive',
    fdata: 0,
    vout: 0.2,
    title: loc('同一个通路，只是驱动器改输出 VIL', 'Same path, the driver now outputs VIL'),
    text: loc(
      '开关状态完全不变，变的只是 FDATA。驱动器把 0 变成 VIL 加到管脚上。',
      'The switch states are identical; only FDATA changes. The driver turns the 0 into VIL on the pin.',
    ),
    points: [
      loc('VIL 是“保证被认成 0”的最高电平，VIH 是“保证被认成 1”的最低电平。', 'VIL is the highest level guaranteed to read as 0, and VIH the lowest guaranteed to read as 1.'),
      loc('这两个值是驱动电平（Levels），不是输出门限（Limits）。', 'These are driver levels, not output thresholds.'),
    ],
  },
  {
    id: 'voh',
    label: loc('测 VOH', 'Measure VOH'),
    mode: 'compare',
    fdata: 0,
    vout: 2.9,
    title: loc('通道当输出用：F1 断、F2 通，电流负载按 IOH 从 DUT 抽电流', 'Channel as output: F1 off, F2 on, the load pulls IOH out of the DUT'),
    text: loc(
      '驱动器必须先断开，否则它会和 DUT 的输出对顶。负载接上以后，DUT 输出高电平，桥里 D4 导通，IOH 从 DUT 流出（按约定是负电流）。比较器把管脚电压和 VOH 比，够高就读成 1。',
      'The driver must be disconnected first, otherwise it fights the DUT output. With the load connected and the DUT driving high, D4 conducts and IOH flows out of the DUT (negative by convention). The comparator checks the pin voltage against VOH and reads 1 when it is high enough.',
    ),
    points: [
      loc('不接负载也能读到漂亮的电压，但那是空载读数，不能证明带载参数合格。', 'An unloaded pin still reads a nice voltage, but that is not parametric evidence.'),
      loc('VOH 的最坏条件是 VCC 最低：电源越低，输出高电平越低。', 'The worst case for VOH is the lowest VCC: the lower the supply, the lower the output high level.'),
    ],
  },
  {
    id: 'vol',
    label: loc('测 VOL', 'Measure VOL'),
    mode: 'compare',
    fdata: 0,
    vout: 0.2,
    title: loc('负载方向反过来：IOL 灌进 DUT', 'The load current reverses: IOL is pushed into the DUT'),
    text: loc(
      'DUT 输出低电平时，桥里 D1 导通，IOL 灌进 DUT（正电流）。比较器把管脚电压和 VOL 比，够低就读成 0。',
      'With the DUT driving low, D1 conducts and IOL flows into the DUT (positive current). The comparator checks the pin voltage against VOL and reads 0 when it is low enough.',
    ),
    points: [
      loc('IOL 和 IOH 的方向约定：正电流 = 从测试机流入器件。', 'Direction convention: positive current flows from the tester into the device.'),
      loc('VREF 决定切换点：输出比 VREF 低走 IOL，比 VREF 高走 IOH，硬件自动完成，不用写程序。', 'VREF sets the switch point: below VREF the load draws IOL, above it IOH. Hardware does this automatically; nothing to program.'),
    ],
  },
  {
    id: 'z',
    label: loc('验证三态 Z', 'Verify tri-state Z'),
    mode: 'compare',
    fdata: 0,
    vout: 0,
    hiz: true,
    title: loc('Z 态不是“不比较”：靠两个比较器都不动作来确认', 'Z is not "do not compare": it is confirmed by both comparators staying quiet'),
    text: loc(
      'DUT 输出高阻时没有别的电流通路，电流负载把管脚拉到净电流为零的那一点，约等于 VREF。VREF 设在 VOL 和 VOH 之间，于是 Hi 和 Lo 比较器都不动作，测试机由此判出这只脚确实是高阻。',
      'With the DUT output in high impedance there is no other current path, so the load pulls the pin to the point where the net current is zero, about VREF. With VREF between VOL and VOH, neither the Hi nor the Lo comparator fires, and that is how the tester confirms the pin really is high impedance.',
    ),
    points: [
      loc('所以 Z 态那一行的掩码必须选“比较”，选屏蔽等于没测。', 'So the mask on a Z row must be "compare"; masking it means the row was never tested.'),
      loc('没有电流负载时悬空脚读不到确定电平，Z 态无法验证。', 'Without the current load a floating pin has no defined level, so Z cannot be verified.'),
    ],
  },
  {
    id: 'pmu',
    label: loc('PMU 测漏电', 'PMU leakage'),
    mode: 'pmu',
    fdata: 0,
    vout: 0.2,
    title: loc('先断 K1，再合 K2：PMU 独占管脚', 'Open K1 first, then close K2: the PMU owns the pin'),
    text: loc(
      'PMU 走 Force / Sense 两根线（开尔文四线），Force 送电压、Sense 在管脚端取电压，把线阻和接触电阻排除。测漏电时用 FVMI：强制电压、量电流。',
      'The PMU uses separate Force and Sense lines (Kelvin four-wire): Force applies the voltage and Sense reads it at the pin, removing lead and contact resistance. Leakage uses FVMI: force voltage, measure current.',
    ),
    points: [
      loc('不断 K1 就合 K2，PMU 会和驱动器、负载并在一起，DC 读数被污染。', 'Closing K2 without opening K1 puts the PMU in parallel with the driver and load, corrupting the DC reading.'),
      loc('测漏电前必须把被测脚的 Driver 隔离（高阻），否则测的是驱动器自己的电流。', 'Isolate the measured-pin driver before a leakage test, otherwise you measure the driver itself.'),
    ],
  },
  {
    id: 'leak',
    label: loc('高速电流比较器', 'Fast current comparator'),
    mode: 'leak',
    fdata: 0,
    vout: 0.2,
    title: loc('K3：把高速电流比较器接到管脚，快速判小电流', 'K3: connect the high-speed current comparator for fast small-current screening'),
    text: loc(
      '有的系统用高速电流比较器代替每通道一个 PMU，把小电流和门限比，直接给出 Pass/Fail，速度快但不给精确数字。系统若已经是 PMU per pin，就不需要它。',
      'Some systems use a high-speed current comparator instead of one PMU per channel: it compares a small current against a threshold and returns Pass/Fail quickly, without a precise number. A system with PMU per pin does not need it.',
    ),
    points: [
      loc('F1 / F2 是 FET，动作快，由同一根 I/O 切换信号控制，F2 前有反相器，所以总是一开一关。', 'F1 / F2 are FETs and switch fast. One I/O switch signal drives both, with an inverter in front of F2, so one is always on and the other off.'),
      loc('K1 / K2 / K3 是继电器，动作慢，只在测试项目之间切换。', 'K1 / K2 / K3 are relays: slow, and only switched between test items.'),
    ],
  },
]

const SWITCH_ROLE: Array<{ key: keyof PeSwitch; name: string; role: LText }> = [
  { key: 'f1', name: 'F1', role: loc('FET：把驱动器和管脚隔开', 'FET: isolates the driver from the pin') },
  { key: 'f2', name: 'F2', role: loc('FET：把电流负载和管脚隔开', 'FET: isolates the current load from the pin') },
  { key: 'k1', name: 'K1', role: loc('继电器：把整套 I/O 电路接到管脚', 'Relay: connects the whole I/O circuit to the pin') },
  { key: 'k2', name: 'K2', role: loc('继电器：把 PMU 接到管脚', 'Relay: connects the PMU to the pin') },
  { key: 'k3', name: 'K3', role: loc('继电器：把高速电流比较器接到管脚', 'Relay: connects the high-speed current comparator') },
]

function diagnose(sw: PeSwitch): Array<{ tone: 'bad' | 'warn' | 'ok'; text: LText }> {
  const out: Array<{ tone: 'bad' | 'warn' | 'ok'; text: LText }> = []
  if (sw.f1 && sw.f2) {
    out.push({
      tone: 'bad',
      text: loc('F1 和 F2 同时闭合：驱动器和电流负载对顶，管脚电流很大，芯片可能受损。', 'F1 and F2 both closed: the driver and the current load fight, the pin current is large and the device may be damaged.'),
    })
  }
  if (sw.k1 && sw.k2) {
    out.push({
      tone: 'warn',
      text: loc('K1 和 K2 同时闭合：PMU 和 I/O 电路并在一起，DC 测量会被驱动器和负载影响。正确顺序是先断 K1 再合 K2。', 'K1 and K2 both closed: the PMU sits in parallel with the I/O circuit, so the DC measurement is affected by the driver and load. Open K1 before closing K2.'),
    })
  }
  if (sw.f1 && !sw.k1) {
    out.push({
      tone: 'warn',
      text: loc('F1 通了但 K1 断开：驱动器的信号到不了 DUT。', 'F1 is on but K1 is open: the driver signal never reaches the DUT.'),
    })
  }
  if (!sw.f1 && !sw.f2 && sw.k1) {
    out.push({
      tone: 'warn',
      text: loc('K1 闭合但 F1、F2 都断开：I/O 电路接上了，却没有驱动也没有负载，管脚悬空。', 'K1 is closed but both F1 and F2 are open: the I/O circuit is connected with neither drive nor load, so the pin floats.'),
    })
  }
  if (!sw.k1 && !sw.k2 && !sw.k3) {
    out.push({
      tone: 'warn',
      text: loc('K1、K2、K3 全断开：没有任何资源接到管脚。', 'K1, K2 and K3 are all open: no resource is connected to the pin.'),
    })
  }
  if (sw.f2 && sw.k1 && !sw.f1 && !sw.k2 && !sw.k3) {
    out.push({
      tone: 'ok',
      text: loc('这是测输出的标准接法：负载接上、比较器工作、驱动器断开。', 'This is the standard output setup: load connected, comparators active, driver disconnected.'),
    })
  }
  if (sw.k2 && !sw.k1 && !sw.f1 && !sw.f2) {
    out.push({
      tone: 'ok',
      text: loc('这是测 DC 参数的标准接法：PMU 独占管脚，I/O 电路完全隔离。', 'This is the standard DC setup: the PMU owns the pin and the I/O circuit is fully isolated.'),
    })
  }
  if (sw.f1 && sw.k1 && !sw.f2 && !sw.k2 && !sw.k3) {
    out.push({
      tone: 'ok',
      text: loc('这是驱动输入的标准接法：只有驱动器和管脚相连。', 'This is the standard input-drive setup: only the driver is connected to the pin.'),
    })
  }
  return out
}

function PeBrief() {
  const { t } = useLocale()
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0]!.id)
  const [manual, setManual] = useState(false)
  const [manualSw, setManualSw] = useState<PeSwitch>(peSwitch('compare'))
  const scenario = SCENARIOS.find((item) => item.id === scenarioId) ?? SCENARIOS[0]!
  const sw = manual ? manualSw : peSwitch(scenario.mode)
  const mode: PeMode = manual ? (manualSw.f1 ? 'drive' : manualSw.k2 ? 'pmu' : manualSw.k3 ? 'leak' : 'compare') : scenario.mode
  const vref = VREF
  const vPin = scenario.hiz && !manual ? vref + HIZ_OFFSET : manual ? (manualSw.f2 ? 2.9 : 0.2) : scenario.vout
  const br = bridge(vPin, vref)
  const read = compare(vPin)
  const conflict = sw.f1 && sw.f2
  const notes = diagnose(sw)

  const readText =
    read === 'high'
      ? loc('比较器读成 1（≥ VOH）', 'Comparator reads 1 (≥ VOH)')
      : read === 'low'
        ? loc('比较器读成 0（≤ VOL）', 'Comparator reads 0 (≤ VOL)')
        : loc('两个比较器都不动作：Z 态或坏输出', 'Neither comparator fires: Z state or a bad output')

  return (
    <div className="fg-prim">
      <div className="fg-prim__bar">
        <Seg
          options={SCENARIOS.map((item) => ({ id: item.id, label: item.label }))}
          value={scenarioId}
          onChange={(id) => {
            setScenarioId(id)
            setManual(false)
          }}
        />
        <button
          type="button"
          className={`fg-btn${manual ? ' fg-btn--primary' : ''}`}
          aria-pressed={manual}
          onClick={() => setManual((value) => !value)}
        >
          {manual ? t(loc('回到场景', 'Back to scenarios')) : t(loc('自己拨开关', 'Flip switches yourself'))}
        </button>
      </div>

      <figure className="term-fig fg-prim__fig">
        <PinElecFig
          mode={mode}
          sw={sw}
          switching={false}
          fdata={manual ? 1 : scenario.fdata}
          vout={vPin}
          vref={vref}
          conflict={conflict}
        />
      </figure>

      <div className="fg-prim__cols">
        <div>
          {manual ? (
            <>
              <h3>{t(loc('手动拨开关：看看这条通路能测什么', 'Manual switches: see what this path can measure'))}</h3>
              <div className="fg-prim__switches">
                {SWITCH_ROLE.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`fg-switchbtn${sw[item.key] ? ' is-on' : ''}`}
                    aria-pressed={sw[item.key]}
                    onClick={() => setManualSw((current) => ({ ...current, [item.key]: !current[item.key] }))}
                  >
                    <b>{item.name}</b>
                    <span>{sw[item.key] ? t(loc('闭合', 'Closed')) : t(loc('断开', 'Open'))}</span>
                    <small>{t(item.role)}</small>
                  </button>
                ))}
              </div>
              <ul className="fg-prim__notes">
                {notes.map((note) => (
                  <li key={note.text.zh} className={`is-${note.tone}`}>
                    {t(note.text)}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <h3>{t(scenario.title)}</h3>
              <div className="term-explain">
                <p>{t(scenario.text)}</p>
                {scenario.points.map((point) => (
                  <p key={point.zh}>{t(point)}</p>
                ))}
              </div>
            </>
          )}
        </div>

        <div>
          <table className="fg-prim__table fg-prim__table--tight">
            <caption>{t(loc('当前开关与读数', 'Current switches and reading'))}</caption>
            <thead>
              <tr>
                <th scope="col">{t(loc('开关', 'Switch'))}</th>
                {SWITCH_ROLE.map((item) => (
                  <th key={item.key} scope="col">
                    {item.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{t(loc('状态', 'State'))}</td>
                {SWITCH_ROLE.map((item) => (
                  <td key={item.key} className={sw[item.key] ? 'is-on' : ''}>
                    {sw[item.key] ? t(loc('合', 'on')) : t(loc('断', 'off'))}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>

          <dl className="fg-prim__facts">
            <div>
              <dt>{t(loc('管脚电压', 'Pin voltage'))}</dt>
              <dd>{`${vPin.toFixed(2)} V`}</dd>
            </div>
            <div>
              <dt>{t(loc('负载电流', 'Load current'))}</dt>
              <dd>{`${br.iDut >= 0 ? '+' : '−'}${Math.abs(br.iDut).toFixed(2)} mA`}</dd>
            </div>
            <div>
              <dt>{t(loc('比较器', 'Comparator'))}</dt>
              <dd>{t(readText)}</dd>
            </div>
            <div>
              <dt>{t(loc('设定值', 'Settings'))}</dt>
              <dd>{`VIH ${VIH_LV} V · VIL ${VIL_LV} V · VOH ${VOH_LV} V · VOL ${VOL_LV} V · IOL ${IOL_MA} mA · IOH ${IOH_MA} mA · VREF ${vref} V`}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  )
}

/* =====================================================================
   ③ Function HW 链路（按教材 Functional Testing 图重画）
   ===================================================================== */

type BlockId = 'vector' | 'ts' | 'out' | 'fmt' | 'tsc' | 'ost' | 'driver' | 'load' | 'cmp' | 'dut' | 'result'

type Block = {
  id: BlockId
  x: number
  y: number
  w: number
  h: number
  lines: Array<{ text: LText | string; dim?: boolean }>
  title: LText
  text: LText
  points: LText[]
}

const BLOCKS: Block[] = [
  {
    id: 'vector',
    x: 24,
    y: 78,
    w: 190,
    h: 118,
    lines: [
      { text: loc('Input States', 'Input States') },
      { text: '1110010100', dim: true },
      { text: loc('I/O Control', 'I/O Control') },
      { text: loc('(Driver On/Off)', '(Driver On/Off)'), dim: true },
    ],
    title: loc('向量存储：这一拍“做什么”', 'Vector memory: what happens this cycle'),
    text: loc(
      '一行向量就是几个字符：输入状态（0/1）、I/O Control（这个脚这一拍驱动还是接收）、期望输出（L/H/Z）和掩码（X 不比较）。它只说“做什么”，不说“什么时候变、变成多少伏”。',
      'A vector row is a handful of characters: input states (0/1), I/O Control (drive or receive on this pin this cycle), expected output (L/H/Z) and mask (X = do not compare). It says what to do, not when to change or to what voltage.',
    ),
    points: [
      loc('期望响应也存在向量存储器里，所以叫 Stored Response。', 'The expected response also lives in vector memory, hence the name Stored Response.'),
      loc('掩码只影响判定，不影响硬件：driver 仍然按 I/O Control 工作。', 'The mask only affects the verdict, not the hardware: the driver still follows I/O Control.'),
    ],
  },
  {
    id: 'ts',
    x: 24,
    y: 226,
    w: 190,
    h: 70,
    lines: [{ text: loc('Time Set Select', 'Time Set Select') }, { text: loc('(Read, Write, Nop)', '(Read, Write, Nop)'), dim: true }],
    title: loc('时序集选择：这一拍用哪套时间', 'Time set select: which timing this cycle uses'),
    text: loc(
      'Time Set 是一组“周期 + 每个管脚的边沿位置 + Strobe 位置 + 格式”的组合。向量的每一行都指定用哪个 Time Set，所以时序可以逐拍切换。',
      'A time set bundles the period, each pin’s edge positions, the strobe position and the formats. Every vector row names the time set it uses, so timing can change cycle by cycle.',
    ),
    points: [
      loc('初始化用慢的、正式测试用快的，靠的就是换 Time Set。', 'A slow set for initialization and a fast one for the real test is done by switching time sets.'),
      loc('写时序时一次只移动一个边沿，另一个边沿留足裕量。', 'When writing timing, move one edge at a time and leave margin on the other.'),
    ],
  },
  {
    id: 'out',
    x: 24,
    y: 326,
    w: 190,
    h: 118,
    lines: [
      { text: loc('Output States', 'Output States') },
      { text: 'LZHLHZLHHL', dim: true },
      { text: loc('Output Masking', 'Output Masking') },
      { text: 'LHXXHXXLXH', dim: true },
    ],
    title: loc('期望输出与掩码', 'Expected output and masking'),
    text: loc(
      '期望输出用三态表示：L（0）、H（1）、Z（高阻）。Z 不是“不管”，而是要验证两个比较器都不动作。掩码 X 才是“不比较”。',
      'Expected outputs use three states: L (0), H (1) and Z (high impedance). Z is not "ignore"; it means verifying that neither comparator fires. The mask X is what means "do not compare".',
    ),
    points: [
      loc('输入脚、被驱动的脚、不关心的位用 X 屏蔽。', 'Inputs, driven pins and don’t-care bits are masked with X.'),
      loc('Z 态要成立，必须接电流负载并把 VREF 设在 VOL 和 VOH 之间。', 'For Z to be verifiable, the current load must be connected and VREF set between VOL and VOH.'),
    ],
  },
  {
    id: 'fmt',
    x: 268,
    y: 96,
    w: 236,
    h: 92,
    lines: [{ text: loc('Input Timing,', 'Input Timing,') }, { text: loc('Formats and I/O Control', 'Formats and I/O Control') }],
    title: loc('输入时序、格式与 I/O 控制', 'Input timing, formats and I/O control'),
    text: loc(
      '这一块把“生”数据做熟：按 Time Set 的边沿把数据变成波形形状（NRZ / RZ / DNRZ / RO …），并产生 I/O Control 去切换双向脚的驱动与接收。',
      'This block "cooks" the raw data: it shapes the data into a waveform according to the time-set edges (NRZ / RZ / DNRZ / RO …) and produces the I/O Control that switches bidirectional pins between drive and receive.',
    ),
    points: [
      loc('输出两路：Formatted Input Data（给驱动器）和 I/O Control（给 I/O 开关）。', 'It outputs two things: Formatted Input Data for the driver and I/O Control for the I/O switch.'),
      loc('格式决定波形形状，电平决定电压——两者是分开的。', 'Format sets the shape and levels set the voltage; they are separate things.'),
    ],
  },
  {
    id: 'tsc',
    x: 288,
    y: 232,
    w: 196,
    h: 62,
    lines: [{ text: loc('Time Set Control', 'Time Set Control') }],
    title: loc('时序集控制', 'Time set control'),
    text: loc(
      '它把选中的 Time Set 展开成两路数据：Input Timing and Format Data 送给输入侧，Output Strobe Timing Data 送给输出侧。',
      'It expands the selected time set into two streams: Input Timing and Format Data for the input side, and Output Strobe Timing Data for the output side.',
    ),
    points: [
      loc('Strobe 的位置就是在这里定下来的。', 'This is where the strobe position is decided.'),
      loc('同一个 Time Set 同时管输入边沿和输出采样。', 'One time set governs both the input edges and the output sampling.'),
    ],
  },
  {
    id: 'ost',
    x: 268,
    y: 338,
    w: 236,
    h: 92,
    lines: [{ text: loc('Output Control', 'Output Control') }, { text: loc('and Strobe Timing', 'and Strobe Timing') }],
    title: loc('输出控制与 Strobe 时序', 'Output control and strobe timing'),
    text: loc(
      '它在 Strobe 时刻让比较器采样，把比较器送回来的 Hi Trip / Lo Trip 变成逻辑值，再和向量里的期望字符比，得到 PASS/FAIL。',
      'At the strobe it makes the comparators sample, turns the Hi Trip / Lo Trip results into logic values, and compares them with the expected characters in the vector to get PASS/FAIL.',
    ),
    points: [
      loc('Strobe 必须落在输出稳定之后、跳变之前。', 'The strobe must fall after the output has settled and before the next transition.'),
      loc('Strobe 落在跳变沿上时结果不确定，不能当作有效读数。', 'A strobe on a transition edge gives an indeterminate result and is not a valid reading.'),
    ],
  },
  {
    id: 'driver',
    x: 566,
    y: 78,
    w: 186,
    h: 84,
    lines: [{ text: loc('Driver', 'Driver') }, { text: `VIH ${VIH_LV} V / VIL ${VIL_LV} V`, dim: true }],
    title: loc('驱动器：把 0/1 变成电压', 'Driver: turn 0/1 into voltage'),
    text: loc(
      'Formatted Input Data 进来，驱动器按电平设置输出 VIH 或 VIL。F1 / K1 闭合时信号才真正到达管脚。',
      'Formatted Input Data comes in and the driver outputs VIH or VIL per the level settings. The signal only reaches the pin when F1 and K1 are closed.',
    ),
    points: [
      loc('输入脚只驱动、不比较。', 'Input pins are driven only, never compared.'),
      loc('测输出参数时必须先把驱动器断开。', 'Disconnect the driver before measuring output parameters.'),
    ],
  },
  {
    id: 'load',
    x: 566,
    y: 186,
    w: 186,
    h: 92,
    lines: [{ text: loc('Current Load', 'Current Load') }, { text: `IOL ${IOL_MA} mA / IOH ${IOH_MA} mA / VREF`, dim: true }],
    title: loc('电流负载：让输出“带载”', 'Current load: put the output under load'),
    text: loc(
      '功能测试时输出必须带负载，否则 VOL / VOH 是在空载下比的，太容易过。负载由 IOL、IOH 和 VREF 三个数决定。',
      'Outputs must be loaded during functional test; otherwise VOL / VOH are compared unloaded and pass too easily. The load is defined by three numbers: IOL, IOH and VREF.',
    ),
    points: [
      loc('三态测试和功能式开短路也靠它。', 'Tri-state tests and functional opens/shorts rely on it too.'),
      loc('VREF 设在 VOL 和 VOH 之间，Z 态才读得到“中间”。', 'With VREF between VOL and VOH, a Z state reads "in between".'),
    ],
  },
  {
    id: 'cmp',
    x: 566,
    y: 302,
    w: 186,
    h: 110,
    lines: [
      { text: loc('Comparators', 'Comparators') },
      { text: `Hi → VOH ${VOH_LV} V`, dim: true },
      { text: `Lo → VOL ${VOL_LV} V`, dim: true },
    ],
    title: loc('比较器：只回答高还是低', 'Comparators: only answer high or low'),
    text: loc(
      '两个比较器分别和 VOH、VOL 比：高于 VOH 是 1，低于 VOL 是 0，落在中间就是 Z 或坏输出。它不给电压数字——要数字得用 PMU。',
      'Two comparators check against VOH and VOL: above VOH is 1, below VOL is 0, in between is Z or a bad output. It never reports a voltage; use the PMU for that.',
    ),
    points: [
      loc('比较结果以 Hi Trip / Lo Trip 送回输出控制块。', 'The results go back to the output control block as Hi Trip / Lo Trip.'),
      loc('比较器判不出电流，所以 ICC、IIH、IIL 都要用 PMU 或 DPS。', 'A comparator cannot measure current, so ICC, IIH and IIL need the PMU or DPS.'),
    ],
  },
  {
    id: 'dut',
    x: 790,
    y: 186,
    w: 82,
    h: 76,
    lines: [{ text: 'DUT' }],
    title: loc('被测件', 'Device under test'),
    text: loc(
      '芯片收到输入后按自己的逻辑和延时给出输出。测试机不知道也不关心里面发生了什么，只在 Strobe 时刻看管脚。',
      'The chip produces its output according to its own logic and delay. The tester neither knows nor cares what happens inside; it only looks at the pins at the strobe.',
    ),
    points: [
      loc('传播延时 tPD 决定了 Strobe 最早能放在哪里。', 'The propagation delay tPD decides the earliest valid strobe position.'),
      loc('电源脚由 DPS 供电，不在这条信号链上。', 'The supply pin is powered by the DPS and is not on this signal chain.'),
    ],
  },
  {
    id: 'result',
    x: 292,
    y: 470,
    w: 190,
    h: 46,
    lines: [{ text: loc('Functional Test Results', 'Functional Test Results') }, { text: 'PASS / FAIL', dim: true }],
    title: loc('功能测试结果', 'Functional test result'),
    text: loc(
      '每一行向量都会得到一个 PASS 或 FAIL。整条向量跑完，测试机把结果汇总成 datalog，并按 Bin 分类。',
      'Every vector row yields a PASS or FAIL. After the whole pattern runs, the tester summarises the result into a datalog and sorts it into bins.',
    ),
    points: [
      loc('Fail 不一定是逻辑错：配置不对、资源冲突同样会让整段向量挂掉。', 'A fail is not always a logic bug: a wrong setup or a resource conflict can also sink a whole pattern.'),
      loc('配置无效的读数不能算器件失效，要进 RETEST。', 'A reading taken under an invalid setup is not device fallout; it belongs in RETEST.'),
    ],
  },
]

/** 数据流的六步，映射到图上的方框。 */
const STEP_BLOCK: BlockId[] = ['vector', 'ts', 'fmt', 'driver', 'dut', 'cmp']

function FuncBrief() {
  const { t } = useLocale()
  const [blockId, setBlockId] = useState<BlockId>('vector')
  const [step, setStep] = useState(0)
  const block = BLOCKS.find((item) => item.id === blockId) ?? BLOCKS[0]!

  const pickStep = (index: number) => {
    const next = Math.min(STAGES.length - 1, Math.max(0, index))
    setStep(next)
    setBlockId(STEP_BLOCK[next] ?? 'vector')
  }

  return (
    <div className="fg-prim">
      <div className="fg-prim__bar">
        <div className="fg-prim__steps" role="group" aria-label={t(loc('数据流步骤', 'Data-flow steps'))}>
          {STAGES.map((stage, index) => (
            <button
              key={stage.id}
              type="button"
              className={`fg-step${index === step ? ' is-active' : ''}`}
              aria-pressed={index === step}
              onClick={() => pickStep(index)}
            >
              <b>{index + 1}</b>
              <span>{t(stage.name)}</span>
            </button>
          ))}
        </div>
      </div>

      <figure className="term-fig fg-prim__fig">
        <svg viewBox="0 0 900 540" className="term-fig__svg" role="img" aria-label={t(loc('功能测试链路图', 'Functional test chain'))}>
            <text x="119" y="52" textAnchor="middle" fill="var(--text)" fontSize="14" fontWeight="600">
              Vector Data
            </text>
            <text x="386" y="34" textAnchor="middle" fill="var(--text)" fontSize="14" fontWeight="600">
              Input and Output
            </text>
            <text x="386" y="52" textAnchor="middle" fill="var(--text)" fontSize="14" fontWeight="600">
              Timing and Formatting Controls
            </text>
            <text x="659" y="34" textAnchor="middle" fill="var(--text)" fontSize="14" fontWeight="600">
              Pin Electronics
            </text>
            <text x="659" y="52" textAnchor="middle" fill="var(--text)" fontSize="14" fontWeight="600">
              (PE) Cards
            </text>

            <rect x="556" y="66" width="206" height="358" rx="10" fill="none" stroke="var(--line-2)" strokeDasharray="5 4" />

            {BLOCKS.map((item) => {
              const on = item.id === blockId
              return (
                <g
                  key={item.id}
                  className={`fg-blk${on ? ' is-on' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={on}
                  onClick={() => setBlockId(item.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setBlockId(item.id)
                    }
                  }}
                >
                  <rect x={item.x} y={item.y} width={item.w} height={item.h} rx="8" />
                  {item.lines.map((line, index) => (
                    <text
                      key={index}
                      x={item.x + item.w / 2}
                      y={item.y + 24 + index * 20}
                      textAnchor="middle"
                      className={line.dim ? 'is-dim' : undefined}
                    >
                      {t(line.text)}
                    </text>
                  ))}
                </g>
              )
            })}

            <g className="fg-arrow">
              <path d="M214 137 H262" />
              <polygon points="268,137 259,132 259,142" />
              <path d="M214 261 H282" />
              <polygon points="288,261 279,256 279,266" />
              <path d="M214 385 H262" />
              <polygon points="268,385 259,380 259,390" />
              <path d="M504 118 H558" />
              <polygon points="564,118 555,113 555,123" />
              <text x="532" y="108" textAnchor="middle" className="is-label">
                Formatted Input Data
              </text>
              <path d="M504 156 H540 V232 H558" />
              <polygon points="564,232 555,227 555,237" />
              <text x="548" y="206" textAnchor="middle" className="is-label">
                I/O Control
              </text>
              <path d="M386 232 V196" />
              <polygon points="386,190 381,199 391,199" />
              <text x="378" y="216" textAnchor="end" className="is-label">
                Input Timing and Format Data
              </text>
              <path d="M386 294 V330" />
              <polygon points="386,336 381,327 391,327" />
              <text x="378" y="318" textAnchor="end" className="is-label">
                Output Strobe Timing Data
              </text>
              <path d="M752 120 H800 V196" />
              <polygon points="800,202 795,193 805,193" />
              <path d="M752 232 H794" />
              <polygon points="800,232 791,227 791,237" />
              <path d="M800 262 V356 H758" />
              <polygon points="752,356 761,351 761,361" />
              <path d="M566 372 H516" />
              <polygon points="510,372 519,367 519,377" />
              <text x="540" y="364" textAnchor="middle" className="is-label">
                Hi Trip
              </text>
              <path d="M566 396 H516" />
              <polygon points="510,396 519,391 519,401" />
              <text x="540" y="414" textAnchor="middle" className="is-label">
                Lo Trip
              </text>
              <path d="M386 430 V464" />
              <polygon points="386,470 381,461 391,461" />
            </g>
          </svg>
          <figcaption>
            {t(
              loc('点击任意方框看它在做什么；上方 1–6 是数据从向量走到 PASS/FAIL 的顺序。', 'Click any block to see what it does; steps 1–6 above follow the data from vector to PASS/FAIL.'),
            )}
          </figcaption>
        </figure>

      <div className="fg-prim__cols">
        <div>
          <h3>{t(block.title)}</h3>
          <div className="term-explain">
            <p>{t(block.text)}</p>
            {block.points.map((point) => (
              <p key={point.zh}>{t(point)}</p>
            ))}
          </div>
        </div>
        <div className="fg-prim__stepnote">
          <p className="fg-kicker">{`${step + 1} / ${STAGES.length}`}</p>
          <p>{t(STAGES[step]!.text)}</p>
        </div>
      </div>
    </div>
  )
}

/* =====================================================================
   ④ 波形与时序
   ===================================================================== */

const FORMAT_BITS = [1, 0, 1, 1]
const FORMAT_PERIOD = 100
const FORMAT_T1 = 20
const FORMAT_T2 = 60

const TIMING_ROWS: SpecRow[] = [
  {
    name: loc('DATA', 'DATA'),
    sub: loc('输入 A/B/C/D', 'Input A/B/C/D'),
    hiLabel: '3 V',
    loLabel: '0 V',
    vrefAt: 10,
    segs: [
      { x0: 0, x1: 10, level: 0 as const },
      { x0: 10, x1: 30, level: 1 as const },
      { x0: 30, x1: 110, level: 0 as const },
      { x0: 110, x1: 130, level: 1 as const },
      { x0: 130, x1: 200, level: 0 as const },
    ],
  },
  {
    name: loc('CLK', 'CLK'),
    sub: loc('输入 CP', 'Input CP'),
    hiLabel: '3 V',
    loLabel: '0 V',
    vrefAt: 20,
    segs: [
      { x0: 0, x1: 20, level: 0 as const },
      { x0: 20, x1: 50, level: 1 as const },
      { x0: 50, x1: 120, level: 0 as const },
      { x0: 120, x1: 150, level: 1 as const },
      { x0: 150, x1: 200, level: 0 as const },
    ],
  },
  {
    name: loc('QA', 'QA'),
    sub: loc('输出', 'Output'),
    hiLabel: 'VOH',
    loLabel: 'VOL',
    color: 'var(--green)',
    vrefAt: 44,
    segs: [
      { x0: 0, x1: 44, level: 0 as const },
      { x0: 44, x1: 77, level: 1 as const },
      { x0: 77, x1: 144, level: 0 as const },
      { x0: 144, x1: 177, level: 1 as const },
      { x0: 177, x1: 200, level: 0 as const },
    ],
  },
]

/** 规格书 Figure 1 / 2 的画法：每个时间量都用两个箭头夹住起止时刻 */
const TIMING_DIMS: SpecDim[] = [
  { from: 10, to: 20, lane: 0, side: 'left', label: 'tSU = 10 ns', note: loc('建立时间', 'Setup') },
  { from: 20, to: 30, lane: 0, side: 'right', label: 'tH = 10 ns', note: loc('保持时间', 'Hold') },
  { from: 20, to: 44, lane: 1, side: 'left', label: 'tPLH = 24 ns', note: loc('CLK↑ → QA↑', 'CLK↑ → QA↑') },
  { from: 50, to: 77, lane: 1, side: 'right', label: 'tPHL = 27 ns', note: loc('CLK↓ → QA↓', 'CLK↓ → QA↓') },
]

/** 需要画竖直参考线的时刻：都是波形过 Vref 的那一刻 */
const TIMING_REFS = [10, 20, 30, 44, 50, 77]

const TIMING_RULES: LText[] = [
  loc(
    'Strobe 是比较器真正读输出电平的那一瞬间。它必须落在输出稳定之后、下一次跳变之前——落在跳变沿上结果不确定，不能当有效读数。',
    'The strobe is the instant the comparator actually reads the output level. It must fall after the output settles and before the next transition; on an edge the result is indeterminate and not a valid reading.',
  ),
  loc(
    '传播延时 tPD 就是规格书里的 tPLH / tPHL：输出过 Vref 的时刻 − 时钟边沿过 Vref 的时刻。LS163A 的 tPLH 与 tPHL 都从 CLK 算到 Q，不是从数据脚算。定点 Strobe 只能回答“到点有没有翻转”，要测出延时得移动 Strobe 做搜索。',
    'Propagation delay tPD is what the datasheet calls tPLH / tPHL: the instant the output crosses Vref minus the instant the clock edge crosses Vref. For the LS163A both are measured from CLK to Q, not from a data pin. A fixed strobe only answers whether the output switched by then; to measure the delay you move the strobe and search.',
  ),
  loc(
    'Setup 看时钟之前的边沿，Hold 看时钟之后的边沿；一次只移动一个边沿，另一个留足裕量。',
    'Setup looks at the edge before the clock, hold at the edge after it; move one edge at a time and leave margin on the other.',
  ),
  loc(
    '周期、脉宽和频率互相换算：f(MHz) = 1000 / 周期(ns)，低脉宽 = 周期 − 高脉宽。频率和脉宽是两个独立约束，不能互相替代。',
    'Period, pulse width and frequency convert as f(MHz) = 1000 / period(ns) and low width = period − high width. Frequency and pulse width are independent constraints and cannot replace each other.',
  ),
]

function TimingBrief() {
  const { t } = useLocale()
  const [fmt, setFmt] = useState<Fmt>('NRZ')
  const item = FORMATS.find((entry) => entry.id === fmt) ?? FORMATS[0]!

  return (
    <div className="fg-prim">
      <h3>{t(loc('格式：决定波形形状', 'Format: sets the waveform shape'))}</h3>
      <Seg
        options={FORMATS.map((entry) => ({ id: entry.id, label: entry.id }))}
        value={fmt}
        onChange={(id) => setFmt(id)}
      />
      <figure className="term-fig">
        <WaveRows
          span={FORMAT_BITS.length * FORMAT_PERIOD}
          period={FORMAT_PERIOD}
          edges={[FORMAT_T1, FORMAT_T2]}
          rows={[
            {
              name: fmt,
              segs: formatSegments(fmt, FORMAT_BITS, FORMAT_PERIOD, FORMAT_T1, FORMAT_T2),
              labels: FORMAT_BITS.map((bit, index) => ({ t: index * FORMAT_PERIOD + 2, text: String(bit) })),
            },
          ]}
          ariaLabel={t(loc('格式波形示例', 'Format waveform example'))}
        />
        <figcaption>
          <b>{t(item.name)}</b>
          {t(loc('：', ': '))}
          {t(item.text)}
        </figcaption>
      </figure>

      <h3>{t(loc('Strobe、延时与建立保持', 'Strobe, delay, setup and hold'))}</h3>
      <figure className="term-fig">
        <SpecTimingFig
          span={200}
          period={100}
          rows={TIMING_ROWS}
          dims={TIMING_DIMS}
          refs={TIMING_REFS}
          strobe={92}
          window={[80, 110]}
          ariaLabel={t(loc('时序术语示意', 'Timing terms'))}
        />
        <figcaption>
          {t(
            loc(
              '画法和 SN74LS163A 规格书的 Figure 1 / Figure 2 一样：每个时间量都用一对箭头夹住它的起点和终点，两端落在波形过 Vref 的竖直虚线上。tSU 从 DATA 跳变算到 CLK 上升沿，tH 从 CLK 上升沿算到 DATA 跳变，tPLH / tPHL 从 CLK 边沿算到 QA 边沿。延时用规格书的值（tPLH 24 ns、tPHL 27 ns）；tSU 与 tH 为便于观察按比例放大，规格值分别是 20 ns 与 0 ns。金色竖线是 Strobe，浅金色区域是输出稳定窗口，Strobe 必须落在窗口里。',
              'Drawn like Figures 1 and 2 of the SN74LS163A datasheet: every interval is held by a pair of arrows whose two ends sit on the vertical dashed lines where the waveform crosses Vref. tSU runs from the DATA transition to the CLK rising edge, tH from the CLK rising edge to the DATA transition, and tPLH / tPHL from the CLK edge to the QA edge. The delays use the datasheet values (tPLH 24 ns, tPHL 27 ns); tSU and tH are scaled up for readability, their spec being 20 ns and 0 ns. The gold line is the strobe and the pale gold band is the stable-output window; the strobe must sit inside it.',
            ),
          )}
        </figcaption>
      </figure>
      <div className="term-explain">
        {TIMING_RULES.map((rule) => (
          <p key={rule.zh}>{t(rule)}</p>
        ))}
      </div>
    </div>
  )
}
