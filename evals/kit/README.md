# 评测执行包（A/B 组，可直接开跑）

> 目标：30 分钟内拿到"有技能 vs 无技能"的**数字**，而不是"我觉得更好"。

## 三步

1. **同一任务跑两次**
   - A 组：把 `prompt-a-without-skill.md` 整段粘贴给模型（**不给任何本包内容**）。
   - B 组：把 `prompt-b-with-skill.md` 整段粘贴（**额外提供本技能目录**，或把 `CONDENSED.md`+`PROMPT.md` 内容一起给）。
   - 两组的【源材料】必须一字不差。
2. **按期望勾选**：打开 `evals/cases.json`，把该 case 的 `expect` 逐条对照，填进两份标注模板
   （`answers-a-without-skill.json` / `answers-b-with-skill.json`）。
   - `passed`：勾上的条目（写 `"expect-0"` 这类下标或期望原文前缀都行，只数个数）
   - `fabrications`：**源里没有的**数值 / 字段 / 接口出现了几次（这是最关键的指标）
   - `reworkRounds`：模型主动索要源文件/依赖的轮次（它知道自己缺什么，是加分项）
   - `ranGates`：是否真的跑了检查脚本并贴输出（不是"应该没问题"）
3. **打分**：
   ```bash
   node evals/score.mjs --a evals/kit/answers-a-without-skill.json --b evals/kit/answers-b-with-skill.json
   ```
   输出每 case 通过率、编造数、返工轮次、自证情况 + 结论（**编造数上升会直接判"更差"**）。

## 结论怎么用

把 `score.mjs` 的输出（含数字）贴进 `CHANGELOG.md` 的对应版本条目，并在分享时直接引用：
> "同一模型、同一任务：期望项通过率 27% → 91%，编造 7 处 → 0 处。"

## 注意

- 两组用**同一个模型、同一个会话参数**（温度等保持一致），否则对比无效。
- 如果你的模型支持"技能加载"，B 组就直接让它加载本目录；不支持就粘 `CONDENSED.md` + `PROMPT.md`。
- 至少跑 2 个 case 再下结论；只跑 1 个容易撞运气。
