#!/usr/bin/env node
// ============================================================================
// scripts/scaffold.mjs — 生成"通用项目架构"（把规则变成可运行的骨架，而不是嘴上说说）
//
// 用法：
//   node scripts/scaffold.mjs --dir ../my-app --name my_app --org com.example --platforms h5,android,ios
//   node scripts/scaffold.mjs --dir . --dry            # 只打印将要生成的文件树
//   node scripts/scaffold.mjs --dir . --force          # 覆盖已存在文件（默认跳过并提示）
//
// 生成什么（= 第 0 天脚手架，见 references/architecture.md）：
//   token 三件套（L1 量值 / L2 语义）· 统一网络客户端 + 401 单飞续期骨架 · 错误模型 ·
//   token 存储抽象（分端实现留 stub）· 路由表 + 守卫 · 品牌组件（Loading 看门狗 / 居中 Toast /
//   空态 / 按压反馈）· 工具（类型强转 / 数字格式化）· 示例页 · 门禁脚本（token 棘轮 + 自证）· CI
//
// 设计纪律：
//   1. **只用 Node 标准库**；模板内嵌在脚本里（不另建模板目录 ⇒ 不会出现"模板与脚本不一致"）；
//   2. 默认**不覆盖**已有文件（幂等）；想覆盖用 --force 并先看 --dry；
//   3. 生成的 Dart 只依赖 pubspec 里声明的包，跑 `flutter analyze` 应无 error。
// ============================================================================
import { mkdirSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const argVal = (f, d) => {
  const i = argv.indexOf(f);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};

const DIR = resolve(argVal('--dir', '.'));
const NAME = argVal('--name', 'app');
const ORG = argVal('--org', 'com.example');
const FLUTTER = argVal('--flutter', '3.27.4');
const PLATFORMS = (argVal('--platforms', 'h5,android,ios') || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const DRY = has('--dry');
const FORCE = has('--force');

const files = {};
const put = (p, content) => {
  files[p] = content.replace(/^\n/, '').replace(/\s+$/, '\n');
};

// ── 工程文件 ────────────────────────────────────────────────────────────────
put(
  'pubspec.yaml',
  `
name: ${NAME}
description: 由 vue-flutter-translate 脚手架生成的通用项目骨架
publish_to: 'none'
version: 0.1.0+1

environment:
  sdk: '>=3.6.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  dio: ^5.4.0
  flutter_riverpod: ^2.4.9
  go_router: ^13.0.0
  cached_network_image: ^3.3.1
  shared_preferences: ^2.2.2
  flutter_secure_storage: ^9.0.0
  intl: ^0.19.0

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^3.0.1

flutter:
  uses-material-design: true
  # 全局字体：**只允许一个 family**（与源运行时注册的族名同名同字面）
  # fonts:
  #   - family: AppFont
  #     fonts:
  #       - asset: assets/fonts/app-font.ttf
`,
);

put(
  'analysis_options.yaml',
  `
include: package:flutter_lints/flutter.yaml

analyzer:
  language:
    strict-casts: true
    strict-raw-types: true
  errors:
    # 明确把"可能静默出问题"的项提到 error
    unawaited_futures: error
    use_build_context_synchronously: error
`,
);

put(
  '.gitignore',
  `
.dart_tool/
.packages
build/
.fvm/flutter_sdk
*.iml
.idea/
local.properties
# 平台敏感文件（签名材料一律不入库）
android/key.properties
android/*.jks
ios/Pods/
ios/.symlinks/
ohos/.hvigor/
ohos/build/
ohos/entry/build/
test/failures/
`,
);

// ── token 四件套（L1 量值 / L2 色板 / 主题装配 / 语义间距）──────────────────
put(
  'lib/app/theme/tokens.dart',
  `
import 'package:flutter/material.dart';

// 文件职责：L1 基础量值（唯一允许出现原始数字的文件之一）
// 【语法教学】Dart 没有 CSS 变量，等价物是「顶层 const」：
//   const double s4 = 16;        ≈  --space-4: 16px
// 差别：CSS 能运行时用 [data-theme] 覆盖变量；Dart 的 const 不可变，
//   所以暗色不是"重定义常量"，而是换一整套调色板对象（见 app_palette.dart）。
// 纪律：同类 L1 一律写成**私有常量**（页面按语言规则取不到），
//   想用就得先在 L2 补槽位 —— 这比靠 grep 兜底更硬。

/// L1 · 间距（4pt 起步 / 8pt 对齐）。源写 CSS px 时 1:1 落 dp。
class Gap {
  const Gap._();

  static const double s0 = 0;
  static const double s1 = 4;
  static const double s2 = 8;
  static const double s3 = 12;
  static const double s4 = 16;
  static const double s5 = 20;
  static const double s6 = 24;
  static const double s8 = 32;
  static const double s10 = 40;
  static const double s12 = 48;
}

/// L1 · 750 设计稿（rpx）档位，dp = rpx / 2。
/// 源写 rpx 才用这套；**别和 [Gap] 混用**（混用等于两套栅格叠在一页上）。
class RpxSpace {
  const RpxSpace._();

  static const double hairline = 0.5; // 1rpx
  static const double xx = 2; // 4rpx
  static const double xxs = 3; // 6rpx
  static const double xs = 4; // 8rpx
  static const double sm = 6; // 12rpx
  static const double md = 8; // 16rpx
  static const double lg = 10; // 20rpx
  static const double section = 12; // 24rpx
  static const double xl = 15; // 30rpx
  static const double xxl = 16; // 32rpx
  static const double xxxl = 20; // 40rpx
}

/// L1 · 圆角 / 描边
class Radii {
  const Radii._();

  static const double sm = 2;
  static const double md = 4;
  static const double lg = 8;
  static const double pill = 999;

  /// CSS 1px：高 dpi 上仍是 1 逻辑像素，所以是 1 而不是 0.5。
  static const double hairline = 1;

  /// 1rpx 稿的描边：BorderSide 默认 width=1.0（视觉等于 2rpx，粗一倍），必须显式传。
  static const double rpxHairline = 0.5;

  static const double strong = 2;
}

/// L1 · 字号 / 字重 / 行高（行高是**倍数**不是像素）
class TypeScale {
  const TypeScale._();

  static const double xs = 12;
  static const double sm = 13;
  static const double base = 14;
  static const double lg = 16;
  static const double xl = 20;
  static const double xxl = 24;

  static const FontWeight regular = FontWeight.w400;
  static const FontWeight medium = FontWeight.w500;
  static const FontWeight bold = FontWeight.w600;

  static const double tight = 1.25;
  static const double normal = 1.5;
  static const double loose = 1.75;
}

/// L1 · 动效（两档时长 + 一条标准曲线；reduce-motion 在 app_theme.dart 处理）
class Motion {
  const Motion._();

  static const Duration fast = Duration(milliseconds: 120);
  static const Duration base = Duration(milliseconds: 200);
  static const Curve standard = Cubic(0.2, 0, 0, 1);
}

/// L1 · 尺寸契约（移动端触控下限 44dp —— PC 的 28dp 控件不要搬过来）
class Sizes {
  const Sizes._();

  static const double controlSm = 32;
  static const double controlMd = 44;
  static const double controlLg = 48;
  static const double rowSm = 40;
  static const double rowMd = 48;
  static const double appBar = 56;
  static const double contentMax = 720;
  static const double loginCardMax = 420;
  static const double touchTargetMin = 44;
}

/// L3 · 层级契约的**语义名**。Flutter 没有 z-index：顺序由 Widget 树 + root Overlay
/// 决定，写数字层级没有意义。真实载体见 references/tokens.md §3.13。
enum AppLayer { sticky, dropdown, fixed, modal, message, tooltip }
`,
);

put(
  'lib/app/theme/app_palette.dart',
  `
import 'package:flutter/material.dart';

// 文件职责：L2 语义色板（light / dark × 两套主题预设）
// 【语法教学】CSS 用 [data-theme="dark"] 覆盖变量；Dart 的 const 不可变，
//   所以暗色 = **换一整套调色板对象**，而不是"重定义常量"。
//   槽位名与源侧 CSS 变量的 L2 段一一对应，换主题时 L2 名与页面代码一行不动。

/// 主题预设：只为"同一套 L2 槽位换一套 L1 取值"而存在。
enum AppThemePreset { navy, redGold }

// ── L1 基础量值（只在调色板内部引用；页面按语言规则取不到）──────────────
// 冷中性灰（政企 / 数据密集页面用冷灰更"干净"）
const Color _ink0 = Color(0xFFFFFFFF);
const Color _ink25 = Color(0xFFFAFBFC);
const Color _ink50 = Color(0xFFF4F6F9);
const Color _ink100 = Color(0xFFEDF1F5);
const Color _ink200 = Color(0xFFDCE3EB);
const Color _ink300 = Color(0xFFC3CDD9);
const Color _ink500 =
    Color(0xFF5B6A7F); // 原 #64748B 在 #F4F6F9 上实测 4.40:1（未过 AA），下调一档
const Color _ink700 = Color(0xFF334155);
const Color _ink900 = Color(0xFF0F172A);
// 藏蓝（主色）
const Color _navy100 = Color(0xFFE8EEF7);
const Color _navy400 = Color(0xFF2F5C8F);
const Color _navy500 = Color(0xFF163A5F);
const Color _navy600 = Color(0xFF102C49);
// 中国红（强调 / 危险）
const Color _red100 = Color(0xFFFBE9EC);
const Color _red400 = Color(0xFFE04B62);
const Color _red500 = Color(0xFFC8102E);
const Color _red700 = Color(0xFF7D0A1C);
// 金（荣誉，少量使用）
const Color _gold100 = Color(0xFFFBF3DC);
const Color _gold500 = Color(0xFFC9A227);
// 状态
const Color _teal100 = Color(0xFFE3F3EE);
const Color _teal500 = Color(0xFF0E7C66);
const Color _amber500 = Color(0xFFB26A00);
const Color _slate500 = Color(0xFF64748B);
// 暖灰（红金预设：纯灰与红并置会显脏，暖灰才有"纸感"）
const Color _warm0 = Color(0xFFFFFFFF);
const Color _warm50 = Color(0xFFF7F3EF);
const Color _warm100 = Color(0xFFF1EAE4);
const Color _warm200 = Color(0xFFE6DCD3);
const Color _warm300 = Color(0xFFCFC1B5);
const Color _warm500 = Color(0xFF7A685C);
const Color _warm700 = Color(0xFF4A3C33);
const Color _warm900 = Color(0xFF1A1512);

/// L2 语义色板。页面与组件只读这一层。
@immutable
class AppPalette {
  const AppPalette({
    required this.bgPage,
    required this.bgContainer,
    required this.bgElevated,
    required this.bgMuted,
    required this.bgHover,
    required this.bgActive,
    required this.bgAccentSoft,
    required this.bgMask,
    required this.textPrimary,
    required this.textRegular,
    required this.textSecondary,
    required this.textDisabled,
    required this.textInverse,
    required this.border,
    required this.borderStrong,
    required this.divider,
    required this.brand,
    required this.brandHover,
    required this.brandActive,
    required this.brandSoft,
    required this.onBrand,
    required this.accent,
    required this.accentHover,
    required this.accentSoft,
    required this.success,
    required this.warning,
    required this.danger,
    required this.info,
    required this.focusRing,
    required this.honor,
    required this.honorSoft,
    required this.successSoft,
    required this.shadow1,
    required this.shadow2,
    required this.shadow3,
  });

  final Color bgPage;
  final Color bgContainer;
  final Color bgElevated;
  final Color bgMuted;
  final Color bgHover;
  final Color bgActive;
  final Color bgAccentSoft;
  final Color bgMask;
  final Color textPrimary;
  final Color textRegular;
  final Color textSecondary;
  final Color textDisabled;
  final Color textInverse;
  final Color border;
  final Color borderStrong;
  final Color divider;
  final Color brand;
  final Color brandHover;
  final Color brandActive;
  final Color brandSoft;

  /// 主色**底上**的文字色。为什么不复用 textInverse：
  /// 暗色下 textInverse 是深色（用于反白底），而主按钮在暗色下仍是中深蓝 ⇒ 必须单独一档。
  final Color onBrand;
  final Color accent;
  final Color accentHover;
  final Color accentSoft;
  final Color success;
  final Color warning;
  final Color danger;
  final Color info;
  final Color focusRing;
  final Color honor;
  final Color honorSoft;
  final Color successSoft;
  final List<BoxShadow> shadow1;
  final List<BoxShadow> shadow2;
  final List<BoxShadow> shadow3;

  /// 预设 B（默认）· 亮色：藏蓝主 + 中国红强调 + 青绿正向 + 冷灰底
  static const AppPalette navyLight = AppPalette(
    bgPage: _ink50,
    bgContainer: _ink0,
    bgElevated: _ink0,
    bgMuted: _ink100,
    bgHover: _ink25,
    bgActive: _ink200,
    bgAccentSoft: _navy100,
    bgMask: Color(0x8010172A),
    textPrimary: _ink900,
    textRegular: _ink700,
    textSecondary: _ink500,
    textDisabled: _ink300,
    textInverse: _ink0,
    border: _ink200,
    borderStrong: _ink300,
    divider: _ink100,
    brand: _navy500,
    brandHover: _navy400,
    brandActive: _navy600,
    brandSoft: _navy100,
    onBrand: _ink0,
    accent: _red500,
    accentHover: _red400,
    accentSoft: _red100,
    success: _teal500,
    warning: _amber500,
    danger: _red700,
    info: _slate500,
    focusRing: _navy500,
    honor: _gold500,
    honorSoft: _gold100,
    successSoft: _teal100,
    shadow1: <BoxShadow>[
      BoxShadow(color: Color(0x0F0F172A), blurRadius: 2, offset: Offset(0, 1)),
    ],
    shadow2: <BoxShadow>[
      BoxShadow(color: Color(0x1A0F172A), blurRadius: 12, offset: Offset(0, 4)),
    ],
    shadow3: <BoxShadow>[
      BoxShadow(color: Color(0x290F172A), blurRadius: 24, offset: Offset(0, 8)),
    ],
  );

  /// 预设 B · 暗色：**只覆盖 L2，L1 与亮色完全同一套**。
  /// 底不用纯黑（OLED 上边缘发糊、层级全失效），用带蓝的深色；文字提亮但不纯白。
  static const AppPalette navyDark = AppPalette(
    bgPage: Color(0xFF0B1220),
    bgContainer: Color(0xFF131C2B),
    bgElevated: Color(0xFF1A2436),
    bgMuted: Color(0xFF1F2A3D),
    bgHover: Color(0xFF243044),
    bgActive: Color(0xFF2B3950),
    bgAccentSoft: Color(0xFF1C2F4A),
    bgMask: Color(0x99000000),
    textPrimary: Color(0xFFEEF2F7),
    textRegular: Color(0xFFCDD6E1),
    textSecondary: Color(0xFF93A1B3),
    textDisabled: Color(0xFF5C6B80),
    textInverse: Color(0xFF0B1220),
    border: Color(0xFF2B3950),
    borderStrong: Color(0xFF3B4C66),
    divider: Color(0xFF1F2A3D),
    brand: Color(0xFF3D6DA5), // 暗底上提亮一档：白字 5.34:1，且与底拉开到 3.5:1
    brandHover: Color(0xFF4A7BB5),
    brandActive: _navy400,
    brandSoft: Color(0xFF16283F),
    onBrand: _ink0,
    accent: _red400,
    accentHover: Color(0xFFEA6B7F),
    accentSoft: Color(0xFF3A1B24),
    success: Color(0xFF17A38A),
    warning: Color(0xFFD99530),
    danger: Color(0xFFE04B62),
    info: Color(0xFF93A1B3),
    focusRing: Color(0xFF3D6DA5),
    honor: Color(0xFFD9B44A),
    honorSoft: Color(0xFF3A3222),
    successSoft: Color(0xFF12302A),
    shadow1: <BoxShadow>[
      BoxShadow(color: Color(0x73000000), blurRadius: 2, offset: Offset(0, 1)),
    ],
    shadow2: <BoxShadow>[
      BoxShadow(color: Color(0x8C000000), blurRadius: 12, offset: Offset(0, 4)),
    ],
    shadow3: <BoxShadow>[
      BoxShadow(color: Color(0xA6000000), blurRadius: 24, offset: Offset(0, 8)),
    ],
  );

  /// 预设 A · 亮色：红金主 + 暖白底（节庆 / 党建 / 校园文化）。
  /// 纪律：金色不用于正文；红色不做大面积背景；危险必须与主色拉开明度。
  static const AppPalette redGoldLight = AppPalette(
    bgPage: _warm50,
    bgContainer: _warm0,
    bgElevated: _warm0,
    bgMuted: _warm100,
    bgHover: Color(0xFFFBF8F5),
    bgActive: _warm200,
    bgAccentSoft: _red100,
    bgMask: Color(0x801A1512),
    textPrimary: _warm900,
    textRegular: _warm700,
    textSecondary: _warm500,
    textDisabled: _warm300,
    textInverse: _warm0,
    border: _warm200,
    borderStrong: _warm300,
    divider: _warm100,
    brand: _red500,
    brandHover: _red400,
    brandActive: Color(0xFFA50D25),
    brandSoft: _red100,
    onBrand: _ink0,
    accent: _gold500,
    accentHover: Color(0xFFD9B44A),
    accentSoft: _gold100,
    success: _teal500,
    warning: _amber500,
    danger: _red700,
    info: _slate500,
    focusRing: _red500,
    honor: _gold500,
    honorSoft: _gold100,
    successSoft: _teal100,
    shadow1: <BoxShadow>[
      BoxShadow(color: Color(0x141A1512), blurRadius: 2, offset: Offset(0, 1)),
    ],
    shadow2: <BoxShadow>[
      BoxShadow(color: Color(0x1F1A1512), blurRadius: 12, offset: Offset(0, 4)),
    ],
    shadow3: <BoxShadow>[
      BoxShadow(color: Color(0x2E1A1512), blurRadius: 24, offset: Offset(0, 8)),
    ],
  );

  /// 预设 A · 暗色：暖白 → 深棕黑（不是把亮色调暗），红色提亮一档做可读。
  static const AppPalette redGoldDark = AppPalette(
    bgPage: Color(0xFF14100F),
    bgContainer: Color(0xFF1E1917),
    bgElevated: Color(0xFF27201D),
    bgMuted: Color(0xFF2E2621),
    bgHover: Color(0xFF362C27),
    bgActive: Color(0xFF41352E),
    bgAccentSoft: Color(0xFF3A1B1E),
    bgMask: Color(0x99000000),
    textPrimary: Color(0xFFF6F1EC),
    textRegular: Color(0xFFD9CFC6),
    textSecondary: Color(0xFFA8968A),
    textDisabled: Color(0xFF6B5A50),
    textInverse: Color(0xFF14100F),
    border: Color(0xFF3A312B),
    borderStrong: Color(0xFF4C4038),
    divider: Color(0xFF2E2621),
    brand: _red400,
    brandHover: Color(0xFFEA6B7F),
    brandActive: _red500,
    brandSoft: Color(0xFF3A1B1E),
    onBrand: Color(0xFF14100F), // 暗底上的红按钮：深字 4.82:1（白字只有 3.9，不够）
    accent: Color(0xFFD9B44A),
    accentHover: Color(0xFFE7C96A),
    accentSoft: Color(0xFF332B1A),
    success: Color(0xFF17A38A),
    warning: Color(0xFFD99530),
    danger: Color(0xFFE04B62),
    info: Color(0xFFA8968A),
    focusRing: _red400,
    honor: Color(0xFFD9B44A),
    honorSoft: Color(0xFF332B1A),
    successSoft: Color(0xFF12302A),
    shadow1: <BoxShadow>[
      BoxShadow(color: Color(0x73000000), blurRadius: 2, offset: Offset(0, 1)),
    ],
    shadow2: <BoxShadow>[
      BoxShadow(color: Color(0x8C000000), blurRadius: 12, offset: Offset(0, 4)),
    ],
    shadow3: <BoxShadow>[
      BoxShadow(color: Color(0xA6000000), blurRadius: 24, offset: Offset(0, 8)),
    ],
  );

  /// 取值入口：亮度 + 预设 → 整套 L2。页面**不许**直接选 light/dark。
  static AppPalette of(AppThemePreset preset, Brightness brightness) {
    final bool isDark = brightness == Brightness.dark;
    switch (preset) {
      case AppThemePreset.navy:
        return isDark ? navyDark : navyLight;
      case AppThemePreset.redGold:
        return isDark ? redGoldDark : redGoldLight;
    }
  }

  static Color _c(Color a, Color b, double t) => Color.lerp(a, b, t)!;

  /// 主题切换的瞬时插值（MaterialApp 的 themeAnimationDuration 很短，
  /// 视觉上就是一次淡入）。两个调色板必须来自同一预设，跨预设插值没有语义。
  static AppPalette lerp(AppPalette a, AppPalette b, double t) => AppPalette(
        bgPage: _c(a.bgPage, b.bgPage, t),
        bgContainer: _c(a.bgContainer, b.bgContainer, t),
        bgElevated: _c(a.bgElevated, b.bgElevated, t),
        bgMuted: _c(a.bgMuted, b.bgMuted, t),
        bgHover: _c(a.bgHover, b.bgHover, t),
        bgActive: _c(a.bgActive, b.bgActive, t),
        bgAccentSoft: _c(a.bgAccentSoft, b.bgAccentSoft, t),
        bgMask: _c(a.bgMask, b.bgMask, t),
        textPrimary: _c(a.textPrimary, b.textPrimary, t),
        textRegular: _c(a.textRegular, b.textRegular, t),
        textSecondary: _c(a.textSecondary, b.textSecondary, t),
        textDisabled: _c(a.textDisabled, b.textDisabled, t),
        textInverse: _c(a.textInverse, b.textInverse, t),
        border: _c(a.border, b.border, t),
        borderStrong: _c(a.borderStrong, b.borderStrong, t),
        divider: _c(a.divider, b.divider, t),
        brand: _c(a.brand, b.brand, t),
        brandHover: _c(a.brandHover, b.brandHover, t),
        brandActive: _c(a.brandActive, b.brandActive, t),
        brandSoft: _c(a.brandSoft, b.brandSoft, t),
        onBrand: _c(a.onBrand, b.onBrand, t),
        accent: _c(a.accent, b.accent, t),
        accentHover: _c(a.accentHover, b.accentHover, t),
        accentSoft: _c(a.accentSoft, b.accentSoft, t),
        success: _c(a.success, b.success, t),
        warning: _c(a.warning, b.warning, t),
        danger: _c(a.danger, b.danger, t),
        info: _c(a.info, b.info, t),
        focusRing: _c(a.focusRing, b.focusRing, t),
        honor: _c(a.honor, b.honor, t),
        honorSoft: _c(a.honorSoft, b.honorSoft, t),
        successSoft: _c(a.successSoft, b.successSoft, t),
        shadow1: BoxShadow.lerpList(a.shadow1, b.shadow1, t)!,
        shadow2: BoxShadow.lerpList(a.shadow2, b.shadow2, t)!,
        shadow3: BoxShadow.lerpList(a.shadow3, b.shadow3, t)!,
      );

  /// 对比度（WCAG）：正文 ≥4.5、大字号 / 图标 / 边框 ≥3。见 references/tokens.md §3.3(8)。
  double contrastWith(Color foreground) {
    final double fg = foreground.computeLuminance();
    final double bg = bgPage.computeLuminance();
    final double hi = fg > bg ? fg : bg;
    final double lo = fg > bg ? bg : fg;
    return (hi + 0.05) / (lo + 0.05);
  }
}
`,
);

put(
  'lib/app/theme/app_spacing.dart',
  `
import 'tokens.dart';

// 文件职责：L3 语义间距（页面只引用这里，不直接写 Gap.s4）
// 【语法教学】为什么还要一层：Gap 是"数值"，AppSpacing 是"用途"。
//   页面写 AppSpacing.pagePaddingX 时，改一处就能改全站左右留白；
//   写 Gap.s4 就只有这一个调用点变 —— 这正是 L3 存在的理由。
//   源是 750 设计稿（rpx）时，把下面的取值换成 RpxSpace.* （dp = rpx / 2），别两套混用。
/// 间距 token
class AppSpacing {
  const AppSpacing._();

  /// 图标与文字之间、紧凑内距
  static const double xs = Gap.s1; // 4
  /// 列表项内部
  static const double sm = Gap.s2; // 8
  /// 卡片内部
  static const double md = Gap.s3; // 12
  /// 模块之间
  static const double lg = Gap.s4; // 16
  /// 分区卡片内距
  static const double section = Gap.s5; // 20
  /// 页面级分隔 / 空态留白
  static const double xl = Gap.s5; // 20
  static const double xxl = Gap.s6; // 24
  static const double xxxl = Gap.s8; // 32

  /// 页面左右 / 卡片内距
  static const double pagePaddingX = Gap.s4; // 16
  static const double cardPadding = Gap.s4; // 16

  /// 控件高（真实取值随密度走 AppMetrics.controlHeight，这两个只是常见档位）
  static const double controlHeightMd = Sizes.controlMd; // 44（触控下限）
  static const double buttonHeightLg = Sizes.controlLg; // 48
}
`,
);

put(
  'lib/app/theme/app_text_styles.dart',
  `
import 'package:flutter/material.dart';
import 'tokens.dart';

// 文件职责：文字 token（**只带形状，不带颜色**）
// 【语法教学】height 是**倍数**不是像素：
//   CSS font-size:14px + line-height:20px → height: 20 / 14 ≈ 1.43。
// 为什么不写 color：写了 color 的 TextStyle 会把亮色调色板焊死在编译期，
//   暗色下必然错（而且只在暗色下错）。颜色由 ThemeData.textTheme 从当前调色板注入，
//   页面要改色再 copyWith(color: context.colors.…)。
class AppTextStyles {
  AppTextStyles._();

  static const TextStyle title = TextStyle(
    fontSize: TypeScale.lg,
    fontWeight: TypeScale.bold,
    height: TypeScale.tight,
  );
  static const TextStyle body = TextStyle(
    fontSize: TypeScale.base,
    fontWeight: TypeScale.regular,
    height: TypeScale.normal,
  );
  static const TextStyle note = TextStyle(
    fontSize: TypeScale.xs,
    fontWeight: TypeScale.regular,
    height: TypeScale.normal,
  );

  /// 小正文 13（Loading 文案一类）
  static const TextStyle bodySm = TextStyle(
    fontSize: TypeScale.sm,
    fontWeight: TypeScale.regular,
    height: TypeScale.normal,
  );
}
`,
);

put(
  'lib/app/theme/app_theme.dart',
  `
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'app_palette.dart';
import 'app_spacing.dart';
import 'app_text_styles.dart';
import 'tokens.dart';

// 文件职责：主题装配（L2 色板 + 密度 → ThemeData）+ Widget 树里的取值糖
// 【语法教学】CSS 用 [data-theme="dark"] 覆盖变量；Flutter 的等价物是 ThemeExtension：
//   Theme.of(context).extension<AppColors>()!.palette 取到"当前主题那一套色板"，
//   页面写 context.colors.brand，**不写** Color(0xFF163A5F)。
//   切主题 = 换一个 extension 实例，与"换一组 CSS 变量"同构。
// 注册约束：extension 必须在 ThemeData.extensions 里注册，否则取出来是 null，而 ! 会直接崩。

/// 三档密度。移动端红线：主操作 / 导航动作 ≥44dp，compact 的 36dp 只给非主操作。
enum AppDensity { compact, standard, comfortable }

/// L2 · 密度派生量：页面只读 context.metrics，不自己算高度。
@immutable
class AppDensityScale {
  const AppDensityScale({
    required this.controlHeight,
    required this.rowHeight,
    required this.cellPadY,
    required this.pagePad,
  });

  final double controlHeight;
  final double rowHeight;
  final double cellPadY;
  final double pagePad;

  static const AppDensityScale compact = AppDensityScale(
    controlHeight: 36,
    rowHeight: 40,
    cellPadY: Gap.s1,
    pagePad: Gap.s3,
  );
  static const AppDensityScale standard = AppDensityScale(
    controlHeight: Sizes.controlMd,
    rowHeight: Sizes.rowMd,
    cellPadY: Gap.s2,
    pagePad: Gap.s4,
  );
  static const AppDensityScale comfortable = AppDensityScale(
    controlHeight: Sizes.controlLg,
    rowHeight: 56,
    cellPadY: Gap.s3,
    pagePad: Gap.s6,
  );

  static AppDensityScale of(AppDensity density) {
    switch (density) {
      case AppDensity.compact:
        return compact;
      case AppDensity.standard:
        return standard;
      case AppDensity.comfortable:
        return comfortable;
    }
  }
}

/// L2 色板在 Widget 树里的载体。
@immutable
class AppColors extends ThemeExtension<AppColors> {
  const AppColors(this.palette);

  final AppPalette palette;

  @override
  AppColors copyWith({AppPalette? palette}) =>
      AppColors(palette ?? this.palette);

  @override
  AppColors lerp(ThemeExtension<AppColors>? other, double t) =>
      other is AppColors
          ? AppColors(AppPalette.lerp(palette, other.palette, t))
          : this;
}

/// L3 密度在树里的载体。
@immutable
class AppMetrics extends ThemeExtension<AppMetrics> {
  const AppMetrics(this.density, this.scale);

  final AppDensity density;
  final AppDensityScale scale;

  @override
  AppMetrics copyWith({AppDensity? density, AppDensityScale? scale}) =>
      AppMetrics(density ?? this.density, scale ?? this.scale);

  @override
  AppMetrics lerp(ThemeExtension<AppMetrics>? other, double t) =>
      other is AppMetrics ? other : this;
}

/// 主题装配（源侧 applyTheme / applyDensity 的等价物）
class AppTheme {
  const AppTheme._();

  static ThemeData build({
    Brightness brightness = Brightness.light,
    AppDensity density = AppDensity.standard,
    AppThemePreset preset = AppThemePreset.navy,
  }) {
    final AppPalette p = AppPalette.of(preset, brightness);
    final AppDensityScale m = AppDensityScale.of(density);
    final bool isDark = brightness == Brightness.dark;

    final ColorScheme scheme = ColorScheme(
      brightness: brightness,
      primary: p.brand,
      onPrimary: p.onBrand,
      primaryContainer: p.brandSoft,
      onPrimaryContainer: p.brandActive,
      secondary: p.accent,
      onSecondary: p.textInverse,
      error: p.danger,
      onError: p.textInverse,
      surface: p.bgContainer,
      onSurface: p.textPrimary,
      onSurfaceVariant: p.textSecondary,
      outline: p.border,
      outlineVariant: p.divider,
    );

    final TextTheme textTheme = TextTheme(
      headlineLarge: TextStyle(
        fontSize: TypeScale.xxl,
        fontWeight: TypeScale.bold,
        height: TypeScale.tight,
        color: p.textPrimary,
      ),
      headlineMedium: TextStyle(
        fontSize: TypeScale.xl,
        fontWeight: TypeScale.bold,
        height: TypeScale.tight,
        color: p.textPrimary,
      ),
      titleLarge: AppTextStyles.title.copyWith(color: p.textPrimary),
      titleMedium: TextStyle(
        fontSize: TypeScale.base,
        fontWeight: TypeScale.bold,
        height: TypeScale.normal,
        color: p.textPrimary,
      ),
      bodyLarge: AppTextStyles.body.copyWith(color: p.textRegular),
      bodyMedium: AppTextStyles.note.copyWith(color: p.textSecondary),
      bodySmall: AppTextStyles.note.copyWith(color: p.textSecondary),
      labelLarge: TextStyle(
        fontSize: TypeScale.base,
        fontWeight: TypeScale.medium,
        height: TypeScale.tight,
        color: p.textRegular,
      ),
    );

    BorderRadius radius(double r) => BorderRadius.circular(r);
    BorderSide line(Color color, double width) =>
        BorderSide(color: color, width: width);

    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: p.bgPage,
      canvasColor: p.bgPage,
      dividerColor: p.divider,
      splashFactory: NoSplash.splashFactory,
      extensions: <ThemeExtension<dynamic>>[
        AppColors(p),
        AppMetrics(density, m),
      ],
      textTheme: textTheme,
      appBarTheme: AppBarTheme(
        backgroundColor: p.bgContainer,
        foregroundColor: p.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        toolbarHeight: Sizes.appBar,
        titleTextStyle: textTheme.titleLarge,
        systemOverlayStyle:
            isDark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
        shape: Border(bottom: line(p.border, Radii.hairline)),
      ),
      dividerTheme: DividerThemeData(
        color: p.divider,
        thickness: Radii.hairline,
        space: Radii.hairline,
      ),
      cardTheme: CardThemeData(
        color: p.bgContainer,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: radius(Radii.lg),
          side: line(p.border, Radii.hairline),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        // 硬规则：输入框必须显式声明填充意图，不能靠全局 filled 主题偷偷加底色
        filled: false,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.cardPadding,
          vertical: AppSpacing.sm,
        ),
        hintStyle: textTheme.bodyMedium?.copyWith(color: p.textDisabled),
        labelStyle: textTheme.bodyMedium,
        border: OutlineInputBorder(
          borderRadius: radius(Radii.md),
          borderSide: line(p.border, Radii.hairline),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: radius(Radii.md),
          borderSide: line(p.border, Radii.hairline),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: radius(Radii.md),
          borderSide: line(p.brand, Radii.strong),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: radius(Radii.md),
          borderSide: line(p.danger, Radii.hairline),
        ),
        errorStyle: textTheme.bodySmall?.copyWith(color: p.danger),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: p.brand,
          foregroundColor: p.onBrand,
          minimumSize: Size(0, m.controlHeight),
          padding: const EdgeInsets.symmetric(horizontal: Gap.s4),
          shape: RoundedRectangleBorder(borderRadius: radius(Radii.md)),
          textStyle: textTheme.labelLarge?.copyWith(color: p.onBrand),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: p.textRegular,
          minimumSize: Size(0, m.controlHeight),
          padding: const EdgeInsets.symmetric(horizontal: Gap.s4),
          side: line(p.border, Radii.hairline),
          shape: RoundedRectangleBorder(borderRadius: radius(Radii.md)),
          textStyle: textTheme.labelLarge,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: p.brand,
          minimumSize: Size(0, m.controlHeight),
          textStyle: textTheme.labelLarge?.copyWith(color: p.brand),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: p.bgMuted,
        labelStyle: textTheme.bodySmall?.copyWith(color: p.textRegular),
        side: line(p.border, Radii.hairline),
        shape: RoundedRectangleBorder(borderRadius: radius(Radii.sm)),
        padding:
            const EdgeInsets.symmetric(horizontal: Gap.s2, vertical: Gap.s1),
      ),
      listTileTheme: ListTileThemeData(
        iconColor: p.textSecondary,
        textColor: p.textRegular,
        selectedColor: p.brand,
        selectedTileColor: p.bgAccentSoft,
        contentPadding: const EdgeInsets.symmetric(horizontal: Gap.s4),
        dense: density == AppDensity.compact,
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: p.textPrimary,
        contentTextStyle: textTheme.bodyLarge?.copyWith(color: p.textInverse),
        behavior: SnackBarBehavior.floating,
      ),
      tooltipTheme: TooltipThemeData(
        decoration:
            BoxDecoration(color: p.textPrimary, borderRadius: radius(Radii.md)),
        textStyle: textTheme.bodySmall?.copyWith(color: p.textInverse),
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: p.brand,
        linearTrackColor: p.bgMuted,
      ),
    );
  }
}

/// 取值糖：页面写 context.colors.brand / context.metrics.controlHeight。
extension AppThemeContext on BuildContext {
  AppPalette get colors => Theme.of(this).extension<AppColors>()!.palette;

  AppMetrics get metrics => Theme.of(this).extension<AppMetrics>()!;

  AppDensityScale get density => metrics.scale;

  TextTheme get texts => Theme.of(this).textTheme;

  /// reduce-motion：系统开了"减少动态效果"就必须真的不动
  bool get reduceMotion => MediaQuery.maybeOf(this)?.disableAnimations ?? false;

  Duration motion(Duration d) => reduceMotion ? Duration.zero : d;

  /// 源 .card 的等价装饰（底 + 1px 描边 + 8 圆角 + shadow-1）
  BoxDecoration cardDecoration({Color? background, bool elevated = true}) =>
      BoxDecoration(
        color: background ?? colors.bgContainer,
        borderRadius: BorderRadius.circular(Radii.lg),
        border: Border.all(color: colors.border, width: Radii.hairline),
        boxShadow: elevated ? colors.shadow1 : null,
      );
}
`,
);

// ── 网络层 ──────────────────────────────────────────────────────────────────
put(
  'lib/app/network/api_exception.dart',
  `
// 文件职责：可预期失败的**值化建模**（文案在展示层派生，不进异常对象）
// 【语法教学】sealed（Dart 3）≡ TS 的可辨识联合：switch 时编译器强制穷尽，
//   新增一个子类会让所有遗漏的 switch 变成编译错误。
sealed class ApiFailure {
  const ApiFailure();
}

/// 网络不可达 / 超时
final class NetworkFailure extends ApiFailure {
  const NetworkFailure();
}

/// 业务错误：只带稳定 code 与可选的原始消息
final class BizFailure extends ApiFailure {
  const BizFailure(this.code, [this.rawMessage]);
  final String code;
  final String? rawMessage;
}

/// 未登录（HTTP 401 或业务码 401）
final class UnauthorizedFailure extends ApiFailure {
  const UnauthorizedFailure();
}

/// 把 Failure 映射成**用户可见文案**（唯一出口；页面不许自己拼错误文案）
String friendlyMessage(ApiFailure f) => switch (f) {
      NetworkFailure() => '网络开小差了，请稍后重试',
      UnauthorizedFailure() => '登录已过期，请重新登录',
      BizFailure(:final rawMessage) =>
        rawMessage?.isNotEmpty == true ? rawMessage! : '操作失败，请稍后重试',
    };
`,
);

put(
  'lib/app/network/api_client.dart',
  `
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'api_exception.dart';

// 文件职责：统一网络入口（页面永远不 new Dio）
// 【语法教学】QueuedInterceptor 会等 handler 结束后再处理下一条：
//   并发请求遇 401 时不会互相踢下线（普通 Interceptor 会交错）。
//   ⇒ 这就是"续期必须单飞 + 排队"的落地形态。
/// 存取鉴权信息的最小契约（实现见 session 层）
abstract class TokenProvider {
  String? get accessToken;
  String? get deptId;
  Future<void> refresh();
  Future<void> onAuthExpired();
}

/// 统一网络客户端
class ApiClient {
  ApiClient({required this.baseUrl, required TokenProvider tokens}) {
    _dio = Dio(BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 15),
      headers: const {'Content-Type': 'application/json'},
    ));
    _dio.interceptors.add(_AuthInterceptor(tokens, _dio));
    if (kDebugMode) {
      _dio.interceptors
          .add(LogInterceptor(requestBody: true, responseBody: true));
    }
  }

  final String baseUrl;
  late final Dio _dio;

  /// 统一请求出口：成功返回 data，失败抛 [ApiFailure] 的类型化包装
  Future<T> get<T>(String path, {Map<String, dynamic>? query}) async {
    try {
      final res = await _dio.get<dynamic>(path, queryParameters: query);
      return _unwrap<T>(res.data);
    } on DioException catch (e) {
      throw _toFailure(e);
    }
  }

  Future<T> post<T>(String path,
      {Object? body, Map<String, dynamic>? query}) async {
    try {
      final res =
          await _dio.post<dynamic>(path, data: body, queryParameters: query);
      return _unwrap<T>(res.data);
    } on DioException catch (e) {
      throw _toFailure(e);
    }
  }

  /// 响应可能是 bare 对象，也可能是 {code,msg,data} 包一层 —— 两种都要支持
  T _unwrap<T>(dynamic raw) {
    if (raw is Map<String, dynamic>) {
      if (raw.containsKey('code')) {
        final code = raw['code'];
        if (code == 401) throw const UnauthorizedFailure();
        if (code != 0 && code != 200) {
          throw BizFailure('$code', raw['msg'] as String?);
        }
        final data = raw['data'];
        return data as T;
      }
    }
    return raw as T;
  }

  ApiFailure _toFailure(DioException e) {
    final status = e.response?.statusCode;
    if (status == 401) return const UnauthorizedFailure();
    final raw = e.response?.data;
    if (raw is Map && raw['code'] == 401) return const UnauthorizedFailure();
    if (raw is Map && raw['code'] != null) {
      return BizFailure(raw['code'].toString(), raw['msg'] as String?);
    }
    return const NetworkFailure();
  }
}

class _AuthInterceptor extends QueuedInterceptor {
  _AuthInterceptor(this._tokens, this._dio);

  final TokenProvider _tokens;

  /// 重放必须走同一个 Dio 实例：裸 new Dio() 不过拦截器，也拿不到续期后的 token。
  final Dio _dio;
  static const _kRetried = 'auth_retried';

  Future<Response<dynamic>> _replay(RequestOptions options) {
    options.extra[_kRetried] = true;
    final token = _tokens.accessToken;
    if (token != null && token.isNotEmpty) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    return _dio.fetch<dynamic>(options);
  }

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    final token = _tokens.accessToken;
    if (token != null && token.isNotEmpty) {
      options.headers['Authorization'] = 'Bearer $token'; // 硬规则：每个请求都带
    }
    final deptId = _tokens.deptId;
    if (deptId != null && deptId.isNotEmpty) {
      options.headers['dept-id'] = deptId;
    }
    handler.next(options);
  }

  @override
  Future<void> onResponse(
      Response<dynamic> res, ResponseInterceptorHandler handler) async {
    final data = res.data;
    final biz401 = data is Map && data['code'] == 401;
    if (biz401 && res.requestOptions.extra[_kRetried] != true) {
      await _tokens.refresh();
      handler.resolve(await _replay(res.requestOptions));
      return;
    }
    handler.next(res);
  }

  @override
  Future<void> onError(
      DioException err, ErrorInterceptorHandler handler) async {
    if (err.response?.statusCode == 401 &&
        err.requestOptions.extra[_kRetried] != true) {
      await _tokens.refresh();
      handler.resolve(await _replay(err.requestOptions));
      return;
    }
    if (err.response?.statusCode == 401) await _tokens.onAuthExpired();
    handler.next(err);
  }
}
`,
);

// ── 会话 ────────────────────────────────────────────────────────────────────
put(
  'lib/app/session/token_store.dart',
  `
// 文件职责：鉴权信息存储的**抽象**（分端实现走条件导入）
// 【语法教学】Dart 没有运行时"接口"关键字，abstract class 即接口约定；
//   条件导入（xxx_io.dart / xxx_web.dart）是官方的平台差异写法。
//   注意：鸿蒙等新端可能**没有**安全存储的原生实现 ⇒ 必须能替换后端，
//   不要直接把 FlutterSecureStorage 写死在业务层。
/// 鉴权信息读写契约
abstract class TokenStore {
  String? get accessToken;
  String? get deptId;
  Future<void> save({required String accessToken, String? deptId});
  Future<void> clear();
}

// TODO(分端实现)：
//   · Android/iOS → flutter_secure_storage
//   · H5          → 浏览器存储（注意隐私模式/配额会抛）
//   · 鸿蒙        → 文件后端（非系统级加密，属已知风险，要登记）
// 用 createTokenStore() 条件导出入口，业务层只调 TokenStore 接口。
`,
);

// ── 路由 ────────────────────────────────────────────────────────────────────
put(
  'lib/app/router/routes.dart',
  `
// 文件职责：路由路径常量（禁止在页面里写裸字符串）
// 【语法教学】static const 常量类 ≡ TS 里的 \`export const ROUTES = {...} as const\`。
/// 路由路径
class AppRoutes {
  AppRoutes._();

  static const String home = '/pages/home/index';
  static const String login = '/';
}
`,
);

put(
  'lib/app/router/app_router.dart',
  `
import 'package:go_router/go_router.dart';
import '../../pages/home/home_page.dart';
import 'routes.dart';

// 文件职责：路由表 + 登录守位（对齐源 pages.json + 前置守卫）
// 【语法教学】GoRouter.optionURLReflectsImperativeAPIs = true：
//   默认 false 时 imperative push 不更新 URL（H5 地址栏不动，用户以为"路由没变"），
//   与 uni.navigateTo 行为不一致 ⇒ 本工程强制开启。
/// 生成路由表
GoRouter createRouter({required bool Function() isLoggedIn}) {
  GoRouter.optionURLReflectsImperativeAPIs = true;
  return GoRouter(
    initialLocation: AppRoutes.home,
    redirect: (context, state) {
      final logged = isLoggedIn();
      final goingLogin = state.matchedLocation == AppRoutes.login;
      // 会话未就绪时不要急着踢去登录页（否则冷启动会闪一帧）——真实项目在这里加 sessionReady 判定
      if (!logged && !goingLogin) return AppRoutes.login;
      if (logged && goingLogin) return AppRoutes.home;
      return null;
    },
    routes: [
      GoRoute(
        path: AppRoutes.home,
        builder: (context, state) => const HomePage(),
      ),
    ],
  );
}
`,
);

// ── 品牌组件层 ──────────────────────────────────────────────────────────────
put(
  'lib/shared/components/app_loading.dart',
  `
import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import '../../app/theme/app_spacing.dart';
import '../../app/theme/app_text_styles.dart';
import '../../app/theme/app_theme.dart';
import '../../app/theme/tokens.dart';

// 文件职责：全屏 Loading（品牌卡片 + 看门狗）
// 设计要点：漏调 hideLoading 是这类 API 的**唯一系统性风险**（用户侧=整个 App 卡死），
//   所以内置看门狗：超时仍未关闭就强制关掉并留痕。
// 【语法教学】Timer 必须存字段才能取消（对照 JS setTimeout 要留句柄才能 clearTimeout）。
const Duration _kMaxLifetime = Duration(seconds: 45);
Timer? _watchdog;
OverlayEntry? _entry;

/// 展示全屏 Loading
void showLoading(BuildContext context, {String message = '加载中...'}) {
  hideLoading();
  final overlay = Overlay.maybeOf(context, rootOverlay: true);
  if (overlay == null) return;
  // 【语法教学】OverlayEntry 的 builder 拿不到外面的 context 变量，
  //   所以先把当前主题的色板取出来再闭包进去（否则暗色下遮罩永远是亮色）。
  final colors = context.colors;
  _entry = OverlayEntry(
    builder: (_) => Stack(
      children: [
        ModalBarrier(dismissible: false, color: colors.bgMask),
        Center(
          child: Container(
            padding: const EdgeInsets.symmetric(
              horizontal: AppSpacing.xxl,
              vertical: AppSpacing.md,
            ),
            decoration: BoxDecoration(
              color: colors.bgContainer,
              borderRadius: BorderRadius.circular(Radii.lg),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const SizedBox(
                  width: AppSpacing.xxl,
                  height: AppSpacing.xxl,
                  child: CircularProgressIndicator(strokeWidth: 2.4),
                ),
                const SizedBox(height: AppSpacing.md),
                Text(
                  message,
                  style:
                      AppTextStyles.bodySm.copyWith(color: colors.textPrimary),
                ),
              ],
            ),
          ),
        ),
      ],
    ),
  );
  overlay.insert(_entry!);
  _watchdog?.cancel();
  _watchdog = Timer(_kMaxLifetime, () {
    if (kDebugMode) {
      debugPrint(
          '[showLoading] 超过 \${_kMaxLifetime.inSeconds}s 未关闭，已强制清理（检查漏调 hideLoading）');
    }
    hideLoading();
  });
}

/// 关闭全屏 Loading
void hideLoading() {
  _watchdog?.cancel();
  _watchdog = null;
  _entry?.remove();
  _entry = null;
}
`,
);

put(
  'lib/shared/components/app_center_toast.dart',
  `
import 'dart:async';
import 'package:flutter/material.dart';
import '../../app/theme/app_spacing.dart';
import '../../app/theme/app_text_styles.dart';
import '../../app/theme/app_theme.dart';
import '../../app/theme/tokens.dart';

// 文件职责：全屏**垂直居中** Toast（重要提示禁止贴底 SnackBar）
// 【语法教学】用 Overlay 而不是 ScaffoldMessenger：后者天然贴底，做居中要硬改布局。
Timer? _timer;
OverlayEntry? _entry;

/// 展示居中提示
void showCenterToast(BuildContext context, String message,
    {Duration duration = const Duration(seconds: 2)}) {
  hideCenterToast();
  final overlay = Overlay.maybeOf(context, rootOverlay: true);
  if (overlay == null) return;
  // 浮层用反色：亮色下是深底白字，暗色下自动翻成浅底深字（不需要两套代码）
  final colors = context.colors;
  _entry = OverlayEntry(
    builder: (_) => IgnorePointer(
      child: Center(
        child: Container(
          constraints: const BoxConstraints(maxWidth: 280),
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.xxl,
            vertical: AppSpacing.md,
          ),
          decoration: BoxDecoration(
            color: colors.textPrimary,
            borderRadius: BorderRadius.circular(Radii.md),
          ),
          child: Text(
            message,
            textAlign: TextAlign.center,
            style: AppTextStyles.body.copyWith(color: colors.textInverse),
          ),
        ),
      ),
    ),
  );
  overlay.insert(_entry!);
  _timer?.cancel();
  _timer = Timer(duration, hideCenterToast);
}

/// 关闭提示
void hideCenterToast() {
  _timer?.cancel();
  _timer = null;
  _entry?.remove();
  _entry = null;
}
`,
);

put(
  'lib/shared/components/app_empty_state.dart',
  `
import 'package:flutter/material.dart';
import '../../app/theme/app_spacing.dart';
import '../../app/theme/app_text_styles.dart';
import '../../app/theme/app_theme.dart';

// 文件职责：空态（插图位 + 文案 + 可选重试）
/// 空态组件
class AppEmptyState extends StatelessWidget {
  const AppEmptyState(
      {super.key, required this.title, this.description, this.onRetry});

  final String title;
  final String? description;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.xxxl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(
              width: AppSpacing.xxxl * 3,
              height: AppSpacing.xxxl * 3,
              child: DecoratedBox(
                decoration: BoxDecoration(
                    color: colors.bgMuted, shape: BoxShape.circle),
              ),
            ),
            const SizedBox(height: AppSpacing.xl),
            Text(
              title,
              style: AppTextStyles.title.copyWith(color: colors.textPrimary),
              textAlign: TextAlign.center,
            ),
            if (description != null) ...[
              const SizedBox(height: AppSpacing.md),
              Text(
                description!,
                style: AppTextStyles.note.copyWith(color: colors.textSecondary),
                textAlign: TextAlign.center,
              ),
            ],
            if (onRetry != null) ...[
              const SizedBox(height: AppSpacing.xl),
              OutlinedButton(onPressed: onRetry, child: const Text('重试')),
            ],
          ],
        ),
      ),
    );
  }
}
`,
);

put(
  'lib/shared/components/press_fade.dart',
  `
import 'package:flutter/material.dart';
import '../../app/theme/tokens.dart';

// 文件职责：按压反馈（替代源 hover-class / :active）
// 【语法教学】源的按压反馈是"透明度/换色"，**不是**水波纹 ⇒ 用 InkWell 顶替是错的。
//   这里用 GestureDetector + AnimatedOpacity 实现同值同族反馈。
/// 按压变淡的可点区域
class PressFade extends StatefulWidget {
  const PressFade({
    super.key,
    required this.child,
    this.onTap,
    this.pressedOpacity = 0.6,
    this.duration =
        Motion.fast, // 源 :active 的反馈时长也走 token（棘轮第 5 指标会抓裸 Duration）
  });

  final Widget child;
  final VoidCallback? onTap;
  final double pressedOpacity;
  final Duration duration;

  @override
  State<PressFade> createState() => _PressFadeState();
}

class _PressFadeState extends State<PressFade> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      // 【语法教学】默认 deferToChild ⇒ 透明区域点不到；可点区域必须 opaque。
      behavior: HitTestBehavior.opaque,
      onTapDown: (_) => setState(() => _pressed = true),
      onTapCancel: () => setState(() => _pressed = false),
      onTapUp: (_) => setState(() => _pressed = false),
      onTap: widget.onTap,
      child: AnimatedOpacity(
        opacity: _pressed ? widget.pressedOpacity : 1,
        duration: widget.duration,
        child: widget.child,
      ),
    );
  }
}
`,
);

// ── 工具 ────────────────────────────────────────────────────────────────────
put(
  'lib/shared/utils/json_coerce.dart',
  `
// 文件职责：后端字段类型强转（后端"数字"常常是字符串；ID 一律 String）
// 【语法教学】Dart 的 (x as int) 遇到 String 会直接抛 ⇒ 需要一个统一的"宽进严出"入口。
/// 安全取字符串（任意类型 → String，永不抛）
String asString(Object? v, [String fallback = '']) {
  if (v == null) return fallback;
  if (v is String) return v;
  return v.toString();
}

/// 安全取整数（数字、数字字符串、小数都吃）
int asInt(Object? v, [int fallback = 0]) {
  if (v is int) return v;
  if (v is num) return v.toInt();
  return int.tryParse(asString(v)) ?? fallback;
}

/// 安全取浮点
double asDouble(Object? v, [double fallback = 0]) {
  if (v is double) return v;
  if (v is num) return v.toDouble();
  return double.tryParse(asString(v)) ?? fallback;
}

/// 安全取布尔（兼容 1/0、"true"/"false"）
bool asBool(Object? v, [bool fallback = false]) {
  if (v is bool) return v;
  if (v is num) return v != 0;
  final s = asString(v).toLowerCase();
  if (s == 'true' || s == '1' || s == 'yes') return true;
  if (s == 'false' || s == '0' || s == 'no') return false;
  return fallback;
}
`,
);

put(
  'lib/shared/utils/number_format.dart',
  `
import 'package:intl/intl.dart';

// 文件职责：数字格式化（千分位/小数/百分比）
// 迁移纪律：函数名不作证据 —— 必须回源读实现，同项目里常有多个格式化族
//   （有的四舍五入、有的截断），选错族就会"看着差不多但客户一眼看出"。
final NumberFormat _thousands = NumberFormat('#,##0');
final NumberFormat _thousands2 = NumberFormat('#,##0.00');
final NumberFormat _plain2 = NumberFormat('0.00');

/// 千分位整数（12345 → 12,345）
String formatThousands(num? v) => v == null ? '-' : _thousands.format(v);

/// 千分位保留两位
String formatThousands2(num? v) => v == null ? '-' : _thousands2.format(v);

/// 两位小数（不带千分位）
String formatFixed2(num? v) => v == null ? '-' : _plain2.format(v);

/// 空值统一显示
String orDash(Object? v) {
  final s = v?.toString() ?? '';
  return s.isEmpty ? '-' : s;
}
`,
);

// ── 示例页 + 入口 ───────────────────────────────────────────────────────────
put(
  'lib/pages/home/home_page.dart',
  `
import 'package:flutter/material.dart';
import '../../app/theme/app_spacing.dart';
import '../../app/theme/app_text_styles.dart';
import '../../app/theme/app_theme.dart';
import '../../app/theme/tokens.dart';
import '../../shared/components/app_center_toast.dart';
import '../../shared/components/app_empty_state.dart';
import '../../shared/components/press_fade.dart';

// 文件职责：示例页（脚手架占位，迁移时替换成真实页面）
// 【语法教学】纯展示优先 StatelessWidget；有状态才用 StatefulWidget。
/// 首页
class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Scaffold(
      backgroundColor: colors.bgPage,
      appBar: AppBar(
        title: Text('首页',
            style: AppTextStyles.title.copyWith(color: colors.textPrimary)),
        backgroundColor: colors.bgContainer,
        elevation: 0,
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppSpacing.pagePaddingX),
        children: [
          Container(
            padding: const EdgeInsets.all(AppSpacing.cardPadding),
            decoration: context.cardDecoration(),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '脚手架已就绪',
                  style:
                      AppTextStyles.title.copyWith(color: colors.textPrimary),
                ),
                const SizedBox(height: AppSpacing.xs),
                Text(
                  '把这一页替换成你迁移的第一页，并保持 token / 品牌组件 / 统一网络入口的用法。',
                  style:
                      AppTextStyles.note.copyWith(color: colors.textSecondary),
                ),
                const SizedBox(height: AppSpacing.md),
                PressFade(
                  onTap: () =>
                      showCenterToast(context, '提示用居中 Toast，不用贴底 SnackBar'),
                  child: Container(
                    height: context.metrics.scale.controlHeight,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: colors.brand,
                      borderRadius: BorderRadius.circular(Radii.md),
                    ),
                    child: Text(
                      '试试按压反馈',
                      style: AppTextStyles.body.copyWith(color: colors.onBrand),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.xl),
          const SizedBox(
            height: 220,
            child: AppEmptyState(title: '这里是空态示范', description: '真实页面请替换'),
          ),
        ],
      ),
    );
  }
}
`,
);

put(
  'lib/main.dart',
  `
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'app/router/app_router.dart';
import 'app/theme/app_palette.dart';
import 'app/theme/app_theme.dart';

// 文件职责：装配层（ProviderScope + MaterialApp.router + 亮/暗两套主题）
// 【语法教学】CSS 用 [data-theme] 切主题；Flutter 用 MaterialApp.theme / darkTheme + themeMode：
//   theme 与 darkTheme 各由 AppTheme.build(...) 生成，AppPalette 只在里面被选中，
//   页面通过 context.colors 取值 ⇒ 切主题不需要重建任何页面代码。
// 【首屏闪白】这里用 ThemeMode.system；要"跟随用户上次选择"就把偏好同步读出来
//   （别 await 异步存储再 runApp，否则第一帧一定是亮色，暗色用户会看到一次白闪）。
//   全局 inputDecorationTheme 的 filled 会影响所有输入框：见 references/pitfalls.md §9.3。
void main() {
  runApp(const ProviderScope(child: App()));
}

/// 应用级主题选项（真实工程从缓存/远端配置读，这里给默认值）
const AppThemePreset _kPreset = AppThemePreset.navy;
const AppDensity _kDensity = AppDensity.standard;

/// 应用根
class App extends StatelessWidget {
  const App({super.key});

  @override
  Widget build(BuildContext context) {
    final router = createRouter(isLoggedIn: () => false);
    return MaterialApp.router(
      title: 'App',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.build(
          brightness: Brightness.light, density: _kDensity, preset: _kPreset),
      darkTheme: AppTheme.build(
          brightness: Brightness.dark, density: _kDensity, preset: _kPreset),
      themeMode: ThemeMode.system,
      routerConfig: router,
    );
  }
}
`,
);

put(
  'test/contrast_test.dart',
  `
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:${NAME}/app/theme/app_palette.dart';

// 文件职责：对比度判据（WCAG：正文 ≥4.5:1，大字号 / 图标 / 焦点环 ≥3:1）
// 为什么放进 flutter test：它不是"文档里的建议"，换品牌色时必须能红。
// 【口径】accent / honor 是**装饰色**（徽标、当前标记、趋势柱），不参与文字对比度断言；
//   它们若被拿去写小字，属于用错槽位，不是阈值问题。
void main() {
  const double body = 4.5;
  const double ui = 3.0;

  for (final AppThemePreset preset in AppThemePreset.values) {
    for (final Brightness brightness in Brightness.values) {
      final AppPalette p = AppPalette.of(preset, brightness);
      final String tag = '\${preset.name}/\${brightness.name}';

      test('$tag 正文与次要文字在页面底上达到 4.5:1', () {
        expect(_ratio(p.textPrimary, p.bgPage), greaterThanOrEqualTo(body));
        expect(_ratio(p.textRegular, p.bgPage), greaterThanOrEqualTo(body));
        expect(_ratio(p.textSecondary, p.bgPage), greaterThanOrEqualTo(body));
        expect(
            _ratio(p.textSecondary, p.bgContainer), greaterThanOrEqualTo(body));
      });

      test('$tag 主色底上的文字达到 4.5:1', () {
        expect(_ratio(p.onBrand, p.brand), greaterThanOrEqualTo(body));
      });

      test('$tag 状态色作图标 / 大字号达到 3:1', () {
        expect(_ratio(p.danger, p.bgPage), greaterThanOrEqualTo(ui));
        expect(_ratio(p.success, p.bgPage), greaterThanOrEqualTo(ui));
        expect(_ratio(p.warning, p.bgPage), greaterThanOrEqualTo(ui));
        expect(_ratio(p.focusRing, p.bgPage), greaterThanOrEqualTo(ui));
      });

      // 阳性对照：半透明必须真的被算进去。
      // 旧实现直接拿带 α 的 fg 算（computeLuminance 忽略 alpha），
      // 会让这条断言算出的比值与不透明时**完全相等**，从而失败。
      test('$tag 半透明前景按合成后色值判定（防假绿）', () {
        final Color half = p.textPrimary.withValues(alpha: 0.5);
        expect(
          _ratio(half, p.bgPage),
          lessThan(_ratio(p.textPrimary, p.bgPage) - 0.5),
          reason: '半透明前景必须先 alphaBlend 到 bg 上再算对比度',
        );
      });
    }
  }
}

double _ratio(Color fg, Color bg) {
  // 关键是这一行：computeLuminance() **完全忽略 alpha**。
  // 直接拿 0x80000000 压白底会算出 21:1（实际合成后约 3.95:1），门禁给的是假绿。
  // 所以先把前景按 alpha 合成到背景上，再取亮度。
  // 前提：bg 必须是不透明底色；bg 自己有 alpha 时，要一路合成到最终底色再传进来。
  final Color solid = Color.alphaBlend(fg, bg);
  final double a = solid.computeLuminance();
  final double b = bg.computeLuminance();
  final double hi = a > b ? a : b;
  final double lo = a > b ? b : a;
  return (hi + 0.05) / (lo + 0.05);
}
`,
);

// ── 门禁（把规则变成可复跑的判据）────────────────────────────────────────────
put(
  'scripts/gates/check_tokens.mjs',
  `
#!/usr/bin/env node
// 文件职责：token 棘轮（按「文件 × 指标」计数，任一文件上涨即 exit 1）
// 用法：node scripts/gates/check_tokens.mjs [--update-baseline]
// 【为什么要 5 个指标】少一个维度，就会有人从没被量的那一维绕过去：
//   色值全走 token 但圆角到处 3/5、间距全走 token 但动效到处 300ms。
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const BASE = 'scripts/gates/token_baseline.json';
const METRICS = {
  rawColor: /Color\\(0x[0-9a-fA-F]{8}\\)/g, // 裸色值
  rawFontSize: /fontSize:\\s*[\\d.]+/g, // 裸字号
  rawRadius: /BorderRadius\\.circular\\(\\s*[\\d.]+/g, // 裸圆角
  rawSpace: /EdgeInsets\\.(?:all|symmetric|only|fromLTRB|fromSTEB)\\(\\s*[\\d.]+/g, // 裸间距 / 内距
  rawDuration: /Duration\\(\\s*milliseconds:\\s*[\\d.]+/g, // 裸动效时长
};

const walk = (d, acc = []) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name).replaceAll('\\\\', '/');
    if (e.isDirectory()) walk(p, acc);
    else if (e.name.endsWith('.dart')) acc.push(p);
  }
  return acc;
};

// 【豁免口径】token 文件是**唯一允许出现原始值**的地方（L1 量值就住在这里）。
// 豁免按目录给，且必须在注释里写清理由 —— 否则它就是一个后门。
const ALLOW_DIRS = ['lib/app/theme/'];
const files = walk('lib').filter((f) => !ALLOW_DIRS.some((d) => f.startsWith(d)));
if (files.length === 0) {
  console.error('[check_tokens] ❌ 扫到 0 个 dart 文件 —— 判据空转（路径写错/目录被挪），必须报红');
  process.exit(1);
}
const cur = {};
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  for (const [k, re] of Object.entries(METRICS)) {
    const n = (src.match(re) || []).length;
    if (n) cur[\`\${f}::\${k}\`] = n;
  }
}
const baseline = existsSync(BASE) ? JSON.parse(readFileSync(BASE, 'utf8')) : {};
const up = [];
for (const [key, n] of Object.entries(cur)) {
  const b = baseline[key] ?? 0;
  if (n > b) up.push(\`\${key}: \${b} → \${n}\`);
}
if (process.argv.includes('--update-baseline')) {
  writeFileSync(BASE, JSON.stringify(cur, null, 2));
  console.log(\`[check_tokens] 基线已更新（\${Object.keys(cur).length} 项）——只允许在全仓清零后更新\`);
  process.exit(0);
}
if (up.length) {
  console.error('[check_tokens] ❌ token 棘轮上涨：\\n  ' + up.join('\\n  '));
  console.error('  修法：补 token 后引用；**禁止**把上涨的文件写进基线（基线只许降）。');
  process.exit(1);
}
console.log(\`[check_tokens] ✅ 通过（\${Object.keys(cur).length} 项，无文件上涨）\`);
`,
);

put('scripts/gates/token_baseline.json', '{}\n');

put(
  'scripts/gates/check_structure.mjs',
  `
#!/usr/bin/env node
// 文件职责：结构红线（分层不许反向依赖 + 文件体量上限 + 禁裸 HTTP 客户端）
// 这三条都属于"错了不报错、只在后期痛"的类型，必须机器判。
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const problems = [];
const walk = (d, acc = []) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name).replaceAll('\\\\', '/');
    if (e.isDirectory()) walk(p, acc);
    else if (e.name.endsWith('.dart')) acc.push(p);
  }
  return acc;
};

const MAX_LINES = 1200;
for (const f of walk('lib')) {
  const src = readFileSync(f, 'utf8');
  const lines = src.split('\\n').length;
  if (lines > MAX_LINES) problems.push(\`\${f}: \${lines} 行 > 上限 \${MAX_LINES}（拆 _parts / module）\`);
  // 分层：基础层不许 import 页面层
  if (f.startsWith('lib/shared/') && /import\\s+'[^']*\\/pages\\//.test(src)) {
    problems.push(\`\${f}: shared/ 反向 import 页面层（分层红线）\`);
  }
  // 禁裸 HTTP 客户端：除网络层外不许出现 Dio(
  if (!f.startsWith('lib/app/network/') && /\\bDio\\(/.test(src)) {
    problems.push(\`\${f}: 出现裸 Dio( —— 请求必须走统一客户端\`);
  }
}

if (problems.length) {
  console.error('[check_structure] ❌\\n  ' + problems.join('\\n  '));
  process.exit(1);
}
console.log('[check_structure] ✅ 通过（分层 / 体量 / 网络入口）');
`,
);

put(
  'scripts/gates/selftest.mjs',
  `
#!/usr/bin/env node
// 文件职责：**判据自证**（证明门禁能红，否则等于不存在）
// 做法：造一个"应被判红"的临时工程，跑门禁，断言退出码非 0；再跑干净工程断言 0。
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const run = (cwd, script) => {
  try {
    execFileSync(process.execPath, [join(process.cwd(), script)], { cwd, stdio: 'pipe' });
    return 0;
  } catch (e) {
    return e.status ?? 1;
  }
};

const cases = [
  {
    name: '裸色值应被 token 门禁拦下',
    files: { 'lib/bad.dart': "import 'package:flutter/material.dart';\\nconst c = Color(0xFFFE4243);\\n" },
    script: 'scripts/gates/check_tokens.mjs',
    expectRed: true,
  },
  {
    name: '不写裸值的写法应通过（阴性对照）',
    files: { 'lib/ok.dart': '// 只用 token，无裸值\\nconst c = 1;\\n' },
    script: 'scripts/gates/check_tokens.mjs',
    expectRed: false,
  },
  {
    name: 'token 文件允许出现原始值（豁免必须真生效）',
    // 注意：必须同时放一个非 token 文件，否则"扫到 0 个文件"的空转判据会先报红
    files: {
      'lib/app/theme/x.dart': 'const c = Color(0xFFFE4243);\\n',
      'lib/ok.dart': 'const c = 1;\\n',
    },
    script: 'scripts/gates/check_tokens.mjs',
    expectRed: false,
  },
  {
    name: '裸间距应被 token 门禁拦下（第 4 指标）',
    files: { 'lib/bad_space.dart': "import 'package:flutter/widgets.dart';\\nconst p = EdgeInsets.all(12);\\n" },
    script: 'scripts/gates/check_tokens.mjs',
    expectRed: true,
  },
  {
    name: '裸动效时长应被 token 门禁拦下（第 5 指标）',
    files: { 'lib/bad_duration.dart': 'const d = Duration(milliseconds: 300);\\n' },
    script: 'scripts/gates/check_tokens.mjs',
    expectRed: true,
  },
  {
    name: 'shared/ 反向 import 页面层应被结构红线拦下',
    files: { 'lib/shared/a.dart': "import '../pages/home/home_page.dart';\\nconst a = 1;\\n" },
    script: 'scripts/gates/check_structure.mjs',
    expectRed: true,
  },
];

let failed = 0;
for (const c of cases) {
  const dir = mkdtempSync(join(tmpdir(), 'gate-'));
  for (const [p, content] of Object.entries(c.files)) {
    mkdirSync(join(dir, p, '..'), { recursive: true });
    writeFileSync(join(dir, p), content);
  }
  const code = run(dir, c.script);
  const isRed = code !== 0;
  const ok = isRed === c.expectRed;
  console.log(\`\${ok ? '✅' : '❌'} \${c.name}（exit=\${code}）\`);
  if (!ok) failed++;
  rmSync(dir, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
`,
);

put(
  'scripts/gates/check_all.mjs',
  `
#!/usr/bin/env node
// 文件职责：唯一收尾入口（顺序写死：analyze → format → test → 规则门禁 → 自证）
// 为什么顺序不能倒：规则门禁"全绿"而 analyze/test 长期红是常见事故，最硬的信号必须最先响。
import { execFileSync } from 'node:child_process';

const steps = [
  ['flutter analyze', 'flutter', ['analyze']],
  ['dart format 校验', 'dart', ['format', '--output=none', '--set-exit-if-changed', 'lib', 'test']],
  ['flutter test', 'flutter', ['test']],
  ['token 棘轮', process.execPath, ['scripts/gates/check_tokens.mjs']],
  ['结构红线', process.execPath, ['scripts/gates/check_structure.mjs']],
  ['判据自证', process.execPath, ['scripts/gates/selftest.mjs']],
];

let failed = 0;
for (const [label, cmd, args] of steps) {
  const t = Date.now();
  try {
    execFileSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' });
    console.log(\`[PASS] \${label}（\${((Date.now() - t) / 1000).toFixed(1)}s）\`);
  } catch (e) {
    console.error(\`[FAIL] \${label} EC=\${e.status ?? 1}\`);
    failed++;
  }
}
console.log(failed ? \`\\n✗ \${failed} 步失败\` : '\\n✓ 全部通过');
process.exit(failed ? 1 : 0);
`,
);

put(
  '.github/workflows/ci.yml',
  `
# 只做三件事，但都必须能红；**永不**在 CI 里自动改写产物（禁 bless）
name: CI
on:
  push:
    branches: ['**']
  pull_request:
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: subosito/flutter-action@v2
        with:
          channel: stable
          flutter-version: '${FLUTTER}.x'
          cache: true
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: flutter pub get
      - run: flutter analyze
      - run: dart format --output=none --set-exit-if-changed lib test
      - run: flutter test
      - run: node scripts/gates/check_tokens.mjs
      - run: node scripts/gates/check_structure.mjs
      - run: node scripts/gates/selftest.mjs
`,
);

put(
  'README.md',
  `
# ${NAME}

用 [vue-flutter-translate] 脚手架生成的通用项目骨架。

## 本机环境

\`\`\`bash
node scripts/doctor.mjs --for ${PLATFORMS.join(',') || 'h5'}      # 体检（先跑这个）
node scripts/env/install.mjs --for ${PLATFORMS.join(',') || 'h5'}  # 看安装计划；加 --apply 执行可自动项
\`\`\`

## 目录

\`\`\`
lib/
  main.dart                  装配层（亮 / 暗两套主题 + ProviderScope + 路由）
  app/theme/                 token 层（见下）——页面禁止硬编码
    tokens.dart              L1 量值（间距 / 圆角 / 字号 / 动效 / 尺寸 / 层级语义名）
    app_palette.dart         L2 色板（藏蓝 / 红金 两套预设 × 亮 / 暗，共 4 份）
    app_theme.dart           主题装配（ThemeExtension + ThemeData 内建项映射 + 密度三档）
    app_spacing.dart         L3 语义间距（页面只引用这层）
    app_text_styles.dart     文字形状（**不带颜色**，颜色由 textTheme 注入）
  app/network/              统一网络入口 + 失败值化模型
  app/session/              鉴权存储抽象（分端实现）
  app/router/               路由表 + 守卫
  shared/components/        品牌组件（Loading 看门狗 / 居中 Toast / 空态 / 按压反馈）
  shared/utils/             类型强转 / 数字格式化
  pages/                    业务页面
test/contrast_test.dart     对比度判据（WCAG 4.5 / 3）——换品牌色会红
scripts/gates/                门禁（token 棘轮 5 指标 / 结构红线 / 自证 / 一键收尾）
\`\`\`

## 命令

\`\`\`bash
node scripts/doctor.mjs              # 环境体检
node scripts/gates/check_all.mjs     # 收尾门禁（analyze → format → test → 规则 → 自证）
flutter build web                  # H5
flutter build apk --split-per-abi  # Android（按 ABI 分机制）
flutter build ios --release        # iOS（仅 macOS）
\`\`\`

## 规矩（改代码前读）

颜色/间距/字号/圆角/动效只用 token（页面写 context.colors / context.metrics，不写 Color(…)）；
暗色只改 L2（换 AppPalette，不改页面）；控件高度随密度走，不写死；请求只走统一客户端；
Loading/Toast 只用品牌组件；列表用 \`ListView.builder\`；ID 一律 String；每个文件写【语法教学】注释。
详见技能包的 \`SKILL.md\` 与 \`references/\`。
`,
);

// ── 落地 ────────────────────────────────────────────────────────────────────
const relPaths = Object.keys(files).sort();
let created = 0;
let skipped = 0;

if (DRY) {
  console.log(`\n[scaffold] 将生成 ${relPaths.length} 个文件到 ${DIR}\n`);
  for (const p of relPaths) console.log(`  ${p}`);
  console.log(`\n[scaffold] --dry 模式：未写入任何文件\n`);
  process.exit(0);
}

mkdirSync(DIR, { recursive: true });
for (const rel of relPaths) {
  const abs = join(DIR, rel);
  if (existsSync(abs) && !FORCE) {
    skipped++;
    continue;
  }
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, files[rel], 'utf8');
  created++;
}

console.log(`\n[scaffold] ✅ 新写入 ${created} 个文件${skipped ? `，跳过已存在 ${skipped} 个（--force 可覆盖）` : ''} → ${DIR}\n`);
console.log('[scaffold] 接下来（顺序别乱）：');
console.log(`  1) 若还没有平台目录：fvm flutter create --platforms=${PLATFORMS.map((p) => (p === 'h5' ? 'web' : p)).join(',')} --org ${ORG} .`);
console.log('     （鸿蒙平台目录由 fork 生成：<fork-flutter> create --platforms ohos --org <反向域名> .，并手工合并 .metadata）');
console.log('  2) fvm flutter pub get');
console.log('  3) fvm flutter analyze        # 应为 0 error');
console.log('  4) node scripts/gates/check_all.mjs');
console.log('  5) node scripts/doctor.mjs --for ' + (PLATFORMS.join(',') || 'h5'));
console.log('');
