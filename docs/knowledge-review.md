# 知识内容 Review 报告（供 AI 工具直接实施）

> **审查日期**：2026-12-07（4 轮，全站审完）
> **审查范围**：全站 169 节课、20 条轨道的**知识内容层面**——数值是否算对、公式口径是否自洽、跨课是否矛盾、解释是否到位。
> **不在范围内**：代码缺陷、样式、构建、i18n、导航。这些见 `docs/website-review.md`（2026-11-30）。
> **本文档定位**：每条问题都给出**文件路径 + 行号 + 现状 + 应改成什么**，可直接按条实施。
> **状态**：**已全部修复**（2026-12-07）。共 25 条问题（P0×3 / P1×7 / P2×15）+ 术语表缺口 235 条，均已落到业务代码；§8 记录采用的修复与验证结果。

---

## 0. 覆盖情况与置信度

| 轨道 | 前缀 | 课数 | 审查状态 | 方法 |
|---|---|---:|---|---|
| 预备 | B | 7 | ✅ 已审 | 通读 + 验算 |
| MOS 与数字电路 | T | 11 | ✅ 已审（**模型实测**） | 通读 + 验算（约 70 组数值） |
| PCB | — | 10 | ✅ 已审 | 通读 + 验算（约 45 组数值） |
| 数字测试导论 | D | 16 | ✅ 已审 | 通读 + 验算 |
| 量产测试流程 | F | 16 | ✅ 已审 | 通读 + 验算（fIntro/fFunc/fVector/fCreate/fQualify 补审） |
| 通用工具 | G | 2 | ✅ 已审（**模型实测**） | esbuild 编译 stdf/multisite 真跑 + STDF V4 规范核对 |
| 虚拟 ATE | X | 3 | ✅ 已审 | **引擎实测**（2000 颗 lot） |
| 模拟/混合信号 | A | 13 | ✅ 已审 | 通读 + 验算 |
| 高速数字 | H | 8 | ✅ 已审 | 通读 + 验算 |
| RF | R | 12 | ✅ 已审 | 通读 + 验算 |
| 存储器 | M | 12 | ✅ 已审 | 通读 + 验算 |
| 功率 | P | 8 | ✅ 已审 | 通读 + 验算 |
| 可靠性 | Q | 8 | ✅ 已审 | 通读 + 验算 |
| 传感器 | S | 8 | ✅ 已审 | 通读 + 验算 |
| 光电/硅光 | C | 9 | ✅ 已审 | 通读 + 验算 |
| 量产全流程 | W | 13 | ✅ 已审 | 通读 + 验算 |
| 先进封装 | K | 8 | ✅ 已审 | 通读 + 验算 |
| 术语表 | — | 682 词条 | ✅ 已审 + 缺口扫描 | 脚本比对 |
| FAQ | — | 45 题 + 13 个转发文件 | ✅ 已审 | 引用有效性扫描 + 数值验算 |

**未覆盖**：无。全站 20 条轨道、169 课、术语表、FAQ 均已审完。

**总体结论**：内容质量很高。四轮共验算约 480 组数值，绝大多数与物理模型自洽。发现的实质问题集中在**文案与引擎实现脱节**（X 轨）、**公式分母口径**（M 轨）、**任务可达性**（K 轨）、**跨课口径不统一**（D/F 轨、术语表）四类。

---

## 1. P0 — 必须修（会导致学生做不完题 / 读到错误结论）

### P0-1　apkInterposer 练习 2 永远无法完成

| 项 | 内容 |
|---|---|
| 文件 | `src/modules/apk/ApkInterposerPage.tsx` |
| 行号 | 92（`fitHit` 定义）、186（After 文案） |
| 相关 | `src/modules/apk/core.ts` 的 `floorplanArea` |

**现状**

```ts
// L92
const fitHit = useSticky(!plan.needsStitching && hbmN >= 4)
```

任务文案：「在不拼接的前提下，尽量多放 HBM」
After 文案：「**4 颗 HBM 还能留在 858 mm² 里面**。再往上加，面积越过一次曝光，就要拼接。」

**问题**

`floorplanArea` 用「每格取所有 die 的最大宽高」的统一网格模型——GPU 20×20 会把整个格子撑到 20×20，HBM 12×8 被迫占同样大的格子。即使全部滑杆取最小值（gpuW=15、space=1、margin=1）：

| hbmN | 网格 | 尺寸 | 面积 | 是否拼接 |
|---:|---|---|---:|---|
| 1 | 2×1 | 33×17 | 561 mm² | 否 |
| 2 | 2×2 | 33×33 | 1089 mm² | **是** |
| 3 | 2×2 | 33×33 | 1089 mm² | **是** |
| 4 | 3×2 | 49×33 | 1617 mm² | **是** |
| 5 | 3×2 | 49×33 | 1617 mm² | **是** |
| 6 | 3×3 | 49×49 | 2401 mm² | **是** |

hbmN ≥ 2 必然超过 858。已穷举 4(gpuW)×6(hbmN)×4(space)×4(margin)=**384 种组合**，`fitHit` 无一可达。

学生把 HBM 调到 4，读到的是「1617 mm² / 超过」，而提示写「4 颗还能留在 858 里面」——**读数与提示直接打架**。

**修法（任选其一）**

- **(a) 放宽滑杆下限**（改动最小）：`gpuW` min 15→10，`space` min 1→0.5，`margin` min 1→0.5。验证：gpuW=10、space=0.5、margin=0.5 时 hbmN=4 → 需重算确认落在 858 内。
- **(b) 改用混排版图模型**（教学上更真实）：GPU 与 HBM 允许不同格子尺寸（如 HBM 沿 GPU 两侧排布），而非统一网格。
- **(c) 改文案与条件**（最保守）：把任务改成「最多能放几颗不拼接」，After 改为「2 颗以内不拼接」，`fitHit` 改为 `!plan.needsStitching && hbmN >= 2`。

---

### P0-2　atesim 五个场景中 4 处文案数值与引擎实测不符

| 文件 | `src/modules/atesim/`（场景文案） |
|---|---|
| 相关 | `engine/scenarios.js`、`engine/instruments.js`、`engine/dut.js` |

**实测方法**：`globalThis.ATE={}` 后 require 加载 `engine/*.js`，用 `Lot.runLot` 跑 2000 颗 lot，读取 `stats.yieldPct / binCounts`。

| # | 场景 | 文案声称 | 引擎实测 | 偏差 |
|---|---|---|---|---|
| 1 | ② 限值过严·良率 | 「从 97% 掉到 60% 多」 | 基线 **90.6%** → **40.5%** | 起点与终点都错 |
| 2 | ② IDD 12.6mA | 「正好压在中位数附近，约一半好品判 Bin5」 | 中位数 12.006，但实测只有 **23.0%** 判 Bin5 | 「一半」不成立 |
| 3 | ③ 限值过松·良率 | 「良率一下到 99.9%」 | **93.0%** | 差 7 个点 |
| 4 | ⑤ 探针脏污 | 「整批良率比上一批低 4 个点」 | **20.7%**（比基线低 70 个点） | 量级错误 |

**附带两处**

- **⑤ 接触电阻漂移**：「从 6Ω 线性漂移到 156Ω（整个 lot）」。实现见 `engine/instruments.js` 的 `beginTouch`：
  ```js
  var frac = total ? Math.min(1, (dieIndex || 0) / total) : 0
  var base = cfg.contactR + cfg.contactDrift * frac
  ```
  漂移按 `dieIndex/total` 线性，**只有最后一颗才到 156Ω**。文案应改为「从 6Ω 起随测试进度线性漂移，末颗达到 156Ω」。

- **② 复测说法与实现矛盾**：文案说「失效 die 复测仍能通过」。实测 `retest=3` 只把良率从 40.5% 拉到 49.5%（找回 174 颗），靠的是 0.5% 读数噪声的边缘波动，**不是「复测能过」**。真正「复测能过」的是 ① 接触不良（67.4%→87.8%，找回 388 颗）。
  → ② 的判分点应改为「复测也过不了，因为限值卡在分布内」。

**修法**：以引擎实测值为准改文案，或调整场景参数让实测贴近文案。**建议改文案**——引擎数值本身自洽（见 §5 的核对）。

---

### P0-3　memCoverageModel 的 PPM 公式分母口径错误

| 文件 | `src/modules/mem/memCoverageModel.ts` |
|---|---|
| 行号 | 182（公式）、10（注释） |

**现状**

```ts
// L10 注释
// 出货不良 = (1 − e^(−λ(1−c))) × 10⁶（PPM，每百万颗**通过测试的器件**里实际有缺陷的数量）

// L182
return (1 - Math.exp(-lambda * (1 - coverage))) * 1e6
```

**问题**

注释声明分母是「通过测试的器件」，但公式 `1 − e^(−λ(1−c))` 的分母是**全部器件**。严格口径应再除以测试良率 `e^(−λc)`：

```
PPM_严格 = (1 − e^(−λ(1−c))) / e^(−λc) × 10⁶
```

**实测差距**

| λ | c | 现公式 | 严格口径 | 倍数 |
|---:|---:|---:|---:|---:|
| 1 | 0.99 | 9,950 | 26,778 | 2.7× |
| 2 | 0.90 | 181,269 | 1,096,615 | 6.0× |

**更严重的是同页自相矛盾**：页面同时显示「测试良率 = e^(−λc)」和这个 PPM，两者分母不同。学生若把 PPM 除以测试良率想还原「出货不良率」，会得到 **>100%** 的结果。

**修法**：二选一。
- 改公式为严格口径，同步更新注释与所有引用该数值的文案；
- 或保留现公式，把 L10 注释的分母改成「每百万颗**投入测试的器件**」，并检查同页是否有基于「通过测试」口径的除法。

---

## 2. P1 — 跨课矛盾 / 模型与文案冲突

### P1-1　apkFlow 的键合良率只乘 1 次，与同轨 apkStack 冲突

| 文件 | `src/modules/apk/ApkFlowPage.tsx` L73–74 |
|---|---|
| 冲突对象 | `src/modules/apk/ApkStackPage.tsx`、`src/modules/apk/core.ts` 的 `stackYieldW2W` |

**apkStack 的口径**（Quiz 原文）：
> 「键合良率可以忽略吗？」→「不可以：它要乘 n−1 次」「8 层就有 7 次键合」

实现也是对的：
```ts
export function stackYieldW2W(dieYields, bondYield) {
  return dieYields.reduce((acc, y) => acc * y, 1) * bondYield ** Math.max(0, dieYields.length - 1)
}
```

