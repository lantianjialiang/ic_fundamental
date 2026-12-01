# 网站全面 Review 报告（面向 IC 数字测试与半导体基础实习生）

> **审查日期**：2026-11-30
> **审查范围**：全站架构、路由与构建配置、首页与导航体验、`B / T / D / F / X` 核心轨道（半导体基础与 IC 数字测试）、其余扩展轨道、常用工具、术语表、FAQ、深/浅色主题与响应式样式。
> **说明**：本次仅记录问题与优化建议，**尚未修改任何业务代码**，待确认具体范围后按批次执行。

---

## 总体评价

网站在教学工程化方面基础非常扎实：

- **底层模型与校验完善**：`scripts/check-i18n.mjs` 静态校验全站通过；`check-gen.mjs`、`check-vate.mjs`、`check-power.mjs`、`check-qual.mjs`、`check-sns.mjs`、`check-pic.mjs` 等数值回归全部通过；STDF 解析、MOS 平方律与非理想模型、虚拟 ATE（IDDQ / OS / 产线模拟器）的物理逻辑严谨。
- **核心教学内容丰富**：`B`（预备）、`T`（MOS 管与数字电路）、`D`（基础动画 / 3D）、`F`（数字测试量产流程）、`X`（交互实验）能够形成从入门到实战的完整闭环。

但站在 **"刚入职的实习生自学 IC 数字测试与半导体基础"** 以及 **全站代码健壮性 / 视觉统一性** 的角度，仍存在一批明确的 Bug、结构重复、浅色主题兼容问题，以及可大幅优化的引导与美化空间。

---

## 一、明确错误与代码缺陷（建议优先修复）

### 1. 代码与样式 Bug

| 优先级 | 问题位置 | 具体现象与原因 | 影响 |
|---|---|---|---|
| **P0** | `src/modules/prep/PartsFigs.tsx`（L213、L275、L309、L338、L369） | 多处元件封装图使用 `stroke="var(--text-3)"` 且**没有 fallback 值**，而 `src/index.css` 全站只定义了 `--text` 与 `--text-2`，不存在 `--text-3`。 | B05（电子元器件）中电阻、二极管、三极管、MOS、SOP-8 的外壳描边在浏览器里失效（静默不渲染）。 |
| **P0** | `src/modules/ana/AnaOverviewPage.tsx` | `LessonFrame` 的 `nextId` 写成了 `"anaResources"`（A03），跳过了紧接其后的 `anaMeasure`（A02，电压电流与测量基础）。 | 从 A01 点"下一课"会漏掉 A02。 |
| **P1** | 8 个扩展模块的 **55+ 个 SVG / CSS 文件**（`hs` 7 个、`mem` 3 个、`pic` 10 个、`power` 6 个、`qual` 8 个、`rf` 9 个、`sns` 8 个、`pcb` 4 个） | 浅色模式（`data-theme="light"`）下，这些文件仍硬编码深色背景与文字色（如 `#0d1117`、`#161b22`、`#c9d1d9`、`#8b949e`、`#3d4756`、`#142435`）。 | 切换浅色主题后，白底页面上出现大片突兀的纯黑 / 深蓝方块，视觉割裂。 |
| **P1** | `src/modules/mem/memMarch.css`、`memTiming.css`、`qual/relPat.css`、`rf/rfDb.css`、`mfg/flowVisuals.css` | 引用了全站未定义的 CSS 变量 `--border`、`--pass`、`--fail`、`--ok`、`--bad`、`--accent`、`--sans`（虽有 fallback，但脱离主题体系）。 | 浅色模式下部分组件背景 / 边框色无法随站点主题切换。 |
| **P1** | `src/modules/sns/Sns*Page.tsx`（9 课）、`src/modules/pic/Pic*Page.tsx`（9 课） | 共 18 课的 `<LessonFrame>` 均未传入 `nextId` 与 `nextLabel`。 | 学完这 18 课中任意一课，侧栏底部没有"下一课"按钮，只能回顶部导航点下一课。 |
| **P1** | `src/App.tsx` / `src/lab/LabShell.tsx` | 桌面端正文滚动容器是 `.intro__main`（`overflow: auto`），移动端是 `body` 滚动；切换课程或轨道时**未重置滚动位置**。 | 在当前课滑到底部点"下一课"进入新课时，页面仍停在中部或底部，需要手动滚回顶部。 |
| **P2** | `src/home/TrackPage.tsx` | 轨道页左侧"需要掌握"列表渲染 `{t(item.text)}` 时未使用 `<LessonRefText>` 包裹。 | 文案里 `{@pIndustry}`、`{@dc}` 等虽转成 `B01`、`D06` 文字，但**不能点击跳转**；而课内正文与 FAQ 里的编号是可点击徽章，体验不一致。 |
| **P2** | `src/glossary/GlossaryPage.tsx`、`src/glossary/terms.ts`、`src/faq/faq.ts` | 术语表的 `LESSON_ORDER` 含除 `prep` 外的 15 条课程轨道，漏掉 `prep`（`B01–B07`）与 `sim`（`X03`）；FAQ 也未覆盖 `B` 轨入门概念。 | 实习生去术语表查半导体产业（Fabless / Foundry / OSAT）、晶圆制造（Wafer / Die / Yield / KGD）、基础元件或产线模拟器名词时，找不到对应课程链接。 |
| **P2** | `src/modules/prep/HistoryFigs.tsx`（L91）、`PackageFigs.tsx`（L122、L127）、`fund/AteWaferFig.tsx`（L109） | SVG 内部标注使用 `fontSize="8"`。 | 在高分辨率屏幕或手机端文字过小、难以阅读（建议至少 10 px）。 |

