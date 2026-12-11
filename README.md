# Vue3 / uni-app → Flutter · vue-flutter-translate

> 与具体项目无关的 **Vue3 / uni-app 到原生 Flutter 翻译规则库**：八维对齐、十张映射表、四端交付（H5 / Android / iOS / 鸿蒙）。

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue.svg"></a>
  <img alt="Skill" src="https://img.shields.io/badge/format-AI%20Skill-6f42c1">
  <img alt="Version" src="https://img.shields.io/badge/version-1.8-informational">
  <img alt="Flutter" src="https://img.shields.io/badge/Flutter-3.x-02569B">
  <img alt="Dart" src="https://img.shields.io/badge/Dart-3-0175C2">
</p>

## 这是什么

一个可直接被 AI 编程助手加载的 **Skill**：把任意 Vue3 / uni-app（含 `wot-design-uni` 一类组件库）项目**逐页翻译成原生 Flutter**，交付基准固定为 **H5 / Android / iOS / 鸿蒙** 四端。

规则、判据、模板全在包内，不引用任何项目文件。它解决的不是"Flutter 怎么写"，而是三件更容易出错的事：

1. **对齐**：怎样算翻译对了？——八维对齐 + 逐值量测。
2. **映射**：CSS / 响应式 / 生命周期 / 事件 / 导航 / uni API 各自对应什么？——十张对照表。
3. **四端**：同一份代码打到 H5、Android、iOS、鸿蒙，各自的红线在哪？——平台分册。

## 技术栈（交付基线）

| 端 | 技术栈 | 关键约束 |
|---|---|---|
| 全端 | **Flutter 3.x + Dart 3** | 状态管理、路由、网络按工程既有规范；无规范时用包内选型表 |
| H5 | Flutter Web | base 路径、产物代次、同源代理 |
| Android | Gradle + AGP | 分 ABI 打包、SDK/NDK 钉版、签名与 R8 |
| iOS | Xcode + CocoaPods | 宿主 macOS、Xcode 与 runtime 匹配、Apple Silicon 模拟器 arm64 |
| 鸿蒙 | **CPF fork（非官方 Flutter）** | FVM 双 SDK 隔离、API 档位、插件注入、签名上架 |
| 设计 token | L1/L2/L3 三层 | rpx → dp 双基准换算、暗色只改 L2、密度三档 |
| 工具脚本 | Node 标准库 | 体检 / 安装计划 / 脚手架，零 `npm install` |

## 架构

### 六层与依赖方向

```
┌───────────────────────────────────────────────┐
│ 装配层  main.dart（ProviderScope / MaterialApp）│
└──────────────────┬────────────────────────────┘
                   ▼
┌───────────────────────────────────────────────┐
│ 路由层  路由表 + redirect 守卫 + 参数直传       │
└──────────────────┬────────────────────────────┘
                   ▼
┌───────────────────────────────────────────────┐
│ 页面层  pages/<域>/<页面>/（只做编排 + 渲染）    │
└──────────────────┬────────────────────────────┘
                   ▼
┌───────────────────────────────────────────────┐
│ 业务能力层  hooks / services / 领域组件         │
└──────────────────┬────────────────────────────┘
                   ▼
┌───────────────────────────────────────────────┐
│ 状态与网络层  全局 Provider / 会话 / ApiClient  │
└──────────────────┬────────────────────────────┘
                   ▼
┌───────────────────────────────────────────────┐
│ 基础层  token / 品牌组件 / 工具 / 端点 / 错误   │
└───────────────────────────────────────────────┘
```

**硬约束**：下层不许 import 上层（基础层与业务能力层不许 import 页面层）；模块化拆出的子模块不许反向 import 它的源页面——回流会让"这个模块能不能单独编译"这个判据永久失效。

### 十二步迁移流水线

`W0` 建图排序 → `W1` 盘点 → `W2` 拆解 → `W3` 递归对齐 → `W4` 验证 → `S09–S12` 锁定与结论。每一步都有完成判据，不是"做到感觉像了"。

## 特点

- **八维对齐**：结构 / 样式 / 状态 / 行为 / 生命周期 / 导航 / 数据契约 / 体验，逐维对照，避免"看着差不多"。
- **十张映射表**：结构指令、响应式状态、生命周期、事件交互态、CSS→Flutter、网络 API、导航、uni API、`wd-*` 组件库、平台能力矩阵。
- **三层 token 与换算**：L1/L2/L3 模型、两套主题色板（藏蓝默认 / 红金可切）、暗色只改 L2、密度三档、rpx→dp 双基准档位表、对比度判据（4.5 / 3）、token 棘轮脚本。
- **四端 0→1 平台分册**：H5 路由与产物代次、Android 分 ABI 打包、iOS 宿主机与模拟器架构、鸿蒙 CPF fork 双 SDK 隔离与插件注入。
- **42 个坑**按 8 个根因族组织（量值像素 / 布局语义 / 样式平台差异 / 状态异步 / 数据流 / 导航权限 / 索引删除 / 门禁工具链）。
- **20 条硬规则**：每条都写清判据；`analyze` 0 error + 门禁全绿才算收尾。
- **原生桥设计卷**：接生态没有的能力时，先选路线（适配分支 / 接口注入 / 自研桥 / 降级），再定通道契约、三档错误、超时预算、三层验收。
- **有评测**：`evals/` 提供 5 个任务 + A/B 打分器（含"编造数上升即判更差"）。
- **可执行**：`doctor` 体检（缺什么、本机哪端不可能）、`install` 给安装计划、`scaffold` 生成 26 文件骨架 + 门禁 + CI。

