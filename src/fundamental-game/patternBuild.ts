import { loc, type LText } from '../i18n/locale'
import type { Lesson, Reading, Task } from './content'
import { carryOut, counterStep, hex } from './model'

export const PATTERN_PINS = ['/CLR', 'CLK', '/LOAD', 'ENP', 'ENT', 'A', 'B', 'C', 'D', 'QA', 'QB', 'QC', 'QD', 'RCO']
export const DRIVE_PINS = 9
export const VECTOR_SIZE = PATTERN_PINS.length + 1
export const EMPTY_VECTOR = '.'.repeat(VECTOR_SIZE)
export const isPatternVector = (value = '') => /^[01]{9}[HLX]{5}[12]$/.test(value)

type Cycle = {
  goal: LText
  // "." means either driven level satisfies this part of the exercise.
  drive: string
  q: number
  ent: boolean
  holdClock?: boolean
  maskRco?: boolean
}

const bits = (value: number, size: number) =>
  Array.from({ length: size }, (_, index) => (value >> index) & 1)
const outputBits = (q: number, rco: boolean) => [...bits(q, 4), Number(rco)].map((bit) => bit ? 'H' : 'L').join('')
const load = (data: number): Cycle => ({
  goal: loc(`Load ${hex(data)}`, `Load ${hex(data)}`),
  drive: `110..${bits(data, 4).join('')}`,
  q: data,
  ent: false,
})
const count = (q: number, goal = loc('Count up', 'Count up')): Cycle => ({
  goal,
  drive: '11111....',
  q,
  ent: true,
})
const formatVector = (vector: string, index: number) =>
  `NOP { V{ AllPins=${vector.slice(0, -1)}; } W{ AllPins=TS${vector.at(-1)}; } } #${index}`

function makeTask(code: string, title: LText, initial: number, cycles: Cycle[]): Task {
  const fields = cycles.map((cycle, index) => ({ id: `v${index}`, label: cycle.goal, options: [] }))
  const answer = Object.fromEntries(cycles.map((cycle, index) => {
    const output = outputBits(cycle.q, carryOut(cycle.q, cycle.ent))
    const compare = cycle.maskRco ? output.slice(0, 4) + 'X' : output
    return [fields[index]!.id, cycle.drive.replaceAll('.', '0') + compare + (cycle.holdClock ? '2' : '1')]
  }))
  const program = Object.values(answer).map(formatVector)

  return {
    code,
    title,
    patternEditor: true,
    scene: loc(
      `初始 Q=${hex(initial)}。填完任意一行即可判断。连续填写的行沿用上一拍的实际 Q，遇到空行或未填完整的行，则从该拍的目标 Q 接着判断。`,
      `Initial Q=${hex(initial)}. Complete any row to check it. Consecutive completed rows carry the actual Q forward. After a blank or incomplete row, the next check starts from that row’s target Q.`,
    ),
    spec: {
      title: loc('向量与 Timing Set 约定', 'Vector and timing-set conventions'),
      rows: [
        { k: loc('输入 / 输出', 'Drive / compare'), v: '0 / 1  ·  L / H / X' },
        { k: loc('本课时序', 'Lab timing'), v: 'CLK=1 → TS1 ↑CLK  ·  CLK=0 → TS2' },
        { k: loc('位权', 'Bit weights'), v: 'A/QA=1 · B/QB=2 · C/QC=4 · D/QD=8' },
      ],
      note: loc(
        'TS1 产生一个上升沿，TS2 保持 CLK 为低。未用的输入仍须驱动 0 或 1。输出 X 跳过该脚比较，仅在题目要求屏蔽时使用；RCO 每拍由 ENT 和当前 Q 决定。',
        'TS1 supplies one rising edge. TS2 keeps CLK low. Drive unused inputs with 0 or 1. Output X skips that comparison and is used where masking is requested. RCO depends on ENT and the current Q each cycle.',
      ),
    },
    fields,
    answer,
    explanation: loc(
      '有上升沿时，低有效 /CLR 优先于低有效 /LOAD，之后才由 ENP 和 ENT 决定是否计数。只有 ENT 为 1 且 Q=0xF 时 RCO 为高，即使 ENP 已禁止计数。',
      'On a rising edge, active-low /CLR takes priority over active-low /LOAD. ENP and ENT then control whether Q counts. RCO is high when ENT is high and Q=0xF, even if ENP inhibits counting.',
    ),
    source: 'TI SN74LS163A · Function table',
    program,
    run(draft) {
      let q = initial
      let solved = true
      const readings = cycles.flatMap<Reading>((cycle, index) => {
        const vector = draft[fields[index]!.id] ?? ''
        const label = loc(`第 ${index + 1} 拍 · ${cycle.goal.zh}`, `Cycle ${index + 1} · ${cycle.goal.en}`)
        if (!isPatternVector(vector)) {
          solved = false
          q = cycle.q
          if (!vector || vector === EMPTY_VECTOR) return []
          return { label, value: '—', note: loc('本拍尚未填完整，补齐后即可判断。', 'Complete the remaining cells to check this cycle.') }
        }
        const [clr, clk, parallelLoad, enp, ent, a, b, c, d] = [...vector.slice(0, DRIVE_PINS)].map(Number)
        const pulse = vector.at(-1) === '1' && clk === 1
        if (pulse) {
          q = counterStep(q, { sr: clr === 1, pe: parallelLoad === 1, ce: enp === 1 && ent === 1, d: a! + 2 * b! + 4 * c! + 8 * d! })
        }
        const actual = outputBits(q, carryOut(q, ent === 1))
        const timingOk = cycle.holdClock ? clk === 0 && vector.at(-1) === '2' : pulse
        const wrongDrive = [...cycle.drive].findIndex((symbol, pin) => symbol !== '.' && symbol !== vector[pin])
        const wrongOutput = [...actual].findIndex((symbol, pin) =>
          vector[DRIVE_PINS + pin] !== (cycle.maskRco && pin === 4 ? 'X' : symbol))
        const note = !timingOk ? loc('复核 CLK 和 Timing Set。', 'Check CLK and the timing set.')
          : wrongDrive >= 0 ? loc(`复核 ${PATTERN_PINS[wrongDrive]} 的驱动电平。`, `Check the drive level on ${PATTERN_PINS[wrongDrive]}.`)
          : q !== cycle.q ? loc('当前 Q 与任务不符，检查上一拍是否建立了正确状态。', 'Q missed the target. Check the state from the prior cycle.')
          : wrongOutput >= 0 ? loc(`复核 ${PATTERN_PINS[DRIVE_PINS + wrongOutput]} 的比较符号。`, `Check the compare symbol on ${PATTERN_PINS[DRIVE_PINS + wrongOutput]}.`)
          : undefined
        if (note) solved = false
        return { label, value: note ? 'FAIL' : 'PASS', note }
      })
      return { solved, readings, program: solved ? fields.map(({ id }, index) => formatVector(draft[id]!, index)) : undefined }
    },
  }
}

