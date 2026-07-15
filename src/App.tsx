import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { GameCanvas } from "./game/GameCanvas";
import { catalog } from "./content/catalog";
import { cardList } from "./content/cards";
import { mapList } from "./content/maps";
import { npcList } from "./content/npcs";
import { techniqueList } from "./content/techniques";
import {
  createDemoMatch,
  createNpcCommand,
  resolveAttack,
  seamFactor,
} from "./game/rules";
import type { Point2D, TechniqueDefinition } from "./game/types";

const initialAim: Point2D = { x: 0, z: 0 };

export default function App() {
  const [selectedMapId, setSelectedMapId] = useState(mapList[0].id);
  const [selectedNpcId, setSelectedNpcId] = useState(npcList[0].id);
  const [raiseEnabled, setRaiseEnabled] = useState(true);
  const [selectedTechnique, setSelectedTechnique] =
    useState<TechniqueDefinition["id"]>("point");
  const [selectedCardId, setSelectedCardId] = useState("gold-guardian");
  const [power, setPower] = useState(72);
  const [aim, setAim] = useState<Point2D>(initialAim);
  const [showRules, setShowRules] = useState(false);
  const [state, setState] = useState(() =>
    createDemoMatch(true, selectedNpcId, selectedMapId),
  );

  const map = catalog.maps[state.mapId];
  const npc = catalog.npcs[state.npcId];
  const selectedCard = catalog.cards[selectedCardId];
  const terrainAdvantage = useMemo(() => seamFactor(aim, map), [aim, map]);

  const restart = (
    nextRaise = raiseEnabled,
    nextNpc = selectedNpcId,
    nextMap = selectedMapId,
  ) => {
    setAim(initialAim);
    setSelectedCardId("gold-guardian");
    setState(createDemoMatch(nextRaise, nextNpc, nextMap));
  };

  useEffect(() => {
    if (state.playerHand.includes(selectedCardId)) return;
    setSelectedCardId(state.playerHand[0] ?? "");
  }, [selectedCardId, state.playerHand]);

  useEffect(() => {
    if (state.turn !== "npc") return;
    const timer = window.setTimeout(() => {
      const command = createNpcCommand(state, catalog);
      if (!command) return;
      setState(resolveAttack(state, command, catalog, map).state);
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [map, state]);

  const attack = () => {
    if (state.turn !== "player" || !selectedCardId) return;
    const result = resolveAttack(
      state,
      {
        side: "player",
        techniqueId: selectedTechnique,
        attackCardId: selectedCardId,
        target: aim,
        power: power / 100,
      },
      catalog,
      map,
    );
    setState(result.state);
  };

  const changeMap = (mapId: string) => {
    setSelectedMapId(mapId);
    restart(raiseEnabled, selectedNpcId, mapId);
  };

  const changeNpc = (npcId: string) => {
    setSelectedNpcId(npcId);
    restart(raiseEnabled, npcId, selectedMapId);
  };

  const changeRaise = (enabled: boolean) => {
    setRaiseEnabled(enabled);
    restart(enabled, selectedNpcId, selectedMapId);
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <span className="eyebrow">童年打片 · Web Demo</span>
          <h1>打圆卡</h1>
        </div>
        <div className="topbar-actions">
          <button className="text-button" onClick={() => setShowRules(true)}>
            玩法说明
          </button>
          <button className="text-button" onClick={() => restart()}>
            重新开局
          </button>
        </div>
      </header>

      <section className="game-layout">
        <div className="scene-panel">
          <GameCanvas
            map={map}
            state={state}
            cards={catalog.cards}
            aim={aim}
            onAimChange={setAim}
          />

          <div className="scene-status">
            <span className={`turn-badge turn-${state.turn}`}>
              {state.turn === "player"
                ? "你的回合"
                : state.turn === "npc"
                  ? `${npc.name}思考中`
                  : "对局结束"}
            </span>
            <span>底池 {state.pot.length} 张</span>
            {state.combo > 1 && <span className="combo">连翻 × {state.combo}</span>}
          </div>

          <div className="aim-hint">
            <span>移动鼠标或手指选择落点</span>
            <strong>
              地形机会：
              {terrainAdvantage > 0.6
                ? "砖缝优势"
                : terrainAdvantage > 0.2
                  ? "略有帮助"
                  : "普通地面"}
            </strong>
          </div>
        </div>

        <aside className="control-panel">
          <section className="scoreboard">
            <div>
              <span>你赢得</span>
              <strong>{state.playerWon.length}</strong>
            </div>
            <div className="versus">VS</div>
            <div>
              <span>{npc.name}赢得</span>
              <strong>{state.npcWon.length}</strong>
            </div>
          </section>

          <p className="match-message">{state.message}</p>

          <section className="control-section">
            <div className="section-heading">
              <span>选择手法</span>
              <small>{catalog.techniques[selectedTechnique].description}</small>
            </div>
            <div className="technique-grid">
              {techniqueList.map((technique) => (
                <button
                  key={technique.id}
                  className={selectedTechnique === technique.id ? "selected" : ""}
                  onClick={() => setSelectedTechnique(technique.id)}
                  disabled={state.turn !== "player"}
                >
                  {technique.name}
                </button>
              ))}
            </div>
          </section>

          <section className="control-section">
            <div className="section-heading">
              <span>选择攻击卡</span>
              <small>{raiseEnabled ? "失手后会加入底池" : "失手后自动回手"}</small>
            </div>
            <div className="hand-list">
              {state.playerHand.map((cardId, index) => {
                const card = catalog.cards[cardId];
                return (
                  <button
                    key={`${cardId}-${index}`}
                    className={`hand-card ${selectedCardId === cardId ? "selected" : ""}`}
                    style={{ "--card-color": card.color } as CSSProperties}
                    onClick={() => setSelectedCardId(cardId)}
                    disabled={state.turn !== "player"}
                  >
                    <span>{card.name}</span>
                    <small>打击 {Math.round(card.strike * 100)}</small>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="control-section power-control">
            <div className="section-heading">
              <span>力度</span>
              <strong>{power}%</strong>
            </div>
            <input
              type="range"
              min="35"
              max="100"
              value={power}
              onChange={(event) => setPower(Number(event.target.value))}
              disabled={state.turn !== "player"}
              aria-label="出手力度"
            />
          </section>

          <button
            className="attack-button"
            onClick={state.turn === "finished" ? () => restart() : attack}
            disabled={state.turn === "npc" || (!selectedCard && state.turn !== "finished")}
          >
            {state.turn === "finished"
              ? "再来一局"
              : state.turn === "npc"
                ? "对手出手中…"
                : `用「${catalog.techniques[selectedTechnique].name}」出手`}
          </button>

          <section className="match-settings">
            <label>
              <span>地图</span>
              <select value={selectedMapId} onChange={(e) => changeMap(e.target.value)}>
                {mapList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>对手</span>
              <select value={selectedNpcId} onChange={(e) => changeNpc(e.target.value)}>
                {npcList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.difficulty}
                  </option>
                ))}
              </select>
            </label>
            <label className="toggle-row">
              <span>加注玩法</span>
              <input
                type="checkbox"
                checked={raiseEnabled}
                onChange={(e) => changeRaise(e.target.checked)}
              />
            </label>
          </section>
        </aside>
      </section>

      <footer>
        <span>{map.name} · {map.description}</span>
        <span>卡片内容 {cardList.length} · NPC {npcList.length} · 地图 {mapList.length}</span>
      </footer>

      {showRules && (
        <div className="modal-backdrop" onClick={() => setShowRules(false)}>
          <section className="rules-modal" onClick={(event) => event.stopPropagation()}>
            <button className="close-button" onClick={() => setShowRules(false)}>
              ×
            </button>
            <span className="eyebrow">Demo 规则</span>
            <h2>把底池里的圆卡全部打翻</h2>
            <ol>
              <li>移动准星，优先瞄准圆卡边缘或砖缝。</li>
              <li>选择点、削、拍以及攻击卡和力度。</li>
              <li>成功翻面可收走卡片，并继续出手。</li>
              <li>失手后交换回合；加注模式下攻击卡会留在底池。</li>
              <li>底池清空时，获得卡片更多的一方获胜。</li>
            </ol>
            <button className="attack-button" onClick={() => setShowRules(false)}>
              开始玩
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
