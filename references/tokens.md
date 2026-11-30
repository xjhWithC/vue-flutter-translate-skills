# 设计 token 体系（三层 / 色板与主题 / 暗色 / 密度 / 层级 / 动效 / 棘轮）

> 本文件是「Vue → Flutter 通用翻译模板」技能的分册，**不引用任何具体项目**。
> 章节编号沿用统一编号（§n）；跨分册引用按编号在 `SKILL.md` 的「分册索引」里定位。
> 本文件含：L1-L2-L3 三层模型、命名规则、**两套主题预设的全部 L1 色板**、颜色与渐变全部语义、
> **对比度判据**、rpx→dp 与 4pt 双基准档位表、行高与等宽数字、圆角描边阴影、图标墨迹、字体治理、
> **暗色只改 L2**、**密度三档**、**层级契约**、**动效与 reduce-motion**、**组件库适配层**、新增流程与棘轮脚本。

## 目录

| 节 | 内容 | 什么时候读 |
|----|------|-----------|
| §3.1–3.2 | 三层模型、命名规则 | 建立 token 文件时 |
| §3.3 | 颜色规则（换算 / 渐变角 / 插值空间 / 双层背景 / 阴影 / 状态通道 / **对比度判据**） | 动任何颜色 |
| §3.4 | 间距与尺寸（rpx→dp 全量表 + 4pt 基准的选择规则） | 动间距 |
| §3.5 | 字号与行高、等宽数字 | 动文字 |
| §3.6–3.7 | 圆角描边阴影、图标墨迹 | 动边框与图标 |
| §3.8 | 字体治理 | 接字体 |
| §3.9 | 新增 token 流程 + 棘轮脚本（5 指标） | 要加槽位 / 要接门禁 |
| §3.10 | **色板与两套主题预设**（藏蓝默认 / 红金可切） | 起新工程、定品牌色 |
| §3.11 | **暗色：只改 L2** | 要支持深色模式 |
| §3.12 | **密度三档** | 表格密 / 触控大 |
| §3.13 | **层级契约**（Flutter 没有 z-index） | 弹性层 / 弹窗被挡 |
| §3.14 | **动效**（两档时长 + reduce-motion） | 加动画 |
| §3.15 | **组件库适配层**（让 Material 内建值也走 token） | "改了 token 没生效" |

## 3. 设计 token 体系

### 3.1 三层模型

| 层 | 内容 | 谁能用 |
|----|------|--------|
| **L1 基础量值** | 一个具体数值：`0xFFFE4243`、`8.0`、`12` | **仅 token 文件内部** |
| **L2 语义槽位** | 角色：`bgPage` / `bgCard` / `textPrimary` / `textSecondary` / `hairline` / `brand` | **页面与组件只用这层** |
| **L3 组件级** | 绑定组件库内建值或特定净值的量：`buttonSmallPaddingX`、`tabBarVisibleBlank` | 对应组件专用，**禁止跨组件互抄** |

### 3.2 命名规则

- 按**角色**或**同族语义**命名：`bgPage` / `textPrimary` / `hairline` / `brandSurface`。
- ❌ 按排序号命名：`grey700`（插新档没位置、暗色下必错）。
- ❌ 按外观命名：`darkGrey` / `lightBg`（暗色模式一引入，语义反转）。
- ❌ 按品牌命名：`myBrandRed`（品牌改名即死）。

### 3.3 颜色规则

**(1) 源有常量就必须用 token；本端已有同值 token 也必须用 token。**
新增任何色值前先问两句：① 源里这条色/渐变有常量吗？② 本端有同值 token 吗？两问都否，才允许新增 slot。

**(2) `Color(0xAARRGGBB)` 换算**：

```
CSS  #FE4243              → Color(0xFFFE4243)   // 补 FF = 不透明
CSS  rgba(254,66,67,0.5)  → Color(0x80FE4243)   // 0.5×255≈128 = 0x80
CSS  rgba(254,66,67,0)    → Color(0x00FE4243)   // 同色相透明（禁用 Colors.transparent）
```

**(3) 渐变角度换算（CSS `linear-gradient` → Flutter `LinearGradient`）**：

| CSS | Flutter |
|-----|---------|
| `180deg` | `topCenter → bottomCenter` |
| `90deg` | `centerLeft → centerRight` |
| `135deg` / `155deg` | `topLeft → bottomRight` |
| `to bottom left` | `topRight → bottomLeft` |
| `to left` | `centerRight → centerLeft` |
| `radial-gradient(... at 50% 50%)` | `RadialGradient(center: Alignment.center)` |

