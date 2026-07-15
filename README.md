# 打圆卡

一款可以在桌面和手机浏览器游玩的童年打圆卡 PVE Demo。

## 当前 Demo

- 第一人称低视角 3D 地砖场景。
- 点、削、拍三种手法。
- 加注和非加注玩法。
- 成功翻面后连续出手，失手后交换回合。
- 三名可配置 NPC、两张地图和六种圆卡。
- 响应式桌面与手机界面。
- 确定性规则结算，可为回放和未来 PVP 复用。

## 本地运行

需要 Node.js LTS。

```bash
npm install
npm run dev
```

构建与测试：

```bash
npm test
npm run build
npm run preview
```

## 内容扩展

内容与对局逻辑分离，不需要修改 3D 场景即可增加内容：

- 圆卡：在 `src/content/cards.ts` 增加 `CardDefinition`。
- NPC：在 `src/content/npcs.ts` 增加 `NpcDefinition`。
- 地图：在 `src/content/maps.ts` 增加 `MapDefinition`。
- 手法：在 `src/content/techniques.ts` 增加 `TechniqueDefinition`，并按需扩展手法 ID。

所有内容通过 `src/content/catalog.ts` 注册。规则层位于 `src/game/rules.ts`，不依赖 Babylon.js，可在未来服务端复用。

## 项目结构

```text
src/
  content/          卡片、NPC、地图和手法配置
  game/
    types.ts        可扩展的数据协议
    rules.ts        确定性对局结算
    GameCanvas.tsx  Babylon.js 3D 表现
  App.tsx           对局流程与界面
```

详细策划参见 [圆卡游戏策划与技术方案.md](./圆卡游戏策划与技术方案.md)。

## 部署

构建并发布到 GitHub Pages 的 `gh-pages` 分支：

```bash
npm run deploy
```
