# 映射翻译规则总表（结构 / 状态 / 生命周期 / 事件 / 样式 / API / 导航 / 组件库）

> 本文件是「Vue → Flutter 通用翻译模板」技能的分册，**不引用任何具体项目**。
> 章节编号沿用统一编号（§n）；跨分册引用按编号在 `SKILL.md` 的「分册索引」里定位。
> 本文件是逐项转换时的**主查表**：十张对照表，覆盖 Vue3 与 uni-app 两套写法。

## 5. 映射翻译规则总表

### 5.1 结构与指令

| Vue3 / 小程序 | Flutter | 备注 |
|---|---|---|
| SFC `<template>` | `build(BuildContext context)` | — |
| `<script setup>` | `State` 类字段与方法 | — |
| `<style scoped>` | `Container` + `BoxDecoration` + `TextStyle` | 走 token |
| `defineProps` | Widget 构造参数（`final` + `required`） | — |
| `defineEmits` | 回调参数 `VoidCallback` / `ValueChanged<T>` | — |
| `<view>` | `Container` / `Column` / `Row` / `Stack` | **按语义选，勿一律 Container** |
| `<text>` | `Text` | 字体走全局，勿逐处设 family |
| `<scroll-view>` | `ListView` / `SingleChildScrollView` | **整页列表必须 `ListView.builder`** |
| `<image>` | `CachedNetworkImage` / `Image.asset` | 网络图必带占位 / 错误态 |
| `<input>` | `TextField` / `TextFormField` | controller 在 `dispose` 释放 |
| `<button>` | `ElevatedButton` / `TextButton` / `OutlinedButton` | 纯点击区 `InkWell` / `GestureDetector` |
| `v-for` | `ListView.builder` / 集合 for | 静态少数项可用 collection-for |
| `v-if` / `v-else-if` / `v-else` | 三元 / 集合内 `if (cond) …` / `switch` | **两分支不许合并成一套** |
| `v-show` | `Visibility` / `Offstage` | 与 `v-if` 语义不同（保留状态） |
| `v-model` | `TextEditingController` + `onChanged` | 双向绑定要手动 |
| `:class` / `:style` 对象 | 条件表达式生成样式 | **多键修饰类先做"键 → 条件 → 本页结果"小表** |
| `@tap` / `@click` | `GestureDetector(onTap:)` / `onPressed` | 空白可点需 `HitTestBehavior.opaque`（默认 `deferToChild`） |
| `@longpress` | `onLongPress` | — |
| `hover-class` / `:active` | 按压反馈组件（透明度/换色的**同值**实现） | **不是**用 InkWell 水波纹顶替 |
| `<slot>` | `child` / `builder` 参数 | — |
| `<wd-popup position="bottom/center">` | `showModalBottomSheet` / `Dialog` | **位置必须对齐**，形态错 = 交互错 |
| `<wd-icon>` | `Icon` / `Image.asset` | 先判字形族（§3.7） |

### 5.2 响应式与状态

| Vue3 | Flutter | 注意 |
|---|---|---|
| `ref(v)`（页面局部） | `State` 字段 + `setState` | `initState` 里勿调 `setState` |
| `ref`（跨页 / store） | Riverpod `Provider` / `StateNotifierProvider` | 常驻 store 要管会话跟随 |
| `computed` | `getter` | 别塞进 `setState` |
| `watch(src, cb)` | 事件处连带调用 / `didUpdateWidget` 比较旧值 | **`watch` 是独立交付物**：先 grep 出来逐个移植 |
| `watchEffect` | `addListener` / 订阅 | 订阅必须释放 |
| `reactive({})` | State 内字段 / 模型类 | — |
| `provide / inject` | `Provider` / `InheritedWidget` / Riverpod | — |
| `defineExpose` | `GlobalKey<State>` / 回调上抛 | 慎用 |

**会话派生字段硬规则**：跨页常驻 store 里派生自会话的字段（当前部门 / 组织、数据范围、币种、租户），
必须列出**会话变化的所有入口**（登录 / 冷启动 / 切换组织 / 退出 / 切数据权限），逐个确认有无写入。
页面 `initState` 里的"为空才写"只是**首帧兜底**，不能当唯一写入点。
判据：**用户不重启 App 能否自动纠正？** 不能就是缺口（表现为"只能重启才生效"）。

### 5.3 生命周期