**(4) 插值空间差异（最高频的颜色事故）**

CSS 渐变在 **预乘 alpha 的 sRGB** 空间插值，Flutter 的 `Color.lerp` 是**非预乘**的逐通道插值
（ARGB 四个分道各走一遍，透明端点按 `0x00` 参与）。后果：
同一句 `rgba(gold,.06) → #fff`，Flutter 渲出的暖度是源的**数倍**，而且**继续下调 α 几乎无效**
（实测 α=2% 与 6.3% 渲染成同一个色值）。

**改法**：低 α 端点改成**不透明等价色**——不透明时"渲染值 == 写的值"，与插值空间完全无关。
取证方法：截图取色，把目标渲染色写成 `Color(0xFF...)` 常量并登记 token，而不是继续调 α。

**(5) 双层 CSS 背景要拆成两层**

CSS 里 `background` 叠两层（底层渐变 + 上层 veil/strip）时，Flutter 侧用 `Stack` / 嵌套 `DecoratedBox`
拆成两个 token（`xxxBaseGradient` + `xxxVeilGradient`），**不要**试图塞进一个 `LinearGradient`。

**(6) 阴影画在背景之下**

Flutter 的 `boxShadow` 绘制在背景**之下**，半透明背景会让阴影从底色里透出来叠加 ⇒ 实测浓度高于源。
处理：低 α 底色改不透明等价色；必要时把阴影拆到独立的 `DecoratedBox` 层。

**(7) 颜色不是状态的唯一通道**

状态色必须**派生**自状态值（状态 → 语义槽位），并配 ≥1 个非颜色信号（图标 / 文案 / 字形 / 位置）。
"灰度打印后信息丢失"是 bug，不是风格选择。

**(8) 对比度判据（建议做成第 7 条门禁）**

半透明色一律用 `Color(0xAA…)` / `withValues(alpha:)`，但**不要拿它当"低对比文案"**。
对比度要在**最终合成色**上算，阈值照 WCAG：

- 正文 ≥ **4.5:1**；
- 大字号（≥24sp，或 ≥18.66sp 且 `w600` 以上）与图标 / 边框 ≥ **3:1**。

Dart 侧不需要新依赖，`Color.computeLuminance()` 就是相对亮度——**但它忽略 alpha**，
所以必须先 `Color.alphaBlend(fg, bg)` 把前景合成到背景上再算：

```dart
double contrastRatio(Color fg, Color bg) {
  final Color solid = Color.alphaBlend(fg, bg); // ← 少了这行就是假绿
  final double a = solid.computeLuminance();
  final double b = bg.computeLuminance();
  final double hi = a > b ? a : b;
  final double lo = a > b ? b : a;
  return (hi + 0.05) / (lo + 0.05);
}
```

> 反例：`0x80000000` 压在 `#FFFFFF` 上，不合成会算成 **21:1**（远超 AA），
> 实际 alphaBlend 后是 `#7F7F7F`、**约 4.00:1**（不过 4.5 的正文门槛）。
> 半透明次要文字正是最容易被这条漏掉的场景。
> 前提是 `bg` 不透明；`bg` 自己有 alpha 时要逐层合成到最终底色。

**判据**：把"每对（前景槽位 × 背景槽位）"列成用例跑 `flutter test`（脚手架生成的 `test/contrast_test.dart` 就是骨架），
换品牌色时立刻知道"哪里变糊了"，而不是上线后被投诉。

### 3.4 间距与尺寸

**先判源侧单位，再选基准（选错整页会差一半或一倍）**：

| 源侧写的是 | 基准 | 换算 | 典型来源 |
|-----------|------|------|---------|
| `rpx`（750 设计稿） | 750 稿 | `dp = rpx / 2` | uni-app / 小程序 / 移动端 H5 的老工程 |
| `px`（CSS 逻辑像素） | 4pt 栅格 | **1:1 落 dp**（`16px → 16dp`） | PC 后台、按 PC 稿出的 Vue 工程 |

**为什么 px 不能除以 2**：dp 与 CSS px 在"逻辑像素"这一层同义，除以 2 会把整页压扁一半；
反过来把 rpx 当 px 用则整页放大一倍。**这条判错，后面所有对齐工作都是废的。**

**基准 A：750 稿（rpx → dp）**

推荐档位（值可按工程既有约定，**档位数量不要膨胀**）：

