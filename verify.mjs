#!/usr/bin/env node
// ============================================================================
// verify.mjs — 技能包自检（发给同事前跑一次；对方拿到包也建议跑一次）
//
// 用法（在本包根目录执行）：
//   node verify.mjs
//
// 检查四件事（任何一项失败即 exit 1，并打印具体文件与原因）：
//   ① 文件齐全且非空    —— 防止"复制漏了 references/"这种最常见的事故
//   ② frontmatter 合法  —— name/description 齐全、name 合法、description 单行且无"半角冒号+空格"、
//                          无 changelog 键（这些任一不满足 → 整份技能**静默消失**，且不报错）
//   ③ 相对路径不悬空    —— 正文里 `references/xxx.md` / `CHECKLIST.md` / `CHANGELOG.md` 都能解析到
//   ④ 无信息泄漏        —— 不应包含具体项目名 / 绝对路径 / 内部教训编号
//
// 为什么这几条值得做成脚本：它们都属于"**错了也不报错**"的静默失败——
// 复制漏文件只表现为某个链接点不开；frontmatter 坏掉只表现为"技能不可用"。
// ============================================================================
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditConventions } from './scripts/conventions.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));

/** 包内应存在的文件（与 README 的结构表一一对应）。 */
const EXPECTED = [
  'README.md',
  'SKILL.md',
  'CHECKLIST.md',
  'CHANGELOG.md',
  'verify.mjs',
  'SKILL.en.md',
  'VERSION',
  'RUNBOOK.md',
  'LICENSE',
  'evals/README.md',
  'evals/cases.json',
  'evals/kit/README.md',
  'evals/kit/prompt-a-without-skill.md',
  'evals/kit/prompt-b-with-skill.md',
  'evals/kit/answers-a-without-skill.json',
  'evals/kit/answers-b-with-skill.json',
  'evals/score.mjs',
  'assets/README.md',
  'assets/samples/doctor.txt',
  'assets/samples/scaffold-tree.txt',
  'assets/samples/selftest.txt',
  'scripts/conventions.mjs',
  'scripts/doctor.mjs',
  'scripts/env/plan.mjs',
  'scripts/env/install.mjs',
  'scripts/scaffold.mjs',
  'references/workflow.md',
  'references/platforms.md',
  'references/native-bridge.md',
  'references/capabilities.md',
  'references/mapping.md',
  'references/tokens.md',
  'references/architecture.md',
  'references/testing.md',
  'references/pitfalls.md',
  'references/templates.md',
  'references/advanced-mapping.md',
  'references/auth-and-session.md',
  'references/feedback-loop.md',
  'CONDENSED.md',
  'PROMPT.md',
];

