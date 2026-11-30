# RUNBOOK · 让 AI（或人）把这套东西真正跑起来

> 本文件是「Vue → Flutter 通用翻译模板」技能的分册，**不引用任何具体项目**。
> `SKILL.md` 讲**规则**，本文件讲**动作顺序**：先体检 → 再装环境 → 再生成骨架 → 再迁页面 → 再收尾。
> 目标：任何有 shell 与文件工具的模型，照这份顺序都能把环境与工程"从 0 建起来"，且**每步都能自证**。

---

## 0. 三条执行纪律（先读，否则后面每条命令都会用错）

1. **每步之后复检，以脚本输出为准**。不许写"应该已经装好了"——`doctor` 说 ok 才叫 ok。
2. **能自动的自动，不能自动的停下问人**。GUI 安装（Xcode / DevEco / Android Studio）、
   许可证接受、账号登录、签名材料——**这些脚本做不到**，写到这一步必须停下来交接。
3. **不改全局环境**。鸿蒙相关环境变量只在构建进程作用域设置；不写用户级 PATH；
   不为了"能跑"去关 SIP、关 Gatekeeper、关杀软。

---

## 0.1 路径基准（先看这一条，否则第一条命令就报错）

下面所有命令里的相对路径都以**本技能目录**（本文件所在目录）为基准。
如果你的终端当前在**项目根目录**，要把命令写成：

```bash
node <技能目录>/scripts/doctor.mjs --for h5,android,ios,ohos
node <技能目录>/scripts/env/install.mjs --for h5 --apply
node <技能目录>/scripts/scaffold.mjs --dir . --name my_app
```

> 唯一例外：`scripts/scaffold.mjs` 生成的**新工程**里自带一份 `scripts/gates/`，
> 那些命令是相对**新工程根**的（`cd 新工程 && node scripts/gates/check_all.mjs`）。
> 这两套基准混用会报 `Cannot find module` —— 真实踩过。

## 0.2 权限分级（决定 agent 被允许做到哪一步）

| 档 | 能做什么 | 需要什么权限 | 适用 |
|----|---------|-------------|------|
| **只读体检** | `scripts/doctor.mjs`（只跑版本命令） | 读文件 + 执行 node | 陌生环境、别人机器、生产机 |
| **生成骨架** | `scripts/scaffold.mjs`（只写目标目录） | 读 + 写目标目录 + 执行 node | 新工程初始化 |
| **安装环境** | `scripts/env/install.mjs --apply` | 额外：包管理器（winget/brew/apt）、`dart pub global` | 自己的开发机 |
| **全量构建** | fvm/flutter/git/xcodebuild/pod/signing | 额外：这些工具的执行权 + 网络 | 出包机 |

**为什么 frontmatter 里不写死 `allowed-tools`**：各家宿主对该字段的支持与语法不一致，
写窄了会让"安装/出包"直接跑不动（本包确实要用到 fvm/flutter/git）。`SKILL.md` 里给了可选的
两档写法（注释形式），按你的宿主启用即可。
**给 agent 的默认建议**：先在**只读体检**档工作，需要写盘或安装时再逐档升级，并说明要做什么。

## 1. 启动三步（10 分钟，任何平台）

```bash
# ① 体检：先知道缺什么（不猜）
node scripts/doctor.mjs --for h5,android,ios,ohos

# ② 看安装计划（默认只打印，安全）→ 再执行可自动项
node scripts/env/install.mjs --for h5,android,ios,ohos
node scripts/env/install.mjs --for h5,android,ios,ohos --apply

# ③ 复检：必须重跑（装完不重跑 = 没验证）
node scripts/doctor.mjs --for h5,android,ios,ohos --strict
```

**判据**：`doctor` 里所选端 **fail=0**。
warn 项要逐条确认（多数是"该端本机不适用"，例如 Windows 上的 iOS）。

---

## 2. 四端的真实边界（哪些能自动，哪些必须人做）

