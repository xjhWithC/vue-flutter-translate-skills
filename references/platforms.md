# 平台分册 · H5 / Android / iOS / 鸿蒙 的 0→1 注意事项

> 本文件是「Vue → Flutter 通用翻译模板」技能的分册，**不引用任何具体项目**。
> **目标端固定为四端：H5（Web）、Android、iOS、鸿蒙（HarmonyOS）。** 其它平台不为它写一行代码。
> 本文件只管"平台能不能跑起来、产物怎么出、坑在哪"；业务翻译规则见其它分册。

---

## 目录（本文件含什么 → 定位）

- §0 平台矩阵（四端工具链与最容易翻车的点）
- §1 工具链隔离（鸿蒙前提 / 三端零污染）
- §2 H5：路由与 base、产物代次、体积字体、同源代理、平台差异写法
- §3 Android：**分 ABI 打包**、SDK/NDK 钉版、签名与 R8 口径、网络权限
- §4 iOS：宿主矩阵、Apple Silicon 模拟器 arm64、工程配置、运行
- §5 鸿蒙：FVM 装 fork、生成 ohos/、版本与 API 档位、架构分构建、插件注入、构建脚本、签名上架、调试
- §6 跨端一致性判据
- §7 端到端接入顺序

---


## 0. 平台矩阵（先认清工具链，再谈移植）

| 端 | 工具链 | 产物 | 最容易在 0→1 阶段翻车的点 |
|----|--------|------|--------------------------|
| **H5** | 官方 Flutter SDK（与 Android/iOS 同一套） | 静态站点（`build/web`）→ 部署在子路径 | **路由策略与 base 路径**；产物"代次"混用；同源代理 |
| **Android** | 官方 Flutter SDK + Android SDK/NDK | `.apk` / `.aab`，**按 ABI 分机制** | ABI 打错装不上；minSdk 与插件冲突；签名/R8 口径 |
| **iOS** | 官方 Flutter SDK + **macOS + Xcode + iOS runtime** | `.app` / `.ipa` | **宿主 macOS / Xcode / 模拟器 runtime 三者不匹配**；模拟器 arm64 被插件 podspec 排掉 |
| **鸿蒙** | **CPF 社区 fork 的 Flutter**（非官方 SDK）+ DevEco + hvigor/ohpm | `.hap` / `.app`（AGC 上传件） | 以为"官方 Flutter 也能打 hap"；双 SDK 污染；API 档位；三个存储插件无鸿蒙实现 |

**铁律：官方 SDK 与鸿蒙 fork 是两套独立工具链，必须隔离共存**（做法见 §1）。
先打通官方三端，**最后**再接鸿蒙——鸿蒙接入会把"构建链路"这一层的复杂度翻倍，早接会把三端的坑和 fork 的坑混在一起。

---

## 1. 工具链隔离（鸿蒙的前提，也是三端零污染的前提）

| 隔离面 | 做法 | 违反后果 |
|--------|------|---------|
| **SDK 绑定** | `.fvmrc` 恒指向**官方**版本（如 `3.27.x`）；fork 只装在 FVM 的 versions 目录下，**永不进 PATH、永不成为默认** | `flutter` 命令偶然落到 fork 上 ⇒ 三端产物异常、`pubspec.lock` 被 fork 的 SDK 约束改写 |
| **调用方式** | 鸿蒙构建脚本用**绝对路径**直调 fork 的 `bin/flutter`（形如 `<fvm>/versions/<fork>/<ver>/bin/flutter.bat`） | 靠 PATH 切换 ⇒ 同一终端里两套 SDK 互相污染 |
| **环境变量** | `HOS_SDK_HOME` / `DEVECO_SDK_HOME` / hvigor、ohpm、node 的 PATH **只在构建进程作用域内设置**（脚本 `$env:`） | 写进全局 ⇒ 官方端构建去检测鸿蒙 SDK，报错离奇 |
| **依赖版本** | 鸿蒙专用插件钉版放 `pubspec_overrides.ohos.yaml`，**构建期临时挂载** | 直接改 `pubspec.yaml` ⇒ 三端被迫接受 fork 专用版本 |
| **构建目录** | 鸿蒙构建放**独立 worktree**，且与 pub-cache **同盘** | 与主工作树共用 `pubspec.lock`/`.dart_tool` ⇒ 互相踩；跨盘构建在 fork 上会失败 |
| **`.metadata`** | `create --platforms <新端>` 会**整体重写** `migration.platforms`（已有端的条目被静默删除）⇒ 丢弃直出文件、**手工合并**，验收 `git diff --numstat -- .metadata` 的第二列必须为 `0` | iOS 条目被删 ⇒ `pod install`/构建行为悄悄变化，且看不出是谁干的 |

