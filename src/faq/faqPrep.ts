import { loc } from '../i18n/locale'
import { type FaqGroup } from './faq'

/** 预备轨（B）与产线模拟器（X03）的入门问答。 */
export const PREP_FAQ_GROUP: FaqGroup = {
  id: 'prep',
  title: loc('零基础先读：行业、元件与上手顺序', 'Start here: industry, components and where to begin'),
  items: [
    {
      id: 'industry-roles',
      q: loc('Fabless、Foundry、OSAT、IDM 分别做什么？我该从哪一家看起？', 'What do fabless companies, foundries, OSATs and IDMs do? Where should I start?'),
      a: loc(
        'Fabless 只设计和卖芯片；Foundry 把设计做在晶圆上；OSAT 负责切割、封装和成品测试；IDM 自己全做。测试工程师通常夹在 Foundry / OSAT 之间：晶圆出来后做 CP，封装后做 FT。先记住这条产业链，再看 {@pIndustry}，不必先背公司名。',
        'A fabless company designs and sells; a foundry builds the circuit on wafers; an OSAT dices, packages and tests; an IDM does all of it. A test engineer sits between foundry and OSAT: CP after the wafer, FT after packaging. Learn the chain first in {@pIndustry}; company names can wait.',
      ),
      lessons: ['pIndustry', 'pPackage'],
    },
    {
      id: 'wafer-to-package',
      q: loc('Wafer、Die、Yield、KGD 这几个词怎么分？', 'How do wafer, die, yield and KGD differ?'),
      a: loc(
        'Wafer 是一整片圆晶圆，上面有许多颗 Die；切割封装后才是芯片。Yield 是合格 Die 占总数的比例。KGD 是“已知良品裸片”：准备做堆叠或多芯片封装前，必须确认每一颗裸片都是好的，否则良率会连乘。见 {@pSilicon} 和 {@apkOverview}。',
        'A wafer is the round silicon disc holding many dies; after dicing and packaging a die becomes a chip. Yield is the share of good dies. KGD means “known good die”: before stacking or multi-chip packaging you must know each die is good, or yields multiply and fall. See {@pSilicon} and {@apkOverview}.',
      ),
      lessons: ['pSilicon', 'apkOverview'],
    },
    {
      id: 'first-steps',
      q: loc('我是实习生，B / T / D / F / X 五条轨该按什么顺序看？', 'As an intern, in what order should I study B / T / D / F / X?'),
      a: loc(
        '先 B（行业与电学）和 T（MOS 与数字电路）打底；再用 D 的动画建立“测什么、接到哪”的画面；然后跟 F 用一颗 256×4 SRAM 把量产程序从头走一遍；最后到 X 亲手拧旋钮。D 和 F 讲的是同一批主题的两种讲法，不是两遍新课：看 D 建立直觉，看 F 学会写程序。',
        'Start with B (industry and electricity) and T (MOS and digital logic). Use D animations to see what is tested and how it connects, then follow F through a production program on one 256×4 SRAM, and finish by turning knobs in X. D and F teach the same topics two ways, not twice: D builds intuition, F teaches the program.',
      ),
      lessons: ['pIndustry', 'mosPrimer', 'intro', 'fBasics', 'vate'],
    },
    {
      id: 'opens-polarity',
      q: loc('开短路前面读 +0.6 V，实验里却是 −0.65 V，为什么？', 'Why does opens / shorts read +0.6 V in one place and −0.65 V in the lab?'),
      a: loc(
        '差别在 Force 电流的方向和测的是哪一只保护二极管。往管脚灌 +I 时，电流经对 VDD 的上二极管流走，读到约 +0.6 V；从管脚抽出 −I（Force −100 µA）时，电流经对 VSS 的下二极管流回，读到约 −0.65 V。两者都是“一只二极管压降”，只是极性相反。见 {@fOpens} 与 {@vate}。',
        'The sign depends on the force direction and which protection diode conducts. Forcing +I into a pin sends current through the upper diode to VDD and reads about +0.6 V; pulling −I out of the pin (force −100 µA) returns current through the lower diode to VSS and reads about −0.65 V. Both are one diode drop, with opposite polarity. See {@fOpens} and {@vate}.',
      ),
      lessons: ['pParts', 'fOpens', 'vate'],
    },
    {
      id: 'production-sim-quick',
      q: loc('X03 产线模拟器有六个页签，第一次打开先做什么？', 'X03 has six tabs. What should I do first?'),
      a: loc(
        '按三步走：① 在「测试程序」里只改一两个限值，看看会碰到哪些测试项；② 到「批量统计」跑 500 颗，先把良率、Bin、直方图和 Wafer Map 对上，再看 Cpk；③ 进「故障场景」选一道诊断题，用刚才的图找根因。结果由固定种子生成，同一种子重跑逐位一致。见 {@sim}。',
        'Three steps: ① change only one or two limits in “Test program” and see which tests are involved; ② run 500 dice in “Lot statistics” and match yield, bins, histograms and the wafer map before reading Cpk; ③ pick a diagnosis in “Fault scenarios” and use the map you just saw to find the root cause. Results come from a fixed seed, so the same seed replays bit for bit. See {@sim}.',
      ),
      lessons: ['sim'],
    },
  ],
}
