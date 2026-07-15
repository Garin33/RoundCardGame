import type { TechniqueDefinition } from "../game/types";

export const techniqueList: TechniqueDefinition[] = [
  {
    id: "point",
    name: "点",
    description: "精准攻击单张卡的边缘，靠近砖缝时更有效。",
    baseChance: 0.31,
    radius: 0.72,
    seamAffinity: 0.24,
  },
  {
    id: "slice",
    name: "削",
    description: "贴地切入，范围适中，擅长把卡从砖缝边缘掀起。",
    baseChance: 0.24,
    radius: 1.05,
    seamAffinity: 0.34,
  },
  {
    id: "slap",
    name: "拍",
    description: "范围冲击，可影响多张卡，但单张翻面率较低。",
    baseChance: 0.17,
    radius: 1.62,
    seamAffinity: 0.12,
  },
];

export const techniques = Object.fromEntries(
  techniqueList.map((technique) => [technique.id, technique]),
);
