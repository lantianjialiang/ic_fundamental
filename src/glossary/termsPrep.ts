import { loc } from '../i18n/locale'
import { type ModuleId } from '../modules/catalog'
import { type GlossaryTerm } from './terms'

/** 预备轨（B）与产线模拟器（X03）的入门名词。 */
export const PREP_TERMS: GlossaryTerm[] = [
  {
    id: 'fabless',
    term: 'Fabless',
    name: loc('无晶圆厂设计公司', 'Fabless company'),
    def: loc(
      '只做芯片设计和销售，把制造交给 Foundry、封装测试交给 OSAT。手机 SoC、GPU 公司多是这种模式。见 {@pIndustry}。',
      'A company that designs and sells chips but owns no fab: manufacturing goes to a foundry and assembly / test to an OSAT. Most phone SoC and GPU vendors work this way. See {@pIndustry}.',
    ),
    lessons: ['pIndustry'],
  },
  {
    id: 'foundry',
    term: 'Foundry',
    name: loc('晶圆代工厂', 'Wafer foundry'),
    def: loc(
      '按客户的设计把电路做在晶圆上的工厂。同一个工艺节点可以服务多家 Fabless，靠 MPW / 光罩排产。见 {@pIndustry}、{@mfgFab}。',
      'The factory that turns a customer’s design into circuits on wafers. One process node serves many fabless customers through masks and multi-project wafers. See {@pIndustry} and {@mfgFab}.',
    ),
    lessons: ['pIndustry', 'mfgFab'],
  },
  {
    id: 'idm',
    term: 'IDM',
    name: loc('垂直整合制造商', 'Integrated device manufacturer'),
    def: loc(
      'Integrated Device Manufacturer：设计、制造、封装测试都在自己体系内完成。与 Fabless + Foundry + OSAT 的分工相对。见 {@pIndustry}。',
      'Integrated Device Manufacturer: design, fabrication, assembly and test all sit inside one company, in contrast to the Fabless + Foundry + OSAT split. See {@pIndustry}.',
    ),
    lessons: ['pIndustry'],
  },
  {
    id: 'osat',
    term: 'OSAT',
    name: loc('封装测试代工厂', 'Outsourced semiconductor assembly and test'),
    def: loc(
      '承接封装和成品测试的代工厂。晶圆从 Foundry 出来后，在这里切割、贴装、键合、入壳，再做 FT。见 {@pIndustry}、{@pPackage}。',
      'The outsourced assembly and test house: wafers from the foundry are diced, attached, bonded and packaged here, then tested in final test. See {@pIndustry} and {@pPackage}.',
    ),
    lessons: ['pIndustry', 'pPackage'],
  },
  {
    id: 'kgd',
    term: 'KGD',
    name: loc('已知良品裸片', 'Known good die'),
    def: loc(
      'Known Good Die：经过足够测试、可以放心拿去做多芯片封装的裸片。堆叠前不确认 KGD，后道良率会连乘暴跌。见 {@apkOverview}。',
      'Known Good Die: a bare die tested well enough to be trusted in a multi-chip package. Without KGD before stacking, yields multiply and collapse. See {@apkOverview}.',
    ),
    lessons: ['pSilicon', 'apkOverview'],
  },
  {
    id: 'resistor',
    term: 'Resistor',
    name: loc('电阻', 'Resistor'),
    def: loc(
      '阻碍电流流动的元件，R = V / I。测试里的限流、分压、上拉下拉、接触电阻都靠它理解。见 {@pParts}、{@pMeasure}。',
      'A component that resists current, with R = V / I. Current limits, dividers, pull-ups / pull-downs and contact resistance all rest on it. See {@pParts} and {@pMeasure}.',
    ),
    lessons: ['pParts', 'pMeasure'],
  },
  {
    id: 'capacitor',
    term: 'Capacitor',
    name: loc('电容', 'Capacitor'),
    def: loc(
      '储存电荷的元件，电流 i = C·dv/dt。上电瞬态、去耦和 IDDQ 稳定时间都和它有关。见 {@pParts}。',
      'A component that stores charge, with i = C·dv/dt. Power-up transients, decoupling and IDDQ settling time all involve it. See {@pParts}.',
    ),
    lessons: ['pParts'],
  },
  {
    id: 'diode',
    term: 'Diode',
    name: loc('二极管 / 保护二极管', 'Diode / protection diode'),
    def: loc(
      '单向导通的 PN 结。脚对 VDD / VSS 的 ESD 保护二极管，正是开短路测试读到约 0.65 V 的原因。见 {@pParts}、{@fOpens}。',
      'A PN junction that conducts mainly one way. The ESD protection diodes from a pin to VDD / VSS are why an opens / shorts test reads about 0.65 V. See {@pParts} and {@fOpens}.',
    ),
    lessons: ['pParts', 'fOpens'],
  },
  {
    id: 'ohm-law',
    term: 'Ohm’s law',
    name: loc('欧姆定律', 'Ohm’s law'),
    def: loc(
      'V = I·R。桌上的电压电流测量、DC 参数测试和接触电阻估算都从这一条出发。见 {@pMeasure}、{@fBasics}。',
      'V = I·R. Bench voltage / current measurement, DC parametric tests and contact-resistance estimates all start here. See {@pMeasure} and {@fBasics}.',
    ),
    lessons: ['pMeasure', 'fBasics'],
  },
  {
    id: 'cpk',
    term: 'Cpk',
    name: loc('过程能力指数', 'Process capability index'),
    def: loc(
      '同时考虑均值偏移和分布宽度的过程能力指标。量产模拟里读 Cpk，是为了分清“限值太紧”和“工艺真的飘了”。见 {@sim}。',
      'A process-capability index that accounts for both mean shift and spread. Reading Cpk in the production simulator tells a tight limit apart from a drifting process. See {@sim}.',
    ),
    lessons: ['sim'],
  },
  {
    id: 'wafer-map',
    term: 'Wafer map',
    name: loc('晶圆图', 'Wafer map'),
    def: loc(
      '把每颗 die 的 Pass / Fail 或 Bin 按位置画出来的图。边缘集中、整片成块、随机散点指向完全不同的故障根因。见 {@sim}、{@mfgCp}。',
      'A positional plot of each die’s pass / fail result or bin. Edge clusters, whole blocks and random dots point to very different root causes. See {@sim} and {@mfgCp}.',
    ),
    lessons: ['sim', 'mfgCp'],
  },
  {
    id: 'overkill',
    term: 'Overkill',
    name: loc('过杀', 'Overkill'),
    def: loc(
      '好芯片被判 Fail。限值太紧、接触不良或测试条件不对都会过杀，损失的是良率和成本。见 {@sim}。',
      'A good part called Fail. Tight limits, poor contact or wrong test conditions cause overkill and cost yield. See {@sim}.',
    ),
    lessons: ['sim'],
  },
  {
    id: 'underkill',
    term: 'Underkill',
    name: loc('漏检', 'Underkill'),
    def: loc(
      '坏芯片被判 Pass 流到客户手里。限值太松、向量没激发缺陷或测试覆盖不够都会漏检，代价是客退和信誉。见 {@sim}。',
      'A bad part called Pass and shipped. Loose limits, vectors that never excite the defect or weak coverage cause underkill, with returns and lost trust as the price. See {@sim}.',
    ),
    lessons: ['sim'],
  },
]

/** 已有词条在预备轨里也出现过，补一条课程引用即可。 */
export const PREP_EXTRA_LESSONS: Record<string, ModuleId[]> = {
  wafer: ['pSilicon'],
  die: ['pPackage'],
  yield: ['pSilicon'],
  mask: ['pHistory'],
}