**判据（每条都要能跑）**：
1. `cat .fvmrc` 仍指官方版本；
2. 鸿蒙产物目录未被三端构建命令引用；
3. `git diff --stat` 里 `pubspec.lock` 不因鸿蒙构建而变化。

---

## 2. H5（Web）0→1

### 2.1 路由规则（最高频事故）

| 决策 | 推荐做法 | 为什么 |
|------|---------|--------|
| **URL 策略** | 部署在**子路径**时用 **hash 策略**（`setUrlStrategy(const HashUrlStrategy())`，`kIsWeb` 时才调，其它端是 no-op） | 子路径下刷新页面**不需要服务器做 rewrite**；且能与源侧 uni-app `manifest.json` 的 `h5.router.mode = "hash"` 对齐（源怎么写就怎么写，不要自己换） |
| **base 路径** | 写死在 `web/index.html` 的 `<base href="/<子路径>/">`，构建时**不要**再传 `--base-href`（两处不一致是最经典的 404 来源） | 部署子路径必须与源侧 Vite `base` / 小程序 H5 路由 base **完全一致** |
| **URL 反映命令式跳转** | 路由库若默认"命令式 push 不更新 URL"（如 go_router 13 的 `optionURLReflectsImperativeAPIs`），**必须显式开启** | 不开：页面已切换但地址栏不变，用户（和测试）会认为"路由没变"；H5 上还会让分享/刷新回到旧页 |
| **服务端 fallback** | 走 **path 策略**（不用 hash）时，必须配 `try_files ... /index.html` | 否则子路径刷新直接 404 |
| **首帧深链** | 平台可能给一条**外部 URL** 当 `initialRoute`（地址栏 / 深链），必须**抽取 + 校验**后再交给路由，认不出来落登录页 | 不规范化 ⇒ 首帧渲染 errorBuilder，用户看到"页面不存在" |
| **判"是不是这一页"** | 只认 **path**，不认整串 location（含 query/hash） | 用整串比较会在带参数时全部失配 |

### 2.2 产物"代次"（H5 独有的坑）

Flutter Web 有**两代完全不同的入口**，且**不能混**：

| 代次 | `main.dart.js` 特征 | 需要什么 |
|------|--------------------|---------|
| **release（dart2js）** | 就是整包业务 JS（数 MB） | 不需要 `require.js` |
| **debug（DDC）** | 只有约 1 KB 的**引导器** | 动态插 `require.js` + 兄弟模块，缺一个就报 `Script error for "web_entrypoint.dart"` |

**三个现实成因**（都实测过）：① 镜像只拷了一半（构建中断 / 手工拷目录）；
② 切代次后浏览器仍用**缓存里上一代**的 `main.dart.js`（旧网关给 `max-age=86400, stale-while-revalidate=31536000`，等于把炸弹钉一年）；
③ 静态镜像与 dev server 混发（同一次加载里两代文件交叉命中）。

**做法**：
1. 把"判代次 + 该代次必需文件清单 + 各类响应缓存策略"收成**一个模块**，供 dev 网关与构建脚本共同引用（单一实现，禁止两处各写一份）；
2. 构建后 **fail-fast**：缺任一必需文件即报错，不要"先传上去看看"；
3. 静态产物：`index.html` 与 `main.dart.js`、`flutter_bootstrap.js`、canvaskit 资源**必须同代同树**；
4. 调试时先在控制台确认拿到的是哪一代，再谈"页面白屏"。

### 2.3 体积与字体（H5 与 App 的治理口径不同）

