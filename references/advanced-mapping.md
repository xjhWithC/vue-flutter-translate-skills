# 高级映射与逐值量测（A–U + V）

> 本文件是「Vue → Flutter 通用翻译模板」技能的分册，**不引用任何具体项目**。
> `references/mapping.md` 是高频主表；本文件补**低频但必踩**的形态，以及"逐值对齐"的量测纪律。
> 用到哪节看哪节，不要通读。

---

## 目录（本文件含什么 → 定位）

- A 模板与渲染 · B 响应式与组件通信 · C 生命周期全表 · D uni API 补全 · E Flutter 侧补充
- F 样式与平台差异 · G 性能与状态进阶 · H 手势全表 · I 表单体系 · J 动画
- K 无障碍与 i18n · L 路由深挖 · M 包选型决策 · N 数据流 · O 平台矩阵判断法
- P **错误处理与边界体系**（sealed Failure）· Q 测试层次选择
- R 类型与数值语义 · S 工程结构 · T 命名与风格 · U 四类页面模式模板
- V **逐值量测 12 条纪律**（专治"看着像对齐了"）

---


## A. 模板与渲染补充

| 形态 | 处理 | 坑 |
|------|------|-----|
| `v-for` + `:key` | `itemBuilder` 里给 `ValueKey(id)` | 缺 key 时列表重排会**复用到错误的子 State**（输入框内容串台） |
| `v-if` vs `v-show` | `v-if` → 条件构造；`v-show` → `Visibility(visible:, maintainState: true)` | 混用：把 `v-show` 写成条件构造会丢内部状态（滚动位置/输入内容） |
| `<component :is>`（动态组件） | `switch` 返回不同 Widget | 用 `Map<String, WidgetBuilder>` 也行，但**必须 const 化**外层避免重建 |
| `<slot>` 具名/作用域 | 构造函数注入 `Widget?`（具名）、`Widget Function(T)`（作用域） | 作用域插槽别写成"把数据塞进 child 再取"，会丢类型 |
| `<Teleport to="body">` | `Overlay` / `showDialog` / `showModalBottomSheet` | 直接在当前子树渲染会被父级 `clipBehavior` 裁掉 |
| `v-html` | `RichText` / `flutter_html`（**必须先做白名单净化**） | 直接渲染远端 HTML = XSS 面向原生同样成立 |
| `<transition>` 包裹 | `AnimatedSwitcher` / `AnimatedOpacity` | 包裹层本身不改布局；别为动效给容器加 padding |
| 空态占位（列表末端 safe 位） | 列表 `itemCount: n + 1` 的尾部占位 | 漏了表现为"最后一项被 tab bar / 底部栏遮住" |

---

## B. 响应式与组件通信

| Vue | Flutter | 说明 |
|-----|---------|------|
| props 下传 | 构造函数 `final` 字段 | 不可变；要改就上抛回调 |
| `emit` 上抛 | `VoidCallback` / `ValueChanged<T>` 参数 | 回调**一律 void 形状**（见 `pitfalls.md` §9.4） |
| `v-model`（组件双向） | `value` + `onChanged` 两个参数 | Flutter 没有语法级双向绑定 |
| `defineExpose` | `GlobalKey<State>` 或改上抛回调 | 优先改架构：父级不该直插子级 State |
| `provide/inject` | `InheritedWidget` / Riverpod `Provider` | 深层透传别层层加参数 |
| `$attrs` 透传 | 显式列出要透传的字段 | Dart 无"自动透传" |
| `ref` 对象深层改 | 换新实例 + `setState`（或 `copyWith`） | 原地改对象内部字段**不会**触发重建（`List.add` 会，因为 List 是引用） |
| 计算属性链 | getter 链 | 别在 getter 里发请求或写状态 |

---

## C. 生命周期全表（Vue3 组合式 + uni-app 页面级）