| rpx | dp | 建议名 | 典型用途 |
|-----|----|--------|---------|
| 1 | **0.5** | `hairline` | 描边 / 分隔线（`BorderSide` 默认 1.0 = 2rpx，粗一倍，**必须显式传**） |
| 4 | 2 | `xx` | 微小间隙 |
| 6 | 3 | `xxs` | 胶囊 gap（变量表常缺此档，按产物实测登记） |
| 8 | 4 | `xs` | 图标与文字间距 |
| 12 | 6 | `sm` | 列表项内部 |
| 16 | 8 | `md` | 卡片内部 |
| 20 | 10 | `lg` | 模块间 |
| 24 | 12 | `section` | 分区卡片内距 |
| 30 | 15 | `xl` / `pagePaddingX` / `cardPadding` | 页面左右 / 卡片内距 |
| 32 | 16 | `xxl` | 更大一档 |
| 40 | 20 | `xxxl` | 页面级分隔 |
| 48 | 24 | `space4xl` | 页面级大分隔 |
| 56 | 28 | `controlHeightSm` | 小号控件高 |
| 64 | 32 | `controlHeightMd` | 标准控件高 |
| 72 | 36 | `navActionSize` | 导航动作图标 |
| 80 | 40 | `buttonHeightLg` | 主 CTA 高 |
| 88 | 44 | `bottomCtaButtonHeight` | 底部操作栏按钮高 |
| 240 | 120 | `formTextareaHeight` | 多行文本域高 |
| 640 | 320 | `keyboardSafeSpacerHeight` | 键盘安全留白（调用点再叠 safe area） |

**基准 B：4pt 起步 / 8pt 对齐（px → dp）**

| token | 值 | 典型用途 |
|-------|----|---------|
| `s0` | 0 | 显式零值（`EdgeInsets.zero` 也行，但 token 更可读） |
| `s1` | 4 | 图标与文字之间、紧凑内距 |
| `s2` | 8 | 按钮内距、标签间距 |
| `s3` | 12 | 表格 / 列表单元格左右内距 |
| `s4` | 16 | 卡片内距、页面内容内距 |
| `s5` | 20 | 区块之间 |
| `s6` | 24 | 页面区块分隔 |
| `s8` | 32 | 大区块分隔 |
| `s10` | 40 | 空态上下留白 |
| `s12` | 48 | 页面级大留白 |

**档位不要膨胀**：9 档够用。出现"只为这一处"的档，说明该处该重新设计，而不是该加 token。

**换算基准**：750 设计稿（小程序 rpx），`dp = rpx / 2`。
落地以**同屏编译产物的实测比值**为准；禁止只凭公式拍一个数就声称"像素对齐"。

**三条间距纪律**：

1. **同方向多层内距禁"先求和成一个 `Padding`"**：源里同方向多条内距各有归属，必须分层落
   （父 `gap` + 子 `margin` + 自身 `padding` 相加，而不是合成一个数）。
2. **同一条源外边距不许"调用点 + 组件"各写一次**。
3. **零值写法**：用 `EdgeInsets.zero` / `SizedBox.shrink()`，**不要** `all(0)` / `height: 0`。

**高度类 token**：wxss 里写死的 `height`（88rpx / 240rpx / 640rpx …）不是 `$space-*` 档位，
按"用途 + 语义"单列一档并写明换算，调用点只引常量名。

### 3.5 字号与行高

- 禁止页面写裸 `fontSize:` / `fontWeight:`；缺档就补 token。
- **行高是倍数不是像素**：CSS `font-size: 14px; line-height: 20px` → `fontSize: 14, height: 1.4286`；
  不要写 `height: 20`（那是"字号的 20 倍"）。
- CSS 未声明 `line-height` 时用 `height: null`（不要默认 1.0，否则行距被压死）。
- `font-weight: 500` → `FontWeight.w500`；`700` → `w700`。
- **文字样式别焊死颜色**：`AppTextStyles` 只带 `fontSize` / `fontWeight` / `height`，
  颜色由 `ThemeData.textTheme` 从当前调色板注入（页面要改色再 `copyWith(color: context.colors.…)`）。
  写了 `color: 常量` 的 `TextStyle` 在暗色下必然错，而且这类错**只在暗色下出现**。
- **数字必须对齐**：金额、数量、统计列加 `fontFeatures: [FontFeature.tabularFigures()]`
  （等价 CSS `font-variant-numeric: tabular-nums`），否则 1 和 8 宽度不同，同一列数字看起来"在跳"；
  财务列还必须**右对齐 + 小数位固定**。
- **不要用字号当层级**：标题 20 / 副标题 18 / 正文 16 / 说明 15 四档挤在一起是常见错误。
  层级靠**字重 + 颜色 + 间距**，字号最多三档。
