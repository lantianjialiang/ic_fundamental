import { loc, type LText } from '../i18n/locale'
import { patternBuildLesson } from './patternBuild'
import {
  counterStep,
  hex,
  inWindow,
  type LevelId,
} from './model'

/* ---------- 课程内容的数据结构 ---------- */

export type Option = { value: string; label: LText }
export type Field = { id: string; label: LText; options: Option[]; wide?: boolean }
export type Reading = { label: LText | string; value: string; note?: LText }
export type Trace = { name: string; edges: ReadonlyArray<readonly [number, boolean]> }
export type Mark = { from: number; to: number; label: LText | string }
export type Gauge = { label: LText; min: number; max: number; window: [number, number]; value: number; unit: string }
export type Shmoo = { xLabel: LText; yLabel: LText; x: string[]; y: string[]; cells: boolean[][] }
export type Resource = 'pattern' | 'timing' | 'driver' | 'dut' | 'load' | 'compare' | 'pmu' | 'dps' | 'log'

export type Run = {
  solved: boolean
  readings: Reading[]
  note?: LText
  traces?: Trace[]
  span?: number
  cursor?: number
  marks?: Mark[]
  gauge?: Gauge
  shmoo?: Shmoo
  bus?: { label: LText; values: string[] }
  path?: Resource[]
  program?: string[]
}

export type Task = {
  code: string
  patternEditor?: boolean
  title: LText
  scene: LText
  spec: { title: LText; rows: Array<{ k: LText | string; v: string }>; note?: LText }
  fields: Field[]
  answer: Record<string, string>
  explanation: LText
  source: string
  program: string[]
  run: (draft: Record<string, string>) => Run
}

export type Lesson = {
  id: LevelId
  no: string
  title: LText
  goal: LText
  brief: LText
  bullets: LText[]
  tasks: (variant: number) => [Task, Task]
}

/* ---------- 构造辅助 ---------- */

const cat = (...parts: LText[]): LText => ({
  zh: parts.map((part) => part.zh).join(''),
  en: parts.map((part) => part.en ?? part.zh).join(''),
})
const opt = (value: string, label: LText): Option => ({ value, label })
const field = (id: string, label: LText, options: Option[]): Field => ({ id, label, options })
const at = <T,>(values: readonly T[], index: number): T => values[index % values.length]!

const FAIL_NOTE = loc(
  '测试已运行，但配置或结论与工单不符。读数本身有效时仍会显示，按条件逐项复核。',
  'The test ran, but the setup or conclusion does not match the work order. Valid readings are still shown; recheck each condition.',
)

function clockTrace(rises: number[]): Trace {
  return {
    name: 'CLK',
    edges: [[0, false] as const, ...rises.flatMap((time) => [[time, true], [time + 5, false]] as const)],
  }
}

/** 每个周期开始前 2 ns 切换控制电平，模拟 Pattern 的建立时间。 */
function controlTrace(name: string, values: boolean[], step = 10): Trace {
  return {
    name,
    edges: values.map((value, index) => [index === 0 ? 0 : index * step - 2, value] as const),
  }
}

/* =====================================================================
   01 读懂规格书
   ===================================================================== */

const specLesson: Lesson = {
  id: 'spec',
  no: '01',
  title: loc('读懂规格书', 'Read the datasheet'),
  goal: loc('把引脚、功能表和电气规格翻译成测试条件。', 'Turn pins, the function table and electrical limits into test conditions.'),
  brief: loc(
    '测试程序不是从模板抄来的。每一个 Level、Limit 和 Timing 都应该能在规格书里找到出处。这一关先练“查得到、翻得对”。',
    'A test program is not copied from a template. Every level, limit and timing should trace back to the datasheet. This stage trains the lookup.',
  ),
  bullets: [
    loc('SR 是低有效、同步清零：状态只在时钟上升沿改变', 'SR is active-low and synchronous: state changes only on the clock rising edge'),
    loc('推荐工作条件 ≠ 绝对最大额定值', 'Recommended operating conditions are not absolute maximum ratings'),
    loc('规格行要连同测试条件一起搬进程序', 'Copy the test conditions together with the limit'),
  ],
  tasks(variant) {
    const pins = [
      { pin: '1', value: 'sr', fn: loc('同步清零 SR', 'Synchronous clear SR') },
      { pin: '9', value: 'pe', fn: loc('并行装载 PE', 'Parallel load PE') },
      { pin: '7', value: 'cep', fn: loc('计数使能 CEP', 'Count enable CEP') },
      { pin: '10', value: 'cet', fn: loc('计数使能 CET', 'Count enable CET') },
    ]
    const pin = at(pins, variant)
    const code = ['W1-01', 'W1-02', 'W1-03', 'W1-04'][variant]!
    const task1: Task = {
      code,
      title: loc(`引脚 ${pin.pin} 是做什么的`, `What does pin ${pin.pin} do?`),
      scene: loc(
        `群里只圈了 DIP-16 的 ${pin.pin} 脚。先判断它在功能表里的角色，再决定 Pattern 要给它什么电平。`,
        `Only pin ${pin.pin} of the DIP-16 package is circled. Identify its role in the function table before deciding the pattern level.`,
      ),
      spec: {
        title: loc('功能表（节选）', 'Function table (excerpt)'),
        rows: [
          { k: loc('SR', 'SR'), v: 'L → Q = 0 at ↑CLK' },
          { k: loc('PE', 'PE'), v: 'L → Q = D at ↑CLK' },
          { k: loc('CEP · CET', 'CEP · CET'), v: 'H · H → count at ↑CLK' },
          { k: loc('其它组合', 'Otherwise'), v: 'hold Q' },
        ],
        note: loc('SR 与 PE 都是低有效；计数要求两个使能同时为高。', 'SR and PE are active-low; counting needs both enables high.'),
      },
      fields: [
        field(`pin`, loc(`引脚 ${pin.pin} 的功能`, `Function of pin ${pin.pin}`), [
          opt('sr', loc('同步清零 SR', 'Synchronous clear SR')),
          opt('pe', loc('并行装载 PE', 'Parallel load PE')),
          opt('cep', loc('计数使能 CEP', 'Count enable CEP')),
          opt('cet', loc('计数使能 CET', 'Count enable CET')),
          opt('cp', loc('时钟 CP', 'Clock CP')),
          opt('tc', loc('进位输出 TC', 'Terminal count TC')),
        ]),
        field('edge', loc('状态在什么时候改变', 'When does state change'), [
          opt('rise', loc('时钟上升沿', 'Clock rising edge')),
          opt('fall', loc('时钟下降沿', 'Clock falling edge')),
          opt('level', loc('电平透明', 'Level transparent')),
        ]),
        field('clear', loc('SR 的清零方式', 'How SR clears'), [
          opt('sync', loc('低有效 · 同步', 'Active-low · synchronous')),
          opt('async', loc('低有效 · 异步', 'Active-low · asynchronous')),
          opt('high', loc('高有效 · 同步', 'Active-high · synchronous')),
        ]),
      ],
      answer: { pin: pin.value, edge: 'rise', clear: 'sync' },
      explanation: loc(
        `${pin.pin} 脚是${pin.fn.zh}。LS163 的所有状态变化都发生在时钟上升沿；SR=0 时不是立刻清零，而是等下一个上升沿把 Q 清 0。功能表优先级是 SR > PE > 计数；计数还必须 CEP 与 CET 同时为高。`,
        `Pin ${pin.pin} is ${pin.fn.en ?? pin.fn.zh}. Every LS163 state change happens on the clock rising edge. SR=0 does not clear immediately; the next rising edge forces Q to zero. Priority is SR > PE > count, and counting needs both CEP and CET high.`,
      ),
      source: 'SN74LS163A · Connection diagram / Function table',
      program: [
        `PINMAP ${pin.pin} = ${pin.value.toUpperCase()}`,
        'STATE_UPDATE rising_edge(CLK)',
        'PRIORITY SR > PE > COUNT',
      ],
      run(draft) {
        const solved = draft.pin === pin.value && draft.edge === 'rise' && draft.clear === 'sync'
        return {
          solved,
          readings: [
            { label: loc('引脚功能', 'Pin function'), value: pin.fn.en ?? pin.fn.zh },
            { label: loc('状态更新', 'State update'), value: '↑ CLK' },
            { label: loc('SR = 0', 'SR = 0'), value: 'Q = 0 on next ↑' },
          ],
          path: ['pattern', 'driver', 'dut', 'log'],
          program: [`PINMAP ${pin.pin} = ${pin.value.toUpperCase()}`, 'STATE_UPDATE rising_edge(CLK)'],
        }
      },
    }

    const rows = [
      {
        sym: 'VIH', value: '2.0 V MIN', table: 'rec', tableLabel: loc('推荐工作条件', 'Recommended operating conditions'),
        object: 'levels', cond: 'VCC = 4.75–5.25 V',
      },
      {
        sym: 'VOH', value: '2.7 V MIN', table: 'elec', tableLabel: loc('电特性', 'Electrical characteristics'),
        object: 'limits', cond: 'VCC = 4.75 V, IOH = −0.4 mA',
      },
      {
        sym: 'tPLH', value: '24 ns MAX', table: 'switch', tableLabel: loc('开关特性', 'Switching characteristics'),
        object: 'timing', cond: 'CL = 15 pF, RL = 2 kΩ',
      },
      {
        sym: 'IIL', value: '−0.4 mA MAX', table: 'elec', tableLabel: loc('电特性', 'Electrical characteristics'),
        object: 'limits', cond: 'VCC = 5.25 V, VIL = 0.4 V',
      },
    ]
    const row = at(rows, variant)
    const objects: Record<string, { zh: string; en: string }> = {
      levels: { zh: '驱动电平 Levels', en: 'Driver levels' },
      limits: { zh: '比较 / PMU 限值 Limits', en: 'Compare / PMU limits' },
      timing: { zh: '时序 Timing', en: 'Timing' },
      pattern: { zh: '向量 Pattern', en: 'Pattern' },
    }
    const obj = objects[row.object]!
    const task2: Task = {
      code: `W1-0${variant + 5}`,
      title: loc('把规格行翻译成程序对象', 'Map a spec row to a program object'),
      scene: loc(
        `工单要求把 ${row.sym} 这一行写进测试程序。先确认它出自规格书的哪张表（这是出处），再决定写进程序的 Levels、Limits 还是 Timing（这是程序对象）。出处和程序对象是两个不同问题：时间参数出自「开关特性」表，但写进程序归 Timing。`,
        `The ticket asks you to put the ${row.sym} row into the test program. First name the datasheet table it comes from (its source), then decide whether it goes into Levels, Limits or Timing (the program object). Source table and program object are two different questions: a time parameter comes from the Switching Characteristics table but is written into the Timing object.`,
      ),
      spec: {
        title: loc('规格行', 'Spec row'),
        rows: [
          { k: loc('参数', 'Parameter'), v: row.sym },
          { k: loc('限值', 'Limit'), v: row.value },
          { k: loc('条件', 'Conditions'), v: row.cond },
        ],
        note: loc(
          'VCC 推荐范围 4.75–5.25 V；绝对最大额定值不是可保证功能的工作条件。',
          'Recommended VCC is 4.75–5.25 V. Absolute maximum ratings do not guarantee functional operation.',
        ),
      },
      fields: [
        field('table', loc('出自规格书的哪张表', 'Which datasheet table'), [
          opt('rec', loc('推荐工作条件', 'Recommended operating conditions')),
          opt('elec', loc('电特性', 'Electrical characteristics')),
          opt('switch', loc('开关特性（交流参数）', 'Switching characteristics (AC)')),
        ]),
        field('object', loc('程序对象', 'Program object'), [
          opt('levels', loc('驱动电平 Levels', 'Driver levels')),
          opt('limits', loc('限值 Limits', 'Limits')),
          opt('timing', loc('时序 Timing', 'Timing')),
          opt('pattern', loc('向量 Pattern', 'Pattern')),
        ]),
        field('dir', loc('判定方向', 'Limit direction'), [opt('min', loc('MIN（不得低于）', 'MIN (not below)')), opt('max', loc('MAX（不得高于）', 'MAX (not above)'))]),
        field('vcc', loc('VCC 工作范围', 'VCC operating range'), [
          opt('475', loc('4.75–5.25 V', '4.75–5.25 V')),
          opt('450', loc('4.50–5.50 V', '4.50–5.50 V')),
          opt('007', loc('0–7 V', '0–7 V')),
        ]),
      ],
      answer: { table: row.table, object: row.object, dir: row.value.includes('MIN') ? 'min' : 'max', vcc: '475' },
      explanation: cat(
        loc(
          `${row.sym} = ${row.value}，条件 ${row.cond}。它属于${row.tableLabel.zh}，在程序里落到「${obj.zh}」。`,
          `${row.sym} = ${row.value} with ${row.cond}. It comes from ${row.tableLabel.en} and maps to ${obj.en} in the program. `,
        ),
        row.sym === 'VIH'
          ? loc('VIH 是输入保证电平，驱动到 2.0 V 就必须被认成高。', 'VIH is a guaranteed input level: 2.0 V must be recognized as high.')
          : row.sym === 'VOH'
            ? loc('VOH 是输出高电平下限，必须带规定负载才成立。', 'VOH is the output-high floor and only holds with the specified load.')
            : row.sym === 'tPLH'
              ? loc('tPLH 虽然是时间量，但「出自哪张表」问的是规格书的章节：SN74LS163A 把 tPLH / tPHL / tSU / tH 这些交流参数统一收在「Switching Characteristics（开关特性）」表里，所以出处选开关特性；「时间」描述的是参数类型，对应到程序里才是 Timing 对象。两栏问的不是一回事。', 'tPLH is a time quantity, but "which table" asks about the datasheet section: the SN74LS163A groups AC parameters such as tPLH / tPHL / tSU / tH under "Switching Characteristics", so the source is switching characteristics. "Time" describes the parameter type, which maps to the Timing object in the program. The two fields ask different things.')
              : loc('IIL 是输入低电平漏电，带符号的下限，不是正电流上限。', 'IIL is input leakage with a signed lower limit, not a positive current ceiling.'),
        loc(
          ' VCC 工作范围始终先取 4.75–5.25 V，再看具体测项的条件列。',
          ' Start from the 4.75–5.25 V recommended range, then use the condition column of the individual row.',
        ),
      ),
      source: `SN74LS163A · ${row.tableLabel.en}`,
      program: [
        `${row.object.toUpperCase()} ${row.sym}=${row.value}`,
        `COND ${row.cond}`,
        'SUPPLY VCC=4.75..5.25 V',
      ],
      run(draft) {
        const solved = draft.table === row.table && draft.object === row.object && draft.dir === (row.value.includes('MIN') ? 'min' : 'max') && draft.vcc === '475'
        return {
          solved,
          readings: [
            { label: loc('规格行', 'Spec row'), value: `${row.sym} = ${row.value}` },
            { label: loc('测试条件', 'Conditions'), value: row.cond },
            { label: loc('你写入的程序对象', 'Your program object'), value: objects[draft.object ?? '']?.en ?? '—' },
            { label: loc('你选择的 VCC', 'Your VCC'), value: draft.vcc === '475' ? '4.75–5.25 V' : draft.vcc === '450' ? '4.50–5.50 V' : draft.vcc === '007' ? '0–7 V' : '—' },
          ],
          path: ['dps', row.object === 'timing' ? 'timing' : 'driver', 'dut', 'log'],
          program: [`${(draft.object ?? 'levels').toUpperCase()} ${row.sym}=${row.value}`, `COND ${row.cond}`],
        }
      },
    }
    return [task1, task2]
  },
}