### 2. 文档、元数据与冗余文件问题

- **`README.md` 与代码现状脱节**：
  - 表格写 `Foundations / Digital (D)` 为 **17 课（D01–D17）**，实际当前为 **16 课（D01–D16）**（原 D17 虚拟 ATE 已移至 `X02`）。
  - 表格写 `Interactive labs (X)` 为 **2 课**，实际 **3 课（X01 / X02 / X03）**；`Reliability (Q)` 写 **9 课**，实际 **8 课（Q01–Q08）**。
  - 表格漏列已上线的 `W`（制造流程 13 课）、`S`（传感器 9 课）、`C`（硅光 9 课）、`K`（先进封装 9 课）；术语表与 FAQ 的说明也未更新覆盖范围。
- **`src/tracks/catalog.ts` 简介遗漏**：`glossary` 轨道的 `blurb` 列出了 D / F / T / L / A / H / R / M / P / S / Q / C / W / K，漏掉 `X`（交互实验）；补齐 `B`（预备）后也需同步。
- **`src/site.ts` 待确认项**：仓库地址 `https://github.com/lantianjialiang/ic_fundamental` 与邮箱 `lantianjialiang@gmail.com` 仍带"仓库地址待用户确认"注释，需确认是否为最终反馈地址。
- **未使用的遗留文件（Dead Code）**：
  - `src/modules/StubLesson.tsx`、`src/modules/pending/PendingLessonPage.tsx` 已无任何调用（20 条轨道均已 `ready: true`）。
  - `src/data/virtual-duts/vdut-acc1.json`、`vdut-cis1.json`、`vdut-pic1.json`、`vdut-pic1.ts` 未在源码中引用（仅 `vdut-sns.ts` 被使用）。

---

## 二、内容逻辑与面向实习生的结构问题

### 1. 首页 20 张卡片平铺，实习生不知道"先学什么、哪些必学"