| 源 | Flutter | 备注 |
|----|---------|------|
| `beforeCreate`/`created` | 构造函数 / 字段初始化 | 此时无 `context` |
| `onBeforeMount` | `initState()` | **勿 `setState`** |
| `onMounted` | `initState` 末尾或 `addPostFrameCallback` | 发请求/改状态 → 必须帧后调度 |
| `onActivated` | `AutomaticKeepAliveClientMixin` | 需 `super.build(context)` |
| `onDeactivated` | `deactivate()` | — |
| `onBeforeUpdate` | `didUpdateWidget(old)` | 用来比较旧值触发副作用 |
| `onUpdated` | `build()` 完成 | 不要在 `build` 里 setState |
| `onBeforeUnmount` | `dispose()` | 释放 controller/timer/订阅/sink |
| `onErrorCaptured` | `FlutterError.onError` / 局部 try | — |
| uni `onLoad(option)` | 路由参数在 `initState` 里读一次 | 参数直传与 query 都要处理 |
| uni `onShow` | `WidgetsBindingObserver.didChangeAppLifecycleState` + 路由返回回调 | **返回刷新**最常漏 |
| uni `onHide` | 同上，`paused` | — |
| uni `onReady` | 首帧后回调 | — |
| uni `onUnload` | `dispose()` | — |
| uni `onPullDownRefresh` | `RefreshIndicator`（品牌视觉优先） | `onRefresh` 必须 await 完再关 |
| uni `onReachBottom` | `ScrollController` 监听 | 分页要防重入 |
| uni `onPageScroll` | `ScrollController` / `NotificationListener` | 大量计算要节流 |
| uni `onTabItemTap` | Tab 壳的点击回调 | — |

---

## D. uni-app API 补充（`mapping.md` §5.8 之外）

| uni | Flutter |
|-----|---------|
| `uni.getNetworkType` / `onNetworkStatusChange` | `connectivity_plus` |
| `uni.vibrateShort` | `HapticFeedback.lightImpact()` |
| `uni.hideKeyboard` | `FocusManager.instance.primaryFocus?.unfocus()` |
| `uni.pageScrollTo` | `ScrollController.animateTo` |
| `uni.createSelectorQuery` | `GlobalKey` + `RenderBox`（或布局测试断几何） |
| `uni.getFileSystemManager` | `path_provider` + `dart:io`（Web 走条件导入） |
| `uni.openDocument` | 平台 PDF/文档预览插件（Web 用新标签打开） |
| `uni.reLaunch` | 重置路由栈（`go` 到目标 + 清中间层） |

---

## E. Flutter 侧补充（对齐时按完整生命周期链核对）

| 能力 | 用法 | 坑 |
|------|------|-----|
| 首帧后 | `addPostFrameCallback` | 每次 `build` 都会排一次 ⇒ **必须去重** |
| 渲染完成 | `SchedulerBinding.instance.endOfFrame` | 别用在每帧都要跑的地方 |
| 逐帧动画 | `TickerProviderStateMixin` + `AnimationController` | **必须 dispose**，否则页面销毁后仍在跑 |
| 前后台 | `AppLifecycleState.{resumed,inactive,paused,detached}` | `inactive` 在 iOS 下拉通知栏就会来，别当"退出" |
| 路由可见性 | 第三方 `RouteAware` 或 Tab 壳自管 | 返回刷新靠它，不要靠"每次 build 都拉" |
| 键盘 | `MediaQuery.viewInsets.bottom` | 与安全区是两件事，别合并成一个 padding |

---

## F. 样式与平台差异补充

| 项 | 要点 |
|----|------|
| 字体渲染 | Android/iOS/Web 的字形宽度与行高**不完全一致**；逐值对齐要以**同一端**为基准，跨端只保证"结构 + 数值"一致 |
| 文本纵向位置 | `TextStyle.height` 会影响行盒高度 ⇒ 视觉"文字偏上/偏下"多是 height 问题，不是 padding |
| 裁剪 | 圆角卡片里放图片/子页，必须 `clipBehavior: Clip.antiAlias`（默认 `none` 会溢出圆角） |
| 阴影方向 | Flutter `offset` 是 (dx, dy)，与 CSS 同向；但阴影画在背景**之下**（见 `tokens.md` §3.3(6)） |
| 模糊 | `BackdropFilter` + `ImageFilter.blur` 必须包在 `ClipRect` 里，否则模糊会溢出边界 |
| 文本缩放 | 用 `textScaler`；**不许**用 `withClampedTextScaling` 把溢出"压"回绿（`testing.md` §8.4⑤） |
| 安全区 | 只在"页面边缘"加；卡片内部不要盲目加 `SafeArea`（会与设计稿的内距叠加） |
| 平台差异分支 | 一律走条件导入（`xxx_io.dart` / `xxx_web.dart` / `xxx_stub.dart`），页面层不写 `if (Platform.is…)` |