/* =====================================================================
   02 搭建测试台
   ===================================================================== */

const benchLesson: Lesson = {
  id: 'bench',
  no: '02',
  title: loc('搭建测试台', 'Wire the bench'),
  goal: loc('把 DPS、Driver、Comparator、PMU 接到正确的引脚。', 'Assign DPS, drivers, comparators and the PMU to the right pins.'),
  brief: loc(
    '数字向量只写 0/1，真正把符号变成电压的是 PE。先接对路径，再谈测什么。',
    'Vectors only describe 0/1. Pin electronics turn those symbols into voltages. Wire the path before testing anything.',
  ),
  bullets: [
    loc('DPS 给 VCC 连续供电', 'DPS powers VCC continuously'),
    loc('Driver 施加输入，Comparator 在 strobe 采样输出', 'Drivers apply inputs; comparators sample outputs at the strobe'),
    loc('PMU 负责参数测量，也能做接触检查', 'The PMU measures parameters and checks contact'),
  ],
  tasks(variant) {
    const signal = at(['CP', 'SR', 'PE', 'CEP'], variant)
    const out = at(['Q0', 'Q1', 'Q2', 'Q3'], variant)
    const task1: Task = {
      code: `W2-0${variant + 1}`,
      title: loc('把三条路径接对', 'Assign the three paths'),
      scene: loc(
        `工单要求：VCC 上电、驱动 ${signal}、在 strobe 采样 ${out}。把每条路径分给合适的资源。`,
        `Ticket: power VCC, drive ${signal}, and sample ${out} at the strobe. Assign each path to the right resource.`,
      ),
      spec: {
        title: loc('资源', 'Resources'),
        rows: [
          { k: 'DPS', v: 'VCC / GND, supply current' },
          { k: 'PE Driver', v: 'vector 0/1 → VIL / VIH' },
          { k: 'PE Comparator', v: 'output → logic at strobe' },
          { k: 'PMU', v: 'force / measure DC' },
        ],
        note: loc('Active Load 只在测输出电流时接入。', 'Active load is only connected for output-current tests.'),
      },
      fields: [
        field('power', loc('VCC 供电', 'VCC supply'), [opt('dps', loc('DPS', 'DPS')), opt('driver', loc('Driver', 'Driver')), opt('pmu', loc('PMU', 'PMU'))]),
        field('input', loc(`${signal} 激励`, `${signal} stimulus`), [opt('driver', loc('Driver', 'Driver')), opt('compare', loc('Comparator', 'Comparator')), opt('dps', loc('DPS', 'DPS'))]),
        field('output', loc(`${out} 采样`, `${out} capture`), [opt('compare', loc('Comparator', 'Comparator')), opt('driver', loc('Driver', 'Driver')), opt('pmu', loc('PMU', 'PMU'))]),
        field('param', loc('DC 参数测量', 'DC parameter measurement'), [opt('pmu', loc('PMU', 'PMU')), opt('dps', loc('DPS', 'DPS')), opt('compare', loc('Comparator', 'Comparator'))]),
      ],
      answer: { power: 'dps', input: 'driver', output: 'compare', param: 'pmu' },
      explanation: loc(
        'DPS 给 VCC 供电并回读电源电流；Driver 把向量的 0/1 变成 VIL/VIH；Comparator 在 strobe 时刻把输出判成逻辑值；PMU 强制并量测直流参数。Comparator 只回答“高还是低”，不给你电压数字。',
        'The DPS powers VCC and reads supply current. Drivers turn vector 0/1 into VIL/VIH. Comparators decide the output logic at the strobe. The PMU forces and measures DC parameters. A comparator only answers high or low; it does not report a voltage.',
      ),
      source: 'Training deck · ATE resources / PE',
      program: [
        'CONNECT VCC = DPS, GND = 0 V',
        `CONNECT ${signal} = DRIVER`,
        `CONNECT ${out} = COMPARATOR, STROBE`,
      ],
      run(draft) {
        const solved = draft.power === 'dps' && draft.input === 'driver' && draft.output === 'compare' && draft.param === 'pmu'
        return {
          solved,
          readings: [
            { label: loc('VCC', 'VCC'), value: draft.power === 'dps' ? '5.00 V · DPS' : '✗' },
            { label: loc(`${signal} 驱动`, `${signal} drive`), value: draft.input === 'driver' ? '0 / 3 V · DRIVER' : '✗' },
            { label: loc(`${out} 采样`, `${out} capture`), value: draft.output === 'compare' ? 'logic @ STROBE · CMP' : '✗' },
            { label: loc('DC 参数', 'DC parameter'), value: draft.param === 'pmu' ? 'PMU · FVMI / FIMV' : '✗' },
          ],
          path: [
            ...(draft.power === 'dps' ? (['dps'] as const) : []),
            'pattern', 'timing',
            ...(draft.input === 'driver' ? (['driver'] as const) : []),
            'dut',
            ...(draft.output === 'compare' ? (['compare'] as const) : []),
            'log',
          ],
          program: [
            'CONNECT VCC = DPS, GND = 0 V',
            `CONNECT ${signal} = DRIVER`,
            `CONNECT ${out} = COMPARATOR, STROBE`,
          ],
        }
      },
    }

    const pins = [
      { pin: '3', name: 'A' },
      { pin: '4', name: 'B' },
      { pin: '5', name: 'C' },
      { pin: '6', name: 'D' },
    ]
    const pin = at(pins, variant)
    const sample = at([-0.62, -0.18, -1.72, -0.94], variant)
    const contact = inWindow(sample, -1.5, -0.2)
    const task2: Task = {
      code: `W2-0${variant + 5}`,
      title: loc('先做接触检查，再上电', 'Check contact before power-up'),
      scene: loc(
        `${pin.name}（${pin.pin} 脚）的模拟读数是 ${sample.toFixed(2)} V。工单要求用 PMU 在 −100 µA 下确认开短路，保护钳位 −3 V。`,
        `The simulated reading on ${pin.name} (pin ${pin.pin}) is ${sample.toFixed(2)} V. The ticket requires an open/short check at −100 µA with a −3 V protection clamp.`,
      ),
      spec: {
        title: loc('教学检查窗口', 'Teaching check window'),
        rows: [
          { k: loc('强制电流', 'Forced current'), v: '−100 µA' },
          { k: loc('电压窗口', 'Voltage window'), v: '−1.50 … −0.20 V' },
          { k: loc('保护钳位', 'Compliance'), v: '−3 V' },
        ],
        note: loc('这是课程示例窗口，不是 DM74LS163A 的原厂开短路规范。', 'A course example window, not an original DM74LS163A continuity specification.'),
      },
      fields: [
        field('mode', loc('PMU 模式', 'PMU mode'), [opt('fimv', loc('FIMV：强制电流、量电压', 'FIMV: force current, measure voltage')), opt('fvmi', loc('FVMI：强制电压、量电流', 'FVMI: force voltage, measure current'))]),
        field('isolate', loc('被测脚 Driver', 'Driver on measured pin'), [opt('off', loc('隔离', 'Isolate')), opt('on', loc('保持驱动', 'Keep driving'))]),
        field('force', loc('强制电流', 'Forced current'), [opt('neg', loc('−100 µA', '−100 µA')), opt('pos', loc('+100 µA', '+100 µA'))]),
        field('clamp', loc('保护钳位', 'Compliance'), [opt('m3', loc('−3 V', '−3 V')), opt('zero', loc('0 V', '0 V')), opt('p5', loc('+5 V', '+5 V'))]),
      ],
      answer: { mode: 'fimv', isolate: 'off', force: 'neg', clamp: 'm3' },
      explanation: loc(
        'Driver 会与被测脚“打架”，必须先隔离；FIMV 强制 −100 µA 并量电压；钳位 −3 V 防止把脚拉坏。读数 −0.62 V 落在 −1.50…−0.20 V 内判通过；−0.18 V 太靠近地，提示短路；−1.72 V 低于窗口，提示开路。',
        'The driver fights the measured pin, so isolate it first. FIMV forces −100 µA and measures voltage; a −3 V compliance prevents damage. A −0.62 V reading is inside −1.50…−0.20 V and passes; −0.18 V is too close to ground and suggests a short; −1.72 V is below the window and suggests an open.',
      ),
      source: 'Training deck · PMU open/short test',
      program: [
        'ISOLATE DRIVER ON MEASURED PIN',
        `PMU FIMV −100 µA, COMPLIANCE −3 V, PIN ${pin.pin}`,
        'CHECK −1.50 V ≤ V ≤ −0.20 V',
      ],
      run(draft) {
        const valid = draft.mode === 'fimv' && draft.isolate === 'off' && draft.force === 'neg' && draft.clamp === 'm3'
        return {
          solved: valid,
          note: valid ? undefined : loc('量测模式、隔离或钳位不满足工单，读数不予采信。', 'Mode, isolation or compliance does not match the ticket; the reading is not accepted.'),
          readings: valid
            ? [
                { label: loc('PMU 电压', 'PMU voltage'), value: `${sample.toFixed(2)} V` },
                { label: loc('窗口', 'Window'), value: '−1.50 … −0.20 V' },
                { label: loc('结论', 'Verdict'), value: contact === 'pass' ? 'PASS' : 'FAIL' },
                { label: loc('异常提示', 'Fault hint'), value: contact === 'pass' ? 'contact OK' : sample > -0.2 ? 'possible short' : 'possible open' },
              ]
            : [{ label: loc('PMU 电压', 'PMU voltage'), value: '—' }],
          gauge: valid
            ? { label: loc('接触电压', 'Contact voltage'), min: -2, max: 0.2, window: [-1.5, -0.2], value: sample, unit: 'V' }
            : undefined,
          path: valid ? ['pmu', 'dut', 'log'] : ['pmu', 'log'],
          program: [
            `PMU ${draft.mode === 'fimv' ? 'FIMV' : 'FVMI'} ${draft.force === 'neg' ? '−100 µA' : '+100 µA'}`,
            `DRIVER ${draft.isolate === 'off' ? 'ISOLATED' : 'ACTIVE'}, COMPLIANCE ${draft.clamp === 'm3' ? '−3 V' : draft.clamp === 'zero' ? '0 V' : '+5 V'}`,
          ],
        }
      },
    }
    return [task1, task2]
  },
}