**apkFlow 却只乘 1 次**：
```ts
const yBare = 0.9 ** 8 * 0.95 * 0.97          // L73
const yKgd  = knownGoodProb(0.9, cov) ** 8 * 0.95 * 0.97   // L74
```

按 apkStack 口径应为 `0.9^8 × 0.95 × 0.97^8 = 0.3205`（现值 0.3967）。KGD 后 `0.913` 也会相应降低。

**为什么重要**：apkFlow 的 `related` 列表里就有 `apkStack`，两课互相引用，学生对照会拿到矛盾的数字。

**修法**：改 apkFlow 为 `× 0.97 ** 8` 并更新全部文案数值（0.397→0.321、0.913→新值、Quiz 解析、`takeaway`）；或在 apkFlow 补一句「这里把整叠键合合并成一次示意」，但**前者更好**——同轨口径应统一。

---

### P1-2　mfgCp 的效率模型与文案自相矛盾

| 文件 | `src/modules/mfg/core.ts` L149–154 |
|---|---|
| 文案位置 | `src/modules/mfg/MfgCpPage.tsx` L35（Quiz 解析）、L130（正文） |

**文案**（正文 L130）：
> 「效率 = die 数 ÷ (触点次数 × 一次扎下的 site 数)。**圆片边上经常凑不齐一整组，所以 4 个 site 不会正好快 4 倍**。」

Quiz 解析 L35：
> 「效率 = die 数 / (touchdown×site 数) **< 1**。」

**实现**：
```ts
export function planTouchdowns(dies, cols, rows) {
  const n = cols * rows
  const touchdowns = Math.ceil(dies / n)
  const partial = touchdowns * n - dies
  return { touchdowns, partial, efficiency: dies / (touchdowns * n) }
}
```

这只算了「最后一组不满」的损失，**完全没有建模圆片的几何边缘损失**。默认 `dies=640` 时：

| 排布 | touchdowns | 效率 | partial |
|---|---:|---:|---:|
| 1×1 | 640 | **100.0%** | 0 |
| 2×1 | 320 | **100.0%** | 0 |
| 2×2 | 160 | **100.0%** | 0 |
| 4×2 | 80 | **100.0%** | 0 |

学生把排布切到 2×2，读到的是「效率 100%、空余 0 个」，与文案「圆片边上凑不齐一整组」**直接冲突**。

真实的边缘损失是几何问题：2×2 组的四个角都要落在圆内，组数远少于 `ceil(die/4)`。实测 300mm 晶圆 / 100mm² die：单 die 排布可得 657 颗，但 4×2 组只能排 37 组（296 颗槽位），边缘损失显著。

**修法（任选其一）**
- 按圆片几何重写 `planTouchdowns`（传入晶圆直径与 die 尺寸，按组四角落在圆内判定）；
- 或把文案改成「最后一组凑不满时有效率损失」，并把 Quiz 解析的 `< 1` 改成「≤ 1」。

---

### P1-3　测试流程顺序存在两套互相矛盾的版本（4 处，跨三轨 + 术语表 + FAQ）

**版本 A（F 轨内部自洽）**

| 文件 | 内容 |
|---|---|
| `src/modules/fund/data/dc.ts` L41 | 「开短路 → 粗功能 → DC → 功能 → AC。」 |
| `src/modules/fund/FundDcPage.tsx` | 「开短路必须第一，粗功能必须在 DC 前——有依赖的项不能为了省时间乱排」 |
| `src/modules/fund/data/func.ts` | 「粗功能放在开短路之后、DC 之前」 |

**版本 B（D 轨 + 术语表 + FAQ 内部自洽）**

| 文件 | 内容 |
|---|---|
| `src/modules/module12/data/content.ts`（program 课） | 「测试程序是一张 Flow：开短路 → 上电 / IDD → 功能 → DC → AC，任何一项 Fail 即停，分到这一项的 Bin。」 |
| `src/glossary/terms.ts` L1142 | 同上 |
| `src/faq/faq.ts` Q3 | 同上 |

**核心矛盾**
1. **「功能 vs DC 谁在前」两版相反**：版本 A 是 DC 在功能前，版本 B 是功能在 DC 前。
2. **版本 A 有「粗功能」这一项，版本 B 没有**。
3. FAQ Q7 的 Bin 编号（6 开短路 / 5 IDD / 4 功能 / 3 DC / 2 AC）编码的是版本 B，与 F 轨 dc 课讲的顺序不一致。

**修法建议**：统一到「开短路 → 上电/IDD → **粗功能** → DC → 功能 → AC」，把「粗功能」显式插进版本 B（它确实存在，且必须在上电后、细测前），并同步 FAQ Q7 的 Bin 编号说明。四处要一起改。

---

### P1-4　分选机最少 Bin 数 2 vs 3（F 轨内部冲突）

| 立场 | 文件 | 内容 |
|---|---|---|
| **3 个** | `src/modules/fund/data/ate.ts` L771 | 「分选机至少要 3 个 Bin：未测、好品、坏品。」 |
| | `ate.ts` L795（takeaway） | 「分选机至少 3 个 Bin。」 |
| | `ate.ts` L876（Quiz q5） | 标准答案 a = 「3 个：未测、好品、坏品」 |
| | `src/modules/fund/FundAtePage.tsx` L133 | 「最少 3 个 Bin」 |
| **2 个** | `src/modules/fund/data/dc.ts` L33 | 「数量受分选机限制，至少 2 个（好 / 坏）。」 |
| | `dc.ts` L374 | 「至少好 / 坏两个」 |

**技术判断**：**物理下限是 2**（好 / 坏两个料盒）。「未测」不是一个料盒——没测的芯片还在供料器里，不进分选机。ate 课把「未测」算成一个 Bin，是把上料状态当成了分选工位。真实产线的常见配置是 3 个：好品 / 坏品 / **复测（retest）**。

**修法建议**：ate 课 Quiz 答案改为 2 个，并把「3 个」改述为「常见配置是好 / 坏 / 复测」；或保留 3 个但把「未测」换成「复测」，同时在 dc 课补一句「2 个是物理下限」。

---

### P1-5　IOH 符号约定两轨相反，术语表把它加剧了

**F 轨采用「流出芯片为负」**

```ts
// src/modules/fund/data/dc.ts L112
'PMU 接到第一个输出：强加 IOL = +8 mA（流进）或 IOH = −5.2 mA（流出）。'
// dc.ts L456（Quiz 解释）
'输出为高时芯片向外供电流（Source），电流流出芯片，所以 IOH 是负的，例如 IOH = −5.2 mA。IOL 流进芯片，是正的。'
// dcEq.ts L130 —— 用了绝对值
'读数 = VDD − |IOH| × Rp。4.75 V − 5.2 mA × 350 Ω ≈ 2.93 V。'
```

**D 轨 dc 课 + 术语表采用「IOH 为正（已取绝对值）」**

```ts
// src/modules/module06/data/content.ts L50（注释）
/** VOH = VDD − IOH × R_on；VOL = IOL × R_on */
voh: { limit: 2.4, specMa: 4, ron: { good: 100, weak: 200 } },   // specMa 是正数
// src/glossary/terms.ts L812（r-on 词条）
'把输出管看成一个电阻：VOH = VDD − IOH × R_on，VOL = IOL × R_on。R_on 偏大就是驱动不够。'
```

**问题**：术语表 `r-on` 词条的 `lessons: ['dc', 'fDc']` **同时挂了两课**，而两课的 IOH 符号约定相反。学生按 F 轨的 IOH = −5.2 mA 代入词条公式，会算出 `VOH = VDD + 压降`，符号错。

FAQ Q18 写的是 `VOH = VDD − |IOH| × R_on`（带绝对值），是三处里唯一正确的写法。

**修法建议**：术语表 `r-on` 词条改成 `VOH = VDD − |IOH| × R_on`，并补一句「本站 F 轨按流出芯片为负记 IOH（如 −5.2 mA），公式里取绝对值」。

---

### P1-6　D 轨三课用三套示例器件规格

| 课 | 模块 | VDD | VOH 规格 | IOH | 其它 |
|---|---|---|---|---|---|
| `dc` | module06 | 3.0 V（注释：3.3 V 芯片的 VDD min） | ≥ 2.4 V | **4 mA** | VOL ≤ 0.4 V @ 8 mA |
| `program` | module12 | **5.0 V** | ≥ 2.4 V | **−1 mA** | IDD ≤ 10 mA、tPD ≤ 10 ns、\|IIL\|/\|IIH\| ≤ 1 µA |
| `alu` | module15 | **3.3 V** | ≥ 2.4 V | **8 mA** | VOL ≤ 0.4 V @ 8 mA、IDD < 20 mA、tpd < 8 ns、fMAX 100 MHz |

**问题**
- 三课的 VOH 限值都是 2.4 V，但规定的负载电流分别是 **4 mA / 1 mA / 8 mA**。
- module06 与 module15 都自称 3.3 V 器件、VOH 都是 2.4 V，**IOH 却差一倍**（4 vs 8 mA）——最尖锐的一处。
- module12 用 5.0 V，与 F 轨的 5 V SRAM 口径一致，但与 D 轨另两课冲突。

教学上用不同示例器件本身没错，但 FAQ 把 D 轨与 F 轨定位为「同一批主题的两种讲法」，学生会在两轨之间对照；同一轨内三套规格会让「VOH @ IOH」这个核心概念失去统一参照。

**修法建议**：把 D 轨三课统一到一颗示例器件（建议 3.3 V、IOH 8 mA / IOL 8 mA，与 module15 的 ALU 规格一致；module06 改成 VDD min = 3.0 V、IOH = 8 mA，并重算 100 Ω → 2.2 V、200 Ω → 1.4 V）；或至少在每课开头写明「本课示例器件：X，与 Y 课不是同一颗」。

---

### P1-7　IDDQ 一词两义（F 轨内部两课 + 术语表）

| 含义 | 位置 | 原文 |
|---|---|---|
| **IDD 的一个测量种类** | `fund/data/dc.ts` L281 | 「IDD 分 Gross / Static / **IDDQ** / Dynamic，各抓不同的问题。」 |
| | `fund/DcCurrentFigures.tsx` L43 | 四个柱状图标 Gross / Static / IDDQ / Dynamic |
| | `fund/FundDcPage.tsx` L87 | 「IDDQ：在 8 个向量停点量静态电流」 |
| **静态 IDD 的规格上限（一个数值）** | `fund/data/latch.ts` L95 | `{ sym: 'IDDQ', def: '最大静态 IDD', typ: '静态 IDD 规格' }` |
| | `latch.ts` L120 | `export const IDDQ_UA = 50` —— 直接当 50 µA 的限值用 |
| | `latch.ts` L166 | 「IDD1 > IDDQ 就输出『初始静态 IDD 失效』」 |
| | `latch.ts` L229 | 「初始静态 IDD 已经超过 IDDQ」 |
| **电流本身** | `glossary/terms.ts` L684 | IDDQ 词条：「芯片静止、不翻转时的电源电流。正常只有微安级」 |