- 字号档位跟着源走。源是 PC 的 12/13/14/16/20/24 就照搬六档（移动端正文 14 已是下限，13 在 360dp 宽上与 14 拉不开层级）；
  源是 750 稿字号就按 §3.4 基准 A 换算后再定档。

### 3.6 圆角 / 描边 / 阴影

| 项 | 规则 |
|----|------|
| 圆角 | 源 `border-radius` ÷ 2。**同一"按钮组族"的圆角是常量而不是逐站不同**（如统一 8dp）；只有源明确写 `999rpx` 的胶囊族用胶囊。**两族禁止互抄**（同族不同值被统一是常见误判） |
| 描边 | `1rpx` → `hairline`(0.5)，显式 `width:` |
| 阴影 | 值也进 token；注意 §3.3(6) 的层级问题；`spreadRadius` 别漏 |
| 边框占位 | `DecoratedBox` 的边框**不占布局**（与 CSS `border-box` 相反）⇒ 需要"边框吃掉尺寸"时用 `Container(decoration:)` + 显式核算 |

### 3.7 图标（先判字形族，再谈尺寸）

| 载体 | 特点 | 何时用 |
|------|------|--------|
| `Icon(Icons.x)` | MaterialIcons，**自带内建 padding**，size 相同时视觉上比紧贴图小 | 通用图标 |
| `Image.asset(svg/png)` | 紧贴墨迹 | 设计稿导出的品牌图标 |
| `CustomPaint` | 可控但成本高 | 自绘形状 / 进度 |

**规则**：图标尺寸按**墨迹（实际着墨范围）**换算，不按名义字号；
**载体选错时改 `size` 救不回来**（必须换载体）。
源里一个图标组件若有 6 个变体，目标侧通常是"一个载体 + 参数"，不是 6 个组件。

### 3.8 字体治理

- **全局只允许一个 family**（与源运行时注册的族名**同名同字面**），在 `ThemeData.fontFamily` 全局生效；
  子级 `TextStyle` 只写 `fontSize` / `color`，**不逐处设 `fontFamily`**。
- **禁止新增第二 family**：Flutter Web 会预取 `FontManifest` 中全部 family，双 family 等于双份字体下载。
- **禁 woff / woff2**：Flutter 只吃 sfnt（ttf/otf），需先转换。
- **H5 体积治理**：不按平台换 family；改为构建后把产物内同名 ttf 替换为**子集**（文件名不变）。
- **emoji** 走 `fontFamilyFallback`（不算新增资产）；中文字体通常无 emoji 字形，缺回退会渲豆腐块。
- **机器核对**：把"字体文件字节数 + 哈希 + name 表字段"写进测试；字节变了就必须重新走授权确认流程，
  而不是改文档里的数字。

### 3.9 新增 token 的流程 + 判据脚本

**流程（6 步）**：① 回源变量表 / 组件库产物找真值 → ② 在 token 文件 `grep` 查同值 → ③ 补 slot 并写注释
（用途 + 源出处 `文件:行号` + 换算）→ ④ 跑色/渐变对拍 → ⑤ 跑棘轮 → ⑥ 页面引用语义层。

> ⚠️ 组件库内建样式（如按钮内建 padding）的真值在 **`node_modules` 对应的 wxss** 里，
> **不在页面 wxss**——只读页面产物会把"组件库默认值"误判成"页面值"。

**判据脚本骨架（基线棘轮，可直接粘进任意项目）**：

```js
// scripts/check-tokens.mjs
// 规则：按「文件 × 指标」统计裸值数量，与 baseline.json 比对；任一文件上涨即 exit 1。
// 方向性：只许降。比基线少 = 销账（合法），比基线多 = 违规。
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const BASE = 'scripts/style_token_baseline.json';
const METRICS = {
  rawColor: /Color\(0x[0-9a-fA-F]{8}\)/g,           // 裸色值（含硬编码品牌色）
  rawFontSize: /fontSize:\s*[\d.]+/g,               // 裸字号
  rawRadius: /BorderRadius\.circular\(\s*[\d.]+/g,  // 裸圆角
  rawSpace: /EdgeInsets\.(?:all|symmetric|only|fromLTRB|fromSTEB)\(\s*[\d.]+/g, // 裸间距/内距
  rawDuration: /Duration\(\s*milliseconds:\s*[\d.]+/g, // 裸动效时长
};

const files = (function walk(d, acc = []) {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = `${d}/${e.name}`;
    if (e.isDirectory()) walk(p, acc);
    else if (e.name.endsWith('.dart')) acc.push(p);
  }
  return acc;
})('lib');

const cur = {};
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  for (const [k, re] of Object.entries(METRICS)) {
    const n = (src.match(re) || []).length;
    if (n) cur[`${f}::${k}`] = n;
  }
}

const baseline = JSON.parse(readFileSync(BASE, 'utf8'));
const regress = [];
for (const [key, n] of Object.entries(cur)) {
  const b = baseline[key] ?? 0;
  if (n > b) regress.push(`${key}: ${b} → ${n}`);
}
if (regress.length) {
  console.error('❌ token 棘轮上涨：\n' + regress.join('\n'));
  process.exit(1);
}
if (process.argv.includes('--update-baseline')) writeFileSync(BASE, JSON.stringify(cur, null, 2));
console.log(`✅ token 棘轮通过（${Object.keys(cur).length} 项，无文件上涨）`);
```

