import { loc, type LText } from '../i18n/locale'

/**
 * 每张工单的逐字段解析。
 *
 * - `why`   ：做对之后看——这个空为什么是这个选项。
 * - `nudge` ：做错时看——只指出「哪一类条件没成立、为什么必须成立」，不给答案，
 *             所以不会破坏随机变体的防作弊。
 * - `pitfalls`：这一题最常见的错法。
 *
 * 文字与变体无关：具体数值由 content.ts 里按变体生成的 explanation 和答案表给出。
 */

export type FieldNote = { why: LText; nudge: LText }
export type TaskExplain = { fields: Record<string, FieldNote>; pitfalls: LText[] }

const note = (why: LText, nudge: LText): FieldNote => ({ why, nudge })

export const EXPLAIN: Record<string, TaskExplain> = {
  /* ---------------- 01 读懂规格书 ---------------- */
  'spec:0': {
    fields: {
      pin: note(
        loc(
          '引脚号要在封装图里查，再对到功能表的那一行。功能表里没有的脚（时钟、进位）不能套用 SR/PE/CEP/CET 的规则。',
          'Look the pin number up in the package drawing, then match it to a row of the function table. Pins that are not in the table (clock, terminal count) do not follow the SR/PE/CEP/CET rules.',
        ),
        loc(
          '先在功能表里找到这个脚对应的那一行：清零、装载、计数使能还是别的。功能表里没有的角色不要选。',
          'Find the row of the function table that belongs to this pin: clear, load, count enable or something else. Do not pick a role that is not in the table.',
        ),
      ),
      edge: note(
        loc(
          'LS163 是同步计数器：所有状态变化只在时钟上升沿发生。功能表里每一行都写着 “at ↑CLK”。',
          'The LS163 is a synchronous counter: every state change happens on the clock rising edge. Every row of the function table says "at ↑CLK".',
        ),
        loc(
          '看功能表最后一列写的是哪个沿。同步器件不会「电平一加就变」。',
          'Read which edge the last column of the function table names. A synchronous device does not change the moment a level is applied.',
        ),
      ),
      clear: note(
        loc(
          'SR 上面有一横（低有效），而且是同步的：SR=0 不会立刻清零，要等下一个上升沿。',
          'SR has an overbar (active low) and is synchronous: SR=0 does not clear at once; it waits for the next rising edge.',
        ),
        loc(
          '两件事要分开判断：这个脚是低有效还是高有效；清零是立刻生效还是等时钟。',
          'Two separate questions: is the pin active low or high, and does the clear take effect immediately or wait for the clock.',
        ),
      ),
    },
    pitfalls: [
      loc('把「低有效」和「异步」混成一件事：LS163 的清零是低有效但同步。', 'Mixing "active low" with "asynchronous": the LS163 clear is active low but synchronous.'),
      loc('看到脚号就猜功能，没有回到功能表里核对。', 'Guessing the function from the pin number instead of checking the function table.'),
    ],
  },

  'spec:1': {
    fields: {
      table: note(
        loc(
          '这一栏问的是规格书里「出自哪张表」，不是参数是什么类型。规格书三张表分工不同：推荐工作条件给驱动电平，电特性给 DC 限值，开关特性（Switching Characteristics）专门收 tPLH / tPHL / tSU / tH 这类交流时间参数。所以时间量出自「开关特性」表，写到程序里却是 Timing 对象——出处和程序对象是两栏、两个问题。',
          'This field asks "which datasheet table it comes from", not what type the parameter is. The three tables do different jobs: recommended operating conditions give drive levels, electrical characteristics give DC limits, and Switching Characteristics collects AC time parameters such as tPLH / tPHL / tSU / tH. So a time quantity comes from the Switching Characteristics table yet is written into the Timing object: source table and program object are two separate fields asking two separate things.',
        ),
        loc(
          '先想「这一行印在规格书哪一节」，再看参数是电平、漏电还是延时。别把时间量直接当成表名，也别把开关特性和程序里的 Timing 混为一谈。',
          'First ask "which section of the datasheet prints this row", then decide whether the parameter is a level, a leakage or a delay. Do not take a time quantity as the table name, and do not confuse switching characteristics with the program Timing object.',
        ),
      ),
      object: note(
        loc(
          '程序对象跟着参数类型走：输入保证电平写进 Levels，输出/漏电限值写进 Limits，延时和脉宽写进 Timing。向量里只有 0/1，不放限值。',
          'The program object follows the parameter type: guaranteed input levels go to Levels, output and leakage limits to Limits, delays and pulse widths to Timing. Vectors hold only 0/1, never limits.',
        ),
        loc(
          '问自己：这个值是「我送给芯片的」还是「我从芯片读回来判断的」，还是「时间」？三者分别对应不同的程序对象。',
          'Ask: is this value something I send to the chip, something I read back and judge, or a time? Each maps to a different program object.',
        ),
      ),
      dir: note(
        loc(
          'MIN 表示「不得低于」，MAX 表示「不得高于」。注意 IIL 这类带负号的电流，限值写的是 MAX，实际是不许比它更负。',
          'MIN means "not below" and MAX means "not above". For signed currents such as IIL the limit reads MAX but really means "no more negative than this".',
        ),
        loc(
          '看限值那一列写的是 MIN 还是 MAX，直接决定判定方向；不要凭「电流」这个词就假设是上限。',
          'The MIN or MAX in the limit column sets the direction; do not assume a ceiling just because the word "current" appears.',
        ),
      ),
      vcc: note(
        loc(
          'VCC 的工作范围取推荐工作条件里的 4.75–5.25 V。绝对最大额定值（例如 7 V）只是「不损坏」的边界，不是保证功能的工作条件。',
          'Take the VCC range from the recommended operating conditions: 4.75–5.25 V. Absolute maximum ratings (e.g. 7 V) are only the damage boundary, not conditions that guarantee function.',
        ),
        loc(
          '工作范围要从推荐工作条件里取，不要用绝对最大额定值，也不要凭「5 V 器件」就写成更宽的范围。',
          'Take the operating range from the recommended operating conditions, not from the absolute maximum ratings and not from the assumption that "it is a 5 V part".',
        ),
      ),
    },
    pitfalls: [
      loc('把绝对最大额定值当成工作范围：那样测出来的数据不能作为规格保证。', 'Using absolute maximum ratings as the operating range: results taken there are not spec-guaranteed.'),
      loc('只抄限值不抄测试条件：同一个参数换个条件就不成立。', 'Copying the limit without its test conditions: the same parameter does not hold under other conditions.'),
    ],
  },

  /* ---------------- 02 搭建测试台 ---------------- */
  'bench:0': {
    fields: {
      power: note(
        loc(
          '电源脚要连续供电并且能读回电流，只有 DPS 做得到。Driver 是数字通道，PMU 是逐脚量测，都不在电源路径上。',
          'The supply pin needs continuous power and a current read-back, which only the DPS can do. The driver is a digital channel and the PMU measures one pin at a time; neither sits on the supply path.',
        ),
        loc(
          '这一路要「一直供电并且能读电流」，想清楚哪个资源在电源路径上。',
          'This path needs continuous supply plus a current reading. Which resource is actually on the supply path?',
        ),
      ),
      input: note(
        loc(
          '激励是把向量的 0/1 变成 VIL/VIH 加到输入脚，这是 Driver 的活。Comparator 只读不写。',
          'Stimulus turns the vector 0/1 into VIL/VIH on an input pin: that is the driver’s job. The comparator only reads.',
        ),
        loc(
          '这一步是「往芯片里送信号」，不是「读芯片」，也不是「供电」。',
          'This step sends a signal into the chip; it is neither reading the chip nor powering it.',
        ),
      ),
      output: note(
        loc(
          '输出脚在 Strobe 时刻被采样并判成逻辑值，这是 Comparator 的工作。它只回答高或低，不给电压数字。',
          'The output pin is sampled at the strobe and judged as a logic value: that is the comparator’s job. It only answers high or low, never a voltage.',
        ),
        loc(
          '这一步是「在 Strobe 时刻看芯片输出是不是逻辑 1/0」，需要一个能比较门限的资源。',
          'This step checks at the strobe whether the output is a logic 1 or 0, so it needs a resource that compares against thresholds.',
        ),
      ),
      param: note(
        loc(
          'DC 参数要强制并量测（FVMI / FIMV），这是 PMU 的能力。Comparator 给不出电压，DPS 不会挂在信号脚上。',
          'DC parameters need force-and-measure (FVMI / FIMV), which the PMU provides. The comparator gives no voltage and the DPS does not sit on signal pins.',
        ),
        loc(
          '这一步要「强制一个量再读另一个量」，只有一种资源做得到。',
          'This step forces one quantity and reads another; only one resource can do that.',
        ),
      ),
    },
    pitfalls: [
      loc('用 Comparator 去量电压：它只有 Pass/Fail，没有数字。', 'Using the comparator to measure a voltage: it returns Pass/Fail, not a number.'),
      loc('把 PMU 接到 VCC 上读 ICC：PMU 是逐脚量测，电源电流要走 DPS。', 'Putting the PMU on VCC to read ICC: the PMU measures one pin at a time; supply current goes through the DPS.'),
    ],
  },

  'bench:1': {
    fields: {
      mode: note(
        loc(
          '开短路检查是「灌一个固定电流、看管脚停在什么电压」，所以是强制电流、量电压（FIMV）。',
          'A continuity check pushes a fixed current and looks at the voltage the pin settles at, so it is force-current, measure-voltage (FIMV).',
        ),
        loc(
          '这一步要读的是电压不是电流，所以要想清楚是强制哪个量、量哪个量。',
          'What you read here is a voltage, not a current. Decide which quantity is forced and which is measured.',
        ),
      ),
      isolate: note(
        loc(
          '被测脚的 Driver 必须先隔离（高阻）。否则驱动器会和 PMU 对顶，读到的是两个源打架的结果。',
          'The driver on the measured pin must be isolated (high-Z) first. Otherwise it fights the PMU and the reading is the result of two sources fighting.',
        ),
        loc(
          'PMU 接入前，被测脚上还有别的资源在驱动吗？DC 量测要求 PMU 独占管脚。',
          'Is anything else still driving the measured pin? A DC measurement needs the PMU to own the pin.',
        ),
      ),
      force: note(
        loc(
          '方向决定读到的电压符号：往管脚里灌电流（负电流方向按教材约定）才能让二极管正向导通，读到约 −0.6 V 的正常值。',
          'The direction decides the sign of the reading: pushing current into the pin forward-biases the diode and gives the normal reading of about −0.6 V.',
        ),
        loc(
          '想清楚电流方向和读数符号的对应关系：读数落在窗口里才说明接触正常。',
          'Work out how the current direction maps to the sign of the reading: only a reading inside the window means good contact.',
        ),
      ),
      clamp: note(
        loc(
          '钳位（compliance）限制 PMU 最多把管脚拉到多高，防止开路时把电压拉得过大损坏芯片。钳位要设在比窗口更远的地方。',
          'The compliance limits how far the PMU may pull the pin, so an open does not drive the voltage to a damaging level. It must sit beyond the window.',
        ),
        loc(
          '钳位的作用是「保护」：它必须比判定窗口更宽松，否则会把正常读数也削掉。',
          'Compliance is a protection limit: it must be looser than the judgement window, otherwise it clips valid readings.',
        ),
      ),
    },
    pitfalls: [
      loc('忘了隔离 Driver：读数被驱动器污染，条件不成立。', 'Forgetting to isolate the driver: the reading is contaminated and the condition is invalid.'),
      loc('把钳位设得比窗口还紧：正常读数被削平，结果误判。', 'Setting the compliance tighter than the window: valid readings get clipped and the verdict is wrong.'),
    ],
  },

  /* ---------------- 03 跑通功能向量 ---------------- */
  'pattern:0': {
    fields: {
      sr: note(
        loc(
          'SR 低有效：这一拍要清零就必须给 0。给 1 表示「不动作」，那一拍就什么都不会发生。',
          'SR is active low: to clear in this cycle you must drive 0. Driving 1 means "do nothing" and the cycle has no effect.',
        ),
        loc(
          '先看这一拍要做的事是清零还是别的，再决定这个低有效的脚给 0 还是 1。',
          'Decide what this cycle must do first, then decide whether an active-low pin gets 0 or 1.',
        ),
      ),
      pe: note(
        loc(
          '第 2 拍要做装载：SR 已释放（=1），PE 给 0 才能在上升沿把 D 装进 Q。',
          'Cycle 2 loads: with SR released (=1), PE must be 0 so the rising edge loads D into Q.',
        ),
        loc(
          '这一拍要「把 D 装进去」。功能表里装载是低有效，别把 0 和 1 的含义弄反。',
          'This cycle must load D. Loading is active low in the function table; do not flip the meaning of 0 and 1.',
        ),
      ),
      cep: note(
        loc(
          '第 3 拍要保持：PE 已释放，CEP 给 0 就禁止计数，Q 保持不变。计数要求 CEP 与 CET 同时为高。',
          'Cycle 3 holds: with PE released, CEP at 0 inhibits counting and Q stays. Counting needs CEP and CET high together.',
        ),
        loc(
          '这一拍不要 Q 变。计数需要两个使能同时为高，只看其中一个不够。',
          'This cycle must not change Q. Counting needs both enables high; one of them alone is not enough.',
        ),
      ),
      q4: note(
        loc(
          '第 4 拍 CEP=CET=1，Q 在上一拍的值上加 1。逐步把四拍的状态算出来即可，不需要背真值表。',
          'Cycle 4 has CEP=CET=1, so Q increments from the previous value. Work the four cycles through one by one instead of memorising a table.',
        ),
        loc(
          '把四拍后的状态按顺序推一遍：清零 → 装载 → 保持 → 计数，注意是从哪一拍的值开始加。',
          'Walk the four cycles in order: clear, load, hold, count. Mind which value the increment starts from.',
        ),
      ),
    },
    pitfalls: [
      loc('把低有效当成高有效：SR / PE 的 0 是「动作」，1 是「不动作」。', 'Treating active-low pins as active-high: for SR and PE, 0 means "act" and 1 means "idle".'),
      loc('忽略优先级：SR 有效时 PE 不起作用，四拍的状态会整体错位。', 'Ignoring priority: while SR is active PE does nothing, and every later state shifts.'),
    ],
  },

  'pattern:1': {
    fields: {
      tc: note(
        loc(
          'TC 是组合输出：只要 Q=1111 且 CET=1，它就是高，不需要等时钟。所以沿前是 H。',
          'TC is combinational: whenever Q=1111 and CET=1 it is high, with no clock needed. So before the edge it is H.',
        ),
        loc(
          'TC 不看时钟，只看 Q 和 CET 的当前值。先确定沿前 Q 是多少。',
          'TC does not look at the clock, only at the current Q and CET. First establish what Q is before the edge.',
        ),
      ),
      q: note(
        loc(
          '4 位计数器从 1111 加 1 会回卷到 0000，溢出位就是 TC 的来源。',
          'A 4-bit counter incremented from 1111 wraps to 0000; the overflow is what TC reports.',
        ),
        loc(
          '4 位加法满 16 就回卷，不会停在全 1。',
          'A 4-bit addition wraps at 16; it does not stay all ones.',
        ),
      ),
      strobe: note(
        loc(
          'Strobe 必须晚于最坏情况下的 tPHL（规格给的是最大值），再留一点裕量。放太早会读到还没翻转的旧值。',
          'The strobe must be later than the worst-case tPHL (the datasheet maximum) plus some margin. Too early reads the old, un-transitioned value.',
        ),
        loc(
          '把「典型值」和「最大值」分开看：筛选要按最大值留裕量，早于它的时刻读数不可靠。',
          'Separate typical from maximum: screening needs margin beyond the maximum, and anything earlier is unreliable.',
        ),
      ),
    },
    pitfalls: [
      loc('用典型值而不是最大值来定 Strobe：一批芯片里慢的那部分会误判。', 'Choosing the strobe from the typical value instead of the maximum: slower parts in the lot get misjudged.'),
      loc('把 TC 当成需要时钟的寄存器输出：它其实是组合逻辑。', 'Treating TC as a registered output that needs a clock: it is combinational.'),
    ],
  },

  /* ---------------- 04 DC 输出电平 ---------------- */
  'levels:0': {
    fields: {
      state: note(
        loc(
          '测 VOH 要先把输出预置成高，测 VOL 要预置成低。Pattern 在这里的作用是「把状态摆好」，不是判定。',
          'Measuring VOH needs the output preconditioned high, VOL preconditioned low. The pattern’s job here is to set the state, not to judge.',
        ),
        loc(
          '先想清楚测的是高电平还是低电平：预置状态必须和被测参数一致。',
          'Decide whether you are measuring the high or the low level: the preconditioned state must match the parameter.',
        ),
      ),
      load: note(
        loc(
          '规格里的 VOH 带负电流（DUT 往外送）、VOL 带正电流（往 DUT 里灌）。方向和大小都必须照抄，电流方向按「流入器件为正」约定。',
          'The specified VOH carries a negative current (the DUT sources) and VOL a positive one (the DUT sinks). Both magnitude and direction must be copied; current into the device is positive by convention.',
        ),
        loc(
          '限值只有在规定负载下才成立。查规格行里的电流值，注意它的符号方向。',
          'The limit only holds with the specified load. Read the current in the spec row and mind its sign.',
        ),
      ),
      limit: note(
        loc(
          '比较器门限要和被测参数对应：测高电平用 VOH 门限，测低电平用 VOL 门限。门限选错会把好片判成坏片。',
          'The comparator threshold must match the parameter: VOH for the high level, VOL for the low level. A wrong threshold turns good parts into failures.',
        ),
        loc(
          '比较器只有两个门限可用，选和被测参数同名的那个。',
          'Only two thresholds exist; pick the one that belongs to the parameter under test.',
        ),
      ),
      pmu: note(
        loc(
          '要读电压数字，就得强制电流、量电压（FIMV），而且强制的是规格里那个负载电流。',
          'To read a voltage number you force a current and measure voltage (FIMV), forcing exactly the load current from the spec.',
        ),
        loc(
          '这一步要读的是电压。PMU 有两种模式，想清楚哪个是被强制的量。',
          'What you read here is a voltage. The PMU has two modes; decide which quantity is forced.',
        ),
      ),
      verdict: note(
        loc(
          '带载读数和限值比：高于下限（VOH）或低于上限（VOL）才通过。注意别拿空载读数来判断。',
          'Compare the loaded reading with the limit: above the floor (VOH) or below the ceiling (VOL) passes. Never judge from the unloaded reading.',
        ),
        loc(
          '用带载读数和限值比，别用空载读数。空载读数只证明逻辑，不证明参数。',
          'Compare the loaded reading with the limit, not the unloaded one. An unloaded reading proves logic only, not the parameter.',
        ),
      ),
    },
    pitfalls: [
      loc('空载测 VOH/VOL：读数很漂亮，但不满足规格条件，不能作为参数证据。', 'Measuring VOH/VOL unloaded: the reading looks great but does not meet the spec condition and is not parametric evidence.'),
      loc('把负载电流方向弄反：VOH 是 DUT 送电流，VOL 是 DUT 吸电流。', 'Getting the load current direction wrong: at VOH the DUT sources, at VOL it sinks.'),
    ],
  },

  'levels:1': {
    fields: {
      drive: note(
        loc(
          '验证 VIH 就要把输入驱动到规格给的 VIH 边界值，而不是随便一个高电平。用 5 V 会绕过这个下限，测不出边界。',
          'To validate VIH you drive the input to the specified VIH boundary, not to any high level. Driving 5 V bypasses the floor and proves nothing.',
        ),
        loc(
          '这一步要验证的是「输入保证电平」，所以驱动值必须正好是规格里的边界值，不能更宽松。',
          'What is being validated is the guaranteed input level, so the drive value must be exactly the spec boundary, not something looser.',
        ),
      ),
      pe: note(
        loc(
          '要把数据脚的电平送到输出，必须让并行装载生效（低有效），SR 同时保持释放。',
          'To bring the data pin level to the output, parallel load must be active (active low) while SR stays released.',
        ),
        loc(
          '如果装载不生效，输出就不由这个数据脚决定，边界电平再准也证明不了什么。',
          'If load is not active, the output does not depend on this data pin and the boundary level proves nothing.',
        ),
      ),
      read: note(
        loc(
          '这里验证的是「功能是否正确」，用 Comparator 在 Strobe 读输出即可。PMU 在这一步没有意义。',
          'What is validated here is whether the function is correct, so read the output with the comparator at the strobe. The PMU has no role here.',
        ),
        loc(
          '这一步只需要知道输出是逻辑 1 还是 0，不需要电压数字。',
          'This step only needs to know whether the output is a logic 1 or 0, not a voltage number.',
        ),
      ),
      param: note(
        loc(
          '驱动的是输入、读的是输出，但被验证的参数是输入保证电平（VIH 或 VIL），不是输出门限。',
          'You drive an input and read an output, but the parameter being validated is the guaranteed input level (VIH or VIL), not an output threshold.',
        ),
        loc(
          '别把「输入电平」和「输出门限」弄混：规格里 VI/VO 是两组不同的参数。',
          'Do not confuse input levels with output thresholds: the datasheet lists them as two different groups.',
        ),
      ),
    },
    pitfalls: [
      loc('用 5 V 代替 VIH 边界：这样测不出「2.0 V 也必须被认成高」。', 'Substituting 5 V for the VIH boundary: that never proves 2.0 V must be read as high.'),
      loc('把 VIH/VIL 当成输出门限去和 VOH/VOL 比。', 'Treating VIH/VIL as output thresholds and comparing them with VOH/VOL.'),
    ],
  },

  /* ---------------- 05 漏电与电源电流 ---------------- */
  'current:0': {
    fields: {
      mode: note(
        loc(
          '漏电测试是「把输入固定在某个电压、看流进去多少电流」，所以是强制电压、量电流（FVMI）。',
          'A leakage test holds the input at a voltage and reads how much current flows, so it is force-voltage, measure-current (FVMI).',
        ),
        loc(
          '这一步要读的是电流。PMU 两种模式里，选强制另一个量的那个。',
          'What you read here is a current. Between the two PMU modes, pick the one that forces the other quantity.',
        ),
      ),
      isolate: note(
        loc(
          '测漏电前必须把被测脚的 Driver 隔离，否则测到的是驱动器自己灌进去的电流，不是芯片的漏电。',
          'Isolate the measured-pin driver before a leakage test, otherwise you measure the driver’s own current rather than the device leakage.',
        ),
        loc(
          '被测脚上如果还有 Driver 在驱动，量到的电流是谁的？想清楚再选。',
          'If the driver is still on the measured pin, whose current are you measuring? Decide accordingly.',
        ),
      ),
      force: note(
        loc(
          '强制电压必须对应被测参数：IIH 用 VIH 附近的高电平，IIL 用 VIL 附近的低电平。条件不对，读数不能对照限值。',
          'The forced voltage must match the parameter: IIH uses a high level near VIH, IIL a low level near VIL. With the wrong condition the reading cannot be compared with the limit.',
        ),
        loc(
          '查规格行里这个漏电参数是在什么输入电压下定义的，照抄那个条件。',
          'Read the input voltage the spec row defines for this leakage parameter and copy it.',
        ),
      ),
      verdict: note(
        loc(
          '带符号比较：IIH 是正电流看上限，IIL 是负电流看下限。把负电流和正电流上限比是最常见的错。',
          'Compare with the sign: IIH is positive and checked against a ceiling, IIL is negative and checked against a floor. Comparing a negative current with a positive ceiling is the classic mistake.',
        ),
        loc(
          '先确定这个电流的符号，再决定和上限比还是和下限比。',
          'Establish the sign of the current first, then decide whether it is compared with a ceiling or a floor.',
        ),
      ),
    },
    pitfalls: [
      loc('没隔离 Driver：测到的是驱动器电流，条件不成立。', 'Not isolating the driver: you measure the driver current and the condition is invalid.'),
      loc('把 IIL 的负值当成「比 0 小就行」：限值是带符号的下限。', 'Treating a negative IIL as "anything below 0 is fine": the limit is a signed floor.'),
    ],
  },

  'current:1': {
    fields: {
      pattern: note(
        loc(
          '静态 ICC 要求芯片停在某个状态不再切换。向量继续计数会把动态电流一起测进来，不能对照静态上限。',
          'Static ICC requires the device to sit in one state. If the pattern keeps counting, dynamic current is added and the static ceiling does not apply.',
        ),
        loc(
          '静态测试的关键词是「不动」。向量还在跑的话，读到的就不是静态电流。',
          'The keyword for a static test is "not switching". If the pattern keeps running, the reading is not static current.',
        ),
      ),
      measure: note(
        loc(
          'ICC 是电源电流，只有 DPS 在电源路径上。Comparator 读不了电流，PMU 也不接 VCC。',
          'ICC is supply current and only the DPS sits on the supply path. The comparator cannot read current and the PMU is not on VCC.',
        ),
        loc(
          '这一步要读的是「电源脚上的电流」，想清楚哪个资源在电源路径上。',
          'What you read is the current on the supply pin. Which resource is on the supply path?',
        ),
      ),
      verdict: note(
        loc(
          '按静态上限判定：只有条件正确（静态、无输出负载）时，读数才能直接和规格上限比。',
          'Judge against the static ceiling: the reading can only be compared with the spec limit when the conditions (static, no output load) are right.',
        ),
        loc(
          '先确认条件是静态、没有输出负载，再把读数和上限比。',
          'Confirm the conditions are static with no output load, then compare the reading with the ceiling.',
        ),
      ),
    },
    pitfalls: [
      loc('让向量继续计数却对照静态 ICC 上限：条件不符，结论无效。', 'Comparing a switching reading with the static ICC ceiling: the condition does not match and the verdict is invalid.'),
      loc('想用 Comparator 或 PMU 读电源电流：它们不在电源路径上。', 'Trying to read supply current with the comparator or PMU: neither is on the supply path.'),
    ],
  },

  /* ---------------- 06 传播延时 ---------------- */
  'delay:0': {
    fields: {
      edge: note(
        loc(
          'tPLH 看输出由低到高，tPHL 看由高到低。看错边沿等于在测另一个参数。',
          'tPLH watches the output going low-to-high, tPHL high-to-low. Watching the wrong edge measures a different parameter.',
        ),
        loc(
          '参数名里的 PLH / PHL 已经告诉你看哪个方向的跳变。',
          'The PLH / PHL in the parameter name already tells you which direction to watch.',
        ),
      ),
      ref: note(
        loc(
          '时序参考电平是规格给定的开关阈值（LS 系列常用 1.3 V）。换成 VOH 之类的电平，测出来的延时就不是规格口径。',
          'The timing reference is the switching threshold given in the spec (1.3 V for the LS family). Using a level such as VOH measures a delay that is not the specified one.',
        ),
        loc(
          '参考电平要照抄规格的 AC 条件，不要用输出门限代替。',
          'Copy the reference level from the AC conditions; do not substitute an output threshold.',
        ),
      ),
      load: note(
        loc(
          '原厂 AC 条件规定了 CL 与 RL。换成 DC 有源负载，延时波形和判定都不再对应规格。',
          'The datasheet AC conditions specify CL and RL. Substituting a DC active load makes the waveform and the verdict no longer match the spec.',
        ),
        loc(
          '延时不带负载就没有意义：负载必须和规格 AC 条件一致。',
          'A delay without the right load is meaningless: the load must match the AC conditions.',
        ),
      ),
      strobe: note(
        loc(
          '定点筛选把 Strobe 放在「时钟 + 限值」的位置：到点已翻转说明延时在限值内。放更早或更晚，判定的含义就变了。',
          'A go/no-go screen places the strobe at "clock + limit": if the output has switched by then, the delay is within the limit. Moving it earlier or later changes what is being judged.',
        ),
        loc(
          'Strobe 是相对时钟的绝对时刻：时钟时刻加上限值才是它该在的位置。',
          'The strobe is an absolute time referenced to the clock: clock time plus the limit is where it belongs.',
        ),
      ),
      verdict: note(
        loc(
          '把输出过阈值的时刻和时钟时刻相减得到延时，再和限值比。定点 Strobe 只回答「到点有没有翻转」。',
          'Subtract the clock time from the output threshold crossing to get the delay, then compare with the limit. A fixed strobe only answers whether the output switched by then.',
        ),
        loc(
          '先算出延时（输出过阈值时刻 − 时钟时刻），再和限值比。',
          'Compute the delay first (output crossing minus clock crossing), then compare with the limit.',
        ),
      ),
    },
    pitfalls: [
      loc('用 DC 有源负载代替规格的 R/C 网络：波形条件不符，结论不成立。', 'Replacing the specified R/C network with a DC active load: the waveform condition is wrong and so is the verdict.'),
      loc('把定点筛选当成「测出了延时」：它只回答到点有没有翻转。', 'Treating a fixed-strobe screen as a delay measurement: it only says whether the output switched in time.'),
    ],
  },

  'delay:1': {
    fields: {
      probe: note(
        loc(
          '二分搜索每次取区间中点：读到新值就把旧边界上移，读到旧值就把新边界下移。取中点才能最快收敛。',
          'A binary search probes the midpoint: a new value moves the old boundary up, an old value moves the new boundary down. The midpoint converges fastest.',
        ),
        loc(
          '要尽快缩小区间，探针应该落在两个边界正中间。',
          'To shrink the bracket quickly, the probe belongs exactly halfway between the two boundaries.',
        ),
      ),
      formula: note(
        loc(
          '延时是「输出过阈值时刻」减「时钟过阈值时刻」，顺序不能反，否则会得到负数。',
          'Delay is the output threshold crossing minus the clock threshold crossing. The order matters; reversing it gives a negative number.',
        ),
        loc(
          '被测的是「谁相对谁滞后」，想清楚哪个时刻更早。',
          'What is measured is which event lags which. Work out which instant comes first.',
        ),
      ),
      time: note(
        loc(
          '把搜索到的输出转换时刻减去时钟参考时刻。测试机报告的其实是边界或区间，不是一个无限精确的数。',
          'Subtract the clock reference from the searched output transition time. A real tester reports a boundary or an interval, not an infinitely precise number.',
        ),
        loc(
          '别把「输出转换时刻」直接当成延时：还要减去时钟参考时刻。',
          'Do not take the output transition time as the delay: subtract the clock reference as well.',
        ),
      ),
    },
    pitfalls: [
      loc('把 TQ 直接当成延时，忘了减 TCLK。', 'Taking TQ as the delay and forgetting to subtract TCLK.'),
      loc('以为搜索能给出无限精度：实际分辨率受测试机时间精度限制。', 'Assuming the search gives infinite precision: it is limited by the tester time resolution.'),
    ],
  },

  /* ---------------- 07 时序裕量 ---------------- */
  'margin:0': {
    fields: {
      setup: note(
        loc(
          'Setup 是「数据稳定」到「时钟上升沿」的时间：时钟时刻减去数据稳定时刻。',
          'Setup is the time from data becoming stable to the clock rising edge: clock time minus data-stable time.',
        ),
        loc(
          'Setup 的起点是数据稳定的那一刻，终点是时钟沿。算算这两个时刻差多少。',
          'Setup starts when data becomes stable and ends at the clock edge. Compute the difference between those two instants.',
        ),
      ),
      hold: note(
        loc(
          'Hold 是「时钟上升沿」到「数据改变」的时间：数据改变时刻减去时钟时刻。',
          'Hold is the time from the clock rising edge to data changing: data-change time minus clock time.',
        ),
        loc(
          'Hold 的起点是时钟沿，终点是数据改变。别把两个窗口的起止弄反。',
          'Hold starts at the clock edge and ends when data changes. Do not swap the ends of the two windows.',
        ),
      ),
      edge: note(
        loc(
          '测 Setup 时移动时钟前的数据边沿，把时钟后的边沿留足裕量；测 Hold 则反过来。一次只动一个边沿。',
          'For setup you sweep the pre-clock data edge and leave the post-clock edge with margin; hold is the reverse. Move one edge at a time.',
        ),
        loc(
          '一次只移动一个边沿。测 Setup 的时候，动的应该是时钟之前那个。',
          'Move one edge at a time. When measuring setup, the one to move is the edge before the clock.',
        ),
      ),
      verdict: note(
        loc(
          'Setup 和 Hold 要分别和各自的最小值比，任何一项不够都判失效。',
          'Setup and hold are each compared with their own minimum; failing either one fails the part.',
        ),
        loc(
          '两个窗口都要满足规格，不能只看其中一个。',
          'Both windows must meet the spec; looking at one is not enough.',
        ),
      ),
    },
    pitfalls: [
      loc('把 Setup 和 Hold 的起止点弄反，算出来的窗口没有物理意义。', 'Swapping the endpoints of setup and hold: the resulting windows mean nothing.'),
      loc('一次同时移动两个边沿：测到的不是单一路径的边界。', 'Moving both edges at once: the result is not the boundary of a single path.'),
    ],
  },

  'margin:1': {
    fields: {
      rate: note(
        loc(
          '频率和周期互为倒数：f(MHz) = 1000 / 周期(ns)。不要用「大概几兆」去估。',
          'Frequency and period are reciprocals: f(MHz) = 1000 / period(ns). Do not estimate by feel.',
        ),
        loc(
          '把周期换算成频率：1000 除以周期（ns）得到 MHz。',
          'Convert period to frequency: 1000 divided by the period in ns gives MHz.',
        ),
      ),
      width: note(
        loc(
          '低脉宽 = 周期 − 高脉宽。规格约束的是低脉宽时，就不能直接填高脉宽。',
          'Low width = period − high width. When the spec constrains the low width, do not enter the high width.',
        ),
        loc(
          '先看规格约束的是高脉宽还是低脉宽，再用周期减去另一个。',
          'Check whether the spec constrains the high or the low width, then subtract the other from the period.',
        ),
      ),
      verdict: note(
        loc(
          '频率和脉宽是两个独立约束，必须同时满足。频率够但脉宽不够，同样不覆盖工单。',
          'Frequency and pulse width are independent constraints and must both be met. Enough frequency with too little width still fails the ticket.',
        ),
        loc(
          '两个条件都要检查：频率下限和低脉宽下限。',
          'Check both conditions: the frequency floor and the low-width floor.',
        ),
      ),
    },
    pitfalls: [
      loc('只算频率不看脉宽：器件在窄脉冲下同样会失效。', 'Checking only frequency: the device fails just as well with a narrow pulse.'),
      loc('把高脉宽当成规格要求的低脉宽填进去。', 'Entering the high width where the spec asks for the low width.'),
    ],
  },

  /* ---------------- 08 流程与分箱 ---------------- */
  'flow:0': {
    fields: {
      order: note(
        loc(
          '顺序由依赖关系决定：先确认接触（开短路），再上电跑宽松功能证明能预置状态，然后才跑依赖状态的 DC 和 AC。',
          'Order follows dependencies: confirm contact first (opens/shorts), then power up and run a relaxed functional pattern to prove the state can be set, and only then run state-dependent DC and AC.',
        ),
        loc(
          '每个测试项的前提是什么？接触没确认就上电、状态没预置就跑 DC，都会让读数没有意义。',
          'What does each item depend on? Powering up before contact is confirmed, or running DC before the state is set, makes the readings meaningless.',
        ),
      ),
      invalid: note(
        loc(
          '配置无效时读数不可信：既不能算器件失效，也不能当 PASS 放行，只能进 RETEST。',
          'With an invalid setup the reading is not trustworthy: it is neither device fallout nor a pass, so it goes to RETEST.',
        ),
        loc(
          '把「程序配错了」和「芯片坏了」分开。配置问题的去向不是失效 Bin。',
          'Separate "the program is wrong" from "the chip is bad". A setup problem does not belong in a failure bin.',
        ),
      ),
      power: note(
        loc(
          '断电要放在所有测试做完之后：AC 和 DC 都依赖上电状态，提前断电后面的测试就没法做。',
          'Power-down belongs after every test: both AC and DC need the powered state, and powering down early makes the rest impossible.',
        ),
        loc(
          '还有测试项没跑完就断电，后面的测试还做得了吗？',
          'If you power down while tests remain, can the rest still run?',
        ),
      ),
    },
    pitfalls: [
      loc('把配置错误算进失效 Bin：良率数据会被污染。', 'Binning a setup error as fallout: the yield data gets corrupted.'),
      loc('先跑 DC/AC 再做开短路：接触不良会被当成器件失效。', 'Running DC/AC before opens/shorts: bad contact looks like device fallout.'),
    ],
  },

  'flow:1': {
    fields: {
      verdict: note(
        loc(
          '先看条件和单位，再看规格方向。条件不成立时既不是 Pass 也不是 Fail，而是「条件无效」。',
          'Check conditions and units first, then the limit direction. When the condition does not hold the row is neither pass nor fail: it is invalid.',
        ),
        loc(
          '这一行的测试条件成立吗？条件不成立时，读数再漂亮也不能判定。',
          'Does the test condition hold? If not, no reading, however nice, can be judged.',
        ),
      ),
      bin: note(
        loc(
          '去向要跟结论对应：条件无效 → RETEST；DC 超限 → DC_FAIL；AC 超限 → AC_FAIL；全部通过才进 PASS。',
          'The disposition follows the verdict: invalid condition → RETEST, DC over limit → DC_FAIL, AC over limit → AC_FAIL, and PASS only when everything passes.',
        ),
        loc(
          '先确定这一行属于 DC 还是 AC，再决定失效 Bin；条件无效时去向不是失效 Bin。',
          'Decide whether the row is DC or AC before choosing a failure bin; an invalid condition does not go to a failure bin.',
        ),
      ),
    },
    pitfalls: [
      loc('单位没换算就判：0.012 A 是 12 mA，不是 12 µA。', 'Judging without converting units: 0.012 A is 12 mA, not 12 µA.'),
      loc('把条件无效的一行判成 Fail 并分进失效 Bin：应该复测。', 'Failing an invalid-condition row into a fallout bin: it should be retested.'),
    ],
  },
}