## 快速开始

需要 Node ≥ 18；按目标端另需 Flutter / JDK / Android SDK / Xcode / DevEco。

```bash
# 1. 先看这台机器能做什么端
node scripts/doctor.mjs --for android

# 2. 装环境（默认只打印计划，--apply 只跑可自动项）
node scripts/env/install.mjs --for android

# 3. 生成 26 文件骨架 + 门禁 + 自证 + CI
node scripts/scaffold.mjs --dir . --name my_app --org com.example --platforms android,h5

# 4. 收尾门禁（analyze → format → test → 规则 → 自证）
node scripts/gates/check_all.mjs
```

生成物是**骨架**：token 三件套、网络层、路由、品牌组件、门禁、自证、CI 都在；页面按 `W0–W4` 逐页迁移。

## 仓库结构

| 路径 | 作用 |
|---|---|
| `SKILL.md` | 总纲：分工、分册索引、三条铁律、跨模型适配、语法判定优先级、版本敏感清单、八维、硬规则 20 条、四端红线、门禁顺序 |
| `references/` | 13 个分册：工作流 / 映射主表 / 高级映射 / token / 架构 / 平台 / 原生桥 / 能力接入 / 认证会话 / 测试 / 踩坑 / 反哺 / 模板 |
| `RUNBOOK.md` | 动作顺序：体检 → 装环境 → 生成骨架 → 迁页面 → 出包 → 收尾 + 四端边界 + 失败处置 |
| `scripts/doctor.mjs` / `env/` | 跨平台体检 + 按 OS 的安装计划 |
| `scripts/scaffold.mjs` | 生成 26 文件骨架（token / 网络 / 路由 / 品牌组件 / 门禁 / 自证 / CI） |
| `evals/` | 5 个真实任务 + 标注模板 + `score.mjs` A/B 打分器 |
| `assets/` | 真实采集的运行输出（doctor / scaffold / selftest） |
| `SKILL.en.md` | 英文入口：路由表、四铁律、20 条硬规则一行版、四端红线、命令 |
| `verify.mjs` / `VERSION` | 包自检 / 版本号（与 frontmatter 对账） |

## 作为 AI Skill 安装

```bash
git clone https://github.com/xjhWithC/vue-flutter-translate-skills.git \
  ~/.agents/skills/vue-flutter-translate

# 或放进具体工程：<项目>/.claude/skills/ 、<项目>/.agents/skills/
node ~/.agents/skills/vue-flutter-translate/verify.mjs   # 装完先自检
```

技能没出现，先跑 `node verify.mjs`。没有技能机制时贴 `PROMPT.md` 或 `CONDENSED.md`。

## 适用与边界

**适用**：把 Vue3 / uni-app 页面、模块或整包迁移到 Flutter；整理迁移规范、评审迁移质量、排查迁移后的样式与行为偏差；需要把产物打到 H5 / Android / iOS / 鸿蒙任一端。

**边界**：本包不代替目标工程既有的迁移规范（冲突顺序：用户指令 > 工程规范 > 本技能 > 通用教程）；拿不到源文件时不猜数值——缺源就说缺源；单端不可能在本机交付时（如 Windows 上出 iOS 包）会明确说明，不假装能跑。

## 相关技能（同系列）

| Skill | 技术栈 | 解决什么 |
|---|---|---|
| [java-backend-architecture-skills](https://github.com/xjhWithC/java-backend-architecture-skills) | Spring Boot 3 · MyBatis · MySQL · Redis | 服务端分层、事务边界、鉴权与多模块骨架 |
| [kotlin-kmp-android-skills](https://github.com/xjhWithC/kotlin-kmp-android-skills) | Kotlin · Compose · KMP | 纯 Kotlin 安卓 0→1、共享层与设备门禁 |
| [pc-react-architecture-skills](https://github.com/xjhWithC/pc-react-architecture-skills) | React 18 · TS · Vite · AntD 5 | PC 后台/门户的 React 架构与状态分工 |
| [pc-vue-architecture-skills](https://github.com/xjhWithC/pc-vue-architecture-skills) | Vue 3 · Pinia · Vite · Element Plus | PC 后台/门户的 Vue3 架构与门禁 |
| [rn-android-app-skills](https://github.com/xjhWithC/rn-android-app-skills) | React Native 0.81 | RN 安卓 0→1 与 release 交付 |

## 许可证

[MIT](LICENSE) —— 可商用、可修改、可再分发，保留版权声明即可。