| 端 | 能自动 | 必须人做 | 本机不可能 |
|----|--------|---------|-----------|
| **H5** | Node / Git / FVM / Flutter 官方 SDK（`install --apply` 可幂等执行） | 无（浏览器自备） | — |
| **Android** | JDK 17；FVM/Flutter | **Android Studio + SDK Manager**（装 Platform / Build-Tools / NDK）、`flutter doctor --android-licenses`（许可点接受） | — |
| **iOS** | （在 macOS 上）CocoaPods | **Xcode**（App Store，体积大）、`sudo xcodebuild -license accept`、模拟器 runtime 下载 | **非 macOS 机器**：iOS 端只能由 Mac 构建，别承诺 |
| **鸿蒙** | FVM 注册/安装 CPF fork（`fvm fork add` + `fvm install`） | **DevEco Studio**（官网下载，需账号）+ **Release 档 SDK**（Beta 档编出的包会被商店驳回）+ 签名材料（调试签名与发布签名互不通用） | Linux：DevEco 官方无 Linux 版，鸿蒙构建请在 Windows/macOS |

**鸿蒙特别提醒**（最容易误判成"官方能力"）：
- 用的是 **CPF 社区 fork 的 Flutter，不是官方 SDK**；
- **必须 FVM 管理**，fork **永不进 PATH、永不改 `.fvmrc`**（`.fvmrc` 恒指官方版本）；
- `HOS_SDK_HOME` 与 `DEVECO_SDK_HOME` **都要设**（缺前者报 `No Hmos SDK found`，缺后者报 `00303217`）；
- 模拟器（x86_64）与真机（arm64）**分别构建**，一次只出一个架构。

---

## 3. 生成项目骨架（第 0 天脚手架）

```bash
# 先看要生成什么（不写盘）
node scripts/scaffold.mjs --dir . --name my_app --org com.example --platforms h5,android,ios --dry

# 真生成（默认不覆盖已有文件；--force 才覆盖）
node scripts/scaffold.mjs --dir . --name my_app --org com.example --platforms h5,android,ios
```

生成内容 = 规则的可运行版本：token 三件套（L1/L2 分层）、统一网络客户端（请求头注入 + 401 单飞续期骨架）、
失败值化模型、鉴权存储抽象、路由表 + 守卫、品牌组件（Loading **看门狗** / 居中 Toast / 空态 / 按压反馈）、
工具（类型强转 / 数字格式化）、示例页、**门禁脚本 + 自证 + 一键收尾**、CI。

**生成后按顺序**（脚本会把这几条打印出来）：

```bash
# 1) 若还没有平台目录（web/android/ios 由官方 SDK 生成）
fvm flutter create --platforms=web,android,ios --org com.example .
#    鸿蒙目录由 fork 生成（**会重写 .metadata，需手工合并**）：
#    <fork-flutter> create --platforms ohos --org <反向域名> .
# 2) 依赖
fvm flutter pub get
# 3) 静态检查（应 0 error）
fvm flutter analyze
# 4) 收尾门禁（analyze → format → test → token 棘轮 → 结构红线 → 判据自证）
node scripts/gates/check_all.mjs
```

---

## 4. 从 0 到 1 的完整时序（含迁移阶段）

```
① doctor（四端）            → fail=0
② install 可自动项 + 人做项 → doctor 复检 fail=0
③ scaffold 生成骨架         → analyze 0 error + check_all 全绿
④ 迁第一个页面（单页闭环）   → 见 SKILL.md 的 W1–W4；页面级八维自检 + CHECKLIST.md
⑤ 迁公共层（≥2 页复用的组件）→ 抽到 shared/components，1:1 暴露源参数与默认值
⑥ 出包（按端）
   H5      : flutter build web（base href 只写一处；子路径用 hash 路由）
   Android : flutter build apk --split-per-abi（arm64-v8a / armeabi-v7a / x86_64）
   iOS     : flutter build ios（仅 macOS；先确认 arm64 模拟器能跑）
   鸿蒙     : <fork-flutter> build hap（模拟器 x64 / 真机 arm64 分开出）
⑦ 收尾：check_all 全绿 + 台账 + 反哺（references/feedback-loop.md）
```