**自证（必须有）**：脚本要能被"故意写一个裸色值"弄红（§8.4 B.4 给了自证骨架）。
没有阳性对照的判据 = 不存在的能力——这是本类脚本最常见的失效方式。

**为什么是这 5 个而不是 1 个**：少一个维度，就会有人从没被量的那一维绕过去——色值全走 token 但圆角到处 3/5、
间距全走 token 但动效到处 300ms。这 5 个正好覆盖 §3.10–§3.15 的取值层：颜色（§3.10 / §3.11）、字号（§3.5）、
圆角（§3.6）、间距与密度（§3.4 / §3.12）、动效（§3.14）。
层级（§3.13）**不用计数法**：Flutter 没有 `z-index`，层级错是"树位置错"，靠结构判据（浮层创建点是否集中）而不是数字棘轮。

---

### 3.10 色板与两套主题预设（色板属 L1，切主题只换 L1）

§3.1–§3.9 讲的是"怎么分层、怎么换算"，没回答"填什么值"。缺了取值层，每个工程都会重新发明一套灰：
`#999`、`#F5F5F5`、`rgba(0,0,0,.06)` 到处都是——这也是 §3.9 棘轮最常见的上涨来源。

**两条纪律**：① 色板是 L1，只住在调色板文件里；② 页面与组件只认 L2 槽位，
换主题时**只换 L1 表里的值**，L2 名字与页面代码一行不动。

#### 3.10.1 预设 B（默认）：藏蓝主 · 中国红强调 · 青绿正向（政企 / 教育 / 数据密集）

分工先定，再选色。红金最容易翻车的地方是"主色和强调都在喊"——满屏都在喊就不是强调；
而且数据密集的后台久看会"热"，红同时当主色与危险色还会语义重叠。

| 角色 | 取哪个 | 只用在哪 | 不要用在哪 |
|------|--------|---------|-----------|
| 主色（藏蓝） | `brand = navy-500 #163A5F` | 导航、主按钮、链接、焦点环 | 大面积背景 |
| 强调（中国红） | `accent = red-500 #C8102E` | 当前所在、关键数字、趋势柱、徽标 | 正文、图标默认色 |
| 正向（青绿） | `success = teal-500 #0E7C66` | 达标率、通过、增长 | 与品牌色抢占强调位 |
| 荣誉（金） | `honor = gold-500 #C9A227` | 双高 / 获奖徽标，少量使用 | 正文、大块背景 |
| 危险（深绛红） | `danger = red-700 #7D0A1C` | 删除 / 不可逆操作 | 与 `accent` 同值（会分不清主次） |
| 底（冷灰） | `bgPage = ink-50 #F4F6F9` | 页面底；卡片保持纯白 | 暖白（配藏蓝会显脏） |

L1 全量（逐值可抄）：

```
ink0 #FFFFFF  ink25 #FAFBFC  ink50 #F4F6F9   ink100 #EDF1F5  ink200 #DCE3EB
ink300 #C3CDD9 ink400 #94A3B3 ink500 #5B6A7F ink600 #4A5568 ink700 #334155
ink800 #1E293B ink900 #0F172A

navy100 #E8EEF7 navy400 #2F5C8F navy500 #163A5F navy600 #102C49 navy700 #0B2036

red100 #FBE9EC  red400 #E04B62  red500 #C8102E  red600 #A50D25  red700 #7D0A1C

gold100 #FBF3DC gold400 #D9B44A gold500 #C9A227 gold600 #A9861B

teal100 #E3F3EE teal500 #0E7C66 teal600 #0B6553 amber500 #B26A00 slate500 #64748B
```

