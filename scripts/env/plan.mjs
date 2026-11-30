// ============================================================================
// scripts/env/plan.mjs — 环境依赖的"单一事实表"（doctor 与 install 共用，禁止两处各写一份）
//
// 每个组件描述四件事：
//   ① for     ：它服务于哪些端（h5 / android / ios / ohos）
//   ② detect  ：怎么判断"已经装好了"（命令 + 期望输出片段）
//   ③ install ：各操作系统上的安装方式（分 auto / manual 两种：auto 可脚本幂等执行，
//               manual 必须人来做 —— GUI 安装、许可证、账号登录，自动化就是骗人）
//   ④ verify  ：装完怎么自证（一条命令）
//
// 设计原则：**能自动的自动，不能自动的给精确命令并停下来等人**。
// 永远不要写成"已自动帮你装好 Xcode/DevEco"—— 那是平台厂商的 GUI + 许可证流程，脚本做不到。
// ============================================================================

/** 目标端常量 */
export const TARGETS = ['h5', 'android', 'ios', 'ohos'];

/** 各平台包管理器命令前缀（install 用它拼命令） */
export const PKG = {
  win32: { install: 'winget install --accept-source-agreements --accept-package-agreements -e --id', choco: 'choco install -y' },
  darwin: { install: 'brew install', cask: 'brew install --cask' },
  linux: { install: 'sudo apt-get install -y', snap: 'sudo snap install' },
};

/**
 * 组件清单。
 * detect.cmd/args：探测命令；detect.expect：输出里应出现的片段（不填 = 只要命令成功即视为已装）
 */