- **全局只允许一个字体族**：Flutter Web 会预取 `FontManifest` 里**全部** family，双 family = 双份字体下载。
- H5 体积治理**不要**按平台换 family；改为**构建后把产物内同名 ttf 替换为子集**（文件名不变）。
- 若同时存在 `.mjs` 与 `.sh` 两条后处理入口（CI 镜像里可能没有 node），**两套口径要有逐例比对测试**，否则必然分叉。

### 2.4 同源代理与联调

- 本地调后端接口要**同源反代**（浏览器直连跨域会 CORS / connectionError）；Flutter `flutter run -d chrome` 没有内置同源代理 ⇒ 需要一个网关进程把 `/子路径/` 与 `/api/` 一起代理。
- 反代给上游注入**服务端令牌**时，注意监听地址：默认 `0.0.0.0` 会让同网段的人借你的机器刷令牌；不需要局域网联调就绑 `127.0.0.1`。
- SSE 反代**必须关缓冲**，否则"打字机"变一次性吐出（最容易漏的一条）。

### 2.5 平台差异写法

| 项 | 规则 |
|----|------|
| 平台判定 | 用 `kIsWeb`（编译期常量，非 Web 会被 tree-shake），不要 `Platform.isLinux` 之类 |
| Web API | 用 `package:web`，**禁 `dart:html`**（Dart 3.7+ 已移除） |
| 安全区 | H5 无物理安全区，源侧若归零就继续归零（`addSafeAreaBottom: !kIsWeb` 一类），不要"顺手补上"造成与 App 不一致 |
| 下载/分享/图片保存 | 各端实现不同，走**条件导入**（`xxx_web.dart` / `xxx_io.dart` / `xxx_stub.dart`），页面层不分支 |
| 平台差异判定 | `flutter run -d windows` 之类**不是**目标端，不要用它"先看效果" |

---

## 3. Android 0→1

### 3.1 ABI 分机制打包（必须写清，最常被忽略）

Flutter 的 AOT 产物是**按 CPU 架构**编译的，一台设备只认自己的 ABI：

| ABI | 谁用 | 说明 |
|-----|------|------|
| `arm64-v8a` | **绝大多数真机**（含 Apple Silicon Mac 上的 Android 模拟器镜像） | 主力产物 |
| `armeabi-v7a` | 老机型（32 位） | 只在确有存量机型时出 |
| `x86_64` | **Intel 宿主**的模拟器 / 部分平板/Chromebook | 真机装不上，模拟器专属 |

```bash
# 分机制：一次产出多个 ABI 的独立 apk（推荐给"分发方自己挑"的场景）
flutter build apk --release --split-per-abi

# 只打某一个目标（体积最小，CI 分机型产出用）
flutter build apk --release --target-platform android-arm64
flutter build apk --release --target-platform android-x64      # 模拟器

# 应用商店上架：交由商店做 split
flutter build appbundle --release
```

**要点**：
1. **"一次只打一个架构"是常态**（`--split-per-abi` 是并行打多个单架构包），不要指望一个 apk 通吃又不胖。
2. **模拟器装不上 = 先查 ABI**（`unzip -l app.apk | grep lib/` 看 `lib/arm64-v8a/` 还是 `lib/x86_64/`），别先怀疑代码。
3. 分机制后**签名必须一致**，否则同机覆盖安装会失败。
4. 分机制的代价是"分发方要判机型"：内网分发若不介意体积，用 universal 包更省事——但要在文档里写清取舍。

### 3.2 SDK / NDK 钉版

- `minSdk` 由**最挑的插件**决定（常见：分享/微信 SDK 要求 24+）；`targetSdk` 跟随商店要求。
- **NDK 版本要钉死**并写注释：AGP 新版本会改默认 NDK，不钉版会出现"昨天能编、今天不能编"。
- 依赖只走**国内镜像 + google/mavenCentral** 都要配的场景，注意 `allprojects.repositories` 顺序。

### 3.3 签名与 R8 的口径（有意豁免必须写清）

| 场景 | 建议 |
|------|------|
| 对外上架 | 签名缺失 **fail-fast**；R8/minify 开启并配套 keep 规则 + 真机回归 |
| **内网分发（不上商店）** | 可以**有意**关闭 R8、允许 debug 签名回退。**但必须在 `build.gradle` 头部写注释说明"这是有意豁免，不要当 bug 修"**，并登记到豁免表 |

