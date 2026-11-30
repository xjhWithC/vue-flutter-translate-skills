# Vue3 / uni-app → Flutter 通用翻译模板（技能包 v1.1）

一个**与具体项目无关**的迁移规则库：把任意 Vue3 / uni-app（含 wot-design-uni 一类组件库）项目
逐页翻译成原生 Flutter，交付基准固定为 **H5 / Android / iOS / 鸿蒙** 四端。

- **自包含**：所有规则、量值表、判据、模板代码都在这 39 个文件里，不依赖任何外部文档或脚本。
- **按需加载**：`SKILL.md` 是总纲（每次读），细节在 `references/` 各分册（用到了再读），`CONDENSED.md` 是一页速查、`PROMPT.md` 是给无技能机制模型的指令卡。
- **可安装**：可直接当「技能 / skill」用（凡是按目录加载技能的工具都行），也可以纯当文档读。

---

## 一、包内结构

| 文件 | 作用 | 什么时候读 |
|------|------|-----------|
| [`SKILL.md`](SKILL.md) | **总纲**：分工、分册索引、三条铁律、**跨模型适配**、语法判定优先级与版本敏感清单、八维对齐、**硬规则 20 条**、十二步摘要、**四端平台红线**、门禁顺序 | 每次加载 / 开工先读 |
| [`references/workflow.md`](references/workflow.md) | 十二步流水线（W0 建图排序 → W1 盘点 → W2 拆解 → W3 递归对齐 → W4 验证 → S09–S12 锁定与结论）+ 规则反哺闭环 + **项目适配参数表** | 每个迁移任务开头 |
| [`references/platforms.md`](references/platforms.md) | **四端 0→1 平台分册**：H5 路由与 base / 产物代次 / 同源代理；Android 分 ABI 打包 / SDK·NDK 钉版 / 签名与 R8；iOS 宿主 macOS·Xcode·runtime 匹配 / Apple Silicon 模拟器 arm64；鸿蒙 **CPF fork（非官方 Flutter）** 的 FVM 双 SDK 隔离 / API 档位 / 架构分构建 / 存储插件注入 / 签名上架 | 要出包、接新端、平台报错 |
| [`references/native-bridge.md`](references/native-bridge.md) | **原生桥设计卷**：先决定（适配分支 / 接口注入 / 自研桥 / 降级 四选一）→ 通道契约 → 注册 → 三档错误 → 主线程纪律 → 超时预算 → 冷启动事件 → 数据形态 → 权限 → 安全桥 → **三层验收**（编译 / 契约 / 真机）+ 8 条反模式 + 10 步建桥 | 要接一个依赖生态没有的平台能力 |
| [`references/capabilities.md`](references/capabilities.md) | **能力接入卷**：推送六段闭环（token→上报→下发→点击→路由→补拉）/ 分享两条链不互兜底 / 媒体格式判定与本地副本兜底 / WebView 装载超时 / 存储注入与安全基线 / 开放平台三态探测；每节都带「现象→做法→判据」+ 8 条共性纪律 + 验收条目模板 | 接推送 / 分享 / 媒体 / 外链 / 存储 |
| [`references/mapping.md`](references/mapping.md) | **映射主查表**：结构指令 / 响应式状态 / 生命周期 / 事件交互态 / CSS→Flutter / 网络 API / 导航 / uni API / `wd-*` 组件库 / 平台能力矩阵（十张表） | 逐项转换时 |
| [`references/tokens.md`](references/tokens.md) | **设计元素取值层 + 治理**：L1/L2/L3 三层模型、命名规则、**两套主题预设的全部 L1 色板**（藏蓝默认 / 红金可切）、**暗色只改 L2**、**密度三档**、**层级契约**、**动效与 reduce-motion**、**组件库适配层**（ThemeExtension + ThemeData 全映射）、透明与渐变角度换算、**插值空间差异**、**对比度判据（4.5 / 3）**、rpx→dp 与 4pt 双基准档位表、行高与等宽数字、圆角描边阴影、图标墨迹、字体治理、token 棘轮脚本（5 指标） | 动任何颜色/间距/字号/圆角/字体；要加暗色/主题/密度 |
| [`references/architecture.md`](references/architecture.md) | 依赖选型、**第 0 天脚手架 10 项**、六层架构与依赖方向、每层职责与禁止、页面解剖、组件化 vs 内联决策、品牌组件契约（含 Loading 看门狗） | 起新工程 / 新域 |
| [`references/advanced-mapping.md`](references/advanced-mapping.md) | **高级映射 A–U + 逐值量测 12 条**：渲染细节、手势全表、表单体系、动画、无障碍与 i18n、路由深挖、包选型决策、数据流、错误建模（sealed Failure）、类型与数值语义、工程结构、命名、四类页面模式模板 | 主表没覆盖的形态 / 逐值对齐 |
| [`references/auth-and-session.md`](references/auth-and-session.md) | **认证与会话**：登录链路、密码加密、token 分端存储、请求头注入、401 两种形态、续期单飞、冷启动会话恢复、会话派生字段、访客降级、埋点脱敏 | 迁移任何要登录的模块前 |
| [`references/feedback-loop.md`](references/feedback-loop.md) | **反哺闭环（治理核心）**：根因三分类、落点三分（门禁 > 规则 > 教训）、门禁四步（阳性+阴性对照+接线+当天真跑）、教训库分类与去重置顶、豁免到期、引线测试真空、防漂移三律、验收 5 条 | **每次修完 bug / 每批收尾** |
| [`CONDENSED.md`](CONDENSED.md) | **一页速查**：四铁律 + 八维 + 硬规则 20 条 + 换算速查 + 四端红线 + 最高频 12 坑 + 反哺三步。**可整页粘进任意模型的上下文** | 上下文短 / 小改动 / 快速过一遍 |
| [`PROMPT.md`](PROMPT.md) | **模型无关的指令卡**：把方框内容整段粘给任意 AI 即可开工（含铁律、强制清单、工作方式、按任务追加指令、跨模型通用性说明） | 目标模型**没有技能机制**时 |
| [`references/testing.md`](references/testing.md) | 门禁顺序与理由、门禁三方对账、七层测试形态、视口 pin、`pump` 纪律、golden 两车道与基线保护、判据自证 | 收尾 / 加测试 |
| [`references/pitfalls.md`](references/pitfalls.md) | **42 个坑**按 8 个根因族组织（量值像素 / 布局语义 / 样式平台差异 / 状态异步 / 数据流 / 导航权限 / 索引删除 / 门禁工具链），每条含症状与改法 | 出 bug、返工、评审 |
| [`references/templates.md`](references/templates.md) | 可复制代码：token 三件套、鉴权拦截器（401 单飞刷新）、异步安全三件套、token 棘轮脚本、门禁自证脚本、命令速查 | 要抄代码 |
| [`RUNBOOK.md`](RUNBOOK.md) | **动作顺序**：体检 → 装环境 → 生成骨架 → 迁页面 → 出包 → 收尾；四端"能自动/必须人做/本机不可能"边界；失败处置表；给 AI 的执行约束 | **要真正把环境与工程跑起来时** |
| [`scripts/doctor.mjs`](scripts/doctor.mjs) | 跨平台环境体检（OS/Node/Git/FVM/Flutter/Dart/JDK/Android SDK/Xcode/CocoaPods/DevEco/鸿蒙 fork），`--json` / `--strict` | 任何构建/运行异常时第一站 |
| [`scripts/env/install.mjs`](scripts/env/install.mjs) | 按当前系统给安装计划（默认只打印），`--apply` 执行可自动项；GUI/许可证类只给命令并停下 | doctor 报 fail 时 |
| [`scripts/scaffold.mjs`](scripts/scaffold.mjs) | 生成通用架构骨架 26 文件（token / 网络 / 路由 / 品牌组件 / 门禁 / 自证 / CI），默认不覆盖、可 `--dry` | 新工程从 0 建架构时 |
| [`CHECKLIST.md`](CHECKLIST.md) | 每个任务开头复制的勾选清单（**父级条目必须在所有子级完成后才勾**） | 每个任务开头 |
| [`CHANGELOG.md`](CHANGELOG.md) | 规则演进记录（含"哪些认知是踩出来的"） | 想知道某条规则为什么存在 |
| [`LICENSE`](LICENSE) | MIT 许可证模板（发人前改署名；或替换成公司内部授权声明） | 分发前必看 |
| [`evals/README.md`](evals/README.md) | **评测方法**：有/无技能对比、跨模型清单、指标定义 | 想证明"用了更好"时 |
| [`evals/cases.json`](evals/cases.json) | 5 个真实任务 + 可勾选期望 + 机器判据（可直接拿去跑） | 同上 |
| [`assets/`](assets/README.md) | 真实采集的运行输出（doctor / scaffold 目录树 / selftest），分享演示与结果对照用；**不进上下文** | 演示 / 对照 |
| [`evals/score.mjs`](evals/score.mjs) | **A/B 打分器**：两份标注结果 → 通过率 / 编造数 / 返工 / 自证 三列数字 + 结论 | 想证明"用了更好"时 |
| [`scripts/conventions.mjs`](scripts/conventions.mjs) | 工程约定审计（体积 / frontmatter / 长文件目录 / 目录命名 / 许可证 / 可移植性），由 `verify.mjs` 调用 | 改包之后 |
| [`SKILL.en.md`](SKILL.en.md) | **英文入口**：路由表、四铁律、20 条硬规则一行版、四端红线、命令、安装与版本 | 英文读者 / 跨公司分发 |
| [`VERSION`](VERSION) | 版本号（与 `SKILL.md` frontmatter 的 version 对账，不一致会被自检判红） | 发版 |
| [`evals/kit/`](evals/kit/README.md) | **评测执行包**：A/B 两份可直接粘贴的提示词 + 两份标注模板 → 三步开跑 | 想跑评测时 |
| [`verify.mjs`](verify.mjs) | **包自检脚本**：文件齐全 / frontmatter 合法 / 相对路径不悬空 / 无项目信息泄漏 | 拿到包先跑一次 |

