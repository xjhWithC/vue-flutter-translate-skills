// ============================================================================
// scripts/conventions.mjs — 技能包「工程约定审计」
//
// 为什么要有它：社区/官方对 Agent Skills 有一批硬约定（体积、路径、frontmatter、
// 长文件目录、目录命名、许可证署名）。这些约定**只写在文档里就没有人守**——
// 包括我自己。所以把它们做成可复跑的判据，让 `verify.mjs` 与 CI 都能红。
//
// 用法（库）：
//   import { auditConventions } from './conventions.mjs';
//   const problems = auditConventions({ root, expected });
//
// 判据全部来自公开约定（Anthropic 设计说明 / Claude Code 文档 / 社区最佳实践汇编）：
//   · SKILL.md 正文 ≤500 行、≈tokens ≤5200（官方建议 1500–5000）
//   · name ≤64 且 ^[a-z0-9]+(-[a-z0-9]+)*$；description ≤1024、单行、不含"半角冒号+空格"
//   · references/*.md 超过 100 行必须有「## 目录」
//   · 可执行脚本目录用官方约定 scripts/；若残留旧的 tools/ 目录要报（两条路会让人找不到）
//   · LICENSE 必须真署名（占位符 = 收包方无合法复用依据）
//   · 禁止 Windows 盘符绝对路径（可移植性）
// ============================================================================
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** 粗估 token：中文≈1 字 1 token，其余≈3.5 字符 1 token（保守，用于看量级） */
export function estimateTokens(text) {
  // 【行尾无关】先把 CRLF 归一成 LF 再计数：否则同一份内容在 Windows（CRLF）
  // 上会比 LF 多出"每行 1 个字符"的预算成本（≈60 tokens），把"内容超了"
  // 与"换行是 CRLF"混成一个报错——判据不该依赖使用者机器的换行设置。
  const normalized = text.replace(/\r\n/g, '\n');
  const cjk = (normalized.match(/[\u4e00-\u9fff]/g) || []).length;
  const chars = [...normalized].length;
  return Math.round(cjk + (chars - cjk) / 3.5);
}

/**
 * 审计一个技能包目录。
 * @param {{root: string, expected?: string[]}} opts
 * @returns {string[]} 问题列表（空数组 = 通过）
 */