---

## G. 性能与状态进阶

| 场景 | 做法 |
|------|------|
| 常量提升 | `const` 构造、`const` 列表常量；静态子树的 `const` 能直接跳过重建 |
| 局部重绘 | `RepaintBoundary` 包住频繁动的子树（进度条/图表） |
| 长列表 | `ListView.builder` + `itemExtent`（固定高）+ 图片 `cacheWidth` 限宽解码 |
| 图片 | `cached_network_image`（或等价）+ 占位/错误态；**不要**在 `build` 里做解码 |
| 状态订阅 | Riverpod 用 `select` 只订阅需要的字段，避免整页重建 |
| 避免 build 干活 | `build` 里不建 controller、不发请求、不做排序（提到 `initState`/getter） |
| 动画 | 动画控制器只驱 `AnimatedBuilder` 的子树，不驱整页 |
| 大对象比较 | 列表 `==` 用 id 比较，别深比较整棵模型 |

---

## H. 手势与触摸事件全表

| 源 | Flutter | 坑 |
|----|---------|-----|
| `@tap` | `GestureDetector(onTap:)` | 默认 `deferToChild` ⇒ 透明区域点不到，需 `HitTestBehavior.opaque` |
| 双击 | `onDoubleTap` | 同时注册 tap 与 doubleTap 会有 300ms 判定延迟 |
| 长按 | `onLongPress` / `onLongPressStart` | 长按 + 拖拽要 `onLongPressMoveUpdate` |
| 拖拽 | `onPanUpdate` / `Draggable` / `ReorderableListView` | 与父级滚动冲突时用 `physics` 与 `gestureRecognizers` 协调 |
| 缩放 | `InteractiveViewer` | 图片预览的标准解法（双指缩放 + 拖移） |
| 横滑（左滑删除/切换） | `Dismissible` / `PageView` | 与纵向滚动同存时要控 `direction` |
| 点击穿透 | `IgnorePointer` / `AbsorbPointer` | 遮罩层必须挡住底层点击 |
| 按压反馈 | 透明度/换色组件，**两属性位独立**（一个是"按压中"，一个是"禁用"） | 别用 `InkWell` 水波纹顶替源里的 `hover-class`（视觉完全不同） |
| 手势竞争 | `RawGestureDetector` + `GestureRecognizer` 组合 | 复杂手势别用嵌套 `GestureDetector` 硬拼 |

---

## I. 表单与输入体系

| 要素 | 做法 | 坑 |
|------|------|-----|
| 表单容器 | `Form` + `GlobalKey<FormState>` | 校验入口 `_formKey.currentState!.validate()` |
| 单字段校验 | `TextFormField(validator:)` | 返回 `null` 表示通过；**校验顺序**要与源一致 |
| 实时/提交校验 | `autovalidateMode` | 源是"提交才提示"就别开实时 |
| 焦点链 | `FocusNode` + `textInputAction: next/done` | 每个 `FocusNode` 都要 dispose |
| 键盘遮挡 | `resizeToAvoidBottomInset` + 滚动容器 `padding` 给足 | 固定高度输入框易"文字贴顶"（见 `pitfalls.md`） |
| 格式化 | `inputFormatters`（手机号/金额/小数位） | 金额四舍五入要**在提交前**做，且策略与源一致 |
| 中文输入法 | 组字期间 `onChanged` 回传的是拼音 | 需要"输入完再触发"时用 `TextEditingController.value.composing.isValid` 判断 |
| 清空/回显 | `controller.text = …` + 光标位置 | 直接赋值会把光标打到末尾；编辑回显要设 `selection` |
| 只读/禁用 | `readOnly` vs `enabled: false` | 两者样式与交互不同，按源选 |
| 密码可见 | `obscureText` + 眼睛按钮 | 切换后要保持光标位置 |