/* =====================================================================
   03 Function HW：Pattern 与采样
   ===================================================================== */

const patternLesson: Lesson = {
  id: 'pattern',
  no: '04',
  title: loc('跑通功能向量', 'Run the pattern'),
  goal: loc('用四拍验证清零、装载、保持、计数，并选对 strobe。', 'Verify clear, load, hold and count in four cycles, then choose the strobe.'),
  brief: loc(
    'Pattern 定义“这一拍做什么”，Timing Set 定义“什么时候驱动、什么时候采样”。顺序错了，后面所有 DC / AC 读数的前提都不成立。',
    'The pattern says what happens this cycle; the timing set says when to drive and when to sample. Get the order wrong and every later DC or AC result loses its precondition.',
  ),
  bullets: [
    loc('同步清零、装载和计数都在上升沿发生', 'Clear, load and count all happen on the rising edge'),
    loc('优先级 SR > PE > CEP/CET', 'Priority SR > PE > CEP/CET'),
    loc('TC 是组合输出，strobe 要等 tPHL 之后', 'TC is combinational; strobe after tPHL'),
  ],
  tasks(variant) {
    const initial = at([9, 6, 7, 4], variant)
    const data = at([3, 6, 9, 12], variant)
    const next = (data + 1) & 15
    const qOptions = [hex(data), hex(next), hex(0)].filter((value, index, all) => all.indexOf(value) === index)
    const qAnswer = hex(next)
    const task1: Task = {
      code: `W3-0${variant + 1}`,
      title: loc('写出清零、装载、保持、计数', 'Write clear, load, hold and count'),
      scene: loc(
        `初始 Q=${hex(initial)}，D=${hex(data)}。四拍依次执行：清零 → 装载 → 保持 → 计数。选出每一拍的控制电平。`,
        `Start at Q=${hex(initial)} with D=${hex(data)}. Run clear, load, hold and count in four successive cycles. Choose the control level for each.`,
      ),
      spec: {
        title: loc('计数器行为', 'Counter behaviour'),
        rows: [
          { k: 'SR · PE', v: 'L · X → clear ; H · L → load' },
          { k: 'PE · CEP · CET', v: 'H · H · H → count' },
          { k: loc('否则', 'Otherwise'), v: 'hold Q' },
          { k: loc('变化时刻', 'Update'), v: '↑ CLK' },
        ],
        note: loc('SR 与 PE 低有效；CET 在本工单保持高。', 'SR and PE are active-low; CET stays high in this ticket.'),
      },
      fields: [
        field('sr', loc('第 1 拍 SR', 'Cycle 1 SR'), [opt('0', loc('0（清零）', '0 (clear)')), opt('1', loc('1（释放）', '1 (release)'))]),
        field('pe', loc('第 2 拍 PE（SR=1）', 'Cycle 2 PE (SR=1)'), [opt('0', loc('0（装载）', '0 (load)')), opt('1', loc('1（保持）', '1 (hold)'))]),
        field('cep', loc('第 3 拍 CEP（PE=1）', 'Cycle 3 CEP (PE=1)'), [opt('0', loc('0（禁止计数）', '0 (inhibit)')), opt('1', loc('1（计数）', '1 (count)'))]),
        field('q4', loc('第 4 拍后的 Q', 'Q after cycle 4'), qOptions.map((value) => opt(value, loc(value, value)))),
      ],
      answer: { sr: '0', pe: '0', cep: '0', q4: qAnswer },
      explanation: loc(
        `第 1 拍 SR=0，上升沿把 Q 清 0；第 2 拍释放 SR、PE=0，把 D=${hex(data)} 装入；第 3 拍释放 PE、CEP=0，计数被禁止，Q 保持；第 4 拍 CEP=CET=1，Q 加一到 ${hex(next)}。任何一拍顺序错，后面的状态都不对。`,
        `Cycle 1 pulls SR low and the rising edge clears Q. Cycle 2 releases SR and pulls PE low, loading D=${hex(data)}. Cycle 3 releases PE and holds with CEP low. Cycle 4 enables both CEP and CET, so Q increments to ${hex(next)}. One wrong cycle corrupts every state after it.`,
      ),
      source: 'SN74LS163A · Function table',
      program: [
        `PATTERN clear, load D=${hex(data)}, hold, count`,
        `EXPECT Q = ${hex(0)}, ${hex(data)}, ${hex(data)}, ${hex(next)}`,
      ],
      run(draft) {
        const sr1 = draft.sr !== '0'
        const pe2 = draft.pe !== '0'
        const cep3 = draft.cep === '1'
        const q1 = counterStep(initial, { sr: sr1, pe: true, ce: true, d: data })
        const q2 = counterStep(q1, { sr: true, pe: pe2, ce: true, d: data })
        const q3 = counterStep(q2, { sr: true, pe: true, ce: cep3, d: data })
        const q4 = counterStep(q3, { sr: true, pe: true, ce: true, d: data })
        const solved = draft.sr === '0' && draft.pe === '0' && draft.cep === '0' && draft.q4 === qAnswer
        const traces: Trace[] = [
          clockTrace([10, 20, 30, 40]),
          controlTrace('SR', [sr1, true, true, true]),
          controlTrace('PE', [true, pe2, true, true]),
          controlTrace('CEP', [true, true, cep3, true]),
        ]
        return {
          solved,
          note: solved ? undefined : FAIL_NOTE,
          readings: [
            { label: loc('Pattern', 'Pattern'), value: '4 cycles · ↑ CLK' },
            { label: loc('第 1 拍后', 'After cycle 1'), value: solved ? hex(q1) : 'hidden' },
            { label: loc('第 2 拍后', 'After cycle 2'), value: solved ? hex(q2) : 'hidden' },
            { label: loc('第 3 拍后', 'After cycle 3'), value: solved ? hex(q3) : 'hidden' },
            { label: loc('第 4 拍后', 'After cycle 4'), value: solved ? hex(q4) : 'hidden' },
          ],
          traces,
          span: 50,
          bus: solved ? { label: loc('Q 状态', 'Q state'), values: [hex(initial), hex(q1), hex(q2), hex(q3), hex(q4)] } : undefined,
          path: ['pattern', 'timing', 'driver', 'dut', 'compare', 'log'],
          program: [
            `PATTERN clear, load D=${hex(data)}, hold, count`,
            `EXPECT Q = ${hex(0)}, ${hex(data)}, ${hex(data)}, ${hex(next)}`,
          ],
        }
      },
    }

    const oldEdge = at([23, 27, 31, 24], variant)
    const task2: Task = {
      code: `W3-0${variant + 5}`,
      title: loc('进位、回卷与采样时刻', 'Carry, wraparound and strobe'),
      scene: loc(
        `Q=0xF、CEP=CET=1，时钟在 10 ns 上升。模拟输出 Q0 在 ${oldEdge} ns 才翻转。选一个有余量的 strobe，并判断沿前的 TC。`,
        `Q=0xF with CEP=CET=1, and the clock rises at 10 ns. The simulated Q0 changes at ${oldEdge} ns. Pick a strobe with margin and determine TC before the edge.`,
      ),
      spec: {
        title: loc('AC 参考', 'AC reference'),
        rows: [
          { k: 'tPHL CLK→Q', v: '18 ns typ / 27 ns max' },
          { k: 'TC', v: 'Q=15 · CET=H → H' },
          { k: 'Q=15 + 1', v: '0x0' },
        ],
        note: loc('TC 不等下一次时钟，Q 变了它就组合更新。', 'TC is combinational; it follows Q without waiting for another clock.'),
      },
      fields: [
        field('tc', loc('上升沿前 TC', 'TC before rising edge'), [opt('h', loc('H', 'H')), opt('l', loc('L', 'L'))]),
        field('q', loc('回卷后的 Q', 'Q after wrap'), [opt('0', loc('0x0', '0x0')), opt('f', loc('0xF', '0xF'))]),
        field('strobe', loc('Q0 Strobe', 'Q0 strobe'), ['20 ns', '40 ns', '60 ns'].map((value) => opt(value, loc(value, value)))),
      ],
      answer: { tc: 'h', q: '0', strobe: '40 ns' },
      explanation: loc(
        `沿前 Q=1111 且 CET=1，所以 TC=H；上升沿后 Q 回卷到 0x0，TC 组合变低。Q0 要到 ${oldEdge} ns 才翻转，20 ns 的 strobe 会读到旧值；27 ns 最大 tPHL 之外再留裕量，40 ns 才可靠。`,
        `Before the edge Q=1111 and CET=1, so TC is high; after the edge Q wraps to 0x0 and TC follows low. Q0 does not change until ${oldEdge} ns, so a 20 ns strobe reads the old value. Add margin beyond the 27 ns maximum tPHL; 40 ns is reliable.`,
      ),
      source: 'SN74LS163A · Switching characteristics; function table',
      program: ['PRECONDITION Q=0xF, CEP=CET=1', 'CLOCK ↑ at 10 ns', 'COMPARE Q0 at 40 ns'],
      run(draft) {
        const solved = draft.tc === 'h' && draft.q === '0' && draft.strobe === '40 ns'
        return {
          solved,
          note: solved ? undefined : FAIL_NOTE,
          readings: [
            { label: loc('沿前 TC', 'TC before edge'), value: solved ? 'H' : 'read the trace' },
            { label: loc('回卷后的 Q', 'Q after wrap'), value: solved ? '0x0' : 'read the trace' },
            { label: loc('Q0 转换', 'Q0 transition'), value: `${oldEdge} ns` },
          ],
          traces: [
            clockTrace([10]),
            { name: 'TC', edges: [[0, true], [10, false]] },
            { name: 'Q0', edges: [[0, true], [oldEdge, false]] },
          ],
          span: 60,
          cursor: Number.parseFloat(draft.strobe ?? '0'),
          path: ['pattern', 'timing', 'driver', 'dut', 'compare', 'log'],
          program: ['PRECONDITION Q=0xF, CEP=CET=1', 'CLOCK ↑ at 10 ns', `COMPARE Q0 at ${draft.strobe ?? '—'}`],
        }
      },
    }
    return [task1, task2]
  },
}