**问题**：`latch.ts` 里 `IDD1 > IDDQ` 字面是「电流 > 电流」，实际是「电流 > 限值」。同一个符号在同一轨的两课里指两种东西，而术语表只给了第三种（电流本身）。

**修法建议**：`latch.ts` 改用 `IDDQ_LIMIT`（或 `IDDQ_MAX`）作符号名，把 `IDD1 > IDDQ` 改成 `IDD1 > IDDQ_LIMIT`；术语表补一句「在闩锁测试里 IDDQ 也常被用来指静态 IDD 的规格上限，本站在 {@fLatch} 中写作 IDDQ_LIMIT」。

---

## 3. P2 — 解释不到位 / 口径模糊

### P2-1　mfgFlying 的「相邻候选」对数偏高约 2 倍

| 文件 | `src/modules/mfg/MfgFlyingPage.tsx` L80、L152 |
|---|---|
| 相关 | `src/modules/mfg/IsolationDiagram.tsx` L48 |

```ts
const pairs = stratId === 'all' ? allPairsIsolation(nets) : nets * 4   // L80
```

L148 注释写「相邻模式用**每网约 4 个唯一候选对**作教学近似」。

**问题**：若每网有 4 个物理邻居，唯一对数必须去重为 `N × 4 / 2 = 2N`（A–B 与 B–A 是同一对）。写成 4N 等于没去重。

而同一课的 `IsolationDiagram` 用的是 **1D 平行排列**（4 条网络 → 3 对，即 N−1），与 4N 不在同一量级。学生对照图示和读数会困惑。

**修法**：明确写清是哪种情形——
- 2D 网格：改为 `nets * 2`，注释改「每网 4 个邻居，去重后 2N 对」；
- 1D 排列：改为 `nets - 1`，与 IsolationDiagram 一致；
- 或保留 4N 但把注释改成「每网 4 个候选，含重复计数」并说明这是上限。

---

### P2-2　mfgHw 复用 vs 新板的可变成本差没有解释

| 文件 | `src/modules/mfg/MfgHwPage.tsx` L549、L558 |

> L549：「复用单颗固定在可变成本 0.4。新板单颗 = NRE ÷ 产量 + 0.15。」
> L558：「复用固定费为零、可变成本 0.40；新板需摊销 NRE，但**示例可变成本降到 0.15**。」

**问题**：新板的可变成本反而低 0.25，页面**没给任何理由**。学生会困惑「换新板还能省可变成本？那为什么一开始不换？」

这条主线本来是要讲「NRE 摊销 vs 复用」，但 0.25 的可变成本差会污染结论——学生可能以为省的是摊销，实际省的是可变成本。

**修法**：补一句原因（例：「新设计减少继电器数量与停机维护，故可变成本更低」），**或把两者可变成本设为相同**（如都取 0.40）以纯化 NRE 摊销这条主线。后者教学更干净。

---

### P2-3　anaStats 混用「居中 Cp」与「偏置 Cpk」

| 文件 | `src/modules/ana/staticData.ts`（或 anaStats 对应数据文件） |

两处例子口径不一致：
- 一处：μ=+10mV、σ=12mV → Cp 1.39 / Cpk 1.11（偏置，用 Cpk）
- 另一处：σ=12、σm=2 → 「1.37 对 1.39」，这是**按居中算的 Cp**

**问题**：同一课里两个例子一个按偏置、一个按居中，学生容易以为 Cp 和 Cpk 可以互换。

**修法**：统一口径，或在第二个例子旁明确标注「此处假设均值居中，故 Cp≈Cpk」。

---

### P2-4　pcbSupply 成本模型的「工序」项不随数量变化，与 pcbTools 口径冲突

| 文件 | `src/modules/pcb/data/pcbSupplyMake.ts` L81–L88 |
|---|---|
| 相关 | `src/modules/pcb/data/pcbToolsQuote.ts`（电测费 / 板费文案）、`pcbToolsQuiz.ts` q4 |

```ts
export const COST_MODEL = { areaCm2: 20, materialPerCm2: 0.06, processBase: 1.2, nreBase: 40, nrePerLayer: 20 }

export function costBreakdown(layerF, finishF, featureF, qty, util) {
  const nre = ((COST_MODEL.nreBase + COST_MODEL.nrePerLayer * layerF) * featureF) / qty  // 随 qty 摊薄 ✓
  const material = (COST_MODEL.areaCm2 * COST_MODEL.materialPerCm2 * layerF * finishF) / util
  const process = COST_MODEL.processBase * layerF * featureF                        // 与 qty 无关 ✗
  ...
}
```

**问题**：`process` 项**完全不随 qty 变化**。实测 2 层 / HASL / 70% 利用率：

| 数量 | nre | material | process | nreShare |
|---:|---:|---:|---:|---:|
| 5 | 12.000 | 1.714 | **1.200** | 80.5% |
| 50 | 1.200 | 1.714 | **1.200** | 29.2% |
| 500 | 0.120 | 1.714 | **1.200** | 4.0% |
| 5000 | 0.012 | 1.714 | **1.200** | 0.4% |

但同轨 `pcbToolsQuote.ts` 明确写「电测费…**按片数收费**」「板费…数量大了有批量折扣，所以每片更便宜」，
`pcbToolsQuiz` q4 还专门考「数量从 5 片改 50 片，电测费和板费都会上涨，只有工程费不变」。

学生把 pcbSupply 的数量滑杆从 5 拉到 5000，看到「工序」这一项一动不动，
再对照 pcbTools 报价单里随片数上涨的电测费，会得到矛盾结论。

**修法**（三选一）：
- 把 `process` 拆成「按片工序费」+「固定工序费」两项，让按片部分随 qty 变化（**推荐**，与 pcbTools 一致）；
- 在文案注明「这里把按片计的电测并入一次性费用，只示意摊薄趋势」；
- 或把 pcbTools 的电测费也改成固定项（不推荐，会削弱 pcbTools 报价单的教学价值）。

---

### P2-5　6 层价格指数两课不一致（2.6 vs 2.8）

| 文件 | `src/modules/pcb/data/pcbStack.ts`（价格指数文案）<br>`src/modules/pcb/data/pcbSupplyMake.ts` L60–L62（`LAYER_OPTS`） |

```ts
// pcbStack 文案：价格指数 = 1 + 0.4 × (层数 − 2)
2 层 = 1.0    4 层 = 1.8    6 层 = 2.6

// pcbSupplyMake LAYER_OPTS
{ id: 'l2', f: 1 }, { id: 'l4', f: 1.8 }, { id: 'l6', f: 2.8 }
```

**问题**：2 层与 4 层两课一致（1.0 / 1.8），但 **6 层给出 2.6 与 2.8 两个值**。
两课都标注了「示意参数」，但同一轨的同一概念给出不同倍数，学生对照会困惑。

**修法**：统一为 2.6（把 `LAYER_OPTS` 的 l6 改成 2.6），或都改成 2.8 并同步 pcbStack 的公式系数。

---

### P2-6　铜热导率两课不一致（400 vs 385 W/m·K）

| 文件 | `src/modules/pcb/data/pcbIntro.ts`（3 处「约 400 W/m·K」）<br>`src/modules/pcb/data/pcbLayoutRules.ts`（「约 385 W/(m·K)」）<br>`src/modules/pcb/data/pcbLayoutModel.ts` L50（`CU_K = 385`，热阻计算输入） |

> pcbIntro：「铜的导热率约 **400** W/m·K，FR-4 只有约 0.3 W/m·K」
> pcbLayoutRules：「铜的热导率约 **385** W/(m·K)，比 FR-4 的 0.3 左右大一千多倍」

**问题**：同轨两课给两个值。385 是散热过孔热阻计算的输入（实测单孔 162.8 K/W），
400 只用于定性对比。学生无法判断哪个才是这门课的口径。

**修法**：全轨统一 385（把 pcbIntro 三处改成 385），或 pcbIntro 明说「约 400（纯铜理论值）」、
pcbLayout 明说「385（工程用值，含合金与温度修正）」。

---

### P2-7　pcbSupply 回流曲线的「熔点以上 90 s」永远达不到

| 文件 | `src/modules/pcb/data/pcbSupplyReflow.ts` L40–L58（`REFLOW`）、L81–L100（`timeAboveLiquidus` / `reflowVerdict`） |
|---|---|
| 相关 | 同文件 L26（ZONES 文案）、`pcbSupply.ts` L61（图注） |

```ts
export const REFLOW = { liquidus: 217, rampUp: 1, dwell: 15, coolRate: 2,
  windowLo: 240, windowHi: 250, talMin: 45, talMax: 90, peakMin: 225, peakMax: 260, ... }

// timeAboveLiquidus(peak) = (peak−217)/1 + 15 + (peak−217)/2
```

**问题**：文案明确写「在熔点以上停留约 **45–90 s**」，`REFLOW` 也定义了 `talMax: 90`，但：

| 峰值 | TAL | 判定 |
|---:|---:|---|
| 240 | 49.5 s | ok |
| 245 | 57.0 s | ok |
| 250 | 64.5 s | ok |
| 255 | 72.0 s | hot |
| 260（滑杆上限） | **79.5 s** | hot |

即使拖到滑杆上限也只有 79.5 s，**永远到不了 90 s**；且 `reflowVerdict` **从不使用 `talMax`**，
没有「时间过长」的判定分支。`peakMin` / `peakMax` / `tMax` 同样只用于滑杆范围，不参与判定。

学生按文案去找「90 s」，滑杆怎么拖都到不了。

**修法**（三选一）：
- 把文案改成「本示意参数下窗口内约 **50–65 s**」（**推荐**，最小改动且诚实）；
- 把 `rampUp` / `coolRate` 调低（如 0.5 / 1 °C/s），让上限可达；
- 或补一条 `timeAboveLiquidus(peak) > talMax` 的判定分支，让「时间过长」也有后果。

---

### P2-8　pcbFab 最小线距只讲了 1.5×铜厚，漏了 2×干膜厚

| 文件 | `src/modules/pcb/data/pcbFab.ts` L126（文案）<br>`src/modules/pcb/data/pcbFabRules.ts` L68–L70（`sMin` 实现） |