---

## J. 动画体系

| 需求 | 做法 |
|------|------|
| 显隐/尺寸变化 | 隐式动画：`AnimatedOpacity` / `AnimatedContainer` / `AnimatedSwitcher` |
| 复杂时序 | `AnimationController` + `Tween`（**必须 dispose**） |
| 重复动画（loading） | `repeat()`；`pumpAndSettle` 会挂（`testing.md`） |
| 页面转场 | `PageTransitionsTheme`（iOS 用 Cupertino 风格更贴源） |
| 元素共享转场 | `Hero(tag:)` |
| 列表项进出 | `AnimatedList` 或 `SizeTransition` |
| 减弱动效 | 语义是**归零**（`Duration.zero`），不是"更短/更软" |
| 视觉冻结 | 已有品牌动画/骨架**未经用户明确确认不得改** |

---

## K. 无障碍与国际化

| 项 | 做法 |
|----|------|
| 语义标签 | `Semantics(label:, button:, child:)`；图标按钮必须有 label |
| 装饰性元素 | `ExcludeSemantics` 包掉纯装饰 |
| 最小点击区 | 视觉可 24，**热区 ≥ 44×44 dp**（用 `SizedBox`+`InkWell` 或 `padding` 扩展） |
| 对比度 | 状态色不许是唯一通道（见 `tokens.md` §3.3(7)） |
| 动态字号 | 不钳制 `textScaler`；布局要能在 1.0/1.3/2.0 下不溢出（`testing.md` §8.4④） |
| 文案集中 | 语言包/常量表；**禁止**把用户可见文案散落在 Widget 里（要换语言/改文案时找不全） |
| 占位符 | 用带名字的 `{count}` 形式，别用位置拼接（语序不同的语言会错） |
| RTL | 若目标端要支持：用 `EdgeInsetsDirectional` / `textDirection`，别写死 `left/right` |

---

## L. 路由与导航深挖

| 形态 | 做法 | 坑 |
|------|------|-----|
| 嵌套路由 | 子路由挂在父 `GoRoute` 下 | 父子都要能独立深链 |
| 路径参数 vs query | 必填项进 path，筛选项进 query | 直传大对象走"参数缓存 + id"（避开 URL 长度与序列化） |
| 返回结果 | `await push(...)` 拿返回值 / 回调写状态 | 页面间只靠全局状态会漏"返回刷新" |
| 返回拦截 | `PopScope`（新）/ `WillPopScope`（旧） | 表单未保存要拦一次 |
| 深链 | 首帧 route 规范化 + 认不出落兜底页 | 外部 URL 直接当初始路由会渲染错误页 |
| Tab 保栈 | 每个 tab 一个 `Navigator` 或 `IndexedStack` | 单 `Navigator` 会让切 tab 丢栈 |
| 转场 | 路由级 `pageBuilder` 指定 | 与源的方向（右进/下进）要对齐 |
| 无 Router 上下文 | 用根 `navigatorKey` 的 context | `context.canPop()` 在非 Router 上下文会抛错 |

---

## M. 第三方包选型决策表

| 用途 | 首选 | 替代 | 为什么 |
|------|------|------|--------|
| HTTP | `dio` | `http` | 拦截器链（鉴权/刷新/日志/脱敏）是硬需求 |
| 状态 | `flutter_riverpod` | `provider` / `bloc` | 免 `BuildContext`、易测、可组合 |
| 路由 | `go_router` | `auto_route` | 声明式 + 守卫，能 1:1 复刻 `pages.json` |
| 图片缓存 | `cached_network_image` | 自建缓存 | 占位/错误态 + 磁盘缓存开箱可用 |
| 图表 | `fl_chart` | `syncfusion`（授权注意） | 覆盖常见折线/环形/柱状 |
| 本地键值 | `shared_preferences` | `hive` | 非敏感配置足够；**token 不用它** |
| 安全存储 | `flutter_secure_storage` | 平台自写 | 但**先确认目标平台有实现**（鸿蒙须自建后端） |
| 日期 | `intl` | 自写 | 格式与本地化 |
| PDF | `pdf` / 平台查看器 | 系统分享 | Web 端走新标签打开 |