| Vue3 / uni-app | Flutter | 备注 |
|---|---|---|
| `onBeforeMount` | `initState()` 初始化（**勿 `setState`**） | — |
| `onMounted` | `initState()` 末尾 / `addPostFrameCallback` | 会改状态或发请求的 → **帧后调度**（§9.4） |
| `onBeforeUpdate` | `didUpdateWidget(oldWidget)` | — |
| `onUpdated` | `build()` 每次调用 | — |
| `onBeforeUnmount` / `onUnmounted` | `dispose()` | 释放 controller / Timer / 订阅 / sink |
| `onActivated`（keep-alive） | `AutomaticKeepAliveClientMixin` | `wantKeepAlive => true` + `super.build(context)` |
| `onShow` | `WidgetsBindingObserver.didChangeAppLifecycleState` / 路由返回回调 | 返回刷新时机必须对齐 |
| `onHide` | 同上，`AppLifecycleState.paused` | — |
| `onPullDownRefresh` | `RefreshIndicator`（或品牌指示器） | 品牌视觉优先 |
| `onReachBottom` | `ScrollController` 监听 / 分页状态机 | 别每页手写一遍 |
| `onUnload` | `dispose()` | — |

### 5.4 事件与交互态

- **交互态是交付物**：源里每个 `hover-class` / `:active` / `:disabled` / 加载中，都必须有对应 Flutter 态
  （透明度 / 换色 / 置灰，与源**同值同族**）。这是最容易**整批**漏掉的一类。
- **条件态拆成两件事核对**：① 状态类（`:disabled`）是否生效 ② 修饰类（`:class` 多键）是否命中。
- **修饰类的生效条件要读编译后的 JS**，不要凭模板"看着像"；`wx:if / wx:else` 两分支不许合并。

### 5.5 样式（CSS → Flutter）

| CSS | Flutter | 坑 |
|-----|---------|-----|
| `display:flex` | `Row` / `Column` / `Flex` | — |
| `justify-content: space-between` | `MainAxisAlignment.spaceBetween` | — |
| `align-items: center` | `CrossAxisAlignment.center` | — |
| `gap: N` | **`spacing: N`（≥3.27）**，更早版本用 `SizedBox`/`Gap` | Flutter 没有 `gap` 这个参数名；3.27 起 `Row`/`Column`/`Flex` 提供 `spacing` |
| `display:grid` + `gap` | `Wrap` / `Column` + 精确间隔 | **禁"每侧 g/2 外边距"近似**：grid gap 只在相邻项之间，容器内沿为 0 |
| `flex-wrap:wrap` + 尾部按钮 | **同一个 `Wrap`** | 给 chip 组套 `Expanded(child: Wrap())` = 凭空加 `flex:1`，尾部被推到行尾 |
| `background: linear-gradient` | `BoxDecoration(gradient: LinearGradient)` | 见 §3.3(3)(4) |
| 伪元素 `::before/::after` | `Stack` + `Positioned` / `CustomPaint` | **伪元素不在 wxml 里**，漏了不报错 |
| 负 `margin` | 不能直译（`Container` 的 effectivePadding 含边框占位） | 用 `Transform.translate` / `Stack` 重写 |
| `box-sizing: border-box` | 尺寸含边框 | `1rpx` 一律 `hairline`；高度类核对 content+padding+border |
| 固定高度 + 内距 | `SizedBox(height:)` + `Padding` | 固定高度输入框易"文字贴顶"（`InputDecorator` 高度计算陷阱） |
| 横向滚动区 | 内容区固定宽度 + 区域级裁剪 + 禁滚动恢复 | 内容宽度不固定会互相挤 |
| `opacity` / `rgba` 背景 | `Opacity` / `Color(0xAARRGGBB)` | 低 α 底色优先改不透明等价色 |

### 5.6 网络与 API

| Vue3 / 小程序 | Flutter | 铁律 |
|---|---|---|
| `apiClient.get/post`、`uni.request` | 统一 `ApiClient`（拦截器注入鉴权头） | **禁裸 `Dio(`** 旁路 |
| 端点常量 | 单文件集中（含后端拼写错误**勿修正**） | 页面禁硬编码 URL |
| 响应 `{code,msg,data}` | 通用 `ApiResponse<T>` | 注意 **bare 对象 vs `{data}` 双层包裹**两种形状 |
| 错误处理 | `ApiException` + `friendlyMessage` | 页面只展示友好文案，禁堆栈进 UI |
| 401 / 业务码 401 | `QueuedInterceptor`：单飞刷新 token → 重试原请求一次 | 刷新必须**单飞 + 排队**，否则并发互踢下线 |
| 日志 | debug 下打印 | **脱敏**：password / phone / token / code 一律 `***` |
| 分页 | 状态机：`pageNum` / `noMore` / `loadingMore` | 滚动到底触发，重入守卫 |

### 5.7 导航