> 没有注释的豁免 = 下一个人会"修复"它，然后踩出你当初规避的全部问题。

### 3.4 网络与权限

- `targetSdk` 较新时默认禁明文 HTTP ⇒ 测试环境若还是 `http://`，要么配 `networkSecurityConfig` 白名单，要么全量 HTTPS。
- 权限按需声明（相机/存储/定位），**运行时请求**不要只在 manifest 里写一行就以为有了。
- 微信/支付类 SDK：`minSdk`、签名指纹（应用签名要注册到开放平台）、`applicationId` 三者不匹配是一切"调不起来"的根源。

---

## 4. iOS 0→1

### 4.1 宿主机前提（macOS 版本是第一约束）

iOS 端**必须在 macOS + Xcode 上构建**，且三者必须互相匹配：

| 关系 | 检查命令 | 不匹配的表现 |
|------|---------|-------------|
| macOS ↔ Xcode | `xcodebuild -version`、`sw_vers` | Xcode 起不来 / 提示需要更高系统版本 |
| Xcode ↔ iOS SDK | `xcodebuild -showsdks` | 编译报 SDK 不存在 |
| Xcode ↔ 模拟器 runtime | `xcrun simctl list runtimes` | 模拟器列表为空 / 无法 boot（runtime 要单独下载） |
| 依赖 ↔ 最低系统版本 | `ios/Podfile` 的 `platform :ios, 'x.y'` 与各 podspec 的 `deployment_target` | `pod install` 报 "required a higher minimum deployment target" |

**做法**：把"当前 macOS 版本 / Xcode 版本 / iOS SDK / 模拟器 runtime / deployment target"写进 README 的一段**环境矩阵**；
升级 Xcode 后第一件事是重跑 `pod install` + 一次真机/模拟器构建，不要等到发版日。

### 4.2 Apple Silicon 与模拟器架构（高频且难查）

- Apple Silicon（M 系列）上的 **iOS 26+ 模拟器只接受 arm64** 的 app。安装报
  `Failed to find matching arch` / "'xxx' 需要更新" ⇒ 说明产物是 x86_64。
- 验证：`lipo -info build/ios/iphonesimulator/Runner.app/Runner` **必须含 arm64**。
- 真实成因常常**不在你的代码**：某个 `.xcframework` 的 podspec 错误声明了
  `EXCLUDED_ARCHS[sdk=iphonesimulator*] = arm64`（而它的模拟器 slice 实际含 arm64），
  于是 Flutter 误判"插件不支持 arm64 模拟器"，把**整个模拟器构建**退化成 x86_64。
- 修法：在 `ios/Podfile` 的 `post_install` 里把该声明的"排除 arm64"**纠正为只排除 i386**，
  并**在 Podfile 注释里写明"为什么这条 hook 不能删"**。升级该依赖后重新确认上游是否已修复，再考虑移除。

### 4.3 工程配置

| 项 | 注意 |
|----|------|
| `deployment_target` | 取"最挑的依赖"与"业务要支持的最低系统"的较大值；改了要同步 `Podfile` 与 Xcode 工程两处 |
| `use_frameworks!` | 用了含二进制的 SDK 时通常必须开；开了会影响静态库链接方式 |
| Swift 版本 | 与依赖要求对齐（如 5.0），不要靠 Xcode 自动迁移 |
| Bundle ID | 必须与**描述文件/证书**里的 Bundle ID 一致（公司描述文件常有固定前缀，别照抄模板的 `com.example`） |
| Info.plist 用途描述 | 相机/相册/麦克风/定位/剪贴板读取等**缺描述会直接崩或审核被拒** |
| Universal Link | 分享/微信/深链类 SDK 需要；要同时配 `Associated Domains` 与服务端 `apple-app-site-association` |
| 本地化 | 中文 App 记得配 `CFBundleDevelopmentRegion` 与显示名 |

### 4.4 模拟器/真机运行

```bash
xcrun simctl boot <UDID>          # 或直接 flutter run -d <UDID>
flutter run -d <UDID> --dart-define-from-file=.env.dev.json
# 无热更新场景（DVT 枚举异常时的兜底）：
flutter build ios --simulator --debug
xcrun simctl install <UDID> build/ios/iphonesimulator/Runner.app
xcrun simctl launch <UDID> <bundle-id>
```