/* =====================================================================
   04 DC 输出电平
   ===================================================================== */

const levelsLesson: Lesson = {
  id: 'levels',
  no: '05',
  title: loc('DC 输出电平', 'DC output levels'),
  goal: loc('同一只 DUT：功能法带载筛选，PMU 读实际电压。', 'One DUT, two methods: loaded comparator screen and a PMU voltage reading.'),
  brief: loc(
    'VOH / VOL 只有在规定负载和 VCC 下才有意义。空载功能通过，不等于参数合格。',
    'VOH and VOL only mean something with the specified load and VCC. An unloaded functional pass does not qualify the parameter.',
  ),
  bullets: [
    loc('VOH 带 −0.4 mA 负载，VOL 带 +8 mA 负载', 'VOH at −0.4 mA, VOL at +8 mA'),
    loc('Comparator 只给逻辑判定，PMU 才给电压', 'The comparator returns logic; the PMU returns a voltage'),
    loc('空载读数不能当参数证据', 'An unloaded reading is not parametric evidence'),
  ],
  tasks(variant) {
    const high = variant % 2 === 0
    const pin = at(['Q0', 'Q1', 'Q2', 'Q3'], variant)
    const dataPin = at(['A', 'B', 'C', 'D'], variant)
    const state = high ? 'H' : 'L'
    const load = high ? '−0.4 mA' : '+8 mA'
    const limitLabel = high ? '≥ 2.7 V' : '≤ 0.5 V'
    const nominal = at([2.88, 0.32, 2.55, 0.58], variant)
    const unloaded = high ? 3.18 : 0.19
    const pass = high ? nominal >= 2.7 : nominal <= 0.5
    const verdict = pass ? 'pass' : 'fail'
    const task1: Task = {
      code: `W4-0${variant + 1}`,
      title: loc(`${high ? 'VOH' : 'VOL'}：带载筛选 + PMU 复核`, `${high ? 'VOH' : 'VOL'}: loaded screen and PMU check`),
      scene: loc(
        `${pin} 在 VCC=4.75 V 下测 ${high ? 'VOH' : 'VOL'}。旧程序漏了负载。修正条件，选对比较门限，再判定这只 DUT。`,
        `Measure ${high ? 'VOH' : 'VOL'} on ${pin} at VCC=4.75 V. The previous program omitted the load. Fix the conditions, choose the threshold, then classify the DUT.`,
      ),
      spec: {
        title: loc('电特性', 'Electrical characteristics'),
        rows: [
          { k: high ? 'VOH' : 'VOL', v: `${limitLabel} @ ${load}` },
          { k: 'VCC', v: '4.75 V' },
          { k: loc('方向', 'Direction'), v: high ? 'current out of DUT' : 'current into DUT' },
        ],
        note: loc('Comparator 在稳定后比较门限；PMU 用 FIMV 读电压。', 'The comparator screens after settling; the PMU reads voltage in FIMV.'),
      },
      fields: [
        field('state', loc('Pattern 预置输出', 'Pattern output state'), [opt('h', loc('H', 'H')), opt('l', loc('L', 'L'))]),
        field('load', loc('DUT 负载电流', 'DUT load current'), [opt('zero', loc('0 mA', '0 mA')), opt('neg', loc('−0.4 mA', '−0.4 mA')), opt('pos', loc('+8 mA', '+8 mA'))]),
        field('limit', loc('比较门限', 'Compare threshold'), [opt('voh', loc('≥ 2.7 V', '≥ 2.7 V')), opt('vol', loc('≤ 0.5 V', '≤ 0.5 V'))]),
        field('pmu', loc('PMU 复核方式', 'PMU cross-check'), [opt('fimv', loc('FIMV：强制电流、量电压', 'FIMV: force current, measure voltage')), opt('fvmi', loc('FVMI：强制电压、量电流', 'FVMI: force voltage, measure current'))]),
        field('verdict', loc('DUT 结论', 'DUT verdict'), [opt('pass', loc('通过', 'Pass')), opt('fail', loc('失效', 'Fail'))]),
      ],
      answer: { state: high ? 'h' : 'l', load: high ? 'neg' : 'pos', limit: high ? 'voh' : 'vol', pmu: 'fimv', verdict },
      explanation: cat(
        loc(`先用 Pattern 把 ${pin} 预置成 ${state}。`, `Precondition ${pin} to ${state}. `),
        high
          ? loc('VOH 要求 DUT 输出高电平，负载从 DUT 拉出 0.4 mA（I = −0.4 mA）。', 'VOH means the DUT sources current, so the load pulls 0.4 mA out (I = −0.4 mA). ')
          : loc('VOL 要求 DUT 输出低电平，负载向 DUT 灌入 8 mA（I = +8 mA）。', 'VOL means the DUT sinks current, so the load pushes 8 mA in (I = +8 mA). '),
        loc(
          ` 比较器按 ${limitLabel} 筛选，只给 PASS/FAIL；PMU 用 FIMV 强制同一电流并读电压。空载时的 ${unloaded.toFixed(2)} V 只是功能读数，不能证明带载参数。`,
          `The comparator screens against ${limitLabel} and returns only PASS/FAIL; the PMU uses FIMV at the same current to read the voltage. The unloaded ${unloaded.toFixed(2)} V is a functional reading, not parametric evidence.`,
        ),
      ),
      source: 'SN74LS163A · Electrical characteristics',
      program: [
        `OUTPUT_LEVEL ${pin}, VCC=4.75 V`,
        `PRECONDITION ${pin}=${state}, HOLD`,
        `ACTIVE_LOAD ${load}, COMPARE ${limitLabel}`,
        'PMU FIMV, READ VOLTAGE',
      ],
      run(draft) {
        const valid = draft.state === (high ? 'h' : 'l') && draft.load === (high ? 'neg' : 'pos') && draft.limit === (high ? 'voh' : 'vol') && draft.pmu === 'fimv'
        const solved = valid && draft.verdict === verdict
        return {
          solved,
          note: valid ? undefined : loc('预置、负载或门限不完整；空载读数不能用于这个参数。', 'Precondition, load or threshold is incomplete; an unloaded reading cannot qualify this parameter.'),
          readings: [
            { label: loc('空载功能读数', 'Unloaded functional reading'), value: `${unloaded.toFixed(2)} V`, note: loc('仅证明逻辑，不判参数', 'Logic only, no parametric verdict') },
            { label: loc('带载读数（PMU）', 'Loaded reading (PMU)'), value: valid ? `${nominal.toFixed(2)} V` : '—' },
            { label: loc('限值', 'Limit'), value: limitLabel },
          ],
          gauge: valid
            ? high
              ? { label: loc('VOH', 'VOH'), min: 2, max: 3.6, window: [2.7, 3.6], value: nominal, unit: 'V' }
              : { label: loc('VOL', 'VOL'), min: 0, max: 0.9, window: [0, 0.5], value: nominal, unit: 'V' }
            : undefined,
          path: valid ? ['pattern', 'driver', 'dut', 'load', 'compare', 'pmu', 'log'] : ['pattern', 'driver', 'dut', 'compare', 'log'],
          program: [
            `OUTPUT_LEVEL ${pin}, VCC=4.75 V`,
            `ACTIVE_LOAD ${load}, COMPARE ${limitLabel}`,
            'PMU FIMV, READ VOLTAGE',
          ],
        }
      },
    }

    const target = high ? 'VIH' : 'VIL'
    const drive = high ? '2.0 V' : '0.8 V'
    const expected = high ? 'H' : 'L'
    const task2: Task = {
      code: `W4-0${variant + 5}`,
      title: loc(`${target}：用功能向量验证边界`, `${target}: validate the input boundary`),
      scene: loc(
        `用并行装载把 ${dataPin} 的电平送到 ${pin}。给 ${dataPin} 加 ${target} 边界电平，确认输出真的跟着数据走。`,
        `Use parallel load to bring ${dataPin} to ${pin}. Drive the ${target} boundary on ${dataPin} and confirm the output follows the data.`,
      ),
      spec: {
        title: loc('推荐工作条件', 'Recommended operating conditions'),
        rows: [
          { k: 'VIH', v: '2.0 V MIN' },
          { k: 'VIL', v: '0.8 V MAX' },
          { k: 'PE', v: 'L → load at ↑CLK' },
        ],
        note: loc('注意：这是输入保证电平，不是输出门限。', 'Note: these are guaranteed input levels, not output thresholds.'),
      },
      fields: [
        field('drive', loc(`${dataPin} 驱动电平`, `${dataPin} drive level`), ['2.0 V', '0.8 V', '5 V'].map((value) => opt(value, loc(value, value)))),
        field('pe', loc('低有效 PE（SR=1）', 'Active-low PE (SR=1)'), [opt('0', loc('0（装载）', '0 (load)')), opt('1', loc('1（保持）', '1 (hold)'))]),
        field('read', loc('采样资源', 'Sampling resource'), [opt('cmp', loc('Comparator', 'Comparator')), opt('pmu', loc('PMU', 'PMU')), opt('dps', loc('DPS', 'DPS'))]),
        field('param', loc('本测试验证', 'What this validates'), [opt('vih', loc('VIH', 'VIH')), opt('vil', loc('VIL', 'VIL')), opt('voh', loc('VOH', 'VOH')), opt('vol', loc('VOL', 'VOL'))]),
      ],
      answer: { drive, pe: '0', read: 'cmp', param: high ? 'vih' : 'vil' },
      explanation: loc(
        `把 ${dataPin} 驱动到 ${drive}，SR=1、PE=0，在上升沿并行装载，然后用 Comparator 在 strobe 读 ${pin}=${expected}。PE=1 时输出不由 ${dataPin} 决定，证明不了这个边界；用 5 V 则绕过了高电平下限。${target} 是输入保证条件，读的仍是输出功能。`,
        `Drive ${dataPin} to ${drive} with SR=1 and PE=0. The rising edge loads the bit; compare ${pin}=${expected} at the strobe. With PE=1 the output does not depend on ${dataPin}, so the boundary is not proven; 5 V bypasses the high-level floor. ${target} is an input guarantee, but the observation is still the output function.`,
      ),
      source: 'SN74LS163A · Recommended operating conditions / Function table',
      program: [
        `INPUT_LEVEL ${dataPin}=${drive}`,
        'PATTERN parallel_load, SR=1, PE=0',
        `EXPECT ${pin}=${expected} at STROBE`,
      ],
      run(draft) {
        const valid = draft.drive === drive && draft.pe === '0' && draft.read === 'cmp' && draft.param === (high ? 'vih' : 'vil')
        return {
          solved: valid,
          note: valid ? undefined : loc('边界电平、装载条件或采样资源不成立。', 'The boundary level, load condition or capture resource is not valid.'),
          readings: [
            { label: loc('输入电平', 'Input level'), value: draft.drive ?? '—' },
            { label: loc('并行装载', 'Parallel load'), value: draft.pe === '0' ? 'LOAD at ↑CLK' : 'no load' },
            { label: loc('采样输出', 'Sampled output'), value: valid ? `${pin} = ${expected}` : '—' },
            { label: loc('验证参数', 'Validated parameter'), value: target },
          ],
          path: ['pattern', 'timing', 'driver', 'dut', 'compare', 'log'],
          program: [`INPUT_LEVEL ${dataPin}=${drive}`, 'PATTERN parallel_load, SR=1, PE=0', `EXPECT ${pin}=${expected}`],
        }
      },
    }
    return [task1, task2]
  },
}

