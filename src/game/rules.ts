import type {
  AttackCommand,
  AttackResult,
  ContentCatalog,
  MapDefinition,
  MatchState,
  Point2D,
  PotCard,
  Side,
} from "./types";

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const distance = (a: Point2D, b: Point2D) =>
  Math.hypot(a.x - b.x, a.z - b.z);

function nextRandom(seed: number) {
  const nextSeed = (seed * 1664525 + 1013904223) >>> 0;
  return { seed: nextSeed, value: nextSeed / 4294967296 };
}

export function seamFactor(position: Point2D, map: MapDefinition) {
  const axisFactor = (value: number) => {
    const shifted = value + map.size / 2;
    const withinTile = ((shifted % map.tileSize) + map.tileSize) % map.tileSize;
    const distanceToSeam = Math.min(withinTile, map.tileSize - withinTile);
    return 1 - clamp(distanceToSeam / (map.seamWidth * 4), 0, 1);
  };

  return Math.max(axisFactor(position.x), axisFactor(position.z));
}

export function createDemoMatch(
  raiseEnabled: boolean,
  npcId = "xiaohu",
  mapId = "old-courtyard",
  seed = Date.now() >>> 0,
): MatchState {
  const pot: PotCard[] = [
    {
      instanceId: "pot-player-1",
      cardId: "red-tiger",
      originalOwner: "player",
      position: { x: -0.75, z: 0.3 },
      rotation: 0.28,
    },
    {
      instanceId: "pot-player-2",
      cardId: "blue-swallow",
      originalOwner: "player",
      position: { x: 0.55, z: 0.62 },
      rotation: -0.43,
    },
    {
      instanceId: "pot-npc-1",
      cardId: "jade-dragon",
      originalOwner: "npc",
      position: { x: -0.1, z: -0.52 },
      rotation: 0.9,
    },
    {
      instanceId: "pot-npc-2",
      cardId: "ink-monkey",
      originalOwner: "npc",
      position: { x: 0.92, z: -0.45 },
      rotation: -0.18,
    },
  ];

  return {
    mapId,
    npcId,
    turn: "player",
    pot,
    playerHand: ["gold-guardian", "paper-rocket", "red-tiger"],
    npcHand: ["jade-dragon", "blue-swallow", "ink-monkey"],
    playerWon: [],
    npcWon: [],
    raiseEnabled,
    combo: 0,
    misses: 0,
    seed,
    message: "轮到你了：瞄准圆卡或砖缝，选择手法后出手。",
  };
}

function handForSide(state: MatchState, side: Side) {
  return side === "player" ? state.playerHand : state.npcHand;
}