**选型红线**：
1. 只选服务目标平台的包；2. 版本必须能锁；3. 检查它是否用了**已弃用 API**；
4. 有平台缺实现的（尤其新端）**先验证再引入**；5. 不为了"少写 20 行"引入重框架。

---

## N. 数据流与状态管理深挖

| 主题 | 做法 |
|------|------|
| 全局 store 组织 | 按"领域"切（会话/字典/筛选/分页），不按"页面"切 |
| 派生状态 | 用 `select` / getter，别存两份真相 |
| 异步竞态 | 每次请求带**序号或 key**，回来时比对"是不是最新一次"再写状态 |
| 单飞 | 同一资源的并发请求合并（`refreshInFlight` 一类），避免互相覆盖 |
| 乐观更新 | 先改本地 → 请求失败**回滚** + 提示；不许"失败后静默留在新值" |
| 缓存失效 | 明确"谁在什么时候让缓存失效"（改数据后刷列表、切组织后刷全部） |
| 分页状态机 | `pageNum / noMore / loadingMore / error` 四态一个类，禁止每页手写 |
| 错误态 | 网络错误要能"重试"，不要只显示一行字 |
| 会话派生字段 | 见 `auth-and-session.md`：会话变了要能自愈，不靠重启 |

---

## O. 平台差异：判断"某能力四端是否都有"的方法

1. 查该插件 pubspec/README 的**支持平台表**（不要猜）；
2. 目标端缺实现时，判断能否用 **platform interface 注入**自建后端；
3. 不能注入的（类内部先做平台判定再调 platform），走**条件导入绕开该类**；
4. 四端矩阵与各端红线见 `platforms.md`。

---

## P. 错误处理与边界体系

> 核心结论：**可预期的失败建模成值，不可恢复的才抛异常。** 两条路不许混。

| 规则 | 说明 |
|------|------|
| 值化 | `Result<T, F>`（sealed `Ok`/`Err`）用于"调用方必须处理"的失败：权限被拒、文件不存在、分享被取消、缓存损坏、预期内 not-found |
| 一个边界一个 Failure 家族 | `sealed class XxxFailure`，子类只带 **稳定 code + 类型化参数**；**禁止**携带面向用户的文案 |
| 文案分离 | 文案在展示层由 code 映射（`friendlyMessage` 一类）；UI 只展示它，**禁止**把类名/堆栈塞进 UI |
| 穷尽 switch | sealed 穷尽性把"新增一种失败"变成**编译错误**；**禁止** `default:` / `case _:` |
| 边界窄捕获 | 每个危险调用只包一次，`on` 子句窄捕获，**先记日志（原始错误+堆栈）再返回类型化失败** |
| 禁吞异常 | 禁空 catch / 裸 catch；重抛用 `rethrow`（`throw e` 会重置堆栈）；**不 catch `Error` 子类型**（那是 bug） |
| 平台异常不外泄 | `PlatformException` / `FormatException` **不许**穿过适配层进到状态层或 UI |
| 全局网 | 只接"bug 或不可恢复"；可恢复失败永远到不了它 |
| 禁 assert 判返回值 | release 被剥离 ⇒ 测试绿、真机全静默 |

**最小骨架**：

```dart
// 【语法教学】sealed（Dart 3）≡ TS 的可辨识联合：switch 时编译器强制穷尽，
//   新增一个子类会让所有遗漏的 switch 变成编译错误 —— 这是编译器级安全网。
sealed class SaveFailure { const SaveFailure(); }
final class PermissionDenied extends SaveFailure { const PermissionDenied(); }
final class StorageFull extends SaveFailure { const StorageFull(); }
final class SaveFailed extends SaveFailure {
  const SaveFailed(this.code);   // 稳定 code，不放文案
  final String code;
}

Future<Result<void, SaveFailure>> saveImage(String path) async {
  try {
    await _platform.save(path);
    return const Ok(null);
  } on PlatformException catch (e, st) {   // 窄捕获
    _log.error('save_image_failed', e, st); // 先留痕
    if (e.code == 'permission_denied') return const Err(PermissionDenied());
    return Err(SaveFailed(e.code));
  }
}
```