/* =====================================================================
   05 漏电与电源电流
   ===================================================================== */

const currentLesson: Lesson = {
  id: 'current',
  no: '06',
  title: loc('漏电与电源电流', 'Leakage and supply current'),
  goal: loc('信号脚用 PMU，VCC 用 DPS；先隔离，再量测。', 'PMU on signal pins, DPS on VCC: isolate before measuring.'),
  brief: loc(
    '功能通过只说明逻辑对。IIH / IIL 看输入漏电，ICC 看电源电流，量测路径和条件都不能混。',
    'A functional pass only proves logic. IIH/IIL look at input leakage, ICC at supply current, and neither tolerates a mixed-up measurement path.',
  ),
  bullets: [
    loc('IIL 是负电流，限值是带符号的下限', 'IIL is negative; its limit is a signed lower bound'),
    loc('测漏电前必须隔离被测脚 Driver', 'Isolate the measured-pin driver before leakage tests'),
    loc('ICC 用 DPS 读，Comparator 读不了电流', 'Read ICC with the DPS; a comparator cannot measure current'),
  ],
  tasks(variant) {
    const high = variant % 2 === 0
    const pin = at(['A', 'B', 'C', 'D'], variant)
    const param = high ? 'IIH' : 'IIL'
    const force = high ? '2.7 V' : '0.4 V'
    const sample = at([12, -290, 26, -460], variant)
    const verdict = high ? (sample <= 20 ? 'pass' : 'fail') : sample >= -400 ? 'pass' : 'fail'
    const task1: Task = {
      code: `W5-0${variant + 1}`,
      title: loc(`${param}：先隔离 Driver，再量电流`, `${param}: isolate the driver first`),
      scene: loc(
        `功能向量已通过。现在单独检查 ${pin} 的 ${param}：VCC=5.25 V，输入 ${force}。模拟量测值是 ${sample} µA。`,
        `The functional pattern passes. Now check ${param} on ${pin} at VCC=5.25 V with ${force} applied. The simulated reading is ${sample} µA.`,
      ),
      spec: {
        title: loc('电特性', 'Electrical characteristics'),
        rows: [
          { k: 'IIH', v: '20 µA MAX @ VIH 2.7 V' },
          { k: 'IIL', v: '−0.4 mA MAX @ VIL 0.4 V' },
          { k: 'VCC', v: '5.25 V (worst case)' },
        ],
        note: loc('电流以流入 DUT 为正；IIL 的负值表示电流流出 DUT。', 'Current into the DUT is positive; a negative IIL flows out of the DUT.'),
      },
      fields: [
        field('mode', loc('PMU 模式', 'PMU mode'), [opt('fvmi', loc('FVMI：强制电压、量电流', 'FVMI: force voltage, measure current')), opt('fimv', loc('FIMV：强制电流、量电压', 'FIMV: force current, measure voltage'))]),
        field('isolate', loc('被测脚 Driver', 'Driver on measured pin'), [opt('off', loc('隔离', 'Isolate')), opt('on', loc('保持驱动', 'Keep driving'))]),
        field('force', loc('强制电压', 'Forced voltage'), ['0.4 V', '2.7 V'].map((value) => opt(value, loc(value, value)))),
        field('verdict', loc('漏电结论', 'Leakage verdict'), [opt('pass', loc('通过', 'Pass')), opt('fail', loc('失效', 'Fail'))]),
      ],
      answer: { mode: 'fvmi', isolate: 'off', force, verdict },
      explanation: cat(
        loc(
          `隔离被测脚 Driver，PMU 设 FVMI，强制 ${force}，等稳定后读 ${sample} µA。`,
          `Isolate the measured-pin driver, set the PMU to FVMI, force ${force}, settle, and read ${sample} µA. `,
        ),
        high
          ? loc(`IIH 是正电流，20 µA 是上限；${sample} µA `, `IIH is positive with a 20 µA ceiling; ${sample} µA `)
          : loc(`IIL 是负电流，−400 µA 是下限；${sample} µA `, `IIL is negative with a −400 µA floor; ${sample} µA `),
        verdict === 'pass'
          ? high
            ? loc('未超过上限。', 'stays under it.')
            : loc('没有低于下限。', 'stays above it.')
          : high
            ? loc('超过 20 µA，判失效。', 'exceeds 20 µA and fails.')
            : loc('低于 −400 µA，判失效；不能把它和正电流上限混为一谈。', 'falls below −400 µA and fails; do not confuse it with a positive ceiling.'),
        loc(' 功能通过不代表漏电合格。', ' A functional pass does not qualify leakage.'),
      ),
      source: 'SN74LS163A · Electrical characteristics',
      program: [
        `LEAKAGE ${pin}, ${param}, VCC=5.25 V`,
        'ISOLATE DRIVER',
        `PMU FVMI ${force}, LIMIT ${high ? '≤ 20 µA' : '≥ −400 µA'}`,
      ],
      run(draft) {
        const valid = draft.mode === 'fvmi' && draft.isolate === 'off' && draft.force === force
        const solved = valid && draft.verdict === verdict
        return {
          solved,
          note: valid ? undefined : loc('Driver 未隔离或 PMU 模式不对，漏电读数无效。', 'The driver is not isolated or the PMU mode is wrong; the leakage reading is invalid.'),
          readings: valid
            ? [
                { label: loc('量测电流', 'Measured current'), value: `${sample} µA` },
                { label: loc('限值', 'Limit'), value: high ? '≤ 20 µA' : '≥ −400 µA' },
                { label: loc('结论', 'Verdict'), value: verdict === 'pass' ? 'PASS' : 'FAIL' },
              ]
            : [{ label: loc('量测电流', 'Measured current'), value: '—' }],
          gauge: valid
            ? high
              ? { label: loc('IIH', 'IIH'), min: 0, max: 40, window: [0, 20], value: sample, unit: 'µA' }
              : { label: loc('IIL', 'IIL'), min: -500, max: 0, window: [-400, 0], value: sample, unit: 'µA' }
            : undefined,
          path: ['dps', 'pattern', 'dut', 'pmu', 'log'],
          program: [`LEAKAGE ${pin}, ${param}`, 'ISOLATE DRIVER', `PMU FVMI ${force}`],
        }
      },
    }

    const state = at([1, 2, 4, 8], variant)
    const icc = at([28.4, 34.2, 29.1, 26.8], variant)
    const iccVerdict = icc <= 32 ? 'pass' : 'fail'
    const task2: Task = {
      code: `W5-0${variant + 5}`,
      title: loc('ICC：静态与切换条件不要混测', 'ICC: keep static and switching separate'),
      scene: loc(
        `工单要求静态保持 Q=${hex(state)}、无输出负载，稳定后读 VCC 电流。模拟读数是 ${icc} mA，原厂上限 32 mA。`,
        `The ticket requires a static Q=${hex(state)} with no output load, then a settled VCC current. The simulated reading is ${icc} mA against the 32 mA datasheet ceiling.`,
      ),
      spec: {
        title: loc('电源电流', 'Supply current'),
        rows: [
          { k: 'ICC', v: '32 mA MAX' },
          { k: 'VCC', v: '5.25 V' },
          { k: loc('条件', 'Condition'), v: 'static, no output load' },
        ],
        note: loc('连续计数会把动态电流一起测进来，不能直接对照静态上限。', 'Continuous counting adds dynamic current and cannot be compared with the static ceiling.'),
      },
      fields: [
        field('pattern', loc('向量用途', 'Pattern use'), [opt('hold', loc('预置后保持', 'Precondition, then hold')), opt('run', loc('连续计数', 'Keep counting'))]),
        field('measure', loc('读数资源', 'Measurement resource'), [opt('dps', loc('DPS', 'DPS')), opt('compare', loc('Comparator', 'Comparator')), opt('pmu', loc('PMU', 'PMU'))]),
        field('verdict', loc('工程结论', 'Verdict'), [opt('pass', loc('通过', 'Pass')), opt('fail', loc('失效', 'Fail'))]),
      ],
      answer: { pattern: 'hold', measure: 'dps', verdict: iccVerdict },
      explanation: cat(
        loc(
          `先装载 Q=${hex(state)}，再关闭计数保持静态，等电流稳定，用 DPS 读 ${icc} mA，和 32 mA 上限比较：`,
          `Load Q=${hex(state)}, disable counting, wait for settling, then read ${icc} mA from the DPS and compare with 32 mA: `,
        ),
        iccVerdict === 'pass' ? loc('通过。', 'pass.') : loc('超限，判失效。', 'over the limit, fail.'),
        loc(
          ' Comparator 只判逻辑，不能测电流；连续计数时读数会叠加动态电流，不能套静态 ICC 上限。LS163 没有输出使能，也就不存在 IOZ 测试。',
          ' A comparator judges logic and cannot measure current. Counting continuously adds dynamic current, so the static ICC ceiling does not apply. The LS163 has no output enable, so there is no IOZ test.',
        ),
      ),
      source: 'SN74LS163A · Electrical characteristics',
      program: [
        `PRECONDITION Q=${hex(state)}, COUNT INHIBITED`,
        'OUTPUT_LOAD OFF, SETTLE',
        'DPS READ ICC, LIMIT 32 mA',
      ],
      run(draft) {
        const staticValid = draft.pattern === 'hold'
        const measured = draft.measure === 'dps' ? (staticValid ? icc : icc + 6.5) : null
        const solved = draft.pattern === 'hold' && draft.measure === 'dps' && draft.verdict === iccVerdict
        return {
          solved,
          note: measured === null
            ? loc('Comparator 或 PMU 不在 VCC 路径上，读不到 ICC。', 'The comparator or PMU is not on the VCC path and cannot read ICC.')
            : staticValid
              ? undefined
              : loc('向量仍在计数，读数是动态电流，不能对照静态 ICC 上限。', 'The pattern is still counting; this is dynamic current and cannot be compared with the static ceiling.'),
          readings: [
            { label: loc('ICC 读数', 'ICC reading'), value: measured === null ? '—' : `${measured.toFixed(1)} mA` },
            { label: loc('条件', 'Condition'), value: staticValid ? 'static hold' : 'switching' },
            { label: loc('限值', 'Limit'), value: '≤ 32 mA' },
          ],
          gauge: measured === null ? undefined : { label: loc('ICC', 'ICC'), min: 0, max: 45, window: [0, 32], value: measured, unit: 'mA' },
          path: ['pattern', 'driver', 'dut', 'dps', 'log'],
          program: [`PRECONDITION Q=${hex(state)}`, `PATTERN ${staticValid ? 'HOLD' : 'RUN'}`, 'DPS READ ICC'],
        }
      },
    }
    return [task1, task2]
  },
}