- `flutter run` 有热更新；"构建 + 安装 + 启动"三步**没有**热更新，改代码必须重跑。
- 真机首次要信任开发者证书；描述文件过期会表现为"安装成功但打不开"。

---

## 5. 鸿蒙（HarmonyOS）0→1

> **最重要的一句先说清**：鸿蒙端**不是官方 Flutter**。它用的是 **CPF 社区维护的 Flutter fork**
> （`cpf-ohos` 线，如 `3.41.10-ohos-1.0.1`），与官方 SDK 是两套工具链。
> **必须用 FVM 管理**（`fvm fork add` / `fvm install`），**不能手动解压进项目、不能进 PATH、不能改 `.fvmrc`**。

### 5.1 装 fork（FVM）

```bash
# ① 注册 fork（一次）
fvm fork add <fork-名> <fork 仓库地址>
# ② 安装指定版本（放 FVM versions 下，不参与默认绑定）
fvm install <fork-名>/<版本，如 3.41.10-ohos-1.0.1>
# ③ 之后一律用绝对路径直调，例如
#    <fvm>/versions/<fork-名>/<版本>/bin/flutter.bat
```

- **`.fvmrc` 保持指官方版本**：fork 一旦成为默认绑定，三端构建会立刻异常（且症状不像"SDK 变了"）。
- fork 装在 FVM 下还有一个好处：**升级/回滚只是换路径**，不动项目文件。

### 5.2 生成 `ohos/` 平台目录

```bash
<fork-flutter> create --platforms ohos --org <反向域名> .
```

- **`--org` 必带**，否则 `bundleName` 会落成 `com.example.xxx`，后面改起来牵连签名与商店。
- 生成后**立刻做 `.metadata` 手工合并**（见 §1 最后一行）：`create` 会重写 `migration.platforms`。
- 检查 hvigor 插件是否完整：FVM 装出的 fork 里 `packages/flutter_tools/hvigor` 有可能是**空目录**
  （git 追踪 8 个文件、磁盘 0 个），表现为 `Cannot find module 'flutter-hvigor-plugin'`；
  用 `git -C <fork-sdk> checkout -- packages/flutter_tools/hvigor` 修复。

### 5.3 版本矩阵与 API 档位（决定"能不能编"与"能不能上架"）

| 关系 | 事实 |
|------|------|
| fork 版本 ↔ 锚定 API | 每个 fork release 对应一个 API 档位锚（如 `3.27.5-ohos-1.0.8` → API 12、`3.41.10-ohos-1.0.1` → 实配 API 26）。**两者错配会在 ArkTS 编译期缺成员**（例：`autoFillManager.AutoFillType` 等在低 API 的 d.ts 中被移除） |
| DevEco / SDK ↔ 档位 | 构建 SDK 的**元数据**决定包内 `apiReleaseType`；用 Beta 档 SDK 编出来的包，上架会被**驳回**（与业务代码无关） |
| `compileSdkVersion` / `compatibleSdkVersion` / `targetSdkVersion` | **两种写法不可混用**：`26.0.0` 这种大档位不带括号，`5.0.5(17)` 这类带括号。混用报 `00308018` |
| 模拟器 vs 真机 | 模拟器与真机的 SDK 档位可能不同；target 档位要覆盖两端 |
| 环境变量 | `HOS_SDK_HOME`（供 fork 检测 SDK）与 `DEVECO_SDK_HOME`（供 hvigor 检测 SDK）**都要设**，缺前者报 `No Hmos SDK found`，缺后者报 `00303217` |

**做法**：把"fork 版本 / DevEco 版本 / SDK API 档位 / 模拟器档位 / 签名材料"做成一张**环境矩阵**并写进 README，
**换任何一格都要重跑一次完整构建 + 装机**。

### 5.4 架构：模拟器与真机要**分别构建**

```bash
# ⚠️ 架构开关的名字/取值每个 fork 版本可能不同 —— 一律先跑 <fork-flutter> build hap --help 取真值，
#    不要照抄别处的命令（这是"照着旧教程打包，结果装错架构"的最常见来源）。
#    常见形态有两种：① 用 fork 自带的 --target-platform 一类开关；
#                    ② 由构建脚本包一层（封装 help/开关差异 + 源码同步 + 产物自检）。
# 产物自检（比命令更可靠，务必做）：
#   libs/arm64-v8a/libflutter.so  → 真机
#   libs/x86_64/libflutter.so     → 模拟器
```