> 文案：「外层铜厚 50 µm，侧蚀更大，**缝要 ≥ 1.5 × 铜厚**」

```ts
const sMin = Math.max(2 * ETCH.film[layer], 1.5 * t)   // 两个因素取大值
```

**问题**：实现是**两个因素取大值**，文案只提了一个。实测：

| 层 | 2×膜厚 | 1.5×铜厚 | 实际 sMin | 主导因素 |
|---|---:|---:|---:|---|
| 内层（膜 25 / 铜 18 µm） | 50 | 27 | **50 µm** | 膜厚 |
| 外层（膜 38 / 铜 50 µm） | 76 | 75 | **76 µm** | 膜厚 |

内层尤其明显：1.5×铜厚项（27 µm）完全不起作用，学生按文案算会得出比实际小一半的最小线距。

**修法**：文案改成「缝要 ≥ max(2×干膜厚, 1.5×铜厚)：干膜分辨率与药水换不动两个因素取大值」，
并在蚀刻实验的读数里把两个分量都显示出来。

---

### P2-9　丝印字高口径不一致（0.8 mm vs 1 mm）

| 文件 | `src/modules/pcb/data/pcbBasicsText2.ts`（「高度不小于 **1 mm**」） |

其余三处一致为 0.8 mm：
- `pcbMaterialSpecial.ts`：「字高不小于约 0.8 mm」
- `pcbFabDefects2.ts`：「字高 ≥ 0.8 mm（示意）」
- `pcbDfm.ts` DFM 清单：「字高 ≥ 0.8 mm」

**修法**：统一为 0.8 mm，或 pcbBasicsText2 注明「保守做法取 1 mm」。

---

### P2-10　LotStats 限值显示未取有效位数，与同页其它读数不一致（G 轨）

| 文件 | `src/modules/gen/LotStats.tsx` L54 |
|---|---|
| 相关 | `src/modules/gen/model/stdf.ts`（R4 往返）、`fmt()` |

**现状**

```ts
// L54 —— limitText 直接拼原始值
const limitText = `${test.lo === null ? t(S.statNoLimit) : test.lo}  …  ${test.hi === null ? t(S.statNoLimit) : test.hi}`
```

而同一行的 mean / sd / cpk 都走 `fmt()`（分别取 4 / 4 / 2 位）。

**问题**：限值经 STDF R4 单精度往返后不再是整数。实测 VOH 读回 `lo = 2.4000000953674316`、`hi = 3.5999999046325684`，**UI 实际显示「2.4000000953674316 … 3.5999999046325684 V」**（IDD 5/15、IIL −2/2 是整数所以看不出来）。

**为什么重要**：同一课（genStdf）的文案明确写「3.3 不能精确表示，读回的是 3.2999999…，**显示时要取有效位数**」——文案承诺的事，实现恰恰在限值这一行没做。这本来是最好的「R4 精度」教学现场。

**修法**：`fmt(test.lo, 3)` / `fmt(test.hi, 3)`。

---

### P2-11　PCR 的 FUNC_CNT 写成了总颗数，规范语义应为 0（G 轨）

| 文件 | `src/modules/gen/model/stdf.ts` L740 |

**现状**

```ts
fields: { HEAD_NUM: 255, SITE_NUM: 255, PART_CNT: cfg.parts, RTST_CNT: 0,
          ABRT_CNT: 0, GOOD_CNT: passN, FUNC_CNT: cfg.parts }
```

**问题**：STDF V4 规范里 `FUNC_CNT` = **通过功能测试的颗数**。本程序只有 VOH / IDD / IIL 三项参数测试（全是 PTR），**没有任何功能测试（FTR）**，`FUNC_CNT` 应为 0。实测写入 80 而 `GOOD_CNT = 78`，同一份文件里出现两个不相等的「好品」计数。

**修法**：改成 `FUNC_CNT: 0`，或加注释说明「本程序无 FTR，此处按总颗数示意」。

**附带发现（未计入问题，影响有限）**
- `ptrFields` 固定写 `OPT_FLAG: 0`，而规范要求 **bit 1 reserved and must be 1**。
- `buildLot` 的 PRR 固定写 `PART_FLG: 0`，规范 bit3 = 1 表示 part failed，与 `HARD_BIN` 语义不一致（页面不展示 PART_FLG）。

---

### P2-12　mosPrimer 图注「真实比例差 10¹² 倍」与括号里的数字对不上（T 轨）

| 文件 | `src/modules/mos/data/mosPrimer.ts` |

**现状**

> 「图里只画了几个载流子表示多少关系，真实比例差 **10¹² 倍**，见下方读数（ni 取 10¹⁰ cm⁻³，掺杂 10¹⁶ cm⁻³）」

**问题**：10¹² 是**硅原子密度 5×10²² 与 ni 10¹⁰ 之比**；而图里画的是**载流子**，掺杂 10¹⁶ vs 本征 10¹⁰ 只差 **10⁶ 倍**。学生按括号里给的两个数自己算，只能得到 10⁶，差 6 个数量级。

**修法**：改成「真实比例差 10⁶ 倍（掺杂 10¹⁶ vs 本征 10¹⁰）；本征载流子与硅原子密度则差 5×10¹² 倍」。

---

### P2-13　mosReal「同步整流压降小一个数量级」略夸张（T 轨）

| 文件 | `src/modules/mos/data/mosReal.ts` |

**现状**：Vf = 0.75 V vs 沟道 10 mΩ × 10 A = 0.1 V。

**问题**：压降比与损耗比都是 **7.5 倍**，不到一个数量级。

**修法**：改成「约 1/7」或「小近一个数量级」。

---

### P2-14　mosRealQuiz q2 选项与解释不一致（T 轨）

| 文件 | `src/modules/mos/data/mosRealQuiz.ts` |

**现状**：选项写「约 5000 倍（3.75 个十倍频程）」，解释写「10^3.75 ≈ 5600 倍」。

**问题**：实测 10^3.75 = 5623，与 5000 差 12%。

**修法**：选项改「约 5600 倍」，或解释改「≈ 5000 多倍」。

---

## 4. P3 — 术语表缺口（682 词条 vs 正文高频词）

**方法**：脚本抽取全部 25,170 条 `loc()` 文案，统计英文专业词频，与术语表 682 个 `term` 字段做精确比对（区分大小写）。

### 4.1 强烈建议补充（频次 ≥ 20）

| 词 | 频次 | 主要出现处 | 建议归属轨道 |
|---|---:|---|---|
| `retest` | 54 | atesim、mfgCp | X / W |
| `inductance` | 63 | mfgSocket、pcbBasics | W |
| `pitch` | 148 | mfgSubstrate、apkBond | W / K |
| `threshold` | 136 | snsDark、mosChannel | T / S |
| `stuck-at` | 48 | module10（scan） | D |
| `Rth` | 44 | apkThermal | K / Q |
| `skew` | 40 | pwrDpt、hsTiming | H / P |
| `resin` | 40 | pcbFab、pcbMaterial | PCB |
| `avalanche` | 38 | pwrUis | P |
| `overshoot` | 30 | pwrDpt、mosDynamic | P / T |
| `sigma` | 30 | snsPhoton、anaStats | A / S |
| `eV` | 29 | relAccel | Q |
| `Arrhenius` | 28 | relAccel | Q |
| `pulse width` | 28 | pwrUis | P |
| `MAD` | 27 | relPat | Q |
| `MATS` | 32 | marchData | M |
| `LSB` | 35 | anaStatic | A |
| `quiescent` | 23 | anaLeak | A |
| `gate oxide` | 22 | mosChannel | T |
| `coupler` | 32 | picAlign | C |
| `MZI` | 22 | picDevice | C |
| `FSR` | 43 | picDevice | C |
| `OMA` | 94 | picLink | C |
| `EIC` | 25 | picOverview | C |
| `CDS` | 25 | snsPixel | S |
| `QE` | 23 | snsPhoton | S |
| `ROI` | 21 | snsPtc | S |
| `PTC` | 15 | snsPtc | S |
| `moisture` | 20 | prep/package | B / Q |
| `ambient` | 34 | relAuto | Q |
| `Poisson` | 19 | mfgRamp | W |
| `flying probe` | 24 | mfgFlying | W |
| `scrub` | 17 | mfgProbe | W |
| `exposed pad` | 17 | pcbIntro | PCB |
| `QFN` | 23 | pcbIntro | PCB |
| `glitch` | 17 | fund/intro | D |
| `corner` | 17 | module14 | D |
| `three-temperature` | 9 | relAuto | Q |
| `X-ray` | 14 | pcbDfm | PCB |
| `copper thickness` | 13 | pcbMaterial | PCB |
| `copper foil` | 10 | pcbMaterial | PCB |

### 4.2 建议补充（频次 5–19）