/* =====================================================================
   06 AC 传播延时
   ===================================================================== */

const delayLesson: Lesson = {
  id: 'delay',
  no: '07',
  title: loc('传播延时', 'Propagation delay'),
  goal: loc('测 CLK→Q 的 tPLH / tPHL，把参考点、负载和 strobe 一起写进程序。', 'Measure CLK-to-Q tPLH/tPHL with the reference, load and strobe documented.'),
  brief: loc(
    'AC 测试不是“看一眼波形”。参考电平、负载网络、观察边沿和采样时刻，少一项都不能判。',
    'AC testing is not a glance at a waveform. Reference level, load network, observed edge and sample time are all part of the condition.',
  ),
  bullets: [
    loc('tPLH 看输出上升沿，tPHL 看下降沿', 'tPLH watches the rising output; tPHL the falling output'),
    loc('原厂 AC 条件：CL = 15 pF，RL = 2 kΩ', 'Datasheet AC conditions: CL = 15 pF, RL = 2 kΩ'),
    loc('定点 Strobe 只回答“到点有没有翻转”', 'A fixed strobe only answers whether the output switched by then'),
  ],
  tasks(variant) {
    const rising = variant % 2 === 0
    const pin = at(['Q0', 'Q1', 'Q2', 'Q3'], variant)
    const param = rising ? 'tPLH' : 'tPHL'
    const limit = rising ? 24 : 27
    const crossing = at([23, 31, 38, 42], variant)
    const delay = crossing - 10
    const verdict = delay <= limit ? 'pass' : 'fail'
    const strobe = `${10 + limit} ns`
    const task1: Task = {
      code: `W6-0${variant + 1}`,
      title: loc(`定点筛选 ${param}`, `Go/no-go screen for ${param}`),
      scene: loc(
        `CLK 在 10 ns 上升，${pin} 的模拟波形在 ${crossing} ns 过 1.3 V。按原厂 AC 条件配好负载和参考点，再把 Strobe 放在 ${limit} ns 的限值处。`,
        `CLK rises at 10 ns and the simulated ${pin} crosses 1.3 V at ${crossing} ns. Set the datasheet AC load and reference, then place the strobe at the ${limit} ns limit.`,
      ),
      spec: {
        title: loc('开关特性', 'Switching characteristics'),
        rows: [
          { k: param, v: `${limit} ns MAX` },
          { k: 'CL', v: '15 pF' },
          { k: 'RL', v: '2 kΩ' },
          { k: loc('参考', 'Reference'), v: '1.3 V' },
        ],
        note: loc('1.3 V 是 LS 系列的开关阈值；R/C 网络模拟原厂负载。', '1.3 V is the LS-family switching threshold; the R/C network emulates the datasheet load.'),
      },
      fields: [
        field('edge', loc('观察边沿', 'Observed edge'), [opt('rise', loc('输出上升沿', 'Rising output')), opt('fall', loc('输出下降沿', 'Falling output'))]),
        field('ref', loc('时序参考电平', 'Timing reference'), ['1.3 V', '2.7 V'].map((value) => opt(value, loc(value, value)))),
        field('load', loc('输出负载', 'Output load'), [opt('rc', loc('R/C 网络（15 pF ∥ 2 kΩ）', 'R/C network (15 pF ∥ 2 kΩ)')), opt('dc', loc('DC 有源负载代替', 'Substitute DC active load'))]),
        field('strobe', loc('Strobe 绝对时刻', 'Absolute strobe'), [`${limit} ns`, strobe, `${10 + limit + 10} ns`].map((value) => opt(value, loc(value, value)))),
        field('verdict', loc('定点结论', 'Screen verdict'), [opt('pass', loc('通过', 'Pass')), opt('fail', loc('失效', 'Fail'))]),
      ],
      answer: { edge: rising ? 'rise' : 'fall', ref: '1.3 V', load: 'rc', strobe, verdict },
      explanation: cat(
        loc(`${param} 是`, `${param} is the `),
        rising ? loc('输出由低到高', 'low-to-high') : loc('输出由高到低', 'high-to-low'),
        loc(
          `的传播延时，限值 ${limit} ns。Strobe 放在 CLK + ${limit} = ${strobe}；输出在 ${crossing} ns 过 1.3 V，延时 ${delay} ns，`,
          ` propagation delay with a ${limit} ns limit. Put the strobe at CLK + ${limit} = ${strobe}; the output crosses 1.3 V at ${crossing} ns, so the delay is ${delay} ns, `,
        ),
        verdict === 'pass' ? loc('在限值内。', 'inside the limit.') : loc('超过限值，判失效。', 'over the limit and failing.'),
        loc(
          ' 定点筛选只回答“到点有没有翻转”，不等于完整测出延时；参考点或负载换掉，结论就不成立。',
          ' A fixed strobe only says whether the output switched by then; it does not measure the delay. Change the reference or load and the verdict no longer holds.',
        ),
      ),
      source: 'SN74LS163A · Switching characteristics',
      program: [
        `AC_SCREEN CLK→${pin}, ${param}`,
        `LOAD 15 pF ∥ 2 kΩ, REF 1.3 V`,
        `COMPARE at ${strobe}`,
      ],
      run(draft) {
        const conditions = draft.ref === '1.3 V' && draft.load === 'rc'
        const solved = conditions && draft.edge === (rising ? 'rise' : 'fall') && draft.strobe === strobe && draft.verdict === verdict
        return {
          solved,
          note: conditions ? undefined : loc('参考电平或负载不符合 AC 条件，波形不能用于判定。', 'The reference or load does not match the AC conditions; the waveform cannot be used.'),
          readings: [
            { label: loc('观察边沿', 'Observed edge'), value: rising ? 'rising' : 'falling' },
            { label: loc('过阈值时刻', 'Threshold crossing'), value: conditions ? `${crossing} ns` : '—' },
            { label: loc('限值', 'Limit'), value: `${limit} ns MAX` },
            { label: loc('Strobe', 'Strobe'), value: draft.strobe ?? '—' },
          ],
          traces: conditions
            ? [
                clockTrace([10]),
                { name: pin, edges: [[0, !rising], [crossing, rising]] },
              ]
            : [clockTrace([10])],
          span: 55,
          cursor: Number.parseFloat(draft.strobe ?? '0'),
          path: ['pattern', 'timing', 'driver', 'dut', 'load', 'compare', 'log'],
          program: [`AC_SCREEN CLK→${pin}, ${param}`, `LOAD ${draft.load === 'rc' ? '15 pF ∥ 2 kΩ' : 'DC active load'}`, `COMPARE at ${draft.strobe ?? '—'}`],
        }
      },
    }

    const searchCross = at([25, 29, 33, 26], variant)
    const searchDelay = searchCross - 10
    const task2: Task = {
      code: `W6-0${variant + 5}`,
      title: loc('移动 Strobe，读出延时', 'Move the strobe to read the delay'),
      scene: loc(
        `二分搜索已经把转换夹住：${searchCross - 4} ns 仍是旧值，${searchCross + 4} ns 已是新值。选择下一次探针和延时算法。`,
        `The binary search has bracketed the transition: still old at ${searchCross - 4} ns and already new at ${searchCross + 4} ns. Choose the next probe and the delay formula.`,
      ),
      spec: {
        title: loc('延时定义', 'Delay definition'),
        rows: [
          { k: 'tpd', v: 'TQ − TCLK' },
          { k: 'CLK', v: '10 ns' },
          { k: loc('区间', 'Bracket'), v: `${searchCross - 4} … ${searchCross + 4} ns` },
        ],
        note: loc('缩小区间直到测试机的时间分辨率。', 'Narrow the bracket to the tester resolution.'),
      },
      fields: [
        field('probe', loc('下一次 Strobe', 'Next strobe'), [`${searchCross - 2} ns`, `${searchCross} ns`, `${searchCross + 2} ns`].map((value) => opt(value, loc(value, value)))),
        field('formula', loc('延时算法', 'Delay formula'), [opt('q-c', loc('TQ − TCLK', 'TQ − TCLK')), opt('c-q', loc('TCLK − TQ', 'TCLK − TQ')), opt('q', loc('TQ', 'TQ'))]),
        field('time', loc('本例延时', 'This delay'), [`${searchDelay} ns`, `${searchCross} ns`, `${searchDelay + 4} ns`].map((value) => opt(value, loc(value, value)))),
      ],
      answer: { probe: `${searchCross} ns`, formula: 'q-c', time: `${searchDelay} ns` },
      explanation: loc(
        `下一次探针取区间中点 ${searchCross} ns；读到新值就把旧边界上移，读到旧值就把新边界下移，直到达到测试机分辨率。延时是输出过阈值时刻减时钟过阈值时刻：${searchCross} − 10 = ${searchDelay} ns。真实测试报告的是边界或区间，不是一个无限精度的数。`,
        `Probe the midpoint ${searchCross} ns. A new value moves the old boundary up; an old value moves the new boundary down, until the tester resolution is reached. Delay is output crossing minus clock crossing: ${searchCross} − 10 = ${searchDelay} ns. Real testers report a boundary or interval, not infinite precision.`,
      ),
      source: 'SN74LS163A · Switching characteristics; ATE strobe search',
      program: ['SEARCH_STROBE old/new bracket', 'REPORT tpd = TQ − TCLK'],
      run(draft) {
        const probe = Number.parseFloat(draft.probe ?? '0')
        const solved = draft.probe === `${searchCross} ns` && draft.formula === 'q-c' && draft.time === `${searchDelay} ns`
        return {
          solved,
          note: solved ? undefined : FAIL_NOTE,
          readings: [
            { label: loc('本次探针', 'This probe'), value: draft.probe ?? '—' },
            { label: loc('探针结果', 'Probe result'), value: probe >= searchCross ? 'NEW' : 'OLD' },
            { label: loc('时钟参考', 'Clock reference'), value: '10 ns' },
          ],
          traces: [
            clockTrace([10]),
            { name: pin, edges: [[0, !rising], [searchCross, rising]] },
          ],
          span: 45,
          cursor: probe,
          path: ['pattern', 'timing', 'driver', 'dut', 'compare', 'log'],
          program: ['SEARCH_STROBE old/new bracket', 'REPORT tpd = TQ − TCLK'],
        }
      },
    }
    return [task1, task2]
  },
}