---

## 一点五、3 分钟跑起来（可执行，不只是读）

> 需要 Node ≥ 18（脚本**只用标准库**，不需要 npm install）。
> **路径基准**：下面命令的相对路径以**本包目录**为准；若你的 CWD 是项目根，请写成 `node <本包目录>/tools/...`。
> 唯一例外是脚手架生成的新工程里自带的 `tools/gates/` —— 那是相对**新工程根**的。

```bash
node scripts/doctor.mjs --for h5,android,ios,ohos   # ① 体检：缺什么、本机哪端不可能
node scripts/env/install.mjs --for h5,android,ios,ohos            # ② 看安装计划（只打印）
node scripts/env/install.mjs --for h5,android,ios,ohos --apply    #    执行可自动项
node scripts/doctor.mjs --for h5,android,ios,ohos --strict        # ③ 复检（fail=0 才算过）
node scripts/scaffold.mjs --dir . --name my_app --org com.example --platforms h5,android,ios   # ④ 生成骨架
fvm flutter analyze && node scripts/gates/check_all.mjs           # ⑤ 自证：analyze 0 error + 门禁全绿
```

**能自动的**：node / git / fvm / flutter 官方 SDK / JDK17 / cocoapods / 鸿蒙 fork（`fvm fork add`）。
**必须人做的**：Xcode（App Store）、DevEco Studio（官网+账号）、Android Studio + SDK 许可、签名材料。
**本机不可能的**：Windows/Linux 上构建 iOS；Linux 上无 DevEco 官方版。
执行纪律与失败处置见 [`RUNBOOK.md`](RUNBOOK.md)。