`four-wire`(12)、`junction temperature`(15)、`acceleration factor`(11)、`activation energy`(3)、`power cycling` / `thermal cycling`(5)、`HTGB` / `HTRB` / `THB`、**`control chart`(6)**、**`learning curve`(4)**、`Murphy`(6)、`negative binomial`(3)、`defect density`、`lithography`(14)、`implant`(6)、`Rayleigh`、`NA`(8)、`EUV` / `DUV`、`via chain`、`aperture`(18)、`monotonic`、`ringing`(15)、`droop`、`ground bounce`、`CDM`(6)、`guard ring`、`body effect`、`DIBL`(10)、`subthreshold`(7)、`velocity saturation`、`mobility`(13)、`salicide`、`passivation`、`ALD` / `CVD` / `PVD`、`sputter`、`electroplating`、`seed layer`、`photoresist`、`overlay`(5)、`critical dimension`、`design rule`、`LVS` / `ERC`(14)、`GDS` / `RTL` / `ECO`(6)、`MEOL`、`stitching`(7)、`escape routing`、`test key`、`subtractive`(3)、`TIM`、`microbump`、`UCIe`(4)、`bed-of-nails`(8)、`OQC`(3)、`planarity`(6)、`coplanarity`(3)、`lead frame`、`CSP`、`molding`、`singulation`、`void`(15)、`delamination`(3)、`CSAM`、`flux`(10)、`land pattern`(9)、`thermal pad`(5)、`via-in-pad`、`aspect ratio`(8)、`phase noise`(14)、`return loss`(10)、`reflection coefficient`(8)、`group delay`(5)、`CTLE`(5)、`DFE`(7)、`equalization`(5)、`propagation delay`(10)、`TDR`、`PAM4`、`CDR`、`VCO`(3)、`phase margin`、`ring oscillator`、`Q factor`(5)、`insertion loss`、`AC coupling`、`LVDS` / `CML`、`skin effect`、`loss tangent`、`stub`(4)、`backdrill`、`terminator`、`impedance control`(3)、`layer stackup`、`IR drop`(8)、`CDC`、`metastability`、`synchronizer`、`FIFO`、`Smith chart`、`varactor`、`inductor`(34)、`balun`、`mixer`(3)、`LNA`(15)、`PA`、`VGA`、`power meter`(11)、`spectrum analyzer`、`VNA`、`SOLT` / `TRL`、`de-embedding`、`ZQ` / `ODT` / `CKE` / `ACT` / `RAS` / `CAS` / `DM` / `DBI`、`ELS`(10)、`MZM`(13)、`APD`、`VOA`、`CG`(10)、`PRR`(41)、`robust sigma`、`slew rate`、`fall time`、`duty cycle`、`TTL`(16)、`ECL`、`USB`(18)、`I2C`(11)、`SPI`(5)、`CAN` / `LIN`、`EMI`(11) / `EMC`、`TVS`、`LED`(38)、`MCU`(53)、`SoC`(4)、`FPGA`、`ASIC`(91)、`GPU`(30)、`CPU`(12)、`DRAM`(42)、`SRAM`(17)、`NVM` / `Flash` / `EEPROM` / `MRAM`、`DDR`(13) / `LPDDR` / `GDDR`、`PCIe` / `CXL` / `NVLink`、`ICC`、`Ron`(18)、`Vgs`(316) / `Vds`(262) / `Ids`、`VREF`(51)、`VCC`(14) / `VDD`(486) / `VSS`(28) / `GND`(134)、`Z0`(64) / `ZL`(34) / `Zin` / `Zout`、`Ta`(7) / `JA`(19) / `JC` / `JB` / `Rjc` / `Rja`、`GB`(26)、`LSL`(16) / `USL`(19)、`IL`(10)、`CMRR`、`UART`(4)、`PWM`、`TIA`、`BJT`(13)、`MM`、`DPM` / `DPMO` / `FPY` / `FTY` / `RTY`、`Ppk` / `Cpm`、`guard band`

> **注意**：`Vgs`(316)、`VDD`(486)、`pitch`(148)、`threshold`(136) 这几个词频次极高却未单独立词条。可能在正文里已解释，但术语表查不到。**建议至少为 `pitch`、`threshold`、`inductance`、`skew` 补词条**——这些是跨轨反复出现的基础概念。

### 4.3 第一轮已发现、本轮复核仍缺

- **Guardband** — 第一轮记录「正文 9 个文件出现，术语表未收录」。**本轮复核：术语表已有 `Guardband` 词条**（可能后续已补），但缺 `guard band`（带空格）的写法，建议加为别名。
- **Retest** — 54 次，**仍未收录**。
- **良率置信区间** — 第一轮记录 9 个文件出现，本轮未单独复核。

### 4.4 术语表与轨道覆盖的已知问题（来自 website-review.md，未修）

`GlossaryPage.tsx` / `terms.ts` 的 `LESSON_ORDER` 含除 `prep` 外的 15 条轨道，**漏掉 `prep`（B01–B07）与 `sim`（X03）**。学生查 Fabless / Foundry / OSAT / Wafer / Die / Yield / KGD 时找不到课程链接。

---

## 5. 已验算通过的内容（供回归参考，不必重查）

以下数值两轮均验算无误，列出以便后续改动时做回归基线。

### X 轨
- **vate X02 全部通过**：栅氧漏电 1.8V/11.9kΩ=151µA；向量漏电 24+151=175µA；瞬态 τ=0.5ms（1ms=2τ 剩 13.5%≈270µA，5ms=10τ 剩 0.1µA）；高接触电阻 100µA×2kΩ=0.2V；开短路窗口 −1.5~−0.2V 与 `|Open|>|Short|>0` 规则一致
- **atesim 模型自洽**：
  - 合成 σ：IDD动态 √(0.45²+0.66²)=0.80、待机 √(2.4²+3.2²)=4.0、Fmax √(4.2²+4.28²)=6.00、漏电 √(0.8²+1.9²)=2.06
  - `waferDies=400` → `waferPositions` 实际 396 颗，与文案一致
  - 余量/σ：VOH 0.5V≈10σ、VOL 0.15V≈5σ、IDD 3mA≈3.75σ、待机 30µA≈7.5σ、Fmax 20MHz≈3.3σ、漏电 95nA≈47σ
  - Rc 37Ω 阈值：VOL 余量 0.15V÷4mA=37.5Ω；VOH 0.5V÷4mA=125Ω；连续性 100µA×37Ω=3.7mV<5mV
  - 缺陷值：open −2.0V(<−1.0)、short −0.05V(>−0.2)、leak 140~420nA(±100)、idd ≥17mA/>62µA、speedTail −28MHz→92MHz(<100)
  - ③ 漏检率实测 26.5%（文案只说「显著上升」，方向正确）
  - ④ 工艺偏移：良率 59.4%、过杀 34.6%、Bin5 占 33.6%，与「分布整体平移、Cpk 下降」一致

### A 轨
anaLeak 5.0V/100kΩ=50µA、降到 1µA 需 ln(50)·1ms=3.91ms；anaMeasure 误差带 0.1%×100µA+0.05%×1mA=0.6µA 占 0.60%；码密度 250/68=3.68（斜坡跨 68 LSB 而非 64）；FFT 扇形损失 (2/π−1)=−36.3%

### R 轨
rfP1db 1Vrms→20mW→13.01dBm（`vrmsToDbm` 用 R_LOAD=50）；rfModulation 按总功率归一化 2/√10=0.6325；rfNf / rfIp3 / rfHarm / rfGain / rfSparam / rfPhaseNoise 全部通过

### M 轨
MATS+ = 1+2+2 = 5 次/单元；March C− = 1+2+2+2+2+1 = 10 次/单元；64 单元 = 640 次 ✓

### P 轨
驱动损耗 0.300W；2 线 4mΩ；Idss 10.24µA；自热比值 4.043；UIS E_AS ≡ ½·BV·Ipk·t_av；Zth 9.06K/50K/0.4323K/W

### Q 轨
Arrhenius 77.7/22.4；Coffin-Manson 6.444；Black 1/4（AF_J = J^n 方向正确）；等效 8.87 年；MTTF 1142 年；Weibull η 63.2%；χ² 1.8326/4.6052；σ_rob 1.4826×MAD

### S 轨
噪声 1.061/1.500mg；2^5=32；响应度 R=QE·λ/1.2398=0.2662 A/W；SNR 40dB；CG=q/C=160.2µV/e⁻；kTC 12.71e⁻；量化 2.819e⁻；ROI 1.414%；12MP×12bit/8=18MB

### H 轨
BW×tr=ln9/(2π)=0.3497；UI 100/62.5ps；残留 1.24%、到位 88.9%；Q⁻¹(1e-12)=7.034；3/N=7.5e-5；300s；PRBS7=127

### C 轨
失准 4.343·(Δ/w)² dB（4.343=10·log10 e）；MZI FSR=λ²/(ng·ΔL)=5.720nm；热漂移 66pm/K×10K=0.66nm；良率 0.95×0.98⁸=0.8082；OMA_min=2Qσ/R=0.1759mW=−7.55dBm；PD 80µA；−3dBm=0.5012mW；临界耦合 T<0.05

### W 轨
DPW=π(d/2)²/A−πd/√(2A)：300mm/10×10/无划片道=640.2、划片道 0.1mm=626.95；好 die 640×exp(−0.1)=579.1；Rayleigh DUV 0.3×193/1.35=42.89nm、EUV 0.4×13.5/0.33=16.36nm；Rs=(π/ln2)·V/I=4.5324；Cpk=1.6667；通孔链 10000×2Ω=20kΩ；控制限 μ±3σ/√n；T=touchdowns×T_td+T_load；f=2Z0/(2πL) L=1nH→15.92GHz；500/200000=0.0025；2e6/1e5+5=25；(3e6−1e6)/(8−5)=666,667；N(N−1)/2=12,497,500；20000×0.1/4=500s；30000/(5−0.15)=6185.6；0.97⁸=0.7837；面板 81 颗、η=81×50²/500²=0.81；Z0=87/√(εr+1.41)·ln(5.98h/(0.8w+t))=74.17Ω；逃逸 floor((150−80−15)/30)=1；七步连乘=0.9841；CP 漏检 c=0.90→0.01、c=0.97→0.003；Poisson 0.6065 / Murphy 0.6193 / 负二项 0.64；总良率 0.7754；D0(6)=0.2472、exp(−0.2472)=0.781；Q>166,667 使单颗<20；关键路径 12+6+12+1+2+3+2=38 周

### K 轨
(1000/45)²=493.8；(1000/10)²=10000（20.3 倍）；E_bit=αCV²=0.16pJ；岸线密度 4×(1000/45)×16=1422.2 Gbps/mm=177.8 GB/s/mm；0.9⁸×0.95×0.97=0.3967；kgp(0.9,0.99)=0.99889、^8×0.95×0.97=0.9133；8×16Gb=16GB；1024×6.4/8=819.2 GB/s；64×6.4/8=51.2 GB/s（16 倍）；ceil(3200/819.2)=4；R=ρL/A=42.0Ω、C=1pF、0.38RC=15.96ps；26×33=858mm²；exp(−0.1×8)=0.4493、exp(−0.1×2)=0.8187；单片耗硅 800/0.449=1780mm²、拆分 4×200/0.819=977mm²；W2W 0.9×0.85×0.98=0.7497；8 层 W2W 0.9⁸×0.98⁷=0.3737、D2W(c=0.99)=0.8604、c=0.9 时 0.7947；硅 Rth=3.33e-3 K/W、填充 0.2 K/W（60 倍）；J=0.01/(π×(12.5µm)²)=2.037e7 A/m²；TSV R=42.78mΩ、C=140.96fF；菊花链 1000 孔+1×10→0.45%、分 10 段→4.5%

### PCB 轨（10 课，约 45 组数值）
**pcbBasics 线宽载流**（IPC-2221，I = k·ΔT^0.44·A^0.725，k 外层 0.048 / 内层 0.024）：
1A/20°C/1oz 外层 → A=10.700 mil²、宽 7.765 mil=0.197mm（文案 0.20mm/8mil）✓；
1A/10°C/1oz 外层 → 宽 11.826 mil=0.300mm（文案 0.30mm/12mil）✓；
指数 1/0.725=1.3793（文案 1.38）✓；内层/外层面积比 2^1.3793=2.6014（文案 2.6）✓；
1oz=1.378 mil ✓；铜电阻率 1.72e-8 ✓