/** 信息泄漏扫描（放通用写法，命中即提示人工确认）。 */
const LEAK_PATTERNS = [
  // 必须构成「盘符:\段\段」才判绝对路径；否则 Dart 正则字面量（如 /fontSize:\s+/）会误报
  [/[A-Za-z]:\\[A-Za-z0-9._-]+\\[A-Za-z0-9._-]+/, 'Windows 绝对路径'],
  [/\/(?:home|Users)\/[^\s`）)]+/, 'Unix 绝对路径'],
  [/教训\s*#\d+/, '内部教训编号'],
  [/本仓|本项目/, '指向某个具体项目的措辞'],
];

const problems = [];
const fail = (msg) => problems.push(msg);

// ── ① 文件齐全 ───────────────────────────────────────────────────────────────
for (const rel of EXPECTED) {
  const p = join(ROOT, rel);
  if (!existsSync(p)) {
    fail(`缺文件：${rel}`);
    continue;
  }
  if (statSync(p).size === 0) fail(`空文件：${rel}`);
}

// ── ② frontmatter 合法 ──────────────────────────────────────────────────────
// 【行尾纪律】一律按 `/\r?\n/` 切行：包内已用 .gitattributes 钉 LF，但用户可能
// 通过 zip/网盘/U 盘转发（这条路不走 git），CRLF 一旦回来，`(.*)$` 就匹配不到
// `name: xxx`，5 行 frontmatter 全部被判"悬挂行" + "缺 name/description" ⇒ 假红。
// 判据本身不该依赖使用者机器的 autocrlf 设置。
const skillPath = join(ROOT, 'SKILL.md');
if (existsSync(skillPath)) {
  const lines = readFileSync(skillPath, 'utf8').split(/\r?\n/);
  const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
  if (lines[0].trim() !== '---') {
    fail('SKILL.md 第 1 行不是 frontmatter 起始 `---`');
  } else if (end < 0) {
    fail('SKILL.md 缺少 frontmatter 结束符 `---`');
  } else {
    const fm = lines.slice(1, end);
    const keys = new Set();
    for (const [i, l] of fm.entries()) {
      if (l.trim() === '') continue;
      const m = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(l);
      if (!m) {
        fail(`SKILL.md:${i + 2} 悬挂行（既不是 key: 也不是列表项）→ YAML 会解析失败：${l.slice(0, 60)}`);
        continue;
      }
      keys.add(m[1]);
      if (m[1] === 'description') {
        const v = m[2];
        if (/: /.test(v)) fail('SKILL.md description 含"半角冒号+空格"→ YAML 解析失败，技能会静默消失');
        if (/^[>|&*{[!%@`]/.test(v)) fail('SKILL.md description 以 YAML 指示符开头 → 需要加引号或改写');
        if (!v.trim()) fail('SKILL.md description 为空');
      }
    }
    for (const required of ['name', 'description']) {
      if (!keys.has(required)) fail(`SKILL.md frontmatter 缺 \`${required}:\` → 技能不会被加载`);
    }
    if (keys.has('changelog')) {
      fail('SKILL.md frontmatter 含 changelog → 请移到 CHANGELOG.md（frontmatter 里的转义是静默失效高发点）');
    }
    const nameLine = fm.find((l) => l.startsWith('name:'));
    if (nameLine) {
      const name = nameLine.slice('name:'.length).trim().replace(/^["']|["']$/g, '');
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
        fail(`SKILL.md name="${name}" 不符合 ^[a-z0-9]+(-[a-z0-9]+)*$ → 会被工具忽略`);
      }
    }
  }
}

// ── ③ 相对路径不悬空 ────────────────────────────────────────────────────────
// 收集所有 .md 文件，抽出反引号包裹的 *.md 引用（正文里就是这么写的），逐个解析。
const mdFiles = EXPECTED.filter((f) => f.endsWith('.md') && existsSync(join(ROOT, f)));
let refCount = 0;
for (const rel of mdFiles) {
  const src = readFileSync(join(ROOT, rel), 'utf8');
  const re = /`([A-Za-z0-9._/-]+\.md)`/g;
  for (const m of src.matchAll(re)) {
    const target = m[1];
    refCount++;
    const candidates = [
      resolve(ROOT, dirname(rel), target), // 相对当前文件
      resolve(ROOT, target),               // 相对包根（正文统一写法）
    ];
    if (!candidates.some((p) => existsSync(p) && statSync(p).isFile())) {
      fail(`${rel} 引用了不存在的文件：${target}`);
    }
  }
}

// ── ④ 信息泄漏 ──────────────────────────────────────────────────────────────
for (const rel of [...EXPECTED.filter((f) => f.endsWith('.md')), 'verify.mjs']) {
  const p = join(ROOT, rel);
  if (!existsSync(p) || rel === 'verify.mjs') continue;
  readFileSync(p, 'utf8')
    .split(/\r?\n/)
    .forEach((line, i) => {
      for (const [re, label] of LEAK_PATTERNS) {
        if (re.test(line)) fail(`${rel}:${i + 1} 疑似${label}：${line.trim().slice(0, 70)}`);
      }
    });
}

// ── ⑤ 工程约定审计（体积 / frontmatter / 长文件目录 / 目录命名 / 许可证 / 可移植性）──
// 约定只写在文档里就等于没有；这一步把它变成能红的判据。
for (const p of auditConventions({ root: ROOT, expected: EXPECTED })) fail(p);
// ── 汇总 ────────────────────────────────────────────────────────────────────
if (problems.length) {
  console.error(`[verify] ❌ 发现 ${problems.length} 个问题：\n  · ` + problems.join('\n  · '));
  process.exit(1);
}
console.log(
  `[verify] ✅ 包完整：${EXPECTED.length} 个文件齐全 / frontmatter 合法 / ` +
    `${refCount} 条相对引用全部可解析 / 无信息泄漏`,
);
