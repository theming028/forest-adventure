# 试玩与开发记录

参照 [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios/tree/abc0de79d6ceb0b5d7aa693945849b3937afbe6a) 的 Web 项目流程。保留原有 TypeScript、Vite、Canvas 2D 和固定步长模拟。只采用设计和测试约定，运行游戏无需 Claude 环境。

| 参考 | 本项目的落点 | 检查方法 |
| --- | --- | --- |
| `game-brief` 与 `puzzle-platformer` | 在平地演示铃花，第二次把它放在战斗后的路段，花台作可选奖励 | `tests/journey.test.mjs` 用按键走两次高路，确认拿齐两根年轮木。`tests/campaign.test.mjs` 另走低路 |
| Web `GameHook` | `?manual=1` 下提供 `scene`、`state`、`press`、`hold` 和 `step` | `tests/smoke.mjs` 同时检查正常入口的实时移动、暂停、触控与单文件离线读档 |
| Web 项目识别 | `project.yaml` 和 `package.json` 给出开发、打包与测试命令 | 上游的 `web-detect.sh` 能识别源码目录、测试文件与入口。测试由 Node 脚本执行 |
| 关卡评审 | 以玩家脚底计算出生高度。首领普通受击保留行动，眩晕后恢复 | 所有关卡检查落地后静置，单独检查失足、首领受击与每日重试 |

## 已知边界

整轮模拟读取敌人位置与平台边缘，按固定策略花费实得原木。它能发现过不去的缺口和解锁错误，不能代表真人难度。这条路线在第四章末修满小屋，五场首领战各约 6 至 8 秒。下一轮请重点观察玩家能否在没有讲解时认出蓄力图标，是否有时间看到第二种攻击。首关单独编排，其余普通关仍共用部分地形段。

浏览器自动化使用独立配置运行。场景定位、异常恢复、指定天气和结局分支使用测试入口，首关按键路线没有传送或额外资源。移动端检查采用浏览器模拟，真机帧率、手柄和首次玩家体验仍需单独验证。