**pcbBasics 间距**：`SPACING_BANDS` 与 **IPC-2221 表 6-1 B2 列逐段完全一致** ✓
（0–30V=0.10 / 31–150V=0.60 / 151–300V=1.25 / 301–500V=2.50，>500V 加 0.005 mm/V）
> 注：审查中曾误判「偏大 2–10 倍」，原因是把 **B1 内层值**（0.05/0.10/0.20/0.25）当成了 B2。
> 核实标准后确认实现正确，**不需要修改**。

**pcbBasics 爬电/间隙**：clearance=gap；creepage=gap+2×槽深，槽宽 ≥1mm 才生效（污染等级 2）✓；
250V/PD2/III 组 → 2.5mm（IEC 60664-1 表 F.4）✓；等级 3 槽宽约 1.5mm ✓

**pcbBasics 钢网**：0.3×0.7×0.12=0.0252 mm³ ✓；AR=0.21/(2×1.0×0.12)=0.875（文案约 0.88，阈值 0.66）✓；
回流后焊料约为锡膏一半 ✓；EP 窗格覆盖 50–80% ✓

**pcbBasics 阻抗**：微带（IPC-2141）与对称带状线公式均正确，适用范围 0.1<w/h<2、1<Er<15 ✓；
h/w/Er/t 各 +20% 的单调方向全部正确；同几何带状线 31.8Ω vs 微带 53.5Ω，文案「电容约两倍」定性正确 ✓

**pcbLayout 去耦**：loopNh = 0.5 + 2×0.4 + 0.8×dist →
1.5mm=2.5nH/1.6Ω/0.13V；5mm=5.3nH/3.3Ω/0.27V；12mm=10.9nH/6.8Ω/0.55V ✓；
Quiz「差四倍以上」10.9/2.5=4.36 ✓

**pcbLayout 差分**：Zdiff=2·Z0·(1−0.48·e^(−0.96·s/h))，默认 w=0.3/s=0.2 → 87.4Ω（90±15% 内）✓；
Quiz zNarrow=87Ω / zWide=102Ω，s 变大 Zdiff 变大，选项 a 正确 ✓；极限 s→∞ → 2·Z0=107Ω ✓

**pcbLayout 散热过孔**：Rth=L/(k·A)，1.6mm/385/2.5525e-8 m² → **162.8 K/W**（文案「一百多 K/W」）✓；
9 孔并联 18.1 K/W ✓；铜/FR-4=385/0.3=1283 倍（文案「大一千多倍」）✓

**pcbStack 孔环**：drill=0.3/pad=0.6 → RING=(0.6−0.3)/2=0.15mm ✓，干扰项 0.30 是双边差 ✓

**pcbFab 制造规则推导（全部自洽）**：
minDrill=1.6/8=0.200mm ✓；minRing=0.05+0.075=0.125mm ✓；minEdge=0.1+0.15=0.250mm ✓；
minDam=max(0.075,2×0.05)=0.100mm ✓；minPadGap=0.1+2×0.05=0.200mm ✓；minInkClear=0.15mm ✓

**pcbFab 蚀刻**：侧蚀=铜厚/蚀刻因子 → 内层 18µm→u=6µm、外层 50µm→u=16.67µm ✓；
sMin=max(2×膜厚,1.5×铜厚)：内层 max(50,27)=50µm、外层 max(76,75)=76µm ✓；
补偿后内层 minW=50/minS=62µm、外层 minW=50/minS=109.3µm ✓

**pcbSupply 回流**：预热 (150−25)/90=1.39°C/s（文案 1–3）✓；保温 90s（文案 60–120）✓；SAC305 熔点 217°C ✓；
TAL(peak)=(peak−217)/1+15+(peak−217)/2 → 240→49.5s、245→57.0s、250→64.5s（均 ≥talMin=45，ok）✓；
255/260 → hot ✓；Quiz「228°C 熔点以上时间远不到 45s」TAL(228)=31.5s ✓

**pcbSupply 成本模型**：2层/HASL/5片/70% → nre 12.000（80.5%）；5000 片 → nre 0.012（0.4%）✓ 摊薄趋势正确
（但 process 项恒定，见 P2-4）

**pcbMaterial 定性全部正确**：铜 400 vs FR-4 0.3 W/m·K；Tg α1 40–50 / α2 200–260 ppm/°C vs 铜 17；
CTI 分组 175–249 / 250–399 / 400–599 / ≥600；1oz=35µm、2oz=70µm；
ED 柱状晶 vs RA 扁平晶；ENIG Ni 3–6µm+Au 0.05–0.1µm；HASL 1–40µm；OSP 0.2–0.5µm；
沉银 0.1–0.4µm；沉锡 0.8–1.2µm；RO4350B Dk 3.48/Df 0.0037；PTFE Dk 2.2/Df<0.001；AlN 170 W/m·K；
「玻纤 1000°C 以上才熔化」✓；「无铅回流峰值约 245°C 高于所有 Tg」✓

**pcbStack/pcbMaterial 叠层**：Sig/GND/PWR/Sig、Sig/GND/GND/Sig、Sig/GND/Sig/PWR/GND/Sig 讲法正确；
「6 层 L4 电源与 L5 地贴在一起形成低阻抗平面对」✓；「偶数层对称压合防翘曲」✓

**pcbTools 报价**：工程费/工具费与数量无关、电测/板费按片，与 Quiz「数量 5→50 工程费不变」一致 ✓

**pcbDfm/pcbFlow 定性全部正确**：DRC 查不出封装错；镜像不是旋转；
SOIC-8 底视镜像导致 1 脚 OUTA 落到 8 号焊盘（V+）；SOT-23 MOS 源漏对调体二极管导通；
MLCC 分板微裂；QFN 散热焊盘过孔吸锡；ICT 覆盖率 60%→95%

### G 轨（2 课，模型实测 + STDF V4 规范核对）
**genStdf**（esbuild 编译 `stdf.ts` 真跑）：212 条记录 / 5897 字节；
小端前 6 字节 `02 00 00 0a 02 04`、大端 `00 02 00 0a 01 04`，与文案「FAR 的 REC_LEN 恒为 2」完全一致 ✓；
`parseStdf` 自动识别 LE→true / BE→false ✓；大小端解析出的 Bin 分布逐项相同 ✓；按错端读 REC_LEN 得 512 ✓
- **STDF 位定义经官方 V4 规范核实，全部正确**（曾怀疑位定义反了，核实后确认无误）：
  `TEST_FLG` bit7 = Test failed（bit6 = 0 表示 pass/fail 有效）✓；
  `OPT_FLAG` bit6 = No Low Limit / bit7 = No High Limit（实现 0x40 / 0x80 正确）✓
- 记录类型号全部正确：FAR 0/10、MIR 1/10、MRR 1/20、PCR 1/30、HBR 1/40、SBR 1/50、PIR 5/10、PRR 5/20、PTR 15/10；字段顺序与规范一致
- 统计：σ 用 n−1 分母（`meanSd([1..5])` = 1.5811，非 1.4142）✓；Cpk 手工复核三项一致 ✓；失效数 = 限值外颗数逐项一致 ✓

**genMultisite**（实测 `DEFAULT_MS`：indexS 1.5 / parS 0.8 / serS 0.35 / retest 0 / cBase 150 / cPerSite 8 / chTotal 512 / chPerDut 32）：
N=1 UPH 1358.5 / η 100% / COT 11.631；N=11(best) UPH 6439 / η 43.1% / COT 3.696；N=16 UPH 7291 / η 33.5% / COT 3.813；
通道上限 16；COT 最优点 11 落在上限之前 ✓ 与文案一致
- Quiz「T_ser = 0 时 η(16) = 100%」实测 100.0% ✓；「r 0→0.1，UPH 变 1/1.1」实测 0.9091 ✓
- **任务可达性全部通过**（穷举 256 组滑杆极值）：m1 best 恒在 1..16（默认 11）✓；m2 limit 恒 ≥ 1 且目标 ≤ 16 ✓；m3 滑杆 min = 0 ✓；
  m4 实测 seed=77 / parts=80 / defectRate=0.03 下四个 Site 注入 −90 mV 全部可判别
  （目标差 −80.7 ~ −98.9 mV，其它 Site 最大 |差| ≤ 8.5 mV，信噪比 > 9 倍），
  且注入前后总良率都是 97.50%、各 Site 失效数完全不变（0,0,0,2）✓

### T 轨其余 9 课（约 70 组数值，全部正确）
**mosInverter**（核心模型实测）：VM = 1.6500 V ✓；VIL = 1.3843、VIH = 1.9158；VOH = 3.0627、VOL = 0.2372；
NML = 1.1471、NMH = 1.1469（对称，差 0.0002）✓；两管同时饱和区 [1.6378, 1.6622] 宽 **24.4 mV** ✓ 文案「只有几十毫伏宽」准确；
直通电流峰值 0.9621 mA @ Vin = 1.6500，与解析值逐位一致；IDD(0) = IDD(3.3) = 0 ✓；四阶段判定逐点复核全部正确
- **mosSwitch**：NMOS 传 1 停在 2.6 V ✓、PMOS 传 0 停在 0.7 V ✓；rOn(3.3 V) = 192.31 Ω；Quiz q3 P = 25 × 0.02 = 0.50 W ✓
- **mosDynamic**：Cgs = Qgs/Vpl = 800 pF、Cgd = Qgd/VDD = 250 pF、Ciss = 1050 pF、Coss = 550 pF、Crss = 250 pF；
  平台时长 4.00 ns、Rg 翻倍 → 8.00 ns ✓；**平台电荷自洽** Cgd·ΔVds = 3.00 nC = Qgd、dVds/dt = −3.00 V/ns、Vds 12→0 需 4.00 ns 三者咬合；
  Quiz q4 ½·12·5·50 ns = 1.500 µJ × 100 kHz = 0.150 W ✓；q5 τ = 2.00 ns、tPD = 0.69τ = 1.380 ns（精确 ln2·τ = 1.386）✓、
  10%–90% 边沿 2.2τ（ln9 = 2.197）✓；Ron ∝ 1/管宽 ×1/×2/×4 → 192.3 / 96.2 / 48.1 Ω ✓