export const patternBuildLesson: Lesson = {
  id: 'patternBuild',
  no: '03',
  title: loc('制作 LS163A Pattern', 'Build an LS163A pattern'),
  goal: loc('按 AllPins 列序填写驱动与比较，逐拍验证计数器。', 'Fill drive and compare values in AllPins order and verify the counter cycle by cycle.'),
  brief: loc('从功能要求出发，先确定器件这一拍要做什么，再填输入、预期输出和 Timing Set。', 'Translate each requested function into drive values, expected outputs and a timing set.'),
  bullets: [
    loc('COUNT 需要 ENP 和 ENT 同时为高', 'Counting requires both ENP and ENT high'),
    loc('输出 X 表示这一拍跳过该脚的比较', 'Output X skips comparison on that pin for the cycle'),
  ],
  tasks(variant) {
    const data = [3, 6, 9, 12][variant]!
    const nearCarry = variant % 2 === 0 ? 14 : 13
    return [
      makeTask(`PAT-A${variant + 1}`, loc('清零、装载与计数使能', 'Clear, load and count enable'), data, [
        { goal: loc('Clear（同时拉低 /LOAD）', 'Clear with /LOAD also low'), drive: '010......', q: 0, ent: false },
        load(0),
        load(data),
        { goal: loc('Enable ENP（ENT 禁止）', 'Enable ENP only; ENT disabled'), drive: '11110....', q: data, ent: false },
        count(data + 1, loc('Enable ENP & ENT 并计数', 'Enable ENP & ENT and count')),
        count(data + 2),
        { goal: loc('Hold（保持双使能，无上升沿）', 'Hold with both enables high and no rising edge'), drive: '10111....', q: data + 2, ent: true, holdClock: true },
        { goal: loc('Disable ENP（ENT 仍使能）', 'Disable ENP with ENT still enabled'), drive: '11101....', q: data + 2, ent: true },
      ]),
      makeTask(`PAT-B${variant + 1}`, loc('进位、保持与 Don’t care', 'Carry, hold and don’t care'), 0, [
        load(nearCarry),
        ...(nearCarry === 13 ? [count(14)] : []),
        count(15, loc('Count up 到 0xF，比较 RCO', 'Count up to 0xF and compare RCO')),
        { goal: loc('Disable ENP，保持 0xF 并比较 RCO', 'Disable ENP, hold 0xF and compare RCO'), drive: '11101....', q: 15, ent: true },
        { goal: loc('Disable ENT，保持 0xF 并比较 RCO', 'Disable ENT, hold 0xF and compare RCO'), drive: '11110....', q: 15, ent: false },
        { ...count(0), goal: loc('Count up 回卷，RCO 填 X（Don’t care）', 'Count up through rollover; mask RCO with X'), maskRco: true },
        count(1),
      ]),
    ]
  },
}