/* =====================================================================
   07 时序裕量
   ===================================================================== */

const marginLesson: Lesson = {
  id: 'margin',
  no: '08',
  title: loc('时序裕量', 'Timing margin'),
  goal: loc('读 Setup / Hold，分清频率与脉宽两个约束。', 'Read setup and hold, and separate frequency from pulse width.'),
  brief: loc(
    '时序测试一次只移动一个边沿。频率够、脉宽不够，器件照样不满足工单；Shmoo 就是把两个约束画在同一张图上。',
    'Move one edge at a time. Enough frequency with too little pulse width still fails the ticket; a Shmoo puts both constraints on one map.',
  ),
  bullets: [
    loc('Setup 看时钟前的数据边沿，Hold 看时钟后的边沿', 'Setup watches the pre-clock data edge; hold the post-clock edge'),
    loc('f = 1000 / 周期(ns)，单位 MHz', 'f = 1000 / period(ns) in MHz'),
    loc('低脉宽 = 周期 − 高脉宽', 'Low width = period − high width'),
  ],
  tasks(variant) {
    const clock = 30
    const before = at([20, 22, 18, 25], variant)
    const after = at([4, 2, 1, 5], variant)
    const verdict = before >= 20 && after >= 3 ? 'pass' : 'fail'
    const task1: Task = {
      code: `W7-0${variant + 1}`,
      title: loc('分别读 Setup 与 Hold', 'Read setup and hold separately'),
      scene: loc(
        `数据在 ${clock - before} ns 稳定，CLK 在 ${clock} ns 上升，数据在 ${clock + after} ns 改变。算出两个裕量，并选出测 Setup 时要移动的边沿。`,
        `Data is stable at ${clock - before} ns, CLK rises at ${clock} ns, and data changes at ${clock + after} ns. Compute both windows and choose the edge to move for setup.`,
      ),
      spec: {
        title: loc('时序条件', 'Timing conditions'),
        rows: [
          { k: 'tsu', v: '20 ns MIN' },
          { k: 'th', v: '3 ns MIN' },
          { k: 'CLK', v: `${clock} ns` },
        ],
        note: loc('一次只移动一个数据边沿，另一个边沿留足裕量。', 'Move one data edge at a time and leave margin on the other.'),
      },
      fields: [
        field('setup', loc('Setup 时间', 'Setup interval'), [`${after} ns`, `${before} ns`, `${before + after} ns`].map((value) => opt(value, loc(value, value)))),
        field('hold', loc('Hold 时间', 'Hold interval'), [`${before} ns`, `${after} ns`, `${before + after} ns`].map((value) => opt(value, loc(value, value)))),
        field('edge', loc('测 Setup 时移动', 'Edge to move for setup'), [opt('pre', loc('时钟前的数据边沿', 'Pre-clock data edge')), opt('post', loc('时钟后的数据边沿', 'Post-clock data edge'))]),
        field('verdict', loc('本例结论', 'Verdict'), [opt('pass', loc('通过', 'Pass')), opt('fail', loc('失效', 'Fail'))]),
      ],
      answer: { setup: `${before} ns`, hold: `${after} ns`, edge: 'pre', verdict },
      explanation: cat(
        loc(
          `Setup = ${clock} − ${clock - before} = ${before} ns，Hold = ${clock + after} − ${clock} = ${after} ns。测 Setup 时把时钟前的数据边沿往时钟靠，保持后沿不动；测 Hold 则移动后沿。本例 ${before} ns / ${after} ns `,
          `Setup = ${clock} − ${clock - before} = ${before} ns. Hold = ${clock + after} − ${clock} = ${after} ns. Sweep the pre-clock data edge for setup while the other edge stays put; do the reverse for hold. This case gives ${before} ns / ${after} ns, `,
        ),
        verdict === 'pass'
          ? loc('满足 20 ns / 3 ns。', 'meeting 20 ns / 3 ns.')
          : loc('至少一项低于 20 ns / 3 ns，判失效。', 'missing at least one of 20 ns / 3 ns, so it fails.'),
        loc(' 一个边沿只测到一条路径的边界。', ' One edge only qualifies one path.'),
      ),
      source: 'SN74LS163A · Switching characteristics (setup / hold)',
      program: [
        `SEARCH_SETUP pre-CLK edge, other edge fixed`,
        `SEARCH_HOLD post-CLK edge, other edge fixed`,
      ],
      run(draft) {
        const solved = draft.setup === `${before} ns` && draft.hold === `${after} ns` && draft.edge === 'pre' && draft.verdict === verdict
        const stableAt = Math.max(0, clock - before)
        const dataEdges: Array<readonly [number, boolean]> = [[0, stableAt === 0]]
        if (stableAt > 0) dataEdges.push([stableAt, true])
        dataEdges.push([clock + after, false])
        return {
          solved,
          note: solved ? undefined : FAIL_NOTE,
          readings: [
            { label: loc('数据稳定', 'Data stable'), value: `${stableAt} ns` },
            { label: loc('时钟上升', 'Clock rise'), value: `${clock} ns` },
            { label: loc('数据改变', 'Data change'), value: `${clock + after} ns` },
          ],
          traces: [clockTrace([clock]), { name: 'DATA', edges: dataEdges }],
          span: 45,
          marks: solved
            ? [
                { from: stableAt, to: clock, label: `setup ${before} ns` },
                { from: clock, to: clock + after, label: `hold ${after} ns` },
              ]
            : undefined,
          path: ['pattern', 'timing', 'driver', 'dut', 'compare', 'log'],
          program: ['SEARCH_SETUP move pre-CLK edge', 'SEARCH_HOLD move post-CLK edge'],
        }
      },
    }

    const period = at([40, 50, 40, 40], variant)
    const high = at([15, 20, 25, 14], variant)
    const low = period - high
    const mhz = 1000 / period
    const verdict2 = mhz >= 25 && low >= 25 ? 'pass' : 'fail'
    const shmoo: Shmoo = {
      xLabel: loc('高脉宽 (ns)', 'High width (ns)'),
      yLabel: loc('周期 (ns)', 'Period (ns)'),
      x: ['5', '10', '15', '20', '25'],
      y: ['30', '40', '50'],
      cells: ['30', '40', '50'].map((p) =>
        ['5', '10', '15', '20', '25'].map((h) => {
          const periodValue = Number(p)
          const highValue = Number(h)
          return 1000 / periodValue >= 25 && Math.min(highValue, periodValue - highValue) >= 25
        }),
      ),
    }
    const task2: Task = {
      code: `W7-0${variant + 5}`,
      title: loc('频率与脉宽，必须同时满足', 'Frequency and pulse width must both pass'),
      scene: loc(
        `工单要求至少 25 MHz，且 CLK 低脉宽至少 25 ns。候选设置：周期 ${period} ns、高脉宽 ${high} ns。判断它是否覆盖工单。`,
        `The ticket requires at least 25 MHz and a CLK low width of at least 25 ns. Candidate: ${period} ns period with a ${high} ns high width. Does it cover the ticket?`,
      ),
      spec: {
        title: loc('工单要求', 'Ticket requirements'),
        rows: [
          { k: 'f', v: '≥ 25 MHz' },
          { k: 'tW low', v: '≥ 25 ns' },
          { k: loc('换算', 'Convert'), v: 'f = 1000 / period(ns)' },
        ],
        note: loc('频率和脉宽是两个独立约束，不能互相替代。', 'Frequency and pulse width are independent constraints.'),
      },
      fields: [
        field('rate', loc('实际频率', 'Actual frequency'), ['20 MHz', '25 MHz', '33 MHz'].map((value) => opt(value, loc(value, value)))),
        field('width', loc('CLK 低脉宽', 'CLK low width'), [`${low} ns`, `${high} ns`, `${period} ns`].map((value) => opt(value, loc(value, value)))),
        field('verdict', loc('是否覆盖工单', 'Ticket coverage'), [opt('pass', loc('通过', 'Pass')), opt('fail', loc('失效', 'Fail'))]),
      ],
      answer: { rate: `${mhz} MHz`, width: `${low} ns`, verdict: verdict2 },
      explanation: cat(
        loc(
          `f = 1000 / ${period} = ${mhz} MHz；低脉宽 = ${period} − ${high} = ${low} ns。`,
          `f = 1000 / ${period} = ${mhz} MHz and low = ${period} − ${high} = ${low} ns. `,
        ),
        verdict2 === 'pass'
          ? loc('两项都满足，工单覆盖。', 'Both constraints pass.')
          : mhz < 25
            ? loc('频率没到 25 MHz，脉宽再宽也不覆盖。', 'The rate never reaches 25 MHz; wider pulses do not help.')
            : loc('频率够，但低脉宽不足 25 ns，仍然不覆盖。', 'The rate is fine but the low width is under 25 ns, so it still fails.'),
        loc(
          ' 25 MHz 可以用 25 ns 低 + 15 ns 高的波形实现；Shmoo 的通过区域由两个约束共同切出来。',
          ' A 25 MHz clock can use 25 ns low and 15 ns high; the Shmoo pass region is cut by both constraints.',
        ),
      ),
      source: 'SN74LS163A · fmax / clock pulse width',
      program: [`CLOCK period=${period} ns, high=${high} ns`, 'CHECK f ≥ 25 MHz AND tW low ≥ 25 ns'],
      run(draft) {
        const solved = draft.rate === `${mhz} MHz` && draft.width === `${low} ns` && draft.verdict === verdict2
        return {
          solved,
          note: solved ? undefined : FAIL_NOTE,
          readings: [
            { label: loc('周期', 'Period'), value: `${period} ns` },
            { label: loc('高脉宽', 'High width'), value: `${high} ns` },
            { label: loc('低脉宽', 'Low width'), value: `${low} ns` },
            { label: loc('频率', 'Frequency'), value: `${mhz} MHz` },
          ],
          shmoo: solved ? shmoo : undefined,
          path: ['pattern', 'timing', 'driver', 'dut', 'compare', 'log'],
          program: [`CLOCK period=${period} ns, high=${high} ns`, 'CHECK f ≥ 25 MHz AND tW low ≥ 25 ns'],
        }
      },
    }
    return [task1, task2]
  },
}