> **`ink-500` 是 `#5B6A7F`，不是 `#64748B`**：后者在 `#F4F6F9` 底上实测 **4.40:1**，没过 AA 的 4.5。
> 这条不是口味问题——按 §3.3(8) 的口径，"次要文字看不清"就是 bug。同类色值调整一旦发生，
> **必须同步改 `test/contrast_test.dart` 并重跑**，否则文档和代码会各自说一套。

L2 槽位最小集 ↔ L1 映射（缺一个槽位，页面就会自己发明颜色）：

| L2 槽位 | 取 L1 | L2 槽位 | 取 L1 |
|---------|-------|---------|-------|
| `bgPage` | ink50 | `textPrimary` | ink900 |
| `bgContainer` / `bgElevated` | ink0 | `textRegular` | ink700 |
| `bgMuted` | ink100 | `textSecondary` | ink500 |
| `bgHover` | ink25 | `textDisabled` | ink300 |
| `bgActive` | ink200 | `textInverse` | ink0 |
| `bgAccentSoft` | navy100 | `border` / `borderStrong` | ink200 / ink300 |
| `bgMask` | `rgba(15,23,42,.5)` → `0x8010172A` | `divider` | ink100 |
| `brand` / `brandHover` / `brandActive` | navy500 / navy400 / navy600 | `brandSoft` | navy100 |
| `onBrand`（主色**底上**的字） | ink0（亮色与藏蓝暗色都是白字；红金暗色用 ink900 深字） | — | — |
| `accent` / `accentHover` | red500 / red400 | `accentSoft` | red100 |
| `success` / `warning` / `danger` / `info` | teal500 / amber500 / red700 / slate500 | `focusRing` | navy500 |
| `honor` / `honorSoft` | gold500 / gold100 | `successSoft` | teal100 |

#### 3.10.2 预设 A（可切）：红金主 · 暖白底（节庆 / 党建 / 校园文化）

| 角色 | 取哪个 | 只用在哪 | 不要用在哪 |
|------|--------|---------|-----------|
| 主色（红） | `brand = red-500 #C8102E` | 主按钮、链接、选中文字、焦点环 | 大面积背景（刺眼，且与危险色混淆） |
| 强调（金） | `accent = gold-500 #C9A227` | 当前所在、徽标、等级 / 荣誉、极少量分隔装饰 | 正文、图标默认色、按钮主色 |
| 底（暖白） | `bgPage = #F7F3EF` | 页面底、卡片底 | 纯白满屏（配红会显脏、显冷） |
| 字（墨） | `textPrimary = #1A1512` | 正文与标题 | 纯黑（暖底上过硬） |

中性色**不要用纯灰**：纯灰与红并置会显脏，暖灰才有"纸感"：
`ink0 #FFFFFF · ink50 #F7F3EF · ink100 #F1EAE4 · ink200 #E6DCD3 · ink300 #CFC1B5 · ink500 #7A685C · ink700 #4A3C33 · ink900 #1A1512`

**四条纪律**：① 危险与主色必须拉开明度（`danger = red700`），否则"删除"看起来像主按钮，这是后台最危险的误点来源；
② 金色不用于正文（暖白上小字对比度不足且刺眼）；③ 红色不做大面积背景（会被当成错误页 / 危险区）；
④ 对比度按**最终合成色**算（见 §3.3(8)）。

#### 3.10.3 换主题只换 L1（这条是三层模型唯一的兑现方式）

Dart 里 L1 写成**私有常量**（`_navy500`），页面按语言规则就取不到 ⇒ "页面误用 L1"在编译期判死，
不需要靠 grep 兜底（CSS 变量做不到这一点，私有字段能）。
换蓝灰版只改调色板里的 `_navy…` / `_red…` 取值，L2 槽位名与页面代码零改动。

---

### 3.11 暗色：只改 L2，L1 一律不动

**为什么必须分层**：暗色只该改 L2。页面若直接引用 L1（`Color(0xFF0F172A)`），暗色下就是"文字还是黑的"——
而这类 bug 在亮色模式下**永远测不出来**。

**机制映射（CSS → Dart）**：

| 源侧 | Flutter 侧 |
|------|-----------|
| `:root { --color-*: … }` | `AppPalette.light`（`static const`，一整套 L2 值） |
| `[data-theme="dark"] { --color-*: … }` | `AppPalette.dark`（另一整套 L2 值，L1 不动） |
| `var(--color-brand)` | `context.colors.brand`（`ThemeExtension` 取值） |
| 切主题 = 换 `data-theme` 属性 | 切主题 = `MaterialApp.themeMode` + 换整套 extension 实例 |

