#!/usr/bin/env node
// ============================================================================
// scripts/env/install.mjs — 按当前电脑系统，装/补齐开发环境（能自动的自动，不能的停下来给人）
//
// 用法：
//   node scripts/env/install.mjs                      # 只打印计划（默认，安全）
//   node scripts/env/install.mjs --for h5,android     # 只处理指定端
//   node scripts/env/install.mjs --apply              # 真正执行 auto 项（manual 项仍然只打印）
//   node scripts/env/install.mjs --component fvm --apply
//
// 重要（别把这脚本当"一键装好一切"）：
//   auto      = 包管理器可幂等安装（node / git / fvm / flutter / jdk / cocoapods / 鸿蒙 fork）
//   manual    = **必须人做**：GUI 安装（Xcode / DevEco / Android Studio）、许可证接受、账号登录
//   impossible= 本机做不到（例：Windows 上构建 iOS）
// 脚本对 manual / impossible **只输出精确命令与链接，然后停**——假装自动化这些是不诚实的。
// ============================================================================
import { execFileSync } from 'node:child_process';
import { COMPONENTS, TARGETS, installFor, platformKey } from './plan.mjs';

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const argVal = (f, d) => {
  const i = argv.indexOf(f);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};

const APPLY = has('--apply');
const platform = platformKey();
const targets = (argVal('--for', TARGETS.join(',')) || '')
  .split(',')
  .map((s) => s.trim())
  .filter((s) => TARGETS.includes(s));
const only = argVal('--component', '');
if (!targets.length) {
  console.error(`[install] --for 取值非法，应为 ${TARGETS.join('|')} 的组合`);
  process.exit(2);
}

const selected = COMPONENTS.filter(
  (c) => c.for.some((t) => targets.includes(t)) && (!only || c.id === only),
);
if (!selected.length) {
  console.error('[install] 没有匹配的组件');
  process.exit(2);
}

const run = (cmd, args) => {
  try {
    execFileSync(cmd, args, { stdio: 'inherit', shell: platform === 'win32' });
    return true;
  } catch {
    return false;
  }
};

console.log(`\n平台：${platform} ｜ 目标端：${targets.join(' / ')} ｜ 模式：${APPLY ? '执行（--apply）' : '仅计划'}\n`);

const todo = [];
for (const c of selected) {
  const plan = installFor(c, platform);
  const tag = plan.mode === 'auto' ? (APPLY ? '执行' : '待执行') : plan.mode === 'impossible' ? '本机不可行' : '需人工';
  console.log(`── ${c.id} · ${c.label} ［${tag}］`);
  if (plan.mode === 'auto') {
    const cmdline = [plan.cmd, ...plan.args].join(' ');
    console.log(`   命令：${cmdline}`);
    if (APPLY) {
      const ok = run(plan.cmd, plan.args);
      console.log(ok ? '   ✅ 命令返回成功' : '   ❌ 命令失败（看上面输出；可能是权限/包管理器缺失）');
      if (!ok) todo.push({ id: c.id, reason: '安装命令失败', verify: c.verify });
    } else {
      todo.push({ id: c.id, reason: '尚未执行', verify: c.verify });
    }
  } else {
    for (const s of plan.steps ?? []) console.log(`   · ${s}`);
    todo.push({ id: c.id, reason: plan.mode === 'impossible' ? '本机不可行' : '需人工完成', verify: c.verify });
  }
  if (c.followUp?.length) for (const f of c.followUp) console.log(`   后续：${f}`);
  if (c.note) console.log(`   注意：${c.note}`);
  console.log(`   自证：${c.verify}`);
  console.log('');
}

console.log('── 收尾 ──');
console.log('1) 重跑体检，以脚本输出为准（不要凭"我记得装过"）：');
console.log('     node scripts/doctor.mjs --for ' + targets.join(','));
console.log('2) 还有待办项时，doctor 会给每项精确提示；补齐后再跑一次。');
if (todo.length) {
  console.log(`3) 当前待办 ${todo.length} 项：`);
  for (const t of todo) console.log(`   · ${t.id}（${t.reason}）→ ${t.verify}`);
}
console.log('');
process.exit(0);