/* =====================================================================
   08 测试流程与分箱
   ===================================================================== */

const flowLesson: Lesson = {
  id: 'flow',
  no: '09',
  title: loc('流程与分箱', 'Flow and bins'),
  goal: loc('把失效和配置错误分开，读 Datalog 落到正确的 Bin。', 'Separate device failures from setup errors and bin the datalog correctly.'),
  brief: loc(
    '量产测试的最后一公里：顺序、复测和分箱。把“芯片坏了”和“程序配错了”混在一起，良率数据就废了。',
    'The last mile of production test: order, retest and bins. Mixing a bad device with a bad setup corrupts yield data.',
  ),
  bullets: [
    loc('先接触、再上电、先宽松功能、后 DC / AC', 'Contact, power, gross functional, then DC / AC'),
    loc('配置无效进 RETEST，不算器件失效', 'Invalid setup goes to RETEST, not device fallout'),
    loc('先看条件和单位，再判规格方向', 'Check conditions and units before the limit'),
  ],
  tasks(variant) {
    const task1: Task = {
      code: `W8-0${variant + 1}`,
      title: loc('排出有依赖关系的测试流程', 'Order a dependency-aware flow'),
      scene: loc(
        '接触已确认。接下来要跑依赖预置状态的 DC 和 AC。为这条教学流程选顺序、无效配置的去向和断电时机。',
        'Contact is confirmed. Next are state-dependent DC and AC tests. Choose the teaching flow, the route for an invalid setup, and when to power down.',
      ),
      spec: {
        title: loc('流程原则', 'Flow principles'),
        rows: [
          { k: '1', v: 'open/short' },
          { k: '2', v: 'power + gross functional' },
          { k: '3', v: 'DC, then AC' },
          { k: '4', v: 'safe power-down' },
        ],
        note: loc('真实量产可以按硬件和风险调整，但不能违背依赖。', 'Production flows can vary with hardware and risk, but dependencies remain.'),
      },
      fields: [
        field('order', loc('测试顺序', 'Flow order'), [
          opt('os', loc('O/S → Power → Functional → DC → AC', 'O/S → Power → Functional → DC → AC')),
          opt('dc', loc('DC → AC → Power → O/S', 'DC → AC → Power → O/S')),
          opt('ac', loc('AC → O/S → DC → Functional', 'AC → O/S → DC → Functional')),
        ]),
        field('invalid', loc('配置异常去向', 'Invalid setup route'), [opt('retest', loc('RETEST', 'RETEST')), opt('dcfail', loc('DC_FAIL', 'DC_FAIL')), opt('pass', loc('PASS', 'PASS'))]),
        field('power', loc('断电时机', 'Power-down'), [opt('after', loc('全部测试之后', 'After all tests')), opt('beforeac', loc('AC 之前', 'Before AC')), opt('never', loc('不断电', 'Never'))]),
      ],
      answer: { order: 'os', invalid: 'retest', power: 'after' },
      explanation: loc(
        '先开短路确认接触，再上电做宽松功能，验证 Pattern 能可靠预置状态，然后跑依赖状态的 DC 和 AC，最后安全断电。配置无效时读数不可信，进 RETEST，既不能算器件失效，也不能当 PASS 放行。',
        'Check continuity, power up, run a relaxed functional pattern to prove the state can be set, then run state-dependent DC and AC, and power down safely. Invalid readings go to RETEST: they are neither device fallout nor a pass.',
      ),
      source: 'Training deck · Test flow and bins',
      program: [
        'FLOW O/S → power → gross functional → DC → AC',
        'IF INVALID SETUP → RETEST',
        'POWER DOWN AFTER ALL TESTS',
      ],
      run(draft) {
        const solved = draft.order === 'os' && draft.invalid === 'retest' && draft.power === 'after'
        return {
          solved,
          note: solved ? undefined : FAIL_NOTE,
          readings: [
            { label: loc('流程', 'Flow'), value: draft.order === 'os' ? 'O/S → Power → Functional → DC → AC' : '—' },
            { label: loc('无效配置', 'Invalid setup'), value: draft.invalid === 'retest' ? 'RETEST' : '—' },
            { label: loc('断电', 'Power-down'), value: draft.power === 'after' ? 'after all tests' : '—' },
          ],
          path: ['dps', 'pmu', 'pattern', 'driver', 'dut', 'compare', 'log'],
          program: ['FLOW O/S → power → gross functional → DC → AC', 'IF INVALID SETUP → RETEST'],
        }
      },
    }

    const cases = [
      {
        name: 'VOH', data: '2.55 V', cond: 'IOH = 0 mA', value: 'invalid' as const, bin: 'RETEST',
        zh: '没接规定负载，条件无效。先改程序复测，不能归为器件 DC 失效。',
        en: 'The specified load was omitted, so the condition is invalid. Fix the program and retest; this is not device fallout.',
      },
      {
        name: 'IIL', data: '−460 µA', cond: 'VCC 5.25 V · VIL 0.4 V', value: 'fail' as const, bin: 'DC_FAIL',
        zh: '条件正确，但 −460 µA 低于 −400 µA 下限，是 DC 失效。',
        en: 'The conditions are valid but −460 µA is below the −400 µA floor: DC failure.',
      },
      {
        name: 'tPLH', data: '28 ns', cond: 'CL 15 pF · RL 2 kΩ', value: 'fail' as const, bin: 'AC_FAIL',
        zh: '条件正确，28 ns 超过 24 ns 上限，是 AC 失效。',
        en: 'The conditions are valid and 28 ns exceeds the 24 ns limit: AC failure.',
      },
      {
        name: 'VOL', data: '0.41 V', cond: 'IOL 8 mA · VCC 4.75 V', value: 'pass' as const, bin: 'PASS',
        zh: '条件正确，0.41 V 低于 0.5 V 上限；其余项目都通过才进 PASS。',
        en: 'The conditions are valid and 0.41 V is under the 0.5 V ceiling. Enter PASS only if every other item passes.',
      },
    ]
    const item = at(cases, variant)
    const task2: Task = {
      code: `W8-0${variant + 5}`,
      title: loc('读 Datalog，落到正确的 Bin', 'Read the datalog and pick a bin'),
      scene: loc(
        `其他项目都已通过。这一行是 ${item.name} = ${item.data}，条件 ${item.cond}。先判条件是否有效，再选最终去向。`,
        `Every other item passed. This row is ${item.name} = ${item.data} with ${item.cond}. Check whether the condition is valid, then choose the disposition.`,
      ),
      spec: {
        title: loc('判定顺序', 'Decision order'),
        rows: [
          { k: '1', v: 'conditions + units' },
          { k: '2', v: 'limit direction' },
          { k: '3', v: 'bin' },
        ],
        note: loc('条件无效 → RETEST；条件有效再看规格。', 'Invalid condition → RETEST; valid condition → apply the limit.'),
      },
      fields: [
        field('verdict', loc('本行结论', 'Row verdict'), [opt('pass', loc('通过', 'Pass')), opt('fail', loc('失效', 'Fail')), opt('invalid', loc('条件无效', 'Invalid setup'))]),
        field('bin', loc('最终去向', 'Disposition'), [opt('PASS', loc('PASS', 'PASS')), opt('DC_FAIL', loc('DC_FAIL', 'DC_FAIL')), opt('AC_FAIL', loc('AC_FAIL', 'AC_FAIL')), opt('RETEST', loc('RETEST', 'RETEST'))]),
      ],
      answer: { verdict: item.value, bin: item.bin },
      explanation: loc(item.zh, item.en),
      source: 'SN74LS163A · Electrical / switching characteristics; bin rules',
      program: ['DATALOG condition, value, unit, limit, pin, vector', 'BIN PASS / DC_FAIL / AC_FAIL / RETEST'],
      run(draft) {
        const solved = draft.verdict === item.value && draft.bin === item.bin
        return {
          solved,
          note: solved ? undefined : FAIL_NOTE,
          readings: [
            { label: loc('参数', 'Parameter'), value: item.name },
            { label: loc('读数', 'Reading'), value: item.data },
            { label: loc('条件', 'Conditions'), value: item.cond },
            { label: loc('你的去向', 'Your disposition'), value: draft.bin ?? '—' },
          ],
          path: ['compare', 'pmu', 'log'],
          program: ['DATALOG condition, value, unit, limit', 'BIN PASS / DC_FAIL / AC_FAIL / RETEST'],
        }
      },
    }
    return [task1, task2]
  },
}

export const LESSONS: Record<LevelId, Lesson> = {
  spec: specLesson,
  bench: benchLesson,
  patternBuild: patternBuildLesson,
  pattern: patternLesson,
  levels: levelsLesson,
  current: currentLesson,
  delay: delayLesson,
  margin: marginLesson,
  flow: flowLesson,
}

export const DATASHEET_URL = 'https://www.ti.com/lit/gpn/sn74ls163a'
export const COURSE_NAME = loc('LS163A 测试程序实战', 'LS163A test-program lab')
