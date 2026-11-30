# 模板代码速查（token / 网络客户端 / 异步安全 / 门禁自证）

> 本文件是「Vue → Flutter 通用翻译模板」技能的分册，**不引用任何具体项目**。
> 章节编号沿用统一编号（§n）；跨分册引用按编号在 `SKILL.md` 的「分册索引」里定位。
> 本文件是可复制代码：token 三件套、鉴权拦截器、异步三件套、门禁与自证脚本、命令速查。代码里的类名与路径都是示例。

## 附录 B · 模板代码速查

### B.1 token 层骨架（四件套：L1 / L2 色板 / 主题装配 / L3）

> 完整版在脚手架 `scripts/scaffold.mjs` 里（会连门禁一起生成）；这里只留**结构与判别特征**，
> 取值表与纪律见 `references/tokens.md` §3.10–§3.15。

```dart
// ── ① L1 量值：tokens.dart（唯一允许写原始数字的地方之一）──
class Gap {
  const Gap._();
  static const double s1 = 4;
  static const double s4 = 16; // 4pt 起步 / 8pt 对齐；源是 rpx 稿改用 RpxSpace（dp = rpx / 2）
}

class Radii {
  const Radii._();
  static const double sm = 2, md = 4, lg = 8, pill = 999;
  static const double hairline = 1; // CSS 1px；1rpx 稿写 0.5（BorderSide 默认 1.0 会粗一倍）
}

class TypeScale {
  const TypeScale._();
  static const double xs = 12, sm = 13, base = 14, lg = 16, xl = 20, xxl = 24;
  static const double tight = 1.25, normal = 1.5, loose = 1.75; // 行高是**倍数**
}

class Motion {
  const Motion._();
  static const Duration fast = Duration(milliseconds: 120);
  static const Duration base = Duration(milliseconds: 200);
  static const Curve standard = Cubic(0.2, 0, 0, 1);
}

// ── ② L2 色板：app_palette.dart（暗色 = 换一整套对象，不是重定义常量）──
// 【语法教学】Dart 的 const 不可变 ⇒ 暗色不能像 CSS 那样"覆盖变量"，
//   只能准备 light / dark 两份 AppPalette，由 AppPalette.of(preset, brightness) 选。
enum AppThemePreset { navy, redGold } // 两套预设只换 L1 取值，L2 槽位名不变

@immutable
class AppPalette {
  const AppPalette({required this.bgPage, required this.brand, required this.onBrand /* …33 个槽位 */});

  final Color bgPage;
  final Color brand;
  final Color onBrand; // 主色**底上**的字：不能复用 textInverse（暗色下它是深色）
  // …

  static const AppPalette navyLight = AppPalette(bgPage: Color(0xFFF4F6F9), brand: Color(0xFF163A5F) /* … */);
  static const AppPalette navyDark = AppPalette(bgPage: Color(0xFF0B1220), brand: Color(0xFF3D6DA5) /* … */);

  static AppPalette of(AppThemePreset preset, Brightness brightness) => /* navy / redGold × light / dark */;
}

// ── ③ 主题装配：app_theme.dart（ThemeExtension + ThemeData 内建项全映射）──
@immutable
class AppColors extends ThemeExtension<AppColors> {
  const AppColors(this.palette);
  final AppPalette palette;
  @override
  AppColors copyWith({AppPalette? palette}) => AppColors(palette ?? this.palette);
  @override
  AppColors lerp(ThemeExtension<AppColors>? other, double t) =>
      other is AppColors ? AppColors(AppPalette.lerp(palette, other.palette, t)) : this;
}

extension AppThemeContext on BuildContext {
  AppPalette get colors => Theme.of(this).extension<AppColors>()!.palette; // 页面只写 context.colors.brand
  AppMetrics get metrics => Theme.of(this).extension<AppMetrics>()!; // 密度三档
  bool get reduceMotion => MediaQuery.maybeOf(this)?.disableAnimations ?? false;
  Duration motion(Duration d) => reduceMotion ? Duration.zero : d; // reduce-motion 是硬要求
}

// ── ④ L3 语义层：app_spacing.dart / app_text_styles.dart（页面只用这层）──
class AppSpacing {
  const AppSpacing._();
  static const double pagePaddingX = Gap.s4; // 改一处 = 全站左右留白变
}

class AppTextStyles {
  AppTextStyles._();
  // 只带形状**不带颜色**：写死 color 的 TextStyle 在暗色下必然错，颜色由 textTheme 注入
  static const TextStyle body = TextStyle(fontSize: TypeScale.base, fontWeight: FontWeight.w400, height: TypeScale.normal);
}
```

**四个判别特征**（缺一个就还没把"元素设计"落地）：
① L1 是私有常量，页面按语言规则取不到；② 暗色是一整套 `AppPalette`，不是零散覆盖；
③ 页面只认 `context.colors.*`，不出现任何 `Color(0x…)`；④ `ThemeData` 的内建项（按钮/输入框/AppBar/分割线）全部映射过。

### B.2 统一网络客户端 + 鉴权拦截器骨架