---

## Q. 测试层次选择（细节见 `testing.md`）

| 要断的东西 | 用什么 |
|-----------|--------|
| 纯逻辑/格式化/映射 | 单元测试 + **对源实现跑 oracle 对拍** |
| 布局/间距/是否放得下 | 布局测试 + **几何断言**（`getSize`/`getRect`） |
| 单个数值是否等于某个 token | 探针测试（断几何，不截图） |
| 整页视觉回归 | golden（视口 pin、CI 禁 bless） |
| 路由可达/注册完整 | 路由对齐测试 + 冒烟测试 |
| "某写法不许回流" | 源码形态锁（跑过 `format` 后必须复跑） |

---

## R. 类型与数值语义对照（JS/TS ↔ Dart 高频陷阱）

| TS/JS | Dart | 坑 |
|-------|------|-----|
| `number` | `int` / `double` | `2` 是 int、`2.0` 是 double；`const double` 必须写 `2.0` |
| `1 / 2 === 0.5` | `1 / 2 == 0.5`（`/` 恒返回 double） | 取整用 `~/`；`toInt()` 是**截断**不是四舍五入 |
| `toFixed(2)` | `toStringAsFixed(2)` | 四舍五入策略要回源核对（尤其金额） |
| `JSON.parse('{"a":"1"}')` | `jsonDecode` → `Map<String, dynamic>` | 后端"数字"常是**字符串**：统一走类型强转工具，别处 `as int` 会崩 |
| `Date.now()` | `DateTime.now()` | 时区/UTC 要与后端约定一致；`toIso8601String()` 不含时区偏移 |
| `null`/`undefined` | `null` + 空安全 | `Map['k'] as String?` 与 `?? ''` 的语义不同，按源决定 |
| `any` | `dynamic` / `Object?` | 用 `dynamic` 会丢编译期检查，尽量建模成类 |
| 可选链 `a?.b` | `a?.b` | Dart 也有，但集合下标不支持 `?.` 链 |
| `??` 空值合并 | `??` | 注意 `??` 只判 null，不判空串/0（否则要写辅助函数） |
| `enum` | `enum` + `switch` 表达式 | 后端字符串 → enum 要**兜底未知值**（别抛） |
| `===` | `==`（默认是引用比较） | 自定义类要重写 `==` 与 `hashCode`，否则列表去重/比较全错 |
| 对象字面量 | 类 + `copyWith` | 没有展开语法；改一个字段要 `copyWith` |
| `import type` | 无 | Dart 的类型与值在同一命名空间 |
| 模板字符串 | `'$a 和 ${b.c}'` | `$` 转义用 `\$`；字符串里的正则反斜杠要 raw 字符串 `r'\d'` |
| 数组方法惰性 | `Iterable` 惰性 vs `List` 立即 | `.map` 返回 `Iterable`：多次遍历会重复计算，必要时 `.toList()` |
| 默认参数 | 位置可选 `[]` / 命名可选 `{}` | 命名参数用 `required` 显式要求；可选参数必须有默认值或可空 |

---

## S. 工程结构与横切体系

| 主题 | 规则 |
|------|------|
| 平台变体三件套 | `xxx.dart`（条件导出）+ `xxx_io.dart` + `xxx_web.dart`（或 `xxx_stub.dart`）；**页面层不分支** |
| 分层 | 装配 → 路由 → 页面 → 能力 → 状态/网络 → 基础；**禁反向 import** |
| 文件体量 | 单文件/单 build 方法有上限（超了就拆 `_parts` / `module`），大泥球不可 review |
| 横切下沉 | 日志/格式化/分享/外链/加密/预览统一进 utils；页面只调用 |
| 端点与文案收敛 | 端点一个文件；错误文案一个文件；页面只展示派生文案 |
| 依赖隔离 | 新端专用依赖走 override 文件，别污染主干 `pubspec.yaml` |
| 禁手工回写源码 | 不用脚本 `Set-Content`/`WriteAllText` 之类整文件写 Dart（会破坏编码与换行），用编辑器/编辑工具 |

