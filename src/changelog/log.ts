import { loc, type LText } from '../i18n/locale'
import { type ModuleId } from '../modules/catalog'

/**
 * 网站更新日志，新的在前。
 * 学生能看到的改动，在数组最前面加一条。id 定了就别改。
 * 2026-09-24 到上一条之间的旧记录，按 git 提交整理成一条一条。
 */
export type ChangeEntry = {
  id: string
  date: string
  title: LText
  body: LText
  lessons: ModuleId[]
}

export const CHANGELOG: ChangeEntry[] = [
  {
    id: '2026-12-17-digital-testing-book-diagrams',
    date: '2026-12-17',
    title: loc('补齐中文版的 DC 测试图与 SRAM 读周期图', 'Completed the Chinese edition’s DC test diagrams and SRAM read timing'),
    body: loc(
      '第 6 章补齐图 6-1 至 6-23 的图号和说明，包括 VOH/IOH、VOL/IOL、IDD、漏电和 Input Clamp。第 8 章补绘 20 ns 的 SRAM Read Cycle。全书正文与图注去掉反复出现的来源提示。',
      'Chapter 6 now includes figures 6-1 through 6-23 with explanations for VOH/IOH, VOL/IOL, IDD, leakage and input clamp. Chapter 8 adds the 20 ns SRAM read-cycle diagram. Repeated source notes were removed from chapter text and captions.',
    ),
    lessons: [],
  },
  {
    id: '2026-12-17-digital-testing-book-zh',
    date: '2026-12-17',
    title: loc('新增《数字半导体测试基础》中文课程', 'Added a Chinese digital semiconductor testing course'),
    body: loc(
      '从首页「核心必修」打开 Guy Perry 教材的中文版课程。课程按原书顺序提供 16 章正文，以及独立的练习与答案、术语表和 Datasheet。',
      'Open the Chinese edition of Guy Perry’s textbook from Core Essentials on the homepage. The course includes 16 chapters in the original order, separate exercises and answers, a glossary, and datasheets.',
    ),
    lessons: [],
  },
  {
    id: '2026-12-11-pe-tug-of-war',
    date: '2026-12-11',
    title: loc('管脚电子补上“DUT 与电流负载的拉锯”', 'Pin electronics: the DUT versus the current load'),
    body: loc(
      'F03「动手：管脚电子」的输出（比较 + 负载）原先只讲二极管桥怎么分流，没讲 IOL / IOH 和 DUT 输出之间的拉锯，也没画出电流往哪边走。现在通道图在输出状态下用流动的小圆点画出四条支路的电流方向和大小（金点进 DUT 是 IOL，蓝点出 DUT 是 IOH），并在管脚旁标出方向；新增「动手：DUT 输出级和电流负载的拉锯」：把输出级拆成 VDD + 上拉管 / 下拉管导通电阻 Ron，负载电流在 Ron 上压掉 I×Ron 才剩下管脚电压，可调负载电流和 Ron，看电流怎么把管脚电压拽走、DUT 怎么撑、撑不住时跌破 VOH / 抬过 VOL。',
      'In F03 "Try it: pin electronics", the output (compare + load) part only explained how the diode bridge splits the current. It did not cover the tug of war between IOL / IOH and the DUT output, and never showed which way the current flows. The channel figure now draws the four bridge branches as moving dots whose direction and size follow the current (gold into the DUT is IOL, blue out of the DUT is IOH), with a direction label at the pin. A new "Try it: the DUT output stage versus the current load" block takes the output stage apart into VDD plus the pull-up / pull-down on-resistance Ron: the load current drops I×Ron across Ron before reaching the pin, and you can adjust load current and Ron to watch the current drag the pin voltage down, the DUT push back, and the pin fall below VOH or rise above VOL when it cannot hold.',
    ),
    lessons: ['fIntro'],
  },
  {
    id: '2026-12-10-rule-buttons-bin-count',
    date: '2026-12-10',
    title: loc('守则表按钮排版与分选机 Bin 口径统一', 'Rule-table layout and handler bin wording unified'),
    body: loc(
      'F03「动手：测试工程守则」里，点第一条守则后展开的解析会把第一列撑宽，导致所有行的「可以 / 违规」按钮竖排；现在固定判断列宽度并禁止按钮换行，点击后始终横排。F02 总结原写「分选机至少 3 个 Bin」，与正文模拟器和第 5 题冲突；统一为物理下限 2 个（好品、坏品），常见第 3 个放复测件。示意图里的「未测 Bin」也改为「未测料仓（供料器）」，明确未测芯片不占 Bin。',
      'In F03 "Try it: test engineering rules", expanding the first explanation widened the first column and stacked the OK / Violation buttons in every row; the decision column now has a fixed width and buttons never wrap. The F02 takeaway said "a handler needs at least 3 bins", contradicting the simulator and question 5; it now states the physical minimum of 2 bins (good and reject), with a common third for retest. The figure label "Untested bin" is now "Input hopper (feeder)", making it explicit that untested chips do not occupy a bin.',
    ),
    lessons: ['fIntro', 'fAte'],
  },
  {
    id: '2026-12-09-spec-table-clarify',
    date: '2026-12-09',
    title: loc('核对全部答案，澄清"出处表"与"程序对象"', 'Audited every answer and clarified source table vs program object'),
    body: loc(
      '逐题核对了八关全部 64 道题的标准答案：所有答案都在选项内、都能通过判分、四个变体无矛盾，数值与 DM74LS163A 规格表一致。针对 W1-07 的疑问，把字段名「这张表是」改成「出自规格书的哪张表」，选项注明「开关特性（交流参数）」，并在场景和解析里讲清两栏的区别：tPLH 是时间量，但 SN74LS163A 把 tPLH / tPHL / tSU / tH 都收在「Switching Characteristics（开关特性）」表里，所以出处选开关特性；写进程序才归 Timing 对象。出处和程序对象是两个不同问题。',
      'Audited all 64 questions across eight stages: every answer is among the options, passes scoring, stays consistent across four variants, and matches the DM74LS163A tables. For W1-07, the field "Source table" now reads "Which datasheet table", the option is labelled "Switching characteristics (AC)", and the scene and explanation spell out the distinction: tPLH is a time quantity, but the SN74LS163A groups tPLH / tPHL / tSU / tH under Switching Characteristics, so the source is that table while the program object is Timing. Source table and program object are two different questions.',
    ),
    lessons: [],
  },
  {
    id: '2026-12-09-score-ring-layout',
    date: '2026-12-09',
    title: loc('修正首页成绩环的文字排版', 'Fixed the score ring text layout on the home page'),
    body: loc(
      '首页圆形成绩环里的「8/8」和「140/160 分」原先被 grid 隐式行上下拉开，分数贴着底环。改成 flex 纵向紧凑居中，两行文字一起落在圆环中心。',
      'On the home page the "8/8" and "140/160 pts" inside the score ring were pushed apart by implicit grid rows, leaving the score hugging the bottom of the ring. They now use a tight flex column centred together inside the ring.',
    ),
    lessons: [],
  },
  {
    id: '2026-12-09-timing-figure',
    date: '2026-12-09',
    title: loc('时序图改成规格书画法', 'Timing figure redrawn the datasheet way'),
    body: loc(
      '「波形与时序」里的时序图改按 SN74LS163A 规格书 Figure 1 / Figure 2 的画法重画：波形带斜边并在过 Vref 处打刻度，tSU、tH、tPLH、tPHL 每个量都用一对箭头夹住自己的起点和终点，两端落在竖直虚线上，标注写清数值和中文名。延时改回规格书定义，从 CLK 边沿算到 QA 边沿，不再从数据脚算；数值也换成规格书的 tPLH 24 ns、tPHL 27 ns，与闯关题一致。',
      'The timing figure in "Waveforms and timing" is redrawn the way Figures 1 and 2 of the SN74LS163A datasheet do it: sloped edges with a tick where the waveform crosses Vref, and tSU, tH, tPLH and tPHL each held by a pair of arrows whose two ends sit on vertical dashed lines, labelled with the value and the name. Delay now follows the datasheet definition, measured from the CLK edge to the QA edge rather than from a data pin, and the values are the datasheet ones, tPLH 24 ns and tPHL 27 ns, matching the quiz.',
    ),
    lessons: [],
  },
  {
    id: '2026-12-09-game-briefing',
    date: '2026-12-09',
    title: loc('闯关课新增讲解区与逐项解析', 'Game course gains a briefing area and per-answer reasoning'),
    body: loc(
      '八关顶部新增「先讲清楚，再闯关」讲解区，按关卡自动挑最相关的模块：PE 卡电路（教材图重绘，F1 / F2 / K1 / K2 / K3 可点，含七个场景和「自己拨开关」模式）、Function HW 链路图（方框可点，另有 1–6 步数据流）、器件引脚与功能表、波形与时序术语（NRZ / RZ / DNRZ 等格式和 Strobe、tPD、setup / hold）。每张工单新增「每个空为什么这么选」和「常见错法」；没通过时会指出哪一类条件没成立、为什么必须成立，但不给答案，随机变体的防作弊不受影响。',
      'A "briefing first" area now sits at the top of all eight stages and picks the most relevant modules per stage: the PE card circuit (redrawn from the textbook, with clickable F1 / F2 / K1 / K2 / K3, seven scenarios and a manual switch mode), the Function HW chain (clickable blocks plus a six-step data flow), device pins and the function table, and waveform and timing terms (NRZ / RZ / DNRZ formats, strobe, tPD, setup / hold). Every work order now explains why each answer is what it is and lists the common mistakes; when a run does not pass you get a pointer to which kind of condition is unmet and why it must hold, without the answer, so the randomised variants stay cheat-resistant.',
    ),
    lessons: [],
  },
  {
    id: '2026-12-07-compact-header',
    date: '2026-12-07',
    title: loc('课程页顶栏默认收起', 'Compact lesson header'),
    body: loc(
      '进入课程后，顶栏收成一条窄条，只留「在哪一课」和展开按钮，正文多出一百多像素高度。点右上角「展开」恢复标题、简介、配色 / 语言开关和课程目录；展开后换课不会自动收起，刷新页面才回到收起态。首页和工具、术语表等页面不变。',
      'Inside a lesson the header now folds into a single slim bar showing only the lesson name and a Show button, giving the page about a hundred extra pixels. Choose Show to bring back the title, goal, theme and language switches and the lesson list; once shown it stays open as you switch lessons, and only a page reload folds it again. The home, tools and glossary pages are unchanged.',
    ),
    lessons: [],
  },
  {
    id: '2026-12-07-knowledge-fixes',
    date: '2026-12-07',
    title: loc('知识内容校对与术语补充', 'Knowledge review fixes and glossary additions'),
    body: loc(
      '按全站知识内容审查结果修正 25 处问题：中介层练习与虚拟 ATE 场景改为可达且与实测一致，存储器漏检 PPM 改用严格分母；统一测试流程、Bin 数、IOH 符号、D 轨示例规格和 IDDQ 限值写法；重算圆片 Touchdown 几何与 PCB 成本、热导、线距等口径，修正 STDF 计数和显示精度。术语表补录 235 条常用词；D03「Channel 的一拍」在坏芯片场景下改为说明 Y 卡在 0、读到 L。',
      'Twenty-five knowledge-content issues from a full-site review are fixed: the interposer exercise and virtual ATE scenarios are now reachable and match measured results, and memory escape PPM uses the strict denominator. Test flow, Bin count, IOH sign, the D-track example device and the IDDQ limit notation are now consistent. Wafer touchdown geometry, PCB cost, thermal and spacing figures, STDF counts and display precision are corrected. The glossary gains 235 common terms, and the D03 channel cycle now explains Y stuck at 0 and a read of L for the bad-chip case.',
    ),
    lessons: ['apkInterposer', 'sim', 'memCoverage', 'apkFlow', 'mfgCp', 'ate', 'fDc', 'dc', 'latch', 'pcbSupply', 'genStdf', 'mosReal'],
  },
  {
    id: '2026-12-01-onboarding',
    date: '2026-12-01',
    title: loc('入门路线、本地进度与全站浅色适配', 'Starter path, local progress and light-theme cleanup'),
    body: loc(
      '首页改成「核心必修 / 方向选修 / 工具箱」三组，并给出实习生入门路线；测验全对或点「标为已掌握」后，进度记在本机，首页和轨道页都能看到。X01 专注基础实验台，X02 去掉重复的实验台与题目；X03 加了三步上手引导。补上预备与产线模拟器的术语和问答，修好跳课、滚动位置和若干 SVG 描边，并让扩展轨道的图表跟随浅色主题。',
      'The home page now groups tracks into core essentials, electives and reference tools, with an intern starter path. Quizzes and a “mark as mastered” button save progress locally, shown on the home page and track pages. X01 keeps the basic bench; X02 drops the duplicated bench and questions; X03 gains a three-step warm-up. Prep and production-simulator terms and FAQs were added, lesson skipping and scroll position were fixed, and extended-track figures now follow the light theme.',
    ),
    lessons: ['intro', 'connection', 'fBasics', 'bench', 'vate', 'sim'],
  },
  {
    id: '2026-11-25-figures-layout',
    date: '2026-11-25',
    title: loc('图表与排版修正', 'Figure and layout fixes'),
    body: loc(
      '产业课把企业角色和 OSAT 营收表放回小节里，并补上 2025 年前十榜单。封装课修好倒装 BGA 里凸点到锡球的连线。MOS 入门课把平面、FinFET 和两种 GAA 的栅极沟道截面改成立体示意。应用电路课的小仿真区现在和上方卡片对齐。',
      'The industry lesson puts the company-role and OSAT revenue tables back into sections and adds the 2025 top-ten ranking. The package lesson fixes the flip-chip BGA connections from bumps to solder balls. The MOS introduction shows planar, FinFET and both GAA gates and channels as 3D-style figures. The applications lesson aligns the simulation area with the cards above.',
    ),
    lessons: ['pIndustry', 'pPackage', 'mosIntro', 'mosApps'],
  },
  {
    id: '2026-11-21-substrate-socket',
    date: '2026-11-21',
    title: loc('更新日志、基板厂、测试座和探针卡', 'Changelog, substrate makers, sockets and probe cards'),
    body: loc(
      '全站加上这份更新日志。封装基板课写入基板厂名单，并分开封测厂。制造流程新增两课：负载板 PCB 上的 Socket，以及探针卡自己的 PCB、空间转换和过驱动。',
      'The site gains this changelog. The package-substrate lesson lists substrate makers and separates the OSAT. Two manufacturing lessons cover the socket on the load-board PCB, and the probe card PCB, space transformer and overdrive.',
    ),
    lessons: ['mfgSubstrate', 'mfgSocket', 'mfgProbe'],
  },
  {
    id: '2026-11-16-review',
    date: '2026-11-16',
    title: loc('复盘并补充课程', 'Review and extra lesson material'),
    body: loc(
      '复盘已有课程，补充先进封装、高速，以及基础、存储、MOS 和预备里的内容。',
      'Reviewed existing lessons and added material in advanced packaging, high-speed, fundamentals, memory, MOS and prep.',
    ),
    lessons: ['apkOverview', 'hsBasics'],
  },
  {
    id: '2026-11-12-tools',
    date: '2026-11-12',
    title: loc('常用工具', 'Tools'),
    body: loc(
      '首页和顶栏加入常用工具：进制、电路和 PCB 尺寸一类的计算器。',
      'The home page and top bar gain Tools: calculators for number bases, circuits and PCB dimensions.',
    ),
    lessons: [],
  },
  {
    id: '2026-11-07-phone',
    date: '2026-11-07',
    title: loc('手机上的排版', 'Layout on a phone'),
    body: loc(
      '收紧页头、导航和反馈区在窄屏上的排版。',
      'Tightened the header, navigation and feedback layout on a narrow screen.',
    ),
    lessons: [],
  },
  {
    id: '2026-11-05-learn-first',
    date: '2026-11-05',
    title: loc('先讲知识，再做题', 'Explain first, then the questions'),
    body: loc(
      '各条轨道的课页改成先读懂、再练习、再做题。制造、模拟、高速、射频、存储、功率、传感器、硅光和可靠性都按这个顺序重排过。',
      'Lesson pages now read as learn, then practice, then questions. Manufacturing, analog, high-speed, RF, memory, power, sensors, silicon photonics and reliability were rearranged to that order.',
    ),
    lessons: ['mfgOverview', 'anaOverview'],
  },
  {
    id: '2026-11-05-home',
    date: '2026-11-05',
    title: loc('首页和轨道名称', 'Home page and track names'),
    body: loc(
      '调整首页介绍和各轨道的名称、简介。',
      'Adjusted the home-page introduction and the name and blurb of each track.',
    ),
    lessons: [],
  },
  {
    id: '2026-11-05-pcb-3d',
    date: '2026-11-05',
    title: loc('PCB 三维视图', 'PCB 3D view'),
    body: loc(
      'PCB 入门课加上可转的三维板子，用来指螺丝、走线、过孔、地平面和屏蔽罩。',
      'The PCB introduction gains a rotatable 3D board for pointing out the screw, traces, vias, ground plane and shield.',
    ),
    lessons: ['pcbIntro'],
  },
  {
    id: '2026-11-04-pcb',
    date: '2026-11-04',
    title: loc('PCB 题目', 'PCB questions'),
    body: loc(
      '更新 PCB 各课的练习和题目。',
      'Updated the practice steps and questions in the PCB lessons.',
    ),
    lessons: ['pcbBasics'],
  },
  {
    id: '2026-11-03-sensor-photonics',
    date: '2026-11-03',
    title: loc('传感器和硅光', 'Sensors and silicon photonics'),
    body: loc(
      '新开传感器和硅光两条轨道，并补充功率与可靠性的内容。',
      'Opened the sensor and silicon-photonics tracks, and added more power and reliability material.',
    ),
    lessons: ['snsOverview', 'picOverview'],
  },
  {
    id: '2026-10-24-power-qual',
    date: '2026-10-24',
    title: loc('产线模拟器、STDF、功率和可靠性', 'Production simulator, STDF, power and reliability'),
    body: loc(
      '数字课后面的模拟器重做。新增 STDF 和多 Site 两课，并开出功率器件和可靠性（含车规向）两条轨道。',
      'Rebuilt the simulator that follows the digital lessons. Added STDF and multi-site lessons, and opened the power-device and reliability tracks.',
    ),
    lessons: ['sim', 'genStdf', 'genMultisite', 'pwrSelector', 'relBurnIn'],
  },
  {
    id: '2026-10-20-four-tracks',
    date: '2026-10-20',
    title: loc('模拟、存储、射频、高速', 'Analog, memory, RF and high-speed'),
    body: loc(
      '一次加上模拟、存储、射频、高速四条轨道。',
      'Added the analog, memory, RF and high-speed tracks in one pass.',
    ),
    lessons: ['anaOverview', 'memStructure', 'rfOverview', 'hsBasics'],
  },
  {
    id: '2026-10-17-atesim',
    date: '2026-10-17',
    title: loc('ATE 产线模拟', 'ATE production simulation'),
    body: loc(
      '加上整条产线的模拟：改限值、跑一批、看良率和晶圆图。',
      'Added a full production-line simulation: edit limits, run a lot, read yield and the wafer map.',
    ),
    lessons: ['sim'],
  },
  {
    id: '2026-10-15-glossary',
    date: '2026-10-15',
    title: loc('术语表和常见问题', 'Glossary and FAQ'),
    body: loc(
      '术语表和常见问题收进站内，MOS 和 PCB 的词条一起放上来。',
      'The glossary and FAQ moved into the site, including the MOS and PCB terms.',
    ),
    lessons: [],
  },
  {
    id: '2026-10-15-prep-mos-pcb',
    date: '2026-10-15',
    title: loc('预备、MOS 和 PCB', 'Prep, MOS and PCB'),
    body: loc(
      '新开三条基础轨道：预备、MOS 管、PCB。',
      'Opened three foundation tracks: prep, the MOS transistor and PCB.',
    ),
    lessons: ['pIndustry', 'mosIntro', 'pcbIntro'],
  },
  {
    id: '2026-10-14-prep',
    date: '2026-10-14',
    title: loc('更前面的基础课', 'Earlier foundation lessons'),
    body: loc(
      '在数字测试前面加预备课，先讲产业、硅片和封装这些名词。',
      'Added prep lessons in front of digital test, for industry, silicon and package vocabulary.',
    ),
    lessons: ['pIndustry'],
  },
  {
    id: '2026-10-11-icon',
    date: '2026-10-11',
    title: loc('站名和图标', 'Site name and icon'),
    body: loc(
      '站点改名并换上图标。',
      'Renamed the site and replaced the icon.',
    ),
    lessons: [],
  },
  {
    id: '2026-10-11-fund',
    date: '2026-10-11',
    title: loc('数字测试基础轨道', 'Digital-test fundamentals track'),
    body: loc(
      '把数字测试基础那一条轨道补全，包括物理连接的三维场景。',
      'Filled out the digital-test fundamentals track, including the 3D physical-connection scene.',
    ),
    lessons: ['fAte', 'connection'],
  },
  {
    id: '2026-10-11-faq',
    date: '2026-10-11',
    title: loc('提问入口', 'A way to ask'),
    body: loc(
      '常见问题页加上提问入口，并修了一批页面问题。',
      'The FAQ page gained a way to send a question, and a batch of page issues was fixed.',
    ),
    lessons: [],
  },
  {
    id: '2026-10-11-basics',
    date: '2026-10-11',
    title: loc('基础课的讲解', 'Explanations in the basics'),
    body: loc(
      '收紧基础课和物理连接课的讲解、图和练习。',
      'Tightened the explanations, figures and practice in the basics and the physical-connection lesson.',
    ),
    lessons: ['intro', 'connection'],
  },
  {
    id: '2026-10-10-chapters',
    date: '2026-10-10',
    title: loc('补齐章节', 'The rest of the chapters'),
    body: loc(
      '数字测试从直流、功能、时序一路补到扫描和程序。',
      'Digital test was filled in from DC, functional and timing through scan and the program.',
    ),
    lessons: ['dc', 'func', 'timing', 'scan', 'program'],
  },
  {
    id: '2026-10-10-theme',
    date: '2026-10-10',
    title: loc('主题和课页细节', 'Theme and lesson detail'),
    body: loc(
      '统一全站主题，并把已有课页的细节写清楚。',
      'Unified the site theme and spelled out the detail on the lessons that already existed.',
    ),
    lessons: ['intro'],
  },
  {
    id: '2026-09-24-explain',
    date: '2026-09-24',
    title: loc('把解释写清楚', 'Clearer explanations'),
    body: loc(
      '功能、时序、向量、扫描这几课的解释改得更直白。',
      'Rewrote the explanations in functional, timing, vector and scan so they read more directly.',
    ),
    lessons: ['func', 'timing', 'vector', 'scan'],
  },
  {
    id: '2026-09-24-after-third',
    date: '2026-09-24',
    title: loc('第三课之后的内容', 'Material after the third lesson'),
    body: loc(
      '在开篇和物理连接之后，补上 ATE、PMU、规格、直流、功能和时序。',
      'After the opener and the physical connection, added ATE, the PMU, specs, DC, functional and timing.',
    ),
    lessons: ['ate', 'pmu', 'spec', 'dc'],
  },
  {
    id: '2026-09-24-first',
    date: '2026-09-24',
    title: loc('第一版', 'First version'),
    body: loc(
      '站点第一版：能看测试在测什么，以及 DUT 怎样接到测试机。更早的修改没有进 git。',
      'First version of the site: what test measures, and how the DUT is wired to the tester. Changes before this were not in git.',
    ),
    lessons: ['intro', 'connection'],
  },
]
