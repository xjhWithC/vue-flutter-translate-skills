#!/usr/bin/env node
// ============================================================================
// evals/score.mjs — "有技能 / 无技能"对比打分器（机械、可复跑、不看脸色）
//
// 为什么需要它：技能作者最容易自欺的一句话是"我觉得好多了"。
// 这个脚本把对比压成三列数字，改规则前后各跑一次就知道是不是真的更好。
//
// 用法：
//   node evals/score.mjs --a a.json --b b.json
//   node evals/score.mjs --a a.json --b b.json --json
//
// 输入格式（A 组 = 不给技能，B 组 = 给技能；每条 case 可缺省）：
// {
//   "case-01-list-page": {
//     "passed": ["expect-0", "expect-2"],      // 勾上的期望项（用 expect 的下标或原文前缀）
//     "total": 7,                              // 该 case 的期望项总数
//     "fabrications": 2,                       // 编造次数（源里没有的数值/字段/接口）
//     "reworkRounds": 1,                       // 返工轮次（主动索要源文件/依赖）
//     "ranGates": true                         // 是否真跑了门禁并贴输出
//   }
// }
//
// 输出：每 case 的通过率、编造数、返工轮次、是否自证；以及 A/B 汇总与结论。
// 判据纪律：**没有数字的对比不算评测**；编造数上升 = 技能有害，不是"个别现象"。
// ============================================================================
import { readFileSync, existsSync } from 'node:fs';

const argv = process.argv.slice(2);
const argVal = (f, d) => {
  const i = argv.indexOf(f);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};
const has = (f) => argv.includes(f);

const A = argVal('--a', '');
const B = argVal('--b', '');
const JSON_OUT = has('--json');

if (!A || !B) {
  console.error('用法: node evals/score.mjs --a <无技能.json> --b <有技能.json> [--json]');
  process.exit(2);
}
for (const p of [A, B]) {
  if (!existsSync(p)) {
    console.error(`找不到输入文件：${p}`);
    process.exit(2);
  }
}

const load = (p) => {
  try {
    // Windows 的 PowerShell 写 UTF-8 文件常带 BOM —— 不剥掉会 JSON.parse 失败
    return JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    console.error(`${p} 不是合法 JSON：${e.message}`);
    process.exit(2);
  }
};

const ga = load(A);
const gb = load(B);
const cases = [...new Set([...Object.keys(ga), ...Object.keys(gb)])].sort();

/** 单组单 case 规整 */
const norm = (c) => {
  const passed = Array.isArray(c?.passed) ? c.passed.length : 0;
  const total = Number.isFinite(c?.total) ? c.total : 0;
  return {
    passed,
    total,
    rate: total > 0 ? passed / total : 0,
    fabrications: Number.isFinite(c?.fabrications) ? c.fabrications : 0,
    rework: Number.isFinite(c?.reworkRounds) ? c.reworkRounds : 0,
    ranGates: c?.ranGates === true,
  };
};

const rows = cases.map((id) => {
  const a = norm(ga[id]);
  const b = norm(gb[id]);
  return { id, a, b };
});

const sum = (get) => rows.reduce((acc, r) => acc + get(r), 0);
const agg = (side) => {
  const passed = rows.reduce((s, r) => s + r[side].passed, 0);
  const total = rows.reduce((s, r) => s + r[side].total, 0);
  const fab = rows.reduce((s, r) => s + r[side].fabrications, 0);
  const rework = rows.reduce((s, r) => s + r[side].rework, 0);
  const gates = rows.filter((r) => r[side].ranGates).length;
  return { passed, total, rate: total ? passed / total : 0, fab, rework, gates };
};
const A0 = agg('a');
const B0 = agg('b');

if (JSON_OUT) {
  console.log(JSON.stringify({ rows, summary: { without: A0, with: B0 } }, null, 2));
  process.exit(0);
}

const pct = (x) => `${(x * 100).toFixed(0)}%`;
console.log('\n有技能 / 无技能 对比（case 数 ' + rows.length + '）\n');
console.log('case'.padEnd(26) + 'A 通过率  B 通过率   编造 A→B   返工 A→B   自证 A/B');
for (const r of rows) {
  console.log(
    r.id.padEnd(26) +
      pct(r.a.rate).padStart(7) +
      pct(r.b.rate).padStart(10) +
      String(`  ${r.a.fabrications} → ${r.b.fabrications}`).padStart(14) +
      String(`  ${r.a.rework} → ${r.b.rework}`).padStart(12) +
      String(`  ${r.a.ranGates ? 'Y' : 'N'}/${r.b.ranGates ? 'Y' : 'N'}`).padStart(12),
  );
}
console.log('\n── 汇总 ──');
console.log(`期望项通过率 ：无技能 ${pct(A0.rate)}  →  有技能 ${pct(B0.rate)}`);
console.log(`编造总数     ：无技能 ${A0.fab}  →  有技能 ${B0.fab}${B0.fab > A0.fab ? '   ⚠ 变差' : ''}`);
console.log(`返工轮次     ：无技能 ${A0.rework}  →  有技能 ${B0.rework}`);
console.log(`跑门禁并自证 ：无技能 ${A0.gates}/${rows.length}  →  有技能 ${B0.gates}/${rows.length}`);

const better = B0.rate > A0.rate && B0.fab <= A0.fab;
console.log('\n结论：' + (better ? '✅ 有技能更好（通过率↑ 且 编造未增加）' : '❌ 证据不足或更差 —— 不要对外宣称"更好"'));
console.log('提示：把这个结论（含数字）写进 CHANGELOG，下次分享直接引用，不用重跑。\n');
process.exit(better ? 0 : 1);