- **一次只打一个架构**：模拟器（x86_64）与真机（arm64）必须分开出包，别指望一个 hap 通吃。
- 产物自检三件事：**架构目录对不对 / `bundleName` 对不对 / 启动日志有没有首帧标记**。

### 5.5 插件适配（鸿蒙最容易卡住的一层）

**先分清"没有原生实现"和"有社区适配"**——`shared_preferences` / `path_provider` 这一类**已经有 ohos 适配版**，
别急着自己造后端：

| 插件 | 症状 | 处理 |
|------|------|------|
| `shared_preferences` / `path_provider` / `package_info_plus` / `device_info_plus` | MethodChannel 无响应（**挂起**），或依赖它的图片缓存永远 loading | **首选 `dependency_overrides` 指到社区适配版**（`shared_preferences_ohos` / `path_provider_ohos` / `*_harmonyos`），来源是 CPF-Flutter 的 `flutter_packages` 仓库；只有确实没有适配版的插件，才走下面的自建后端注入 |
| `flutter_secure_storage` | 调用即抛 `Unsupported operation: unsupported_platform` | 用前先查上游有没有 ohos 实现；没有则 **platform 注入救不了**（见下），必须绕开该类 |

> **社区的版本强绑定（最容易踩）**：ohos 插件的原生实现（HAR）是按特定 Flutter OH 引擎版本编译的，
> `dependency_overrides` 里的 `ref` **必须与当前引擎同系列**（如引擎 `3.41.10-ohos-1.0.1` 就选同系列 TAG），
> 混用 3.7 / 3.22 / 3.27 系列的旧插件会编译失败或运行时崩。**升引擎时把 override 的 ref 一起升。**

**关键认知（`flutter_secure_storage` 为什么注入无效）**：它的 `write()` 内部**先按平台解析 options、再调 platform**，
平台判定落到 `else` 分支时**在到达你注入的实现之前**就抛错了。
⇒ 只能**绕开这个类**：用条件导入工厂（`token_store_factory_io.dart` / `_web.dart` + 入口聚合），
在"非官方平台"上换成自建的**文件 JSON 存储**（直接实现 platform interface）。

**统一注入的写法**（在 `main()` 里、`runApp` 之前）：

```dart
void installOhosPlatformStores() {
  if (!isOhos) return;            // isOhos = !kIsWeb && Platform.operatingSystem == 'ohos'
  Directory(storeDir).createSync(recursive: true);
  SharedPreferencesStorePlatform.instance = OhosSharedPreferencesStore();
  FlutterSecureStoragePlatform.instance   = OhosSecureStoragePlatform();
  PathProviderPlatform.instance           = OhosPathProviderPlatform();
}
```

**三条硬规则**：
1. **禁止引用 `TargetPlatform.ohos`**：官方 SDK 没有这个枚举值，**编译期直接失败**；用
   `Platform.operatingSystem == 'ohos'` 字符串判定（fork 内部同源判定）。
2. **Dart 不允许 import 传递依赖**：用到 platform interface 必须在 `pubspec.yaml` 里**显式声明**
   （`shared_preferences_platform_interface` / `path_provider_platform_interface` / `flutter_secure_storage_platform_interface`）。
3. **注入点必须在 `runApp` 之前**，且对其它端是 **no-op**（`if (!isOhos) return;`）——
   这样 `lib/` 业务代码零改动，三端零影响。

**判断"某插件鸿蒙能不能用"的顺序**：
① 先查 CPF-Flutter 的 `flutter_packages` 有没有 ohos 适配版（多数官方插件都有）——有就用 `dependency_overrides` 指过去，**ref 对齐引擎版本**；
② 没有适配版，才看能否用 platform interface 注入自建后端；
③ 注入也无效（如 `flutter_secure_storage` 先按平台解析 options 再调 platform）就**条件导入绕开该类**；
④ 都不行才换包，并把结论登记。

### 5.6 构建脚本要固化的事（否则每次出包都在复述坑）

