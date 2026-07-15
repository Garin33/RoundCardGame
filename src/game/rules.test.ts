import { describe, expect, it } from "vitest";
import { catalog } from "../content/catalog";
import { createDemoMatch, resolveAttack, seamFactor } from "./rules";

describe("round card rules", () => {
  it("replays the same command deterministically", () => {
    const state = createDemoMatch(true, "xiaohu", "old-courtyard", 123456);
    const command = {
      side: "player" as const,
      techniqueId: "slap" as const,
      attackCardId: "gold-guardian",
      target: { x: 0, z: 0 },
      power: 0.75,
    };

    const first = resolveAttack(
      state,
      command,
      catalog,
      catalog.maps[state.mapId],
    );
    const replay = resolveAttack(
      state,
      command,
      catalog,
      catalog.maps[state.mapId],
    );

    expect(replay.flippedIds).toEqual(first.flippedIds);
    expect(replay.state.seed).toBe(first.state.seed);
    expect(state.pot).toHaveLength(4);
  });

  it("gives positions near a tile seam an advantage", () => {
    const map = catalog.maps["old-courtyard"];

    expect(seamFactor({ x: 0, z: 0 }, map)).toBeGreaterThan(
      seamFactor({ x: 1, z: 1 }, map),
    );
  });

  it("keeps the attack card in hand when raising is disabled", () => {
    const state = createDemoMatch(false, "xiaohu", "old-courtyard", 7);
    const result = resolveAttack(
      state,
      {
        side: "player",
        techniqueId: "point",
        attackCardId: "gold-guardian",
        target: { x: 3.7, z: 3.7 },
        power: 0.35,
      },
      catalog,
      catalog.maps[state.mapId],
    );

    expect(result.flippedIds).toHaveLength(0);
    expect(result.state.playerHand).toContain("gold-guardian");
    expect(result.state.pot).toHaveLength(4);
    expect(result.state.turn).toBe("npc");
  });
});