---

## T. 命名与风格

| 对象 | 规则 |
|------|------|
| 文件 | `snake_case.dart`；平台变体后缀 `_io` / `_web` / `_stub` |
| 类/枚举 | `UpperCamelCase`；页面用 `<名>Page`，组件用名词 |
| 成员/方法 | `lowerCamelCase`；私有前缀 `_` |
| 常量 | `lowerCamelCase` + `const`（**不要** SCREAMING_CASE，与 Dart 生态不一致） |
| 布尔 | `is/has/can/should` 前缀，禁止 `flag`/`status` 这类含糊名 |
| 缩写 | 少用（`btn`→`button`、`msg`→`message`）；沿用既有约定时**跟项目**，不另起一套 |
| 回调 | `onXxx`；事件处理器一律 void 形状 |
| 注释 | 文件级职责 + 类级用途 + **【语法教学】对照 Vue/TS**（这条是硬规则） |

---

## U. 页面模式模板（四类骨架，迁移直接套）

### U.1 列表页

必备件：`AppBar/NavBar`、搜索/筛选区、`RefreshIndicator`、`ListView.builder`、分页状态机、
空态、错误态+重试、需要时回顶按钮。
顺序：`initState`（建 controller + 帧后调度首刷）→ 首刷 → 下拉刷新（重置分页）→ 触底加载（防重入）→ `dispose`。

### U.2 详情页

必备件：入参解析（path/query/直传缓存）、骨架屏、分区卡片、底部操作栏（安全区）、返回刷新。
顺序：读参数 → 请求 → 骨架 → 渲染分区 → 操作（编辑/删除）→ 返回时按需通知列表刷新。

### U.3 表单页

必备件：`Form` + `GlobalKey<FormState>`、字段分组、焦点链、键盘避让、底部提交栏、
校验链（**顺序与文案对齐源**）、提交中禁用防重复、成功回跳、失败保留输入。

### U.4 Tab 页

必备件：Tab 壳（保栈）、每 tab 独立滚动控制器、切换不重建（`IndexedStack`）、
滚动末端留白（扣掉 tab bar 遮挡，别重复计入）、tab 角标/权限过滤。

---

## V. 逐值量测的 12 条纪律（这一节专治"看着像对齐了"）

1. **调用点的显式实参要逐条回读**：共享组件"默认值"与"调用点传值"是两件事，只对比组件本身会漏。
2. **多层背景只落可见层**：源里同位置 2–3 层背景叠着画，Flutter 只需渲出**最终可见层**，并在注释里写清"谁盖住谁"。
3. **像素探针的取样点按浮点边界内缩**：`0.5` 描边会造出 `11.5` 这种边界，取整取样会取到抗锯齿混合色。
4. **"某类是否挂上"的结论必须给命中次数**：说"已经生效"却没数字 = 没验证。
5. **改共享组件前先数引用点**：0 引用 = 漏接线（改了不渲染），引用多 = 影响面要逐个看。
6. **CSS 声明生效性三问**：这条声明被覆盖了吗？选择器真的命中这个元素吗？单位/继承对吗？（三问不过就别抄值）
7. **几何断言要写清"承载体"**：断的是容器还是内容？改测试还是改实现，一次判清，别两头改。
8. **同族不同值先出分布表**：同名类在多页有 N 套值时，先列"N 站 = 值"再谈统一，否则会把差异抹平。
9. **状态驱动型图标：字形清点是交付物**："有状态 + 有切换函数" ≠ "有状态反馈"（要逐个变体列出载体）。
10. **token 要按"基线词汇表"整层搬运 + 对拍门禁**：只补用到的几个色，下批会重新踩。
11. **字段语义三问**：这个字段是 label 还是 code？展示格式化走哪个函数？有没有同名不同义的第二个字段？
12. **"刷新"要拆成「数据 + 视图状态」**：只重拉数据不重置滚动/展开态，用户会觉得"没刷新"。