| Vue3 / 小程序 | Flutter | 备注 |
|---|---|---|
| `uni.navigateTo` | go_router `push` / `go` | **必须开 `optionURLReflectsImperativeAPIs = true`**（否则 imperative push 不更新 URL，H5 地址栏不动，用户以为"路由没变"） |
| `uni.redirectTo` | `pushReplacement` / `goReplacement` | — |
| `uni.switchTab` | Tab 壳（保持各自栈） | `IndexedStack` 或独立 `Navigator` |
| `uni.navigateBack` | `pop()` | iOS 手势返回由 Navigator 默认提供 |
| 路由参数 query | `state.uri.queryParameters` / 参数直传缓存 | **payload 直传是常见漏项**，漏了表现成"数据没带过来" |
| `pages.json` 注册 | 路由表注册 | 新页必须登记，否则门禁可控 |
| `beforeEach` 守卫 | `redirect` + `refreshListenable` | 会话变化要触发重算 |

### 5.8 uni-app API → Flutter

| uni-app | Flutter |
|---|---|
| `uni.showToast` | 居中 Toast 组件（**重要提示禁贴底 SnackBar**） |
| `uni.showLoading` / `hideLoading` | 品牌 Loading（**禁裸 `CircularProgressIndicator` 当全屏主视觉**） |
| `uni.showModal` | `showDialog` + `AlertDialog`（形态对齐源） |
| `uni.previewImage` | `PageView` + `InteractiveViewer`（图片预览组件） |
| `uni.chooseImage` | `image_picker` |
| `uni.setClipboardData` | `Clipboard` / `clipboard` |
| `uni.scanCode` | `mobile_scanner` |
| `uni.makePhoneCall` | `url_launcher` |
| `uni.setStorage` / `getStorage` | `shared_preferences`（敏感走 secure storage） |
| `uni.getSystemInfoSync` | `device_info_plus` / `MediaQuery` |
| `uni.loadFontFace` | `pubspec` fonts + `ThemeData.fontFamily`（§3.8） |
| `<web-view :src>` | 应用内承载页：H5 用 iframe，移动端用 `webview_flutter`。**禁跳系统浏览器** |

> **iframe 必须先判可嵌入性，再决定要不要禁跳浏览器**：目标页回 `X-Frame-Options: DENY/SAMEORIGIN`
> 或 CSP `frame-ancestors` 时（政企、支付、多数第三方后台默认都设），iframe 区域直接白屏，
> 而且**跨域从 Flutter 侧探测不到**。所以顺序是：
> ① 接入前用响应头确认可嵌入（或由服务端反代剥头）；
> ② 不可嵌入时给**显式降级**（新标签页 / 引导外部浏览器 + 可见提示），
> ③ 产品确实要求"一律不跳浏览器"，就把"只嵌允许嵌入的页面"写成明确约束并登记。
> 留一个无声白屏违反 `capabilities.md` 的降级链要求——最后一条必须是"用户能理解的结果"。

### 5.9 组件库对照（`wd-*` 一类）

| 源组件 | Flutter 载体 |
|---|---|
| `wd-popup` | `showModalBottomSheet` / `showDialog` / 自绘遮罩 |
| `wd-button`（含 `is-small` 内建 padding） | `ElevatedButton` + 显式 `ButtonStyle`（内建值抄**组件库产物的 wxss**） |
| `wd-icon` | `Icon` / `Image.asset` |
| `wd-input` / `wd-textarea` | `TextField` + **显式声明 filled 意图**（§9.3） |
| `wd-picker` / `wd-datetime-picker` | 自建弹窗族：选项 / 日期 / 月 / 区间 / 地区 / 组织 / 规格 |
| `wd-toast` / `wd-message-box` | 居中 Toast / `showDialog` |
| `wd-skeleton` | 骨架组件（**视觉冻结**，勿擅改） |
| `wd-tabs` | `TabBar` + `TabBarView`（对齐源视觉） |
| `wd-badge` / `wd-tag` | `Container` + 圆角 + 语义色（配非颜色信号） |

### 5.10 平台能力矩阵（小程序专属 → 砍/替代）

| 能力 | 处置 |
|---|---|
| `uni.login`（微信登录） | **不适用**：改用后端账号 / 密码 / 验证码接口 + 原生表单；不进 WebView |
| 微信分享 | `fluwx`（App 内）/ `share_plus`（系统分享）；iOS 需配 Universal Link |
| 微信支付 | 按业务决定（不涉及则不迁） |
| 订阅消息 | 不迁 |
| 扫码 | `mobile_scanner` |
| 小程序 webview | 应用内承载页（§5.8 末行） |
| 微信专属 API（getUserProfile 等） | 一律砍；需要用户信息走后端已有接口 |

---

## 目录（本文件含什么 → 定位）

- **5. 映射翻译规则总表**
  - 5.1 结构与指令
  - 5.2 响应式与状态
  - 5.3 生命周期
  - 5.4 事件与交互态
  - 5.5 样式（CSS → Flutter）
  - 5.6 网络与 API
  - 5.7 导航
  - 5.8 uni-app API → Flutter
  - 5.9 组件库对照（wd-* 一类）
  - 5.10 平台能力矩阵（小程序专属 → 砍/替代）

---

