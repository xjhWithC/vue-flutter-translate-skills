# 验收门禁与测试分层（含布局 / golden / 自证模板代码）

> 本文件是「Vue → Flutter 通用翻译模板」技能的分册，**不引用任何具体项目**。
> 章节编号沿用统一编号（§n）；跨分册引用按编号在 `SKILL.md` 的「分册索引」里定位。
> 本文件含：门禁顺序与理由、三方对账、七层测试形态、pin 视口、pump 纪律、golden 两车道与基线保护、判据自证骨架。

## 8. 验收门禁与测试分层

### 8.1 门禁顺序（不能倒）

```
flutter analyze
  → dart format --set-exit-if-changed（格式门禁）
  → flutter test（全量）
  → 规则门禁（硬规则扫描 / token 棘轮 / 路由一致性 / 各专项）
  → 自证（--selftest：故意造违规，证明判据能红）
```

**为什么严格按这个顺序**：规则门禁"跑得勤且全绿"很常见，而 `analyze` / `test` 长期红却没人看。
"先 analyze/test，再规则门禁"保证**最硬的信号先响**。

**为什么必须有自证**：没有阳性对照的判据等于不存在的能力。
实测过的失效方式包括：判据先剥注释再判豁免（导致按文档写法永远被判红）、
判据只在本地 hook 里跑而没人装 hook、判据统计到 0 条却当合格。

### 8.2 门禁三方对账

任何"门禁清单"必须三方一致，否则必腐化：

| 口径 | 检查方式 |
|------|---------|
| 文档列了 | 读文档清单 |
| CI 真的跑 | 读 CI 配置 |
| 本地入口真的跑 | 读本地一键脚本 |

**把三者写成脚本做双向对账**；并且**不要在文档里手写门禁数量**（手写计数必腐化，让脚本打印真实数字）。

### 8.3 测试分层

| 层 | 形态 | 用途 | 纪律 |
|----|------|------|------|
| 单元 | 纯函数 / 模型 / 服务 | 字典翻译、数字格式化、payload 构造 | 对源实现跑 **oracle 对拍**（拿源当参照物） |
| 探针（probe） | 断具体几何 / 命中 | "这个值是不是那个值" | 断**几何**而非截图 |
| 布局 | pin 视口 + 几何断言 | 溢出、换行、可见性 | **必须显式 pin 视口**（§8.4） |
| Golden | `matchesGoldenFile` | 整页像素基线 | CI 禁 bless；中文必须装真字体；用 `pump()` |
| 路由对齐 | 注册表 ↔ 源路由清单全覆盖；跳转目标已注册 | 防死链 | 改路由必跑 |
| 冒烟 | 全页构建不抛 | 防白屏 | 新增页面就加一条 |
| 形态锁 | 源码文本断言 | 锁住"某写法不许回流" | 跑过 `dart format` 后必须复跑 |

### 8.4 模板代码（布局 / golden / 几何断言 / 自证）

**① 视口必须显式 pin（默认 800×600，比任何手机都宽 ⇒ 测试绿而真机溢出）**

```dart
testWidgets('卡片在 390 逻辑宽下不溢出', (tester) async {
  // 【语法教学】tester.view 是测试用的"假窗口"；physicalSize 是**物理**像素，必须乘 DPR。
  // 对照 Vue 测试：相当于给 jsdom 固定 window.innerWidth —— 不固定则断言的是浏览器默认宽度。
  final view = tester.view;
  view.devicePixelRatio = 3.0;
  view.physicalSize = const Size(390 * 3, 844 * 3); // 逻辑 390×844 ≈ 主流手机
  addTearDown(view.reset);                          // 泄漏的尺寸会污染同文件后续测试

  await tester.pumpWidget(MaterialApp(theme: appTheme, home: const MyCard()));

  // 【语法教学】溢出**不许吞**：RenderFlex 溢出本来就会让测试失败，
  // 用 takeException() 吞掉它等于把整张网变成 no-op。
  expect(tester.takeException(), isNull);

  // 断言"放得下"：被裁剪的 Text 什么都不报，所以必须补几何断言。
  final box = tester.getRect(find.byKey(const Key('card')));
  final title = tester.getRect(find.byKey(const Key('card-title')));
  expect(title.right, lessThanOrEqualTo(box.right));
});
```

**② `pump()` 而不是 `pumpAndSettle()`**

```dart
// ❌ pumpAndSettle 遇无限动画（spinner / shimmer）会永久挂起
// ✅ 状态变化用 pump()；计时器驱动的异步用 pump(duration)
await tester.pump();
await tester.pump(const Duration(milliseconds: 300));
```

**③ Golden 两车道**

| 车道 | 字体 | 用途 |
|------|------|------|
| Ahem（默认方框字形） | 确定性最高 | 几何 / 换行 / 溢出回归 |
| 真字体（`FontLoader` 装载项目字体） | 与设计稿 / 真机同字形 | 中文整页像素对比 |

```dart
// 真字体车道：不装字体 → 中文全渲染成方块，与参考截图无从对比
setUpAll(() async {
  final loader = FontLoader('AppFont')
    ..addFont(rootBundle.load('assets/fonts/app-font.ttf'));
  await loader.load();
});
```

**④ 一个 `(设备, 字号缩放, 粗体)` 组合一个 `testWidgets`**

```dart
// ❌ 在 testWidgets 内部循环 textScale：溢出每个 RenderObject 只报一次，第二个起静默漏检
// ✅ 循环写在 testWidgets 外面
for (final scale in [1.0, 1.3, 2.0]) {
  testWidgets('标签在 textScale=$scale 下不溢出', (tester) async { /* … */ });
}
```

**⑤ 禁"让它放得下"的红转绿手段**：`FittedBox` / `TextOverflow.ellipsis` / 钳制 textScale
会把最复杂的文案缩到最小、抵消用户的无障碍设置，且**产品不可读却测试通过**。要改的是布局。

### 8.5 golden 纪律

- 基线 `--update-goldens` **只允许本地人工步骤**；CI 里跑它 = golden 断言归零，必须判红。
- 基线文件必须入库且非空；孤儿基线（没有对应断言）要清理。
- 失败产物目录加 `.gitignore`，不入库。
- 视口 / 字体 / DPR 必须在测试里 pin，否则换机器就红。

---

## 目录（本文件含什么 → 定位）

- **8. 验收门禁与测试分层**
  - 8.1 门禁顺序（不能倒）
  - 8.2 门禁三方对账
  - 8.3 测试分层
  - 8.4 模板代码（布局 / golden / 几何断言 / 自证）
  - 8.5 golden 纪律

---