```dart
import 'package:dio/dio.dart';

/// 统一网络入口：所有业务只通过这里发请求，页面永远不 new Dio。
class ApiClient {
  ApiClient({
    required this.baseUrl,
    required TokenStore tokens,
    Future<void> Function()? onAuthExpired,
  }) : _tokens = tokens {
    _dio = Dio(BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 15),
      headers: const {'Content-Type': 'application/json'},
    ));
    // 【语法教学】QueuedInterceptor 会等 handler 结束后再处理下一条；
    // 并发请求遇 401 时不会互相踢下线（普通 Interceptor 会交错）。
    _dio.interceptors.add(
      _AuthInterceptor(tokens, refresh: _refresh, onAuthExpired: onAuthExpired),
    );
  }

  final String baseUrl;
  final TokenStore _tokens;
  late final Dio _dio;

  Future<void> _refresh() async {
    // 单飞刷新：成功写回 tokens；失败回调 onAuthExpired
  }
}

class _AuthInterceptor extends QueuedInterceptor {
  _AuthInterceptor(this._tokens, {required this.refresh, this.onAuthExpired});

  final TokenStore _tokens;
  final Future<void> Function() refresh;
  final Future<void> Function()? onAuthExpired;

  static const _kRetried = 'auth_retried';

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    final token = _tokens.accessToken;
    if (token != null && token.isNotEmpty) {
      options.headers['Authorization'] = 'Bearer $token'; // 硬规则：每个请求都带
    }
    final deptId = _tokens.deptId;
    if (deptId != null && deptId.isNotEmpty) {
      options.headers['dept-id'] = deptId;                // 业务头同理，禁遗漏
    }
    handler.next(options);
  }

  @override
  Future<void> onResponse(
    Response response,
    ResponseInterceptorHandler handler,
  ) async {
    // 注意：后端可能用 HTTP 200 携带业务码 401，两种都要识别
    final data = response.data;
    final isBiz401 = data is Map && data['code'] == 401;
    if (isBiz401 && response.requestOptions.extra[_kRetried] != true) {
      response.requestOptions.extra[_kRetried] = true;
      await refresh();
      final retried = await Dio().fetch<dynamic>(response.requestOptions);
      handler.resolve(retried); // 重试原请求一次
      return;
    }
    handler.next(response);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    if (err.response?.statusCode == 401 &&
        err.requestOptions.extra[_kRetried] != true) {
      err.requestOptions.extra[_kRetried] = true;
      await refresh();
      final retried = await Dio().fetch<dynamic>(err.requestOptions);
      handler.resolve(retried);
      return;
    }
    if (err.response?.statusCode == 401) {
      await onAuthExpired?.call();
    }
    handler.next(err); // 统一交给错误映射层转 friendlyMessage
  }
}
```

### B.3 异步安全三件套（复制即用）

```dart
// ① 事件回调：一律 void 形状，内部收口
onTap: () => _onSubmit(),

void _onSubmit() {
  unawaited(_submit().catchError(_report));
}

void _report(Object e, StackTrace s) {
  // 边界处先记日志，再决定是否上抛；禁空 catch / 禁 throw e（用 rethrow 保留堆栈）
}

// ② await 之后碰 context：守卫紧贴使用处
Future<void> _load() async {
  final data = await _api.fetch(); // ← 世界可能已变
  if (!mounted) return;            // ← 守卫在 await 之后、用 context 之前
  setState(() => _list = data);
}

// ③ 帧后调度：initState / build 里触发的数据动作
@override
void initState() {
  super.initState();
  WidgetsBinding.instance.addPostFrameCallback((_) {
    if (!mounted || _bootstrapped) return; // 去重 + 挂载守卫
    _bootstrapped = true;
    _load();
  });
}

@override
void dispose() {
  _timer?.cancel();
  _controller.dispose();
  _subscription.cancel();
  super.dispose();
}
```

### B.4 门禁自证骨架

```js
// scripts/selftest.mjs：证明每个判据"能红"
// 规则：对每条门禁，构造一个**应被判违规**的 fixture 与一个**应通过**的 fixture，
// 跑判据并断言退出码。没有阳性对照的判据 = 不存在的能力。
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';

function run(cmd, args, cwd) {
  try {
    execFileSync(cmd, args, { cwd, stdio: 'pipe' });
    return 0;
  } catch (e) {
    return e.status ?? 1;
  }
}

const cases = [
  { name: '裸色值应被拦',    fixture: 'a.dart', code: 'Color(0xFFFE4243)', expect: 1 },
  { name: 'token 写法应通过', fixture: 'b.dart', code: 'AppColors.brand',   expect: 0 },
];

let failed = 0;
for (const c of cases) {
  const dir = mkdtempSync('selftest-');
  mkdirSync(`${dir}/lib`, { recursive: true });
  writeFileSync(`${dir}/lib/${c.fixture}`, c.code);
  const code = run(process.execPath, ['scripts/check-tokens.mjs'], dir);
  const isRed = code !== 0;
  const ok = (c.expect === 1) === isRed;
  console.log(`${ok ? '✅' : '❌'} ${c.name}（exit=${code}）`);
  if (!ok) failed++;
}
process.exit(failed ? 1 : 0);
```

### B.5 命令速查

```bash
# 日常
flutter analyze                                            # 静态分析（0 error 才算过）
flutter test                                               # 全量测试
flutter test test/xxx_golden_test.dart --update-goldens    # 仅本地人工 bless
flutter test test/xxx_golden_test.dart                     # 校验模式
dart format lib test                                       # 格式化
dart format --output=none --set-exit-if-changed lib test   # 格式门禁（CI 用）

# 门禁（路径按项目实际）
node scripts/check-tokens.mjs                          # token 棘轮
node scripts/selftest.mjs                                    # 判据自证
```

---

## 目录（本文件含什么 → 定位）

- **附录 B · 模板代码速查**
  - B.1 token 类骨架
  - B.2 统一网络客户端 + 鉴权拦截器骨架
  - B.3 异步安全三件套（复制即用）
  - B.4 门禁自证骨架
  - B.5 命令速查

---

