#!/usr/bin/env node
// ============================================================================
// scripts/doctor.mjs — 跨平台环境体检（真跑，不猜）
//
// 用法：
//   node scripts/doctor.mjs                       # 检查全部四端依赖
//   node scripts/doctor.mjs --for h5,android      # 只检查指定端
//   node scripts/doctor.mjs --json                # 机器可读（给 AI 或 CI 用）
//   node scripts/doctor.mjs --strict              # 有 fail 即 exit 1（默认 warn 不退出）
//
// 输出三态：
//   ok    = 已装且可用
//   warn  = 装了但版本/路径可疑，或该端在本机不适用（例：Windows 上的 iOS）
//   fail  = 缺（该端需要它）
//
// 为什么要有这个脚本：迁移/构建九成的"莫名其妙失败"是环境问题（SDK 版本、PATH、许可证、
//   模拟器 runtime、NDK 不匹配）。先体检再排代码，能省掉一半冤枉路。
// 设计约束：**只用 Node 标准库**（同事无需 npm install），每条检查带 15s 超时。
// ============================================================================
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import os from 'node:os';
import { COMPONENTS, TARGETS, installFor, platformKey } from './env/plan.mjs';

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const argVal = (f, d) => {
  const i = argv.indexOf(f);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};

const wantTargets = (argVal('--for', TARGETS.join(',')) || '')
  .split(',')
  .map((s) => s.trim())
  .filter((s) => TARGETS.includes(s));
if (!wantTargets.length) {
  console.error(`[doctor] --for 取值非法，应为 ${TARGETS.join('|')} 的组合`);
  process.exit(2);
}
const JSON_OUT = has('--json');
const STRICT = has('--strict');

/** 跑命令，返回 { ok, out }（stderr 也算输出：java -version 就走 stderr） */
function run(cmd, args) {
  try {
    const out = execFileSync(cmd, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 15000,
      shell: process.platform === 'win32', // Windows 上 fvm/flutter 是 .bat/.cmd
    });
    return { ok: true, out: (out || '').trim() };
  } catch (e) {
    const out = `${e.stdout || ''}${e.stderr || ''}`.trim();
    return { ok: false, out };
  }
}

/** 从版本输出里抠出一个像版本的片段 */
function pickVersion(text) {
  const m = /(\d+\.\d+(?:\.\d+)?(?:[-+][\w.]+)?)/.exec(text || '');
  return m ? m[1] : '';
}

const platform = platformKey();
const results = [];