- 当前 `HomePage.tsx` 把 **20 条轨道**放在同一个 `home__grid` 中平铺（包括射频 `R`、硅光 `C`、功率 `P`、先进封装 `K`，甚至把`常用工具`、`术语表`、`常见问题`、`更新日志`也当成轨道卡片混排在末尾）。
- **对实习生的影响**：网站核心定位是介绍 IC 数字测试与半导体基础，但实习生一打开首页看到 169 节课和 20 张卡片，很容易被过多专业方向劝退，不清楚 `B01` → `T01` → `D01 / F01` → `X01–X03` 才是核心主线。

### 2. `D` 轨与 `F` 轨标题撞车、`X` 轨位置太靠后

- `digital`（D01–D16）在首页标题仅叫 **「基础 / Basics」**，而 `fund`（F01–F16）叫 **「数字测试基础 / Digital test fundamentals」**。两者字面几乎没有区分度，实习生容易疑惑"为什么要学两遍基础"，也很难看出 `D` 偏动画与 3D 直观理解、`F` 偏 256×4 SRAM 量产全流程。
- `bench`（X01–X03，交互实验与 ATE 产线模拟器）目前排在第 **16** 位（在硅光与先进封装之后），但它恰恰是配合 `D / F` 巩固动手能力的核心实操区，应紧随 `D / F`。

### 3. `X01` 与 `X02` 内容完全重叠

- `X01`（`src/modules/module17/Module17Page.tsx`）包含 `BenchLab`（时序 / 漏电 / Stuck-at 三个实验台）与 5 道测验题。
- `X02`（`src/modules/vate/VatePage.tsx`）的第一个 Tab `T000` **直接嵌入完整 `<BenchLab />`**，课后测验 `ALL_QUIZ` 也**直接拼接了 `X01` 的全部题目**。
- **问题**：实习生从 `X01` 点"下一课"进入 `X02`，会发现一模一样的实验台与题目再出现一次。建议二选一：
  - **方案 A**：保留 `X02`（整合统一虚拟 ATE 工作站：`T000` 基础台 + `T100 IDDQ` + `T200 OS` + `FLOW`），归档或移除重复的 `X01`，让 `X` 轨精简为「虚拟 ATE 工作站 + ATE 产线模拟器」两步实战；
  - **方案 B**：保留 `X01` 专注基础台，在 `X02` 中移除重复的 `T000` Tab 与 `BENCH_QUIZ`，让 `X02` 专注 IDDQ / OS / 单颗 FLOW。

### 4. 部分教学细节与边界场景可更严谨

- **开短路加流方向提示**：`src/modules/atesim/engine/tests.js` 中 `continuity` 的默认条件写着 `'灌入 −100µA'`（界面层 `atesim/text.ts` 已覆盖成更准确说法，但源码注释容易误导读源码的同学，"负电流"应表述为"抽出 100 µA / Force −100 µA"）。另外 `B05` 的 quiz `q4` 描述"往管脚灌小电流读到约 0.6 V"（测对 VDD 保护二极管），而 `D04 / F05 / X02` 默认演示"抽 −100 µA 读到 −0.65 V"（测对 VSS 保护二极管）。建议在 `B05` 或 `D04` 补一句极性对照，避免实习生困惑"为什么前面是 +0.6 V、后面变成 −0.65 V"。
- **`D02` 3D 课（`Module01Page.tsx`）的容错与体验**：
  - 全站只有 `D02` 使用 `@react-three/fiber` + `three.js`（打包约 925 KB 的 `OrbitControls` chunk）。若实习生在老旧办公机、远程桌面或禁用 WebGL 的环境打开 `D02`，目前只触发泛化的 `PageErrorBoundary`（"页面加载失败"），建议增加 WebGL 检测与 2D 结构图降级提示。
  - `D02` 未使用 `LessonFrame`，侧栏底部因此缺少其它课程都有的 `PageFeedback`（问题反馈与 AI 提示）。
