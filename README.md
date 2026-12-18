# 森林保卫战 · 天气守护者

一场雷雨过后，栗芽家的汤锅里多了一条鱼。去微光溪谷找两根原木补屋顶，顺路看看溪边的铃花为什么不肯开。

## 换设备继续

直接试玩可以下载仓库并解压，然后用浏览器打开 [dist/Forest-Adventure.html](dist/Forest-Adventure.html)。它包含画面、音乐和关卡，断网也能玩。原设备的浏览器存档不会随仓库同步。

继续开发可在新设备上安装 Node.js 22 和 Git，执行以下命令。

```sh
git clone https://github.com/theming028/forest-adventure.git
cd forest-adventure
npm ci
npm run dev
```

打开终端显示的地址，在右上角点全屏，或按 `Alt + Enter`。同一快捷键可以退出全屏。浏览器不支持全屏时，游戏仍会占满当前窗口。

## 第一次出门

| 操作 | 键盘 |
| --- | --- |
| 左右移动 | A、D 或方向键 |
| 跳跃 | 空格，按住可跳得更高 |
| 采木 | 靠近树桩按 E |
| 天气铃 | Q，每次消耗一格能量 |
| 挥剑与翻滚 | J、K |
| 暂停 | P 或 Esc |

在第一朵铃花旁摇铃，跳上展开的花瓣，再从花上跳到木台。高处有年轮木，也可以走地面。通关后回家，修过的屋顶会增加一颗心。

## 构建与检查

- `npm run build` 生成网站和可单独打开的 `dist/Forest-Adventure.html`。进度存放在当前浏览器里。更换访问地址或改用离线文件后，进度可能分开保存。
- `npm test` 从新存档模拟五章二十关，随后执行构建和浏览器检查。`npm run smoke` 只执行后两步。测试默认使用 macOS 的 Google Chrome，可通过 `CHROME_PATH` 指定本机 Chrome 或 Chromium 可执行文件。
- 在测试地址后加 `?manual=1` 可暂停实时时钟。通过 `window.game.press('KeyQ')`、`window.game.hold('KeyD', true)` 和 `window.game.step(60)` 驱动游戏。正式入口默认不挂载调试接口。

开发记录见[玩法简报](design/game-brief.md)和[测试说明](docs/studio-review.md)。


## 当前进度

全屏版已包含五章二十关、七种天气、蘑菇屋修缮和每日挑战。最新一轮调整了树冠接缝、竖屏小屋布局、高跳镜头与全屏退出测试。下一次开发可以先读[试玩与开发记录](docs/studio-review.md)，再看[实机截图](artifacts/)。

源码在 `src/`，其中 `render/` 绘制角色和场景，`sim/` 管理关卡与战斗，`data/content.ts` 保存剧情和数值。`src/ui/` 与 `src/viewport.css` 负责菜单和全屏布局。离线打包脚本在 `scripts/offline.mjs`。运行 `npm test` 会重建 `dist/` 并刷新 `artifacts/` 的截图，提交时请核对生成文件的变动。