一份可靠的鸿蒙构建脚本应当**自动**处理：

1. 环境检查（SDK 路径 / 环境变量 / 工具链在 PATH）；
2. 源码同步（从主工作树 robocopy/rsync 到独立 worktree，含 `pubspec*`；同步后**校验入口文件哈希**，防止拿到旧 `lib/`）；
3. 进程级环境变量设置（不改全局）；
4. 调 fork 构建；
5. **产物自检**（架构目录 / bundleName / 启动日志标记），失败即 fail-fast。

**Windows 宿主两个已踩实的坑**：
- `.ps1` 含中文必须存 **UTF-8 with BOM**，否则 PowerShell 5.1 按 ANSI 解码，中文注释就能让脚本语法错；
- `$ErrorActionPreference='Stop'` 下，`flutter.bat` 每次启动向 stderr 打印的**镜像警告**会被当成终止错误
  ⇒ 构建段临时切 `Continue` 并显式收集 stderr。

### 5.7 签名 / 分发 / 上架

| 项 | 要点 |
|----|------|
| 签名材料 | **调试签名与发布签名互不通用**；发布 `signing.*.json5` 必须被 `.gitignore` 保护 |
| 口令 | 构建脚本里不要硬编码口令；用一次性的本地口令注入流程（脚本读→写进 signing 文件→构建） |
| `.app` vs `.hap` | 上架/AGC 上传用发布签名的 `.app`；真机侧载用 `.hap`（且可能报 `not trusted app source`，属于签名/设备信任口径，不是代码问题） |
| 档位 | 见 §5.3：包内 `apiReleaseType` 为 Beta ⇒ 上架驳回；把"档位自检"做成构建脚本的**两道闸门**之一 |
| 模拟器 | DevEco CLI 拉起 + `hdc` 连接（`hdc` 常不在 PATH，需从 SDK 目录调用）；模拟器首次要**开发者模式 + 解锁** |

### 5.8 调试

- `hilog` 抓 `XComFlutterEngine` / `XComFlutterOHOS_Native` 域（含 Dart stdout）；
- Dart VM Service 地址可从 hilog 里找，端口转发后可用 REST API（`getIsolate` / `getStack` / `debugDumpApp`）；
  `debugDumpApp` 返回 `<no tree currently mounted>` = **`runApp` 没执行**（先查 `main()` 有没有卡在插件初始化）。

### 5.9 发布与上架（构建之后的那半条链）

> 这一段与 §5.7 互补：§5.7 讲"怎么签"，这里讲"签完之后怎么交付、怎么被审核打回"。

**① 上架档位由编译 SDK 的元数据决定，不由代码/构建模式/签名决定**

- 现象：本地全绿，商店预审驳回「使用了 beta 版本的 API」。
- 做法：构建前读**编译 SDK 的元数据**（`sdk-pkg.json` 一类）确认 `releaseType=Release`；构建后**解包产物**再断言一次包内档位字段。两道闸门都过才算可上架。
- 判据：脚本里两个断言（前置读元数据、后置解包字段）缺一即 fail-fast；包内字段不符就别上传。

**② 安装物与上传物是两种文件**

| 物 | 用途 | 判据 |
|---|---|---|
| 设备安装单元（如 `.hap` / `.apk`） | 装机自测、侧载 | 能在目标设备安装并启动 |
| 商店上传件（如 `.app` / `.aab`） | 提交审核 | 用**商店要求的那个扩展名**，且签名在**外层** |

- 现象：拿设备安装单元去商店被拒；或对上传件的内层产物验签报"没有签名块"，误判为坏包。
- 做法：交付说明里**分列两行**（哪份能装、哪份能传）；验签对象对准**外层**。
- 判据：上传前跑一次"外层验签 + 解包读版本号"，两者都对才点上传。

**③ 签名档位是"分发语义"，不是"加密强度"**

- 现象：用发布签名包去装机，报"来源不受信任"，然后开始怀疑签名做错了。
- 原因：发布签名按设计只授权商店通道，**没有设备白名单**；错误文案的主语是"来源"，不是"验签失败"。
- 做法：**本地验收一律用调试签名重编**（同一份代码、同一个包名），要装发布包只能走商店的内测/邀请通道。
- 判据：构建脚本按签名档位给出不同的"下一步提示"，避免有人拿发布包去装机然后浪费半天。