- **`X03`（ATE 产线模拟器）上手门槛较高**：该页有 6 个 Tab 与 21 个参数 / 控件，对初次接触 ATE 的实习生信息密度很大，缺少"3 分钟推荐练手流程（1. 先调限值 → 2. 跑 500 颗看 Cpk / Wafer Map → 3. 进故障场景做一道诊断题）"的引导条。

---

## 三、UI 优化与视觉美化建议

### 1. 首页信息架构重构（强烈建议）

把首页从"20 张无差别卡片墙"重构为 **3 个清晰分区**，让实习生一眼找准方向：

1. **顶部推荐学习路线（Onboarding Banner / Stepper）**：
   - 明确标出 **「实习生入门主线」：`B 预备（行业与电学）` → `T MOS 与数字电路` → `D 数字测试导论（动画 / 3D）` + `F 数字测试基础（量产流程）` → `X 虚拟 ATE 实战`**。
   - 用大白话解释 `D` 与 `F` 如何配合（例如："先看 D 建立直观画面，再跟 F 走一遍量产程序，最后到 X 亲手调试、分析良率"），而不是塞在卡片最下方的小字里。
2. **核心必修 vs 扩展方向分组**：
   - **第一组 · 实习生核心必修**：`B 预备`、`T MOS 管与数字电路`、`D IC 数字测试导论`、`F 数字测试基础`、`X 交互实验与产线模拟`（可附带 `L PCB 入门`、`W 制造与封装`）。
   - **第二组 · 按项目方向进阶（选修）**：`A 模拟`、`M 存储器`、`H 高速 I/O`、`R 射频`、`P 功率`、`S 传感器`、`Q 可靠性与车规`、`C 硅光`、`K 先进封装`。
3. **第三组 / 快捷区 · 随时查工具箱**：`常用工具`、`术语表`、`常见问题`、`更新日志` 统一收进紧凑工具栏或辅助资源条，不再占用课程主网格的视觉权重。

### 2. 增加本地学习进度与完成度反馈（`localStorage`）

- 对 **169 节课**的自学网站，目前没有任何进度记忆，实习生每次回来都不记得"上次看到哪一课、哪些课做完测验了"。
- 建议：
  - 本地记录每课的**已浏览 / 测验通过状态**（如 `QuizList` 全对自动标记，或课尾提供"标为已掌握"按钮）；
  - 首页轨道卡片显示进度（例如 `已学 5 / 16 课`），轨道页与顶部导航给已完成课程加轻量勾选或色点。

### 3. 视觉细节与排版美化

- **字体栈跨平台优化**：`src/index.css` 当前只写了 `"Segoe UI", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif`，macOS / Linux 下缺少优雅的中文备选，建议补 `"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", system-ui`。
- **卡片视觉层次增强**：当前首页卡片只有单一边框和淡淡渐变，20 张几乎一模一样。建议为轨道卡片加入：
  - 醒目的轨道前缀徽章（等宽字体的 `B` / `T` / `D` / `F` / `X` 角标）；
  - 清晰的定位标签（「零基础入门」「核心主线」「动手实战」「方向选修」）；
  - 适度的 hover 浮起与边框高光，拉开"核心必修"与"扩展选修"的视觉重心。
- **统一浅色模式图表体验**：把扩展轨道（`hs / mem / pic / power / qual / rf / sns`）SVG 里的硬编码深色值换成全站 CSS 变量（`var(--well)`、`var(--panel)`、`var(--text)`、`var(--muted)`、`var(--line-2)` 等），彻底消灭浅色模式黑块。
- **移动端（≤900 px）`D02` 3D 课工具栏优化**：`Module01Page.tsx` 底部 `m01-toolbar` 放了近 10 个按钮 / 复选框 / 提示文字，手机端会折成 3–4 行，严重挤压上方 3D 画布与侧栏。建议窄屏下把"显示标注 / 隐藏其它 / 剖面 / 重置视角"收进可展开的"视图选项"，或改成紧凑两排。
- **全站快捷搜索（可选加分项）**：目前术语表与 FAQ 各自独立搜索，若能在顶部加一个轻量搜索入口，实习生遇到陌生缩写（`PMU`、`Shmoo`、`VIH`、`STDF`）时能更快直达解释与对应课程。

