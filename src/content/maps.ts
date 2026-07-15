import type { MapDefinition } from "../game/types";

export const mapList: MapDefinition[] = [
  {
    id: "old-courtyard",
    name: "旧院地砖",
    description: "午后的旧院子，深浅不一的砖缝会让圆卡翘起。",
    size: 8,
    tileSize: 2,
    seamWidth: 0.13,
    friction: 0.58,
    floorColor: "#9a8065",
    seamColor: "#3c3026",
    skyColor: "#c8b08d",
  },
  {
    id: "school-corridor",
    name: "学校走廊",
    description: "磨得发亮的水磨石地面，卡片滑得更远。",
    size: 8,
    tileSize: 1.6,
    seamWidth: 0.07,
    friction: 0.34,
    floorColor: "#8a8e87",
    seamColor: "#4f514e",
    skyColor: "#b9c6c1",
  },
];

export const maps = Object.fromEntries(mapList.map((map) => [map.id, map]));