## 二、怎么用

### 方式 A：装成技能（推荐，AI Agent 会自动挑分册）

```bash
# 复制成"技能名 = 目录名"的形态（多数工具按目录名识别技能）
cp -r <本包> <你的项目>/.agents/skills/vue-flutter-translate
# 然后重开会话：技能目录里应出现 vue-flutter-translate
```

> 若技能没出现，**99% 是 `SKILL.md` 的 frontmatter 解析失败**（不是"没扫到"）。
> 判据：`node verify.mjs` 会直接告诉你 frontmatter 是否合法。

### 方式 B：当纯文档读（不装技能）

按这个顺序看即可：`SKILL.md` → `references/workflow.md` → 干活时查 `references/mapping.md` 与 `references/tokens.md`。

### 三种入口（挑一个，别混用）

| 场景 | 走法 |
|------|------|
| **单页迁移** | `references/workflow.md`（W1–W4）+ `references/mapping.md`（查表）+ `CHECKLIST.md` |
| **多页 / 整包批迁** | 上面 + `references/architecture.md`（先建公共层），且 **W0 建图排序必做** |
| **修 bug / 返工 / 评审** | `references/pitfalls.md`（按根因族定位）→ `SKILL.md` 硬规则 20 条 → `references/testing.md`（补判据） |

