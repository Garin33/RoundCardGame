import type { NpcDefinition } from "../game/types";

export const npcList: NpcDefinition[] = [
  {
    id: "xiaohu",
    name: "小虎",
    title: "巷口新手",
    difficulty: "简单",
    accuracy: 0.68,
    power: 0.62,
    risk: 0.35,
    color: "#d76a43",
    dialogue: ["让我先试试！", "这张卡的位置不错。", "差一点就翻过来了！"],
  },
  {
    id: "fangfang",
    name: "芳芳",
    title: "砖缝观察家",
    difficulty: "普通",
    accuracy: 0.82,
    power: 0.75,
    risk: 0.62,
    color: "#4f8b78",
    dialogue: ["砖缝才是关键。", "我可不会只看眼前。", "轮到我布局了。"],
  },
  {
    id: "laoban",
    name: "老班长",
    title: "课间不败王",
    difficulty: "困难",
    accuracy: 0.93,
    power: 0.88,
    risk: 0.78,
    color: "#5b557f",
    dialogue: ["先看地，再看卡。", "连翻才算本事。", "这局可别眨眼。"],
  },
];

export const npcs = Object.fromEntries(npcList.map((npc) => [npc.id, npc]));