**④ 签名材料是"活材料"，仓库里只放模板**

- 现象：换了机器/重装/换证书后，构建报口令错误或配置错误。
- 原因：签名口令通常是**与机器+用户绑定的加密串**（长度有下限，手写明文会被拒）；IDE 还可能就地重写调试证书，导致抄录的口令失效。
- 做法：仓库只放**模板 + 生成步骤**；口令由 IDE 生成后注入本机文件（`.gitignore` 保护）；换环境就重做一遍。
- 判据：`git ls-files` 里不出现签名材料；构建脚本对"文件都在但口令解不开"给出明确提示（文件存在 ≠ 能用）。

**⑤ 平台专用依赖覆盖：一仓两依赖树**

- 现象：为了目标端引入 git 分支依赖，结果三端依赖树被污染（锁文件变了、别的端解析变慢）。
- 做法：把覆盖写成**工具不认识的扩展名**（如 `pubspec_overrides.<platform>.yaml`），只在目标端构建脚本里临时复制成正式名、跑一次解析、`finally` 删除；构建在**隔离工作树**里做。
- 判据：`git status <lockfile>` 为空；覆盖文件在构建结束后不存在；插件适配分支的版本按**锁文件里的实际版本**精确匹配（写 `^` 下界不算匹配）。

**⑥ 插件适配分支的"代次"必须与构建引擎代次一起看**

- 现象：编译通过、装机可用，但某个能力在真机上稳定失败。
- 原因：适配分支是给某个引擎版本写的，而构建引擎可能是另一个版本；运行期语义（纹理/平台视图/媒体栈）与编译期无关。
- 做法：把"引擎版本 ↔ 适配分支版本"写进环境矩阵；每次升级任一侧，**重跑真机场景**。
- 判据：能力台账里的"最后验证日期"必须晚于最近一次引擎升级；否则该项自动降级为"未验证"。

**⑦ 审核是"用例驱动"的，交付物要按用例组织**

- 现象：提交后被打回 3–4 条，每条都是一句现象（"某页视频加载失败""导出一直提示处理中"）。
- 做法：提审前**按审核口径**自测一遍，每条反馈给"复现路径 + 期望 + 证据"；证据优先用**视频/动图**（能同时展示操作与结果），文档次之。
- 判据：每条审核反馈在提审材料里都有一一对应的一条证据；没有对应证据的功能视为"未自测"。

**⑧ 交付物格式要避开"本地环境特有策略"**

- 现象：文档在本地能打开，上传到后台后对方打不开（被本地加密/DRM 策略加密过）。
- 做法：交付物优先选**不经过文档加密链的格式**（视频、图片、纯文本）；提交前用"另一台机器/另一个账号"打开一次自检。
- 判据：交付清单里每个文件都标注"已验证可被他人打开"，并给出体积与数量上限（后台通常有）。

---

## 6. 跨端一致性判据（"接第四端不能影响前三端"）

每接一个新端，收尾必须逐条给出证据：

- [ ] `.fvmrc` 未变，三端构建仍走官方 SDK；
- [ ] `pubspec.lock` 未因新端构建而变化；
- [ ] 新增依赖只在新端的 override 文件里；
- [ ] `lib/` 的改动面收敛在**平台适配层**（条件导入 / platform 注入），页面层零改动；
- [ ] 三端产物各构建一次并装机/开页验证（H5 打开首屏、Android 装 APK、iOS 起模拟器）；
- [ ] 环境矩阵（各端 SDK/工具链版本）已写进文档，换机器能照着复现。

---

## 7. 端到端 0→1 顺序（建议）

```
① 官方 SDK 打通 H5（最快拿到可见画面，验证业务翻译质量）
② Android（同一套 SDK，验证真实触摸/手势/键盘/权限）
③ iOS（macOS 环境、arm64 模拟器、签名与描述文件）
④ 鸿蒙（fork + DevEco + 架构分打 + 插件注入；最后接，且独立 worktree）
```

每拿下一端，就在 README 里补一条"**可运行里程碑**"（用什么命令、产出什么、怎么验证），
不要等四端全绿才写——那时你已经忘了第①端是怎么跑起来的。