**`const` 的代价要提前说清**：Dart 的 `const` 不可变，所以暗色**不是"重定义常量"**，而是"换一整套调色板对象"。
凡是 `const TextStyle(color: 某个常量)` 这种写法，都把亮色调色板焊死在编译期——暗色下必然错。

**暗色不是把亮色调暗**：
- 底不用纯黑（`#000` 在 OLED 上边缘发糊，层级也全失效），用带蓝的深色：`bgPage #0B1220` / `bgContainer #131C2B` / `bgElevated #1A2436`；
- 文字提亮但不要纯白：`textPrimary #EEF2F7`；
- 边框用"中间色"：`border #2B3950`（比底亮、比字暗）；
- 品牌 / 强调色在暗底要提亮一档才可读：藏蓝暗色用 `#3D6DA5`（白字 5.34:1，且与底拉开 3.5:1）、强调用 `red400`；
  **不要直接把亮色的 `brand` 搬进暗色**——`#163A5F` 在深底上只差 2.7:1，按钮会"陷进背景里"；
- 主色**底上**的字要单独一档（`onBrand`）：暗色下 `textInverse` 是深色，拿它当按钮文字会变成"深字压中深蓝"（2.72:1）；
- 阴影在暗色下几乎不可见 ⇒ 加深阴影并少依赖，层级改用 `bgElevated` 表达。

**首屏闪白（两端各一条）**：H5 侧主题判定要在 CSS 加载前完成（`index.html` 里一小段内联脚本读偏好写 `data-theme`）；
Flutter 侧在 `runApp` 前同步读缓存（别 `await` 异步存储再 `runApp`），至少保证首帧前 `themeMode` 已定。

**判据**：暗色 + 亮色各抽 3 个页面看"有没有一块没变"——没变的那块就是漏映射的槽位；
再加机器判据：`test/theme_test.dart` 对两套调色板各跑一遍关键页（golden 两车道见 `references/testing.md`）。

---

### 3.12 密度三档（同一套 token 切三档）

为什么需要密度：财务 / 审计要"看得清"（行高 48），运营 / 客服要"一屏多行"（行高 32）。
用两套页面去实现是灾难；用一组 token 覆盖 L3 才可持续。

| 派生量 | compact | standard | comfortable |
|--------|---------|----------|-------------|
| `controlHeight` | 36 | 44 | 48 |
| `rowHeight` | 40 | 48 | 56 |
| `cellPadY` | `Gap.s1`（4） | `Gap.s2`（8） | `Gap.s3`（12） |
| `pagePad` | `Gap.s3`（12） | `Gap.s4`（16） | `Gap.s6`（24） |

**移动端红线**：触控目标 ≥44dp 是系统级约定（iOS HIG 与 Material 都是 44–48）。
`compact` 的 36dp 只能给**非主操作**（表格行内小图标、标签），主按钮 / 底部 CTA / 导航动作一律 ≥44。
这是与 PC 侧密度表**故意不同**的一处：PC 的 28dp 控件在移动端根本点不中。

**三条纪律**：① 只覆盖**尺寸类** token，不覆盖颜色（否则"暗色 × 密度"的组合会爆炸）；
② 密度挂在主题上（`AppMetrics` extension），页面不许自己判断密度；
③ 切换后不得出现横向滚动 / 溢出（长文本用 `maxLines` + `overflow`，不许压字号去凑）。

**判据**：页面出现 `EdgeInsets.all(12)` / `SizedBox(height: 32)` 这类裸值 → §3.9 的 `rawSpace` 指标抓；
触控尺寸是人工审查项：可点区域 ≥44×44（`IconButton` 默认 48，自绘按钮要显式给 `minimumSize`）。

---

### 3.13 层级契约（Flutter 没有 z-index，必须用"载体"表达）

CSS 用 `z-index` 排层，Flutter 用**绘制顺序 + Overlay**。没有契约时典型症状是"弹窗被挡""Toast 盖不住键盘"。

| 层 | CSS 习惯值 | Flutter 唯一允许的载体 |
|----|-----------|----------------------|
| sticky 吸顶 | 100 | `SliverPersistentHeader(pinned: true)` / 固定的 `AppBar` |
| dropdown 下拉 | 1000 | `MenuAnchor` / `PopupMenuButton` / `DropdownButton` |
| fixed 悬浮 | 1010 | `Scaffold.floatingActionButton` / `Stack` 内固定位 |
| modal 模态 | 1050 | `showDialog` / `showModalBottomSheet`（走 root `Navigator`） |
| message 提示 | 1060 | `ScaffoldMessenger.showSnackBar` 或品牌居中 Toast（root `Overlay`） |
| tooltip 气泡 | 1070 | `Tooltip` / `OverlayEntry` |