- **mosReal**：S = n·(kT/q)·ln10 → n=1: 59.5 / n=1.4: 83.3 / n=1.7: 101.2 mV/dec ✓；
  0.7 V / 0.0834 = 8.39 个十倍频程 ✓「8 个以上」；温度 Vth −2 mV/°C × 100 °C = −0.2 V ✓、迁移率 T^−1.5 → (398/298)^1.5 = 1.543 ✓「约 1.5 倍」；
  Ioff 25→125 °C 升 8535 倍 ✓；Ioff(25 °C) = 0.40 fA ✓「fA 到 pA」；180 nm 相对 500 nm 漏电 5623 倍 = 3.75 个数量级 ✓；
  65 nm DIBL 0.1 V / 0.085 = 1.18 个十倍频程 ✓；栅氧击穿 10 MV/cm × 5 nm = 5 V / 100 nm = 100 V ✓；
  并联均流 A = 100 °C Rds 14.00 mΩ / B = 25 °C 10.00 mΩ，总 20 A → I_A = 8.33 A、I_B = 11.67 A ✓「A 比 B 热，A 的电流反而小」；
  闩锁 β1·β2 > 1、发射结 0.6 V、PNP(p+源/n 阱/p 衬底) + NPN(n+源/p 衬底/n 阱) ✓
- **mosSelect**：Qg/Ig = 6 nC / 5 mA = 1.20 µs ✓；250 µA → 2 A = 8000 倍 ✓；Rds(on) 10 V 24 mΩ / 2.5 V 38 mΩ = 1.58 倍 ✓；
  RθJA SOT-23 250 / DPAK 50 / TO-220 62 °C/W ✓；热设计迭代自洽解（SOT-23 2 A → Tj 51.9 °C；TO-220 2 A → 31.1 °C）✓；
  Vds 选型 12 V → ≥ 20–30 V、24 V → ≥ 40 V ✓
- **mosApps**：Rpd 100 kΩ → 33.0 µA ✓；续流钳位 +5 V + Vf = 5.7 V ✓、无二极管 v = L·di/dt（0.1 H / 50 mA / 50 ns → 100 kV）✓；
  H 桥滑行 −(12 + 2 × 0.7) = −13.4 V ✓；直通 12 V / (2 × 10 mΩ) = 600 A ✓（文案「上百安培」略保守）；
  I2C 上升时间 2.2·R·C ✓；PMOS 防反接 10 A × 10 mΩ = 100 mV ✓
- **mosPrimer**：ni = 10¹⁰、硅原子 5×10²² → 5×10¹² 倍 ✓「一万亿个原子里才有一个键断开」；N 型 p = ni²/n = 10⁴ ✓；
  PN 结 VT·ln10 = 59.52 mV ✓「每 60 mV ×10」；I = Is(e^(V/VT) − 1)：V = 0.5 V → 2.51 µA ✓「微安以下」；
  RC τ = 10 ms、1τ = 63.21%、5τ = 99.33%、放电 1τ = 36.79%、5τ = 0.674% ✓
- **值得肯定**：全轨共用 `model.ts`（各课曲线 / 读数 / Quiz 同源取数，这是本轨数字前后完全一致的根本原因）；
  「为什么说四个阶段」主动交代教材分歧（A–E 五段 vs 四段）并给出实测依据（24.4 mV）；
  mosInverter 讲清「VIL/VIH 取斜率 −1 的两点」的理由并对比 LVTTL 手册保证值；
  mosGates 配「自己搭门」编辑器（NAND2 / NOR2 / AOI21，上拉按对偶自动生成 + 真值表逐行比对）；
  mosRealSub 把 S 拆成 n·(kT/q)·ln10 并说明「再陡要靠改变导通机理」；
  mosSelect 热设计明确「Tj 和 Rds(on) 互相影响，已解成自洽值」

### F 轨其余 5 课（fIntro / fFunc / fVector / fCreate / fQualify，无知识错误）
- **fIntro**：PMU 例 1 加压 5 V / 250 Ω = 20.0 mA（Fail GT 25 mA → Pass）✓；
  坏品 10 Ω 无钳位 500 mA ✓、有钳位 30 mA → DUT 电压 0.300 V ✓ 且 30 mA > 25 mA Fail 限仍 Fail ✓
  （演示「钳位必须设在 Fail 限之外」）；例 2 加流 10 mA × 500 Ω = 5.00 V ✓、开路 6 V 钳位 6 > 5.25 Fail ✓、无钳位 10 mA × 5 kΩ = 50 V ✓；
  二极管桥 4VT = 103.4 mV ✓；成本 $0.15 × 5% = $0.0075、$350 × 5% = $17.5 ✓；
  Kelvin / 量程 / glitch / F1-F2(FET) vs K1-K2-K3(继电器) 全部正确
- **fFunc**：VDD 5 V ±10% → 4.50 / 5.50 ✓、±5% → 4.75 / 5.25 ✓
  （Quiz 把正确值拆进两个各错一数的选项 5.52 / 4.57，答案「以上都不对」，解释写明原因，属有意设计）；
  周期 10 MHz → 100.0 ns、66 MHz → 15.15 ns ✓；NRZ 5 拍全 1 = 1 边沿、RZ = 10 边沿 ✓；
  Walking-Z 判据自洽（正常 0.65 V 落在 VOL 0.2 与 VOH 1.5 之间 → Z；开路拉 3 V > H；短路 < 0.2 → L）✓；
  Quiz 高阻中间电平（VOL 0.4 / VOH 2.4）→ 2.0 V ✓；30 位计数器 2³⁰ = 1.07×10⁹ @100 MHz 需 10.74 s ✓「秒级」；
  XOR 传输门版 8 只 vs NAND 版 16 只 ✓「省一半」；2:1 MUX 6 只 ✓
- **fVector**：字符集 0/1/L/H/Z/X ✓；棋盘格 5h = 0101、Ah = 1010，偶数地址写 5 奇数地址写 A ✓；
  Print on Strobe vs Print on Change ✓；「4 MHz 和 8 MHz 可以、4 MHz 和 7 MHz 不行」✓；
  混合格式例与「全部 NRZ 时不丢变化」互相对照 ✓；Simulation for Test 守则 12 条每条配反例
- **fCreate**：管脚映射冲突案例（O1 和 D1 都写 CH10 → 改 CH14 后 O0–O3 = CH13–CH16 连续）✓；
  OE 误标「输出」→ 自动分进 DOUT 组被比较而非驱动 → 改「输入」回 CTRL 组 ✓；
  空座跑开短路所有脚撞 −3 V 钳位判 Fail = 期望结果 ✓，Quiz「放宽限值到 −3.5 V 让它 Pass」标为错误且理由到位；
  负载板测试顺序（全脚漏电 → VDD/地 → 继电器 → 外部元件 → 快速诊断 RVS 0.8/2.0 V DC + 驱动/比较自环）✓
- **fQualify**：11 项余量全部与文案一致（VDD min 10.0%、VOL 7.0%、Period 4.8%、tPD 5.60%、IDD 32.0%、VOH 60.4%、VIL 40.0%、VIH 22.5%、VDD max 10.9%）；
  **Quiz「整体拉偏 5%」数值完全自洽**（Period 50 × 0.95 = 47.5 < 47.6 失效点 → Fail；tPD 25 × 0.95 = 23.75 > 23.6 失效点 → Fail；其余 ≥ 20% 不 Fail）；
  危险判定 `m − pull < RISK_PCT`，VDD min 恰好 10.0% 在 pull = 0 时不判 risk，与文案「比规格低 10%」（未标危险）一致 ✓ 边界处理正确；
  Shmoo 判据、分 Bin 验证（漏电 Fail 落进 Bin 1 是唯一配错项，教学有意）、温度等级、文档包八项 ✓
- **值得肯定**：fIntro 把「钳位必须设在 Fail 限之外」讲成了可算的事实；fFunc 单独做成一道题讲「VIL/VIH 列在 DC 特性表里却没法用 PMU 量」；
  fVector 的 12 条守则每条配反例；fQualify 的「每一类 Fail 都要亲手制造一次」配了真实配错案例；全轨无厂商型号性能断言

### FAQ（45 题 + 13 个转发文件）
- **引用与 ID 检查全部通过**：112 处 `{@课程ID}`（去重 25）、86 处 `lessons`（去重 31）**全部有效**；52 个 id 无重复、格式全部合规
- **数值全部验算通过**：Q9 VIH 同名不同义（Driver 3.0 V vs 规格 min 2.0 V）✓；Q10 Strobe（驱动沿 5 ns + tPD 6 ns = 11 ns，Strobe 15 ns 留 4 ns 余量）✓；
  Q14（tPD 8 ns + 余量 2 ns = 10 ns → 100 MHz）✓；Q17（5 V ±5% → VOH 在 4.75 测、漏电在 5.25 测）✓；
  Q18（VOL@8 mA 正常 40 Ω → 0.32 V Pass / 偏弱 70 Ω → 0.56 V Fail；VOH@4 mA 正常 100 Ω → 2.60 V Pass / 偏弱 200 Ω → 2.20 V Fail；空载两颗都读 0 V / 3.00 V 分不出来）✓；
  Q19 开短路三区间互不重叠（[-3, -1.5] 开路 / (-1.5, -0.2) 正常 / (-0.2, 0] 短路，正常 −0.65 V 落在中间）✓；
  Q21 电源脚开短路（VDD 脚打 −100 µA 读 −0.6 V、VSS 脚方向相反打 +100 µA 读 +0.6 V、其它同名 VDD 脚必须悬空逐脚测）✓；
  Q23 并联测漏电（放宽到 N × 10 µA 会淹没 35 µA 坏脚；带上拉脚约 100 µA 不能并联）✓；
  Q25 Kelvin（200 mA × 0.5 Ω = 0.10 V，PMU 出口升到 5.2 V、DUT 正好 5.0 V）✓；Q26（1 nA × 0.5 Ω ≈ 0，Sense 断线 → 输出推到钳位）✓；
  Q28 Range/Limit/Clamp 大小关系 Limit < Clamp ≤ Range（例 IIH 10 µA / 钳位 100 µA / 量程 100 µA）✓；
  Q29（2⁶⁴ / 1e7 / 3.1536e7 = 58494 年 ✓「约 5.8 万年」；20 输入 + 10 触发器 = 2³⁰）✓；
  Q31–33 Scan（SE = 1 移位 / SE = 0 捕获；SI 依次送 Q4、Q3、Q2、Q1 最远的先送；Flush 1 / Flush 0 / Shift 测试）✓
- **值得肯定**：Q11 窗口 Strobe 讲清硬件锁存 vs 多点采样的区别与三种漏检原因；Q12 开漏/开源讲全；
  Q22 解释「同一只管脚为什么有时画两只二极管、有时画两只电阻」；Q27 解释「程序里没管它」本身就是让它悬空的方式并指出这违反守则
