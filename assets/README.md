# assets · 样例产物（不进上下文，供分享/对照用）

本目录放**真实采集的运行输出**，用途有两个：

1. **分享/演示**：不用现场跑命令，直接把输出贴出来（现场网络/权限不可控，输出可复现）；
2. **对照基线**：别人跑出不一样的结果时，可以先比对"预期长什么样"。

| 文件 | 内容 | 怎么重新采集 |
|------|------|-------------|
| `samples/doctor.txt` | `doctor.mjs --for h5,android,ios,ohos` 的真实输出（三态 + 端就绪度） | `node <技能目录>/scripts/doctor.mjs --for h5,android,ios,ohos > samples/doctor.txt` |
| `samples/scaffold-tree.txt` | `scaffold.mjs --dry` 的文件清单 + 真生成后的完整目录树 | `node <技能目录>/scripts/scaffold.mjs --dir /tmp/x --name demo --org com.demo --dry` |
| `samples/selftest.txt` | 生成工程里 `scripts/gates/selftest.mjs` 的输出（**2 阳性 + 2 阴性**全绿） | 在生成工程里 `node scripts/gates/selftest.mjs` |

> 采集机器：Windows（win32/x64）。macOS/Linux 上 `doctor` 的 iOS 行会从 warn 变成实测结果，属正常差异。

**约定**：`assets/` 里的文件**只作产出物/对照**，不需要被读进模型上下文（这也是官方对 `assets/` 的定位：不进上下文）。
采集时注意**脱敏**：不要把本机用户名、内网域名、token 带进样例（本包自检会扫盘符路径与占位符，但不扫这些）。