---

## 四、建议执行路线（待确认后按批实施）

为控制改动风险，建议分 4 个阶段推进（可全做，也可指定先做哪几项）：

- **Batch 1 · Bug 修复与基础一致性（零争议、立竿见影）**
  1. 修复 `PartsFigs.tsx` 中 5 处未定义的 `var(--text-3)`（改为 `var(--line-2)` 或 `var(--muted)`）。
  2. 修复 `AnaOverviewPage.tsx` 的 `nextId` 跳课问题（`anaResources` → `anaMeasure`）。
  3. 为 `Sns*Page.tsx` 与 `Pic*Page.tsx` 共 18 课补齐 `nextId` / `nextLabel`。
  4. 在 `App.tsx` / `LabShell.tsx` 切课 / 切页时自动滚动回顶部（`.intro__main` + `window`）。
  5. `TrackPage.tsx` 的"需要掌握"改用 `<LessonRefText>`，让课程编号可点击直达。
  6. 把 `HistoryFigs.tsx`、`PackageFigs.tsx`、`AteWaferFig.tsx` 中的 `fontSize="8"` 调为 `10`。

- **Batch 2 · 实习生学习体验与结构优化（重点提升可用性）**
  1. 重构 `HomePage.tsx` 与 `tracks/catalog.ts` 展示分组：增加「实习生推荐学习路线」，区分「核心必修 / 专业选修 / 工具参考」，优化 `D` 与 `F` 的中文命名，将 `X` 交互实验提到紧随 `D / F` 之后。
  2. 解决 `X01` 与 `X02` 的内容重复（确认采用方案 A 精简合并，还是方案 B 拆分去重）。
  3. 增加本地学习进度记忆（课程完成状态 + 首页 / 轨道页进度）。
  4. 为 `X03` 增加 3 步快速上手引导条；为 `D02` 增加 WebGL 不可用提示与侧栏 `PageFeedback`。
  5. 补全 Glossary 与 FAQ 对 `prep`（B01–B07）与 `sim`（X03）的覆盖。

- **Batch 3 · 全站视觉美化与浅色模式统一**
  1. 优化 `index.css` 字体栈、首页卡片前缀徽章与分级视觉。
  2. 批量替换 `hs / mem / pic / power / qual / rf / sns / pcb` 中写死的深色 hex 为全站主题变量，并补齐未定义变量，确保深 / 浅色一致。
  3. 优化 `D02` 移动端底部工具栏折叠 / 紧凑排版。

- **Batch 4 · 文档同步与清理**
  1. 同步更新 `README.md`（修正 D16 / X3 / Q8 课数与全轨道列表）及 `src/tracks/catalog.ts` 的 `glossary` 描述。
  2. 清理未被引用的 `StubLesson.tsx`、`PendingLessonPage.tsx` 及无引用示例 JSON / TS（如确认不需保留）。
  3. 确认 `src/site.ts` 的反馈仓库 URL 与邮箱，并在 `src/changelog/log.ts` 记录面向学生的更新日志。

---

## 请你确认以下决策，我再开始修改

1. **`X01` 与 `X02` 重复问题**：选 **方案 A**（保留整合后的 `X02` + `X03`，下掉重复的 `X01`）还是 **方案 B**（保留 `X01`，从 `X02` 去掉重复的 `T000` 与重复题）？
2. **Batch 1–4 范围**：全部按上述 4 个阶段执行，还是先只做 **Batch 1 + Batch 2**（或调整其中条目）？
3. **`src/site.ts` 确认**：`repoUrl`（`https://github.com/lantianjialiang/ic_fundamental`）与 `email`（`lantianjialiang@gmail.com`）是否保持不变？