for (const comp of COMPONENTS) {
  const relevant = comp.for.some((t) => wantTargets.includes(t));
  if (!relevant) continue;

  // 与 OS 无关的不适用判定：iOS 相关检查在非 macOS 上给 warn（该端由 Mac 构建）
  // 只有「仅服务 iOS」的组件（xcode / cocoapods）在非 macOS 上降级为 warn；
  // 多端共用组件（fvm / flutter / dart）缺了就是 fail —— 否则会给出「这个端其实不能构建」的假绿。
  const iosOnNonMac = comp.for.every((t) => t === 'ios') && platform !== 'darwin';
  const entry = { id: comp.id, label: comp.label, for: comp.for, status: 'ok', version: '', detail: '', hint: '' };

  if (comp.detect.env) {
    const found = comp.detect.env.map((k) => [k, process.env[k]]).filter(([, v]) => !!v);
    if (found.length) {
      entry.detail = found.map(([k, v]) => `${k}=${v}`).join(' · ');
      // SDK 目录存在性再查一层
      const missingDir = found.filter(([, v]) => !existsSync(v));
      if (missingDir.length) {
        entry.status = 'warn';
        entry.detail += `（目录不存在：${missingDir.map(([k]) => k).join('/')}）`;
      }
    } else {
      entry.status = iosOnNonMac ? 'warn' : 'fail';
      entry.detail = `未设置 ${comp.detect.env.join(' / ')}`;
    }
  } else if (comp.detect.cmd) {
    let r = run(comp.detect.cmd, comp.detect.args);
    // flutter 兜底：fvm 还没装时，若 PATH 上已有 flutter 也要认（否则会误报"没装"）
    if (!r.ok && comp.id === 'flutter') {
      const alt = run('flutter', ['--version']);
      if (alt.ok) {
        r = alt;
        entry.detail = '（未通过 fvm，走的是 PATH 上的 flutter）';
      }
    }
    // 【判据纪律】成功 = **退出码 0** 且（若声明了 expect）输出必须真的含该片段。
    // 曾经踩过的坑：把"YouTube not recognized as a command"这类报错输出当成成功，
    // 因为它里面出现了命令名 —— 这就是"判据假绿"。
    const expectOk = comp.detect.expect ? new RegExp(comp.detect.expect, 'i').test(r.out || '') : true;
    if (r.ok && expectOk) {
      entry.version = pickVersion(r.out);
      entry.detail = ((entry.detail ? entry.detail + ' ｜ ' : '') + (r.out.split('\n')[0] || '')).slice(0, 110);
      if (comp.id === 'flutter' && /ohos/i.test(r.out)) {
        entry.status = 'warn';
        entry.detail += ' ⚠ 检测到 ohos 字样：确认这是官方 SDK，不是 fork（fork 不能做三端构建）';
      }
      if (comp.id === 'ohos-fork' && !/ohos/i.test(r.out)) {
        entry.status = 'fail';
        entry.detail = '已装 fvm，但列表里没有 ohos/cpf-ohos fork';
      }
    } else {
      entry.status = iosOnNonMac ? 'warn' : 'fail';
      const why = r.ok && !expectOk ? `命令成功但输出不含 "${comp.detect.expect}"` : (r.out ? r.out.split('\n')[0].slice(0, 90) : `${comp.detect.cmd} 未找到`);
      entry.detail = why;
    }
  }

  if (entry.status !== 'ok') {
    const plan = installFor(comp, platform);
    entry.hint =
      plan.mode === 'auto'
        ? `可自动安装：node <技能目录>/scripts/env/install.mjs --component ${comp.id} --apply`
        : plan.mode === 'impossible'
          ? `本机无法提供：${plan.steps.join('；')}`
          : `需人工：${plan.steps.join('；')}`;
  }
  if (comp.note) entry.note = comp.note;
  results.push(entry);
}

// 端级汇总：某端的所有依赖是否都 ok
const summary = {};
for (const t of wantTargets) {
  const list = results.filter((r) => r.for.includes(t));
  summary[t] = {
    ok: list.filter((r) => r.status === 'ok').length,
    warn: list.filter((r) => r.status === 'warn').length,
    fail: list.filter((r) => r.status === 'fail').length,
    ready: list.every((r) => r.status !== 'fail'),
  };
}

if (JSON_OUT) {
  console.log(JSON.stringify({ platform, arch: process.arch, release: os.release(), targets: wantTargets, results, summary }, null, 2));
} else {
  const icon = { ok: '✅', warn: '⚠️ ', fail: '❌' };
  console.log(`\n环境体检 · ${platform}/${process.arch} · ${os.release()}`);
  console.log(`目标端：${wantTargets.join(' / ')}\n`);
  for (const r of results) {
    console.log(`${icon[r.status]} ${r.id.padEnd(14)} ${r.label}`);
    if (r.version) console.log(`   ${' '.repeat(16)}版本 ${r.version}${r.detail ? ' ｜ ' + r.detail : ''}`);
    else if (r.detail) console.log(`   ${' '.repeat(16)}${r.detail}`);
    if (r.hint) console.log(`   ${' '.repeat(16)}→ ${r.hint}`);
  }
  console.log('\n── 端就绪度 ──');
  for (const [t, s] of Object.entries(summary)) {
    console.log(`${s.ready ? '✅' : '❌'} ${t.padEnd(8)} ok=${s.ok} warn=${s.warn} fail=${s.fail}`);
  }
  const fails = results.filter((r) => r.status === 'fail');
  console.log(
    fails.length
      ? `\n❌ 共 ${fails.length} 项缺失。按上面的 → 提示逐个补齐，然后**重跑本脚本**自证（不要凭"我记得装过"）。`
      : '\n✅ 所选目标端的必需依赖已齐（warn 项按提示确认后再开工）。',
  );
  console.log('提示：装完任何一项都**重跑** `node <技能目录>/scripts/doctor.mjs`，以脚本输出为准。\n');
}

const failed = results.some((r) => r.status === 'fail');
process.exit(STRICT && failed ? 1 : 0);