- **FAQ 本身无知识错误**，但它构成 P1-3「测试流程顺序」矛盾的第四处

### 第一轮（B / D / F / T 轨 + 术语表）已验算
OSAT 三张榜单合计/占比/同比；2⁶⁴@100ns≈5.8 万年；Scan 链 1→10 条 400ms→40ms；MOS 平方律；STDF 记录流；闩锁 PNPN

---

## 6. 实施建议与顺序

| 顺序 | 条目 | 类型 | 预估改动 |
|---:|---|---|---|
| 1 | P0-1 apkInterposer 任务可达性 | 逻辑 + 文案 | 小（改滑杆范围或条件） |
| 2 | P0-3 memCoverageModel PPM 分母 | 公式 + 注释 | 中（需同步所有引用数值） |
| 3 | P0-2 atesim 文案数值 | 文案 | 中（5 处文案 + 判分点） |
| 4 | P1-1 apkFlow 键合次数 | 公式 + 文案 | 中（数值全链更新） |
| 5 | P1-2 mfgCp 效率模型 | 模型或文案 | 大（重写几何）或小（改文案） |
| 6 | **P1-3 测试流程顺序 4 处** | 文案 | 中（4 处一起改，含 FAQ Bin 编号） |
| 7 | **P1-4 分选机 Bin 数 2 vs 3** | 文案 + Quiz 答案 | 小 |
| 8 | **P1-5 IOH 符号约定（术语表）** | 文案 | 极小（加绝对值 + 一句说明） |
| 9 | **P1-6 D 轨三套示例器件规格** | 数值 + 文案 | 中（module06 需重算） |
| 10 | **P1-7 IDDQ 一词两义** | 符号重命名 + 文案 | 小（latch.ts 改 IDDQ_LIMIT） |
| 11 | P2-1 mfgFlying 相邻对数 | 公式 + 注释 | 小 |
| 12 | P2-2 mfgHw 可变成本解释 | 文案 | 极小 |
| 13 | P2-3 anaStats Cp/Cpk 口径 | 文案 | 极小 |
| 14 | P2-4 pcbSupply 工序费口径 | 模型或文案 | 小（拆成按片+固定两项） |
| 15 | P2-5 6 层价格指数 | 数值 | 极小（改一个常数） |
| 16 | P2-6 铜热导率 400/385 | 文案 | 极小 |
| 17 | P2-7 回流 TAL 90s 不可达 | 文案 | 极小（改一句数字） |
| 18 | P2-8 最小线距两个因素 | 文案 | 小 |
| 19 | P2-9 丝印字高 | 文案 | 极小 |
| 20 | **P2-10 LotStats 限值有效位数** | 代码 | 极小（两处加 `fmt`） |
| 21 | **P2-11 PCR FUNC_CNT 语义** | 代码 | 极小 |
| 22 | **P2-12 mosPrimer 图注 10¹² vs 10⁶** | 文案 | 极小 |
| 23 | **P2-13 mosReal 同步整流倍数** | 文案 | 极小 |
| 24 | **P2-14 mosRealQuiz q2 倍数** | 文案 | 极小 |
| 25 | P3 术语表补充 | 数据 | 中（建议按 §4.1 优先级分批） |

**每条改完请跑回归**：`scripts/check-*.mjs`（gen / vate / power / qual / sns / pic 等数值断言）、`scripts/check-i18n.mjs`、TypeScript 与生产构建。

---

## 7. 审查完成状态

**全站 20 条轨道、169 课、682 条术语、45 题 FAQ 已全部审完**，共 4 轮、验算约 480 组数值。

问题分布与修复状态：

| 优先级 | 条数 | 类别 | 修复状态 |
|---|---:|---|---|
| P0 | 3 | 任务不可达（K）、文案与引擎不符（X）、公式分母口径（M） | ✅ 3/3 已修 |
| P1 | 7 | 跨课矛盾（K、W、D/F/术语表/FAQ） | ✅ 7/7 已修 |
| P2 | 15 | 解释不到位 / 口径模糊 / 显示精度 / 场景切换漏改 | ✅ 15/15 已修 |
| P3 | 235 | 术语表缺口：强烈建议 46 + 建议 189（含别名与课程挂载） | ✅ 已补录 |

**已验算通过、不必重查的部分**见 §5（含 G 轨 STDF 与 Multi-site 实测、T 轨约 70 组数值、F 轨 5 课、FAQ 45 题）。

**仍需注意的回归基线**（易被误改的两处）：
1. `src/modules/pcb/core.ts` 的 `SPACING_BANDS` 与 IPC-2221 **B2 列**逐段一致，**不需要改**。
   审查中曾误判为「偏大 2–10 倍」，原因是把 B1 内层值当成了 B2 列——已核实代码正确。
2. `src/modules/mos/data/mosGatesTg.ts` 把 Vin 视为源极、OUT 跟随，属标准简化，**正文与 Quiz 口径一致，无错误**。

---

## 8. 修复实施记录（2026-12-07）

所有 25 条问题均已改完。下表是**实际采用的方案**（与 `knowledge-review.json` 的 `status: fixed` / `adoptedFix` 一一对应），不是最初的候选方案。原始「现状 / 问题 / 修法」保留在 §1–§4，便于回看推导过程。

| ID | 采用方案 |
|---|---|
| P0-1 | 改滑杆下限与默认值（gpuW 10 / space 0.5 / margin 0.5）；实测 hbmN=4 与 5 均为 817 mm² ≤ 858、hbmN=6 为 1216 mm² 需拼接；After 文案细化为「4 颗、5 颗都能留在 858 内，6 颗才拼接」 |
| P0-2 | 按 2000 颗 lot 实测改文案（`text.ts` + `engine/scenarios.js` 双份）：基线 90.6%、限严 40.5%、限松 93.0%、探针 20.7%；VOH/IDD 分布参数按实测 2.87 V/0.053 V 与 12.0 mA/0.818 mA 重写解释；复测结论改为「复测也过不了」 |
| P0-3 | `escapePpm` 改严格口径 `[(1−e^(−λ(1−c)))/e^(−λc)]×10⁶`；同步模型注释、`MemCoveragePage` 图示分母与公式 Readout、`memCoverage` 知识卡 |
| P1-1 | apkFlow 两处良率改为 `×0.97^8`；新值 bare 0.3205 / KGD 0.7380，全部 Quiz 选项、解释、After、takeaway 同步 |
| P1-2 | `planTouchdowns` 按圆片几何重写（四角落在圆内的整组数）；640 die 下 1×1 100%、2×2 78.0%、4×2 55.9%；Quiz 解析与公式说明同步 |
| P1-3 | 统一为「开短路 → 上电/IDD → 功能（粗功能预检 → 全速功能）→ DC → AC」；改 F 轨 `dc.ts`、D 轨 `module12`、术语表 `test-flow`、FAQ Q3 共 4 处（中英文） |
| P1-4 | ate 课 Quiz 答案改 2 个、干扰项改为「3 个：未测/好品/坏品」；`BIN_TEXT`、takeaway、`FundAtePage` minBins、`dc.ts` 补「2 个是物理下限」 |
| P1-5 | 术语表 `r-on` 词条改 `VOH = VDD − |IOH| × R_on`，并说明 F 轨「流出为负」约定 |
| P1-6 | D 轨统一到 3.3 V / 8 mA：module06 `specMa` 4→8、`ron` 100/200→50/100 并重算 Quiz；module12 改 VDD 5.0→3.3 V、IDD 10→20 mA、IOH −1→−8 mA、tPD 10→8 ns |
| P1-7 | `latch.ts` 符号 `IDDQ_UA`→`IDDQ_LIMIT_UA`、演示符号 `IDDQ`→`IDDQ_LIMIT`（含 `LatchFig` 与 Quiz）；术语表 iddq 词条补「限值写作 IDDQ_LIMIT」说明 |
| P2-1 | mfgFlying 相邻对数 `nets*4`→`nets*2`，注释与读数同步 |
| P2-2 | mfgHw 新板可变成本 0.15→0.40，与复用相同，纯化 NRE 摊销主线 |
| P2-3 | anaStats 第二个例子标注「此处假设均值居中，Cp≈Cpk」，并把 Cpk 改为 Cp |
| P2-4 | pcbSupply 工序费拆为 `processPerUnit 0.8` + `processFixed 0.4/qty`，随数量变化；文案与 pcbTools 口径一致 |
| P2-5 | `LAYER_OPTS` 的 l6 由 2.8 改 2.6 |
| P2-6 | pcbIntro 四处铜热导率 400→385 W/(m·K) |
| P2-7 | pcbSupplyReflow 文案改为「本示意参数下约 50–65 s」 |
| P2-8 | pcbFab 最小线距文案改为 `max(2×干膜厚, 1.5×铜厚)` 并说明两个因素 |
| P2-9 | pcbBasicsText2 丝印字高 1 mm→0.8 mm |
| P2-10 | `LotStats` limitText 走 `fmt(lo,3)` / `fmt(hi,3)` |
| P2-11 | `stdf.ts` PCR `FUNC_CNT` 改为 0 |
| P2-12 | mosPrimer 图注改 10⁶（掺杂 vs 本征），并补 5×10¹²（本征 vs 硅原子），中英文同步 |
| P2-13 | mosReal「小一个数量级」改「约 1/7（接近一个数量级）」，中英文同步 |
| P2-14 | mosRealQuiz q2 选项 5000→5600，中英文同步 |
| P2-15 | `STEPS` 增加可选 `badText`；`Module03Page` 按 `dut` 选文本；坏芯片第 5 步改为「卡在 0 V、没有输出高电平」，第 6 步改为「读到 L，和期望 H 不一致」 |
| P3 | 新增 `src/glossary/termsGaps.ts`（46 条必补）与 `termsGapsExtra.ts`（189 条建议补），挂载进 `TERMS`；无效课程 ID 已映射到真实 ID；`GlossaryPage` 的 `LESSON_ORDER` 复核发现 `prep` 与 `sim` 已在列表内，无需修改 |

### 8.1 验证结果

全部通过：

- `npm run typecheck`
- `npm run check:i18n`
- `npm run build`
- `scripts/check-gen.mjs`
- `scripts/check-pic.mjs`
- `scripts/check-power.mjs`
- `scripts/check-qual.mjs`
- `scripts/check-sns.mjs`
- `scripts/check-vate.mjs`

机器可读状态：`docs/knowledge-review.json` 顶层 `status: "all-fixed"`，25 条 issue 均带 `status: "fixed"` 与 `adoptedFix`（P2-15 为用户后续反馈补入）。