**四条纪律**：
1. **不许**拿 `Stack` 子项顺序当层级 hack —— 下次插一个装饰层就全乱；
2. 全局浮层只用 **root** `Overlay` / root `Navigator`（`rootOverlay: true`），否则会被局部 `Scaffold` / `Navigator`
   的裁切吃掉，这是"弹窗只盖住半个屏幕 / 钻进 Tab 里"的根因；
3. `OverlayEntry` 的创建点应当**集中**在组件层，散落即失控（每个页面各插一个，谁也说不清谁在上面）；
4. 遮挡类问题先查"谁在谁的祖先链上"，再谈层级 —— Flutter 里绝大多数"盖不住"是树位置错，不是顺序错。

**判据**：`OverlayEntry(` 的出现位置集中在组件层（人工审查项 / 结构门禁）；
每个全屏浮层都显式传 `rootOverlay: true`；页面里不出现手写层级数字。

---

### 3.14 动效（两档时长 + 一条曲线 + reduce-motion）

| 场景 | 时长 | 曲线 |
|------|------|------|
| 悬停 / 按下 / 图标切换 / 主题与密度切换 | `Motion.fast` 120ms | `Motion.standard` = `Cubic(0.2, 0, 0, 1)` |
| 展开 / 折叠 / 抽屉 / 模态进出 | `Motion.base` 200ms（不超过 250） | standard |
| 列表刷新 / 数据到达 | **不加动效**（高频操作，动效只会拖慢节奏） | — |

**reduce-motion 是硬要求，不是加分项**：系统开了"减少动态效果"后页面必须仍然可用。
Flutter 侧读 `MediaQuery.disableAnimationsOf(context)`（等价 `MediaQuery.of(context).disableAnimations`），
命中就 `duration: Duration.zero`。别让 `AnimationController` 按默认时长硬跑。

**两条纪律**：① 时长走 token，页面不写 `Duration(milliseconds: 300)`（§3.9 的 `rawDuration` 抓）；
② 同一屏 ≥2 个动效时，要能被同一次 `disableAnimations` 一起取消（收敛到一个 helper 里）。

**判据**：测试里开 `FakeAccessibilityFeatures(disableAnimations: true)` 跑关键页，断言不挂起、无动画残留。
（`pumpAndSettle()` 遇无限动画会**永久挂起**，见 `SKILL.md` 版本敏感清单。）

---

### 3.15 组件库适配层（让 Material 内建值也走 token）

**症状**：`ThemeExtension` 里换了品牌色，`FilledButton` 还是默认紫、`TextField` 还是默认描边。
原因不是 token 写错了，而是**只改了自家 token，没映射组件库内建主题**——与 CSS 侧"改了 token，按钮还是默认蓝"同构。

**做法**：`ThemeData` 里逐项映射（一个都不能省）：

| 内建项 | 映射到 |
|--------|--------|
| `colorScheme.primary` / `onPrimary` | `brand` / `textInverse` |
| `colorScheme.secondary` | `accent`（强调不是第二主色，用量要少） |
| `colorScheme.error` | `danger`（注意与 `accent` 拉开，见 §3.10.1） |
| `scaffoldBackgroundColor` / `canvasColor` | `bgPage` |
| `dividerColor` / `dividerTheme` | `divider` + `Radii.hairline` |
| `appBarTheme` / `cardTheme` | `bgContainer` + `border` |
| `inputDecorationTheme.filled` | **显式 `false`**（硬规则：输入框必须声明填充意图） |
| 三种按钮的 `minimumSize` | `metrics.controlHeight`（随密度变） |
| `listTileTheme.dense` | `density == compact` |
| `textTheme` 各级 | `TypeScale` 档位 + 对应文字槽位 |

**顺序与注册约束**：`ThemeExtension` 必须在 `ThemeData.extensions` 里注册，否则
`Theme.of(context).extension<AppColors>()` 返回 `null`，而 `!` 会直接崩——这是"只在某个页面崩"的常见根因。
取值统一走 `context.colors` / `context.metrics` 糖，页面不写 `Theme.of(context).extension<…>()!`。

**判据**：暗色 + 紧凑密度同时开启，抽 3 个页面看"某一块没变"——没变的那块就是漏映射的项；
反向再查一遍：调色板里有槽位从不被 `ThemeData` 引用，也要人工确认是不是漏了。

---