每完成 ①–③ 之一就**立刻复检**，不要攒到最后一起验。

---

## 5. 常见失败与处置

| 现象 | 先查什么 | 处置 |
|------|---------|------|
| `fvm` 找不到 | doctor 的 fvm 行 | `node scripts/env/install.mjs --component fvm --apply`，装完把 pub 全局 bin 加进 PATH |
| `doctor` 说 flutter fail，但机器上明明有 Flutter | 是官方 SDK 还是 fork？ | fork **不能**做三端构建；`.fvmrc` 必须指官方版本 |
| Android 构建报 SDK/许可 | `flutter doctor -v` | `flutter doctor --android-licenses`；SDK Manager 装对应 Platform/NDK |
| iOS 模拟器报 `Failed to find matching arch` | `lipo -info build/ios/iphonesimulator/Runner.app/Runner` | 产物是 x86_64 ⇒ 常见真凶是某 podspec 错声明 `EXCLUDED_ARCHS[sdk=iphonesimulator*] = arm64`，在 Podfile `post_install` 纠正（见 `references/platforms.md` §4.2） |
| 鸿蒙 `No Hmos SDK found` / `00303217` | `HOS_SDK_HOME` / `DEVECO_SDK_HOME` | 两个都要设；路径指 DevEco 的 `sdk` 目录 |
| 鸿蒙上登录抛 `unsupported_platform` / 存储挂起 / 图片永远 loading | 三个存储插件是否有鸿蒙实现 | 走条件导入 + platform interface 注入（`references/platforms.md` §5.5） |
| 生成的工程 `check_tokens` 直接红 | 是否有裸值 | token 文件（`lib/app/theme/`）是唯一允许原始值的目录；页面不许写裸值 |
| 某个门禁"0 命中"就绿了 | 判据是不是空转了 | 必须有阳性对照（`scripts/gates/selftest.mjs` 就是干这个的）；扫到 0 个文件要报红 |

---

## 6. 每步"做完了"的判据（不许含糊）

| 步 | 判据 |
|----|------|
| 环境 | `node scripts/doctor.mjs --for <端> --strict` 退出码 0 |
| 骨架 | `fvm flutter analyze` 0 error 且 `node scripts/gates/check_all.mjs` 全绿 |
| 单页迁移 | `CHECKLIST.md` 全部勾选 + 页面能进能返 + 空/加载/错误三态可见 |
| 出包 | 产物架构目录正确 + 装机/开页成功 + 启动日志有首帧标记 |
| 收尾 | 门禁全绿 + 台账已更新 + 本轮 bug 已按 `references/feedback-loop.md` 反哺 |

---

## 7. 给 AI 的执行约束（把这段直接当指令用）

```text
你在驱动一个 Vue→Flutter 迁移工程。规则见 SKILL.md 与 references/，动作顺序见 RUNBOOK.md。

硬性约束：
1. 每条命令执行后都要读输出并复检；不许说"应该装好了/应该通过了"。
2. 需要人做的步骤（GUI 安装、许可证、账号登录、签名材料）必须**停下来交接**，
   给出精确命令/操作与"做完怎么自证"；不许假装自动化，也不许跳过。
3. 不修改全局环境变量与用户级 PATH；鸿蒙环境变量只在单次构建的进程作用域内设置。
4. 报错时先跑 `node scripts/doctor.mjs --json`，按 JSON 里的 status/hint 处置，不要凭印象重装。
5. 任何"为通过检查而改检查"（改门禁、加 ignore、写进基线）一律禁止；
   缺 token 就补 token，缺判据就补判据。
6. 每完成一步，输出三段：做了什么 / 怎么自证的（命令 + 关键输出）/ 还剩什么。
```
