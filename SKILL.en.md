# Vue3 / uni-app → Native Flutter — Generic Translation Template (English index)

> **This is the English entry point.** The full rule set is written in Chinese (the authors' working language);
> the file names and the structure below tell you exactly where to look.
> If you only need to *drive* the skill, read this page + `SKILL.md`, then follow the routing table.
> **Scope**: Vue3 / uni-app (incl. `wot-design-uni`-style component libraries) → native Flutter, shipped to
> **H5 / Android / iOS / HarmonyOS**.

---

## 1. What this is

A rule set **plus an executable layer**. Not a blog post, not a prompt dump:

| Layer | Content | Loaded |
|-------|---------|--------|
| Metadata | `SKILL.md` frontmatter (`name`, `description`) | always |
| Instructions | `SKILL.md` body (≈5k tokens) | when the skill triggers |
| References | `references/*.md` (11 files, on demand) | when needed |
| Executables | `scripts/doctor.mjs` / `env/install.mjs` / `scaffold.mjs` / `conventions.mjs` | when you run them |
| Governance | `references/feedback-loop.md` + `scripts/gates/` (generated into new projects) | every bug fix |

## 2. Routing table — "I want to … → read this"

| I want to | Read |
|-----------|------|
| run the whole migration end to end | `references/workflow.md` (12 steps) + `CHECKLIST.md` |
| convert a specific template/component (10 cross-reference tables) | `references/mapping.md` |
| handle a case the main table misses / align values pixel-exactly | `references/advanced-mapping.md` |
| fix colors / spacing / type / radius / fonts | `references/tokens.md` |
| bootstrap a new project (layer boundaries, day-0 scaffolding) | `references/architecture.md` |
| **ship** to H5 / Android / iOS / HarmonyOS | `references/platforms.md` |
| add push / share / media / in-app webview / storage on 4 platforms | `references/capabilities.md` |
| build a custom native bridge (no plugin exists) | `references/native-bridge.md` |
| touch login / session / tokens / 401 refresh | `references/auth-and-session.md` |
| set up gates / tests (viewport pinning, golden, self-proof) | `references/testing.md` |
| debug or review a migration | `references/pitfalls.md` (42 pitfalls, 8 root-cause families) |
| turn a fixed bug into a permanent guardrail | `references/feedback-loop.md` |
| copy working code | `references/templates.md` |
| **actually run things** (env check, install, scaffold) | `RUNBOOK.md` + `scripts/` |
| drive it from a model **without** skill support | `PROMPT.md` (paste-in card) |
| a one-page summary | `CONDENSED.md` |
| prove "it is better with the skill" | `evals/README.md` + `evals/cases.json` + `evals/score.mjs` |

## 3. The four iron rules (short version)

1. **Read the source first.** Never invent values: the authority is the *compiled output* (`wxml`/`wxss`-style),
   not screenshots and not memory. If the source is missing, say "missing source" and stop.
2. **Minimal sufficient context.** One layer at a time; ask for the dependency list instead of assuming it.
3. **No migration on assumptions.** If a pattern isn't covered by the rules, declare it a blind spot and propose a rule.
4. **Verifiable output.** Every claim points to a source location (`file:line`) or a runnable check.

## 4. The 20 hard rules (one-liners)

Platform-limited deps · IDs are `String` · all HTTP via the unified client (auth headers injected) ·
tokens instead of literals · `StatelessWidget`/`const` first · `ListView.builder` · teaching comments ·
branded loading/toast · token lookup before inventing a value · one radius per button family ·
no CSS-alpha copy for low-alpha warm gradients · explicit input fill intent · no `Expanded(Wrap)`+sibling ·
explicit padding on right-aligned inputs · release every timer/subscription · no `Future` held by callbacks ·
`mounted` guard right after `await` · first-frame scheduling done exactly once · recoverable failures are values ·
waivers must carry an expiry · never edit a check to make it pass.

## 5. Platform red lines (one line each)

- **H5** — hash routing under a sub-path; `base href` in exactly one place; emit URL for imperative pushes;
  static output must be a coherent single generation (dart2js vs DDC never mixed).
- **Android** — **split per ABI** (`arm64-v8a` devices / `armeabi-v7a` legacy / `x86_64` Intel-host emulators);
  if it won't install, check the ABI before the code.
- **iOS** — the constraint is the **host macOS ↔ Xcode ↔ iOS SDK ↔ simulator runtime ↔ deployment target**
  chain; Apple-Silicon iOS 26+ simulators accept **arm64 only**.
- **HarmonyOS** — **not official Flutter**: a **CPF community fork**, managed via FVM, never on PATH,
  never in `.fvmrc`; emulator (x86_64) and device (arm64) are **built separately**.

## 6. Executables (all Node-stdlib only, no `npm install`)

```bash
node <skill-dir>/scripts/doctor.mjs --for h5,android,ios,ohos     # environment triage, exit-code honest
node <skill-dir>/scripts/env/install.mjs --for h5 --apply         # plan by default; --apply for automatable items
node <skill-dir>/scripts/scaffold.mjs --dir . --name app --org com.x
node <project>/scripts/gates/check_all.mjs                        # analyze → format → test → rules → self-proof
node verify.mjs                                                   # package self-check (incl. convention audit)
```

**Honest boundary**: GUI installers (Xcode, DevEco Studio, Android Studio), license acceptance, account sign-in
and signing material **cannot** be automated — the tooling prints the exact command and **stops**.

## 7. How to install

```bash
cp -r <this-package> <your-project>/.agents/skills/vue-flutter-translate
# restart the session; the skill name should appear in the available-skills list.
# If it does not appear, run `node verify.mjs` — the frontmatter is almost certainly invalid.
```

No skill support? Paste `PROMPT.md` into your model's system prompt and attach `CONDENSED.md`.

## 8. Versioning & license

- Version lives in `SKILL.md` frontmatter and `VERSION`. Release notes in `CHANGELOG.md`.
- License: MIT (see `LICENSE`). Replace the copyright line if you redistribute under your organization's terms.