export function auditConventions({ root, expected = [] }) {
  const problems = [];
  const skillPath = join(root, 'SKILL.md');
  if (!existsSync(skillPath)) return ['SKILL.md 不存在，无法审计'];

  const raw = readFileSync(skillPath, 'utf8');
  // 按 `/\r?\n/` 切行：CRLF 会让 `name:` 这类行匹配不上 frontmatter 正则，
  // 变成"5 条悬挂行 + 缺 name/description"的假红（zip 转发不走 git，.gitattributes 管不到）。
  const lines = raw.split(/\r?\n/);
  const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
  if (end < 0) return ['SKILL.md 缺少 frontmatter 结束符 ---'];

  const fm = lines.slice(1, end);
  const nameVal = (fm.find((l) => l.startsWith('name:')) || '').slice('name:'.length).trim();
  const desc = (fm.find((l) => l.startsWith('description:')) || '').slice('description:'.length).trim();

  // ── frontmatter 约定 ──
  if ([...nameVal].length > 64) problems.push(`name 超 64 字符（${[...nameVal].length}）`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(nameVal)) problems.push(`name="${nameVal}" 不符合 ^[a-z0-9]+(-[a-z0-9]+)*$`);
  if ([...desc].length > 1024) problems.push(`description 超 1024 字符（${[...desc].length}）`);
  if (/: /.test(desc)) problems.push('description 含"半角冒号+空格"→ YAML 会解析失败，技能静默消失');

  // ── 体积约定 ──
  const bodyLines = lines.length - end - 1;
  if (bodyLines > 500) problems.push(`SKILL.md 正文 ${bodyLines} 行 > 500 → 应拆到 references/`);
  const bodyTokens = estimateTokens(raw);
  if (bodyTokens > 5200) problems.push(`SKILL.md ≈${bodyTokens} tokens > 5200（官方建议 1500–5000）→ 常驻加载成本过高`);

  // ── 长分册必须有目录 ──
  for (const rel of expected.filter((f) => f.startsWith('references/') && f.endsWith('.md'))) {
    const p = join(root, rel);
    if (!existsSync(p)) continue;
    const t = readFileSync(p, 'utf8');
    if (t.split(/\r?\n/).length > 100 && !/##\s*目录/.test(t)) {
      problems.push(`${rel} 超过 100 行但没有「## 目录」→ 模型难以按需定位`);
    }
  }

  // ── 分册注册对账：新增一个 references/*.md，必须在"入口三处"都登记 ──
  // 踩过的形态：只加了分册文件、忘了补索引 ⇒ 文件存在但模型永远不读它
  // （判据全绿、能力为零）。三处 = verify 的 EXPECTED / SKILL.md 分册索引 / README 结构表。
  const skillText = raw;
  const readmePath = join(root, 'README.md');
  const readmeText = existsSync(readmePath) ? readFileSync(readmePath, 'utf8') : '';
  for (const rel of expected.filter((f) => f.startsWith('references/') && f.endsWith('.md'))) {
    const base = rel.slice('references/'.length);
    if (!existsSync(join(root, rel))) continue;
    if (!readmeText.includes(base)) {
      problems.push(`${rel} 未登记到 README.md 结构表 → 收包方看不到它`);
    }
    if (!skillText.includes(base)) {
      problems.push(`${rel} 未登记到 SKILL.md 分册索引 → 模型不会按需加载它`);
    }
  }

  // ── 目录约定：用官方 scripts/，旧 tools/ 不许残留（两份并存 = 下一个人找不到） ──
  if (existsSync(join(root, 'tools'))) {
    problems.push('存在旧的 tools/ 目录 → 官方约定是 scripts/；两份并存会让人（和 agent）找错地方');
  }
  if (!/scripts[/]/.test(raw)) {
    problems.push('SKILL.md 未提到 scripts/ 目录 → 可执行层不可发现');
  }

  // ── 版本一致性（frontmatter.version ↔ VERSION 文件）──
  // 踩过：批量替换只改了 SKILL.md 的 version，VERSION 文件没跟上，而没有任何判据能发现。
  const verPath = join(root, 'VERSION');
  if (existsSync(verPath)) {
    const fileVer = readFileSync(verPath, 'utf8').trim();
    const fmVer = (fm.find((l) => l.startsWith('version:')) || '').slice('version:'.length).trim();
    if (!fmVer) {
      problems.push('SKILL.md frontmatter 缺 version:（与 VERSION 文件无法对账）');
    } else if (!fileVer.startsWith(fmVer) && !fmVer.startsWith(fileVer.split('.').slice(0, 2).join('.'))) {
      problems.push(`版本不一致：SKILL.md version=${fmVer}，VERSION 文件=${fileVer}`);
    }
  }

  // ── 许可证 ──
  const licPath = join(root, 'LICENSE');
  if (!existsSync(licPath)) {
    problems.push('缺 LICENSE → 收包方没有合法复用/修改依据');
  } else {
    const lic = readFileSync(licPath, 'utf8');
    if (/请替换|<[^>\n]*(姓名|公司|your name)[^>\n]*>/i.test(lic)) {
      problems.push('LICENSE 仍含占位符（<姓名/公司名>）→ 发人前必须署名');
    }
  }

  // ── 可移植性：禁盘符绝对路径（示例代码里的 Windows 环境变量提示不算） ──
  for (const file of ['SKILL.md', 'RUNBOOK.md', 'README.md', ...expected.filter((f) => f.endsWith('.md'))]) {
    const p = join(root, file);
    if (!existsSync(p)) continue;
    const text = readFileSync(p, 'utf8');
    const m = /[A-Za-z]:\\[A-Za-z0-9._-]+\\[A-Za-z0-9._-]+/.exec(text);
    if (m) problems.push(`${file} 含盘符绝对路径（${m[0]}）→ 换机器即失效，改用相对路径`);
  }

  return problems;
}