---

## 三、四端平台基线（一句话版）

> 细节全在 [`references/platforms.md`](references/platforms.md)。这四句是开工前必须知道的。

- **H5**：子路径部署用 **hash 路由**（与源侧 `h5.router.mode` 对齐）；`base href` 只写一处（构建时别再传 `--base-href`）；
  命令式跳转必须显式开"URL 反映 push"；静态产物必须**同代次同树**（dart2js 与 DDC 混用必报 `Script error for "web_entrypoint.dart"`）。
- **Android**：**按 ABI 分机制打包**——`arm64-v8a` 真机主力、`armeabi-v7a` 老机型、`x86_64` Intel 宿主模拟器
  （Apple Silicon 上的模拟器镜像多为 arm64）；"装不上"先查 ABI 再怀疑代码；内网分发可有意关 R8，但必须在配置里写清"这是豁免"。
- **iOS**：第一约束是**宿主机 macOS 版本**——macOS ↔ Xcode ↔ iOS SDK ↔ 模拟器 runtime ↔ deployment target 五者要匹配；
  Apple Silicon 上 iOS 26+ 模拟器**只吃 arm64**，产物退化成 x86_64 常是第三方 podspec 错声明 `EXCLUDED_ARCHS` 导致。
- **鸿蒙**：**不是官方 Flutter**，是 **CPF 社区 fork**——必须用 FVM 管理，fork **永不进 PATH、永不改 `.fvmrc`**；
  模拟器(x86_64) 与真机(arm64) **分别构建**；`secure_storage`/`shared_preferences`/`path_provider` 无鸿蒙实现，
  走条件导入 + platform interface 注入，且**禁引用 `TargetPlatform.ohos`**（官方 SDK 无此枚举，编译期即失败）。

**接入顺序建议**：H5 → Android → iOS → **鸿蒙最后**（鸿蒙会把构建链复杂度翻倍，早接会把三端的坑和 fork 的坑搅在一起）。

---

## 四、拿到包先自检

```bash
node verify.mjs
```

它会检查四件事，任何一项不通过都会打印具体文件与原因：

1. **文件齐全**：39 个文件都在，且非空；
2. **frontmatter 合法**：`SKILL.md` 有 `name`/`description`，`name` 符合区间命名规则，`description` 单行且不含
   "半角冒号+空格"（这一条不满足会让**整份技能静默消失**，且不报错）；
3. **相对路径不悬空**：所有 `references/*.md`、`CHECKLIST.md`、`CHANGELOG.md` 的引用都能在本包内解析到；
4. **无信息泄漏**：包内不应出现具体项目名、绝对路径、内部教训编号。

> 无 node 环境时可人工核对第 1、3 条（结构见上表）。

---

## 五、维护约定（重要）

1. **本包是导出产物**。规则正文若在别的仓库维护，那边才是真源；本包只做"分发快照"。
   **如果你只拿到了这个包**：直接以本包为准即可，无需真源；需要更新时向给你包的人索取新版（并让对方先跑一次导出对账）。
   **不要在本包里改规则**——改了会与真源漂移，而漂移后没有判据能发现。
2. 需要更新时：**改真源 → 重新导出整个包 → `node verify.mjs` 通过**，三步齐全才算更新完。
3. 新增规则必须同时回答三件事：① 源侧什么写法会踩 ② 目标侧正确写法 ③ **机器怎么判**。
   第三问答不出来就登记为"人工审查项"，不要假装已覆盖。
4. **不要把演进记录写进 `SKILL.md` 的 frontmatter**：那里任何一个非法 YAML 转义都会让整份技能静默失效。
   演进记录一律写 `CHANGELOG.md`。

---

## 六、边界（先说清楚，免得误用）

- 本包是**规则与模板**，不含任何业务代码；具体页面的对齐仍要读源 `.vue` 与编译产物（wxml/wxss）。
- 若目标工程已有自己的迁移技能/工程规范，**执行细则以那份为准**；本包只提供通用规则与可移植模板。
- 冲突时的优先级：**用户明确指令 > 目标工程规范 > 本包 > 通用教程**。