export const COMPONENTS = [
  {
    id: 'node',
    label: 'Node.js（门禁脚本运行时）',
    for: ['h5', 'android', 'ios', 'ohos'],
    detect: { cmd: 'node', args: ['--version'] },
    install: {
      win32: { mode: 'auto', cmd: 'winget', args: ['install', '--id', 'OpenJS.NodeJS.LTS', '-e', '--accept-package-agreements', '--accept-source-agreements'] },
      darwin: { mode: 'auto', cmd: 'brew', args: ['install', 'node'] },
      linux: { mode: 'auto', cmd: 'sudo', args: ['apt-get', 'install', '-y', 'nodejs', 'npm'] },
    },
    verify: 'node --version',
    note: '建议 ≥ 18（本包所有脚本只用标准库，无 npm 依赖）',
  },
  {
    id: 'git',
    label: 'Git',
    for: ['h5', 'android', 'ios', 'ohos'],
    detect: { cmd: 'git', args: ['--version'] },
    install: {
      win32: { mode: 'auto', cmd: 'winget', args: ['install', '--id', 'Git.Git', '-e', '--accept-package-agreements', '--accept-source-agreements'] },
      darwin: { mode: 'auto', cmd: 'xcode-select', args: ['--install'] },
      linux: { mode: 'auto', cmd: 'sudo', args: ['apt-get', 'install', '-y', 'git'] },
    },
    verify: 'git --version',
  },
  {
    id: 'fvm',
    label: 'FVM（Flutter 版本管理，官方端与鸿蒙 fork 靠它隔离）',
    for: ['h5', 'android', 'ios', 'ohos'],
    detect: { cmd: 'fvm', args: ['--version'], expect: 'fvm' },
    install: {
      win32: { mode: 'auto', cmd: 'dart', args: ['pub', 'global', 'activate', 'fvm'] },
      darwin: { mode: 'auto', cmd: 'brew', args: ['tap', 'leoafarias/fvm', '&&', 'brew', 'install', 'fvm'] },
      linux: { mode: 'auto', cmd: 'dart', args: ['pub', 'global', 'activate', 'fvm'] },
    },
    verify: 'fvm --version',
    note: '装完要把 pub 全局 bin 加进 PATH（Windows: %LOCALAPPDATA%\\Pub\\Cache\\bin）',
  },
  {
    id: 'flutter',
    label: 'Flutter 官方 SDK（H5 / Android / iOS 三端）',
    for: ['h5', 'android', 'ios'],
    detect: { cmd: 'fvm', args: ['flutter', '--version'], expect: 'flutter' },
    install: {
      // 官方文档路径太长，统一交给 fvm：先装 fvm，再 fvm install <version>
      win32: { mode: 'auto', cmd: 'fvm', args: ['install', 'stable'] },
      darwin: { mode: 'auto', cmd: 'fvm', args: ['install', 'stable'] },
      linux: { mode: 'auto', cmd: 'fvm', args: ['install', 'stable'] },
    },
    verify: 'fvm flutter --version',
    note: '**项目要锁版本**：`.fvmrc` 写死官方版本，别用 latest（换机器/换时间会漂）',
  },
  {
    id: 'dart',
    label: 'Dart（随 Flutter 附带）',
    for: ['h5', 'android', 'ios', 'ohos'],
    detect: { cmd: 'dart', args: ['--version'] },
    install: {
      win32: { mode: 'manual', steps: ['先装 Flutter（内含 Dart），或 `winget install Google.Dart`'] },
      darwin: { mode: 'manual', steps: ['先装 Flutter（内含 Dart），或 `brew install dart`'] },
      linux: { mode: 'manual', steps: ['先装 Flutter（内含 Dart），或 `sudo apt-get install dart`'] },
    },
    verify: 'dart --version',
  },
  {
    id: 'jdk',
    label: 'JDK 17（Android 构建必需）',
    for: ['android'],
    detect: { cmd: 'java', args: ['-version'] },
    install: {
      win32: { mode: 'auto', cmd: 'winget', args: ['install', '--id', 'EclipseAdoptium.Temurin.17.JDK', '-e', '--accept-package-agreements', '--accept-source-agreements'] },
      darwin: { mode: 'auto', cmd: 'brew', args: ['install', '--cask', 'temurin@17'] },
      linux: { mode: 'auto', cmd: 'sudo', args: ['apt-get', 'install', '-y', 'openjdk-17-jdk'] },
    },
    verify: 'java -version',
    note: 'Flutter 3.2x 对 JDK 版本敏感；装完在 android/gradle.properties 里确认 org.gradle.jvmargs',
  },
  {
    id: 'android-sdk',
    label: 'Android SDK + NDK（GUI 安装，脚本只能检查）',
    for: ['android'],
    detect: { env: ['ANDROID_HOME', 'ANDROID_SDK_ROOT'] },
    install: {
      win32: { mode: 'manual', steps: ['装 Android Studio（含 SDK Manager）', 'SDK Manager 里装 Platform 35 / Build-Tools / NDK 27.x', '`flutter doctor --android-licenses` 接受许可'] },
      darwin: { mode: 'manual', steps: ['brew install --cask android-studio → 打开 SDK Manager 装 Platform/Build-Tools/NDK', '`flutter doctor --android-licenses`'] },
      linux: { mode: 'manual', steps: ['装 Android Studio 或用 cmdline-tools：`sdkmanager "platforms;android-35" "ndk;27.0.12077973"`', '`flutter doctor --android-licenses`'] },
    },
    verify: 'flutter doctor -v',
    note: '**NDK 版本必须钉死**（AGP 升级会改默认 NDK）；许可是人点，不可脚本化',
  },
  {
    id: 'xcode',
    label: 'Xcode + Command Line Tools（仅 macOS）',
    for: ['ios'],
    detect: { cmd: 'xcodebuild', args: ['-version'] },
    install: {
      darwin: { mode: 'manual', steps: ['App Store 装 Xcode（体积大，耗时）', '`sudo xcodebuild -license accept`', '`xcode-select -p` 确认指向 Xcode.app/Contents/Developer'] },
      win32: { mode: 'impossible', steps: ['iOS 端**必须在 macOS 上构建**，Windows 无法替代'] },
      linux: { mode: 'impossible', steps: ['iOS 端**必须在 macOS 上构建**'] },
    },
    verify: 'xcodebuild -version && xcrun simctl list runtimes',
    note: 'macOS ↔ Xcode ↔ iOS SDK ↔ 模拟器 runtime 必须匹配；模拟器 runtime 需单独下载',
  },
  {
    id: 'cocoapods',
    label: 'CocoaPods（iOS 依赖）',
    for: ['ios'],
    detect: { cmd: 'pod', args: ['--version'] },
    install: {
      darwin: { mode: 'auto', cmd: 'brew', args: ['install', 'cocoapods'] },
      win32: { mode: 'impossible', steps: ['仅 macOS 需要'] },
      linux: { mode: 'impossible', steps: ['仅 macOS 需要'] },
    },
    verify: 'pod --version',
  },
  {
    id: 'ohos-deveco',
    label: 'DevEco Studio + HarmonyOS SDK（GUI + 许可证，脚本只能检查）',
    for: ['ohos'],
    detect: { env: ['DEVECO_SDK_HOME', 'HOS_SDK_HOME'] },
    install: {
      win32: { mode: 'manual', steps: ['从 HarmonyOS 官网下载安装 DevEco Studio（需账号）', 'SDK Manager 里装 **Release 档** SDK（Beta 档编出的包会被商店驳回）', '把 <DevEco>/sdk 路径记下来'] },
      darwin: { mode: 'manual', steps: ['下载 macOS 版 DevEco Studio（需账号）', '装 Release 档 SDK，记下 sdk 路径'] },
      linux: { mode: 'manual', steps: ['DevEco Studio 官方无 Linux 版；鸿蒙端请在 Windows/macOS 上构建'] },
    },
    verify: 'node <技能目录>/scripts/doctor.mjs --for ohos',
    note: '`HOS_SDK_HOME` 与 `DEVECO_SDK_HOME` 都要设（缺前者报 No Hmos SDK found，缺后者报 00303217）',
  },
  {
    id: 'ohos-fork',
    label: '鸿蒙 Flutter fork（CPF 社区版，**非官方 SDK**）',
    for: ['ohos'],
    detect: { cmd: 'fvm', args: ['list'], expect: 'ohos' },
    install: {
      win32: { mode: 'auto', cmd: 'fvm', args: ['fork', 'add', 'cpf-ohos', 'https://atomgit.com/CPF-Flutter/flutter_flutter.git'] },
      darwin: { mode: 'auto', cmd: 'fvm', args: ['fork', 'add', 'cpf-ohos', 'https://atomgit.com/CPF-Flutter/flutter_flutter.git'] },
      linux: { mode: 'auto', cmd: 'fvm', args: ['fork', 'add', 'cpf-ohos', 'https://atomgit.com/CPF-Flutter/flutter_flutter.git'] },
    },
    verify: 'fvm list',
    note: '装完再 `fvm install cpf-ohos/<版本>`；**fork 永不进 PATH、永不改 .fvmrc**',
    followUp: ['fvm install cpf-ohos/3.41.10-ohos-1.0.1'],
  },
];

/** 取当前平台键（统一成 win32 / darwin / linux） */
export function platformKey() {
  return ['win32', 'darwin', 'linux'].includes(process.platform) ? process.platform : 'linux';
}

/** 某个组件在某平台上的安装方式（缺省视为 manual 并给出通用提示） */
export function installFor(component, platform = platformKey()) {
  return component.install[platform] ?? { mode: 'manual', steps: ['该平台没有内置安装方案，请参考官方文档'] };
}
