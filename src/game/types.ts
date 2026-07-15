export type Side = "player" | "npc";
export type Turn = Side | "finished";

export interface Point2D {
  x: number;
  z: number;
}

export interface CardDefinition {
  id: string;
  name: string;
  set: string;
  color: string;
  accent: string;
  weight: number;
  friction: number;
  stability: number;
  strike: number;
}

export interface TechniqueDefinition {
  id: "point" | "slice" | "slap";
  name: string;
  description: string;
  baseChance: number;
  radius: number;
  seamAffinity: number;
}

export interface NpcDefinition {
  id: string;
  name: string;
  title: string;
  difficulty: "简单" | "普通" | "困难";
  accuracy: number;
  power: number;
  risk: number;
  color: string;
  dialogue: string[];
}

export interface MapDefinition {
  id: string;
  name: string;
  description: string;
  size: number;
  tileSize: number;
  seamWidth: number;
  friction: number;
  floorColor: string;
  seamColor: string;
  skyColor: string;
}

export interface PotCard {
  instanceId: string;
  cardId: string;
  originalOwner: Side;
  position: Point2D;
  rotation: number;
}

export interface MatchState {
  mapId: string;
  npcId: string;
  turn: Turn;
  pot: PotCard[];
  playerHand: string[];
  npcHand: string[];
  playerWon: string[];
  npcWon: string[];
  raiseEnabled: boolean;
  combo: number;
  misses: number;
  seed: number;
  message: string;
}

export interface AttackCommand {
  side: Side;
  techniqueId: TechniqueDefinition["id"];
  attackCardId: string;
  target: Point2D;
  power: number;
}

export interface AttackResult {
  state: MatchState;
  flippedIds: string[];
  chanceByCard: Record<string, number>;
  attackPosition?: Point2D;
}

export interface ContentCatalog {
  cards: Record<string, CardDefinition>;
  techniques: Record<string, TechniqueDefinition>;
  npcs: Record<string, NpcDefinition>;
  maps: Record<string, MapDefinition>;
}
