import { describe, expect, it } from "vitest";
import { calculateSwipePower, MIN_SWIPE_DISTANCE } from "./gesture";

describe("swipe controls", () => {
  it("increases power with swipe distance", () => {
    expect(calculateSwipePower(180, 600)).toBeGreaterThan(
      calculateSwipePower(MIN_SWIPE_DISTANCE, 600),
    );
  });

  it("clamps power between 35% and 100%", () => {
    expect(calculateSwipePower(0, 600)).toBe(0.35);
    expect(calculateSwipePower(5000, 600)).toBe(1);
  });
});