export function resolveAttack(
  state: MatchState,
  command: AttackCommand,
  catalog: ContentCatalog,
  map: MapDefinition,
): AttackResult {
  if (state.turn === "finished" || state.turn !== command.side) {
    return { state, flippedIds: [], chanceByCard: {} };
  }

  const attackCard = catalog.cards[command.attackCardId];
  const technique = catalog.techniques[command.techniqueId];
  const npcName = catalog.npcs[state.npcId]?.name ?? "对手";
  const hand = handForSide(state, command.side);

  if (!attackCard || !technique || !hand.includes(command.attackCardId)) {
    return {
      state: { ...state, message: "当前攻击卡或手法不可用。" },
      flippedIds: [],
      chanceByCard: {},
    };
  }

  let seed = state.seed;
  const flippedIds: string[] = [];
  const chanceByCard: Record<string, number> = {};

  for (const potCard of state.pot) {
    const targetDistance = distance(command.target, potCard.position);
    if (targetDistance > technique.radius) continue;

    const targetCard = catalog.cards[potCard.cardId];
    const terrainHelp = seamFactor(potCard.position, map);
    const centerPenalty = (targetDistance / technique.radius) * 0.16;
    const acceleration = Math.min(state.misses * 0.025, 0.18);
    const chance = clamp(
      technique.baseChance +
        command.power * 0.25 +
        attackCard.strike * 0.16 +
        terrainHelp * technique.seamAffinity +
        (1 - map.friction) * 0.08 +
        acceleration -
        targetCard.stability * 0.24 -
        centerPenalty,
      0.05,
      0.92,
    );

    const random = nextRandom(seed);
    seed = random.seed;
    chanceByCard[potCard.instanceId] = chance;
    if (random.value < chance) flippedIds.push(potCard.instanceId);
  }

  const flippedSet = new Set(flippedIds);
  const wonCardIds = state.pot
    .filter((card) => flippedSet.has(card.instanceId))
    .map((card) => card.cardId);
  let pot = state.pot.filter((card) => !flippedSet.has(card.instanceId));
  let playerHand = [...state.playerHand];
  let npcHand = [...state.npcHand];
  const playerWon = [...state.playerWon];
  const npcWon = [...state.npcWon];
  const succeeded = flippedIds.length > 0;

  if (succeeded) {
    (command.side === "player" ? playerWon : npcWon).push(...wonCardIds);
  } else if (state.raiseEnabled) {
    const activeHand = command.side === "player" ? playerHand : npcHand;
    const cardIndex = activeHand.indexOf(command.attackCardId);
    activeHand.splice(cardIndex, 1);
    pot = [
      ...pot,
      {
        instanceId: `stake-${command.side}-${seed}`,
        cardId: command.attackCardId,
        originalOwner: command.side,
        position: {
          x: clamp(command.target.x, -map.size / 2 + 0.4, map.size / 2 - 0.4),
          z: clamp(command.target.z, -map.size / 2 + 0.4, map.size / 2 - 0.4),
        },
        rotation: (seed % 628) / 100,
      },
    ];
  }

  const nextTurn: Side = succeeded
    ? command.side
    : command.side === "player"
      ? "npc"
      : "player";
  const nextHand = nextTurn === "player" ? playerHand : npcHand;
  const finished = pot.length === 0 || nextHand.length === 0;
  const winner =
    playerWon.length === npcWon.length
      ? "平局"
      : playerWon.length > npcWon.length
        ? "你赢了"
        : `${npcName}赢了`;

  return {
    state: {
      ...state,
      turn: finished ? "finished" : nextTurn,
      pot,
      playerHand,
      npcHand,
      playerWon,
      npcWon,
      combo: succeeded ? state.combo + 1 : 0,
      misses: succeeded ? 0 : state.misses + 1,
      seed,
      message: finished
        ? `底池对局结束，${winner}！`
        : succeeded
          ? `${command.side === "player" ? "你" : npcName}翻中了 ${flippedIds.length} 张，可以继续出手！`
          : `${command.side === "player" ? "你" : npcName}没有翻中，交换回合。${state.raiseEnabled ? "攻击卡已加入底池。" : ""}`,
    },
    flippedIds,
    chanceByCard,
    attackPosition: command.target,
  };
}

export function createNpcCommand(
  state: MatchState,
  catalog: ContentCatalog,
): AttackCommand | null {
  const npc = catalog.npcs[state.npcId];
  const attackCardId = state.npcHand[0];
  if (!npc || !attackCardId || state.pot.length === 0) return null;

  const randomTarget = nextRandom(state.seed ^ 0x9e3779b9);
  const targetCard = state.pot[Math.floor(randomTarget.value * state.pot.length)];
  const jitter = (1 - npc.accuracy) * 0.9;
  const randomX = nextRandom(randomTarget.seed);
  const randomZ = nextRandom(randomX.seed);
  const techniqueId =
    state.pot.length >= 3 && npc.risk > 0.55
      ? "slap"
      : npc.accuracy > 0.75
        ? "slice"
        : "point";

  return {
    side: "npc",
    techniqueId,
    attackCardId,
    target: {
      x: targetCard.position.x + (randomX.value - 0.5) * jitter,
      z: targetCard.position.z + (randomZ.value - 0.5) * jitter,
    },
    power: npc.power,
  };
}
